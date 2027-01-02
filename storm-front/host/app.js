/* Storm Front: the White Cell console (weeks 2 and 3). This laptop holds the one real game and runs the engine.
   It opens a room (SFNet, PeerJS) and every seat's device joins with the room code. Each device is sent
   only its own side's view (SFEngine.view), its side's draft orders and events, never the other
   side's. The White Cell sets the pace (start the turn, pause, add a minute, resolve now) and never
   changes an outcome. Saved in localStorage d250-storm-front-host-v1, so a reload keeps the match.

   Messages from a seat device (m.t): hello {name, key} · seat {seat:"usa:A3", take} · patch {units, team}
   · request {entry} (a purchase request)
   · reqdone {id} (A4/A7 bought or dismissed it) · plan {path, value} (week 4, SFPlan.applyPatch checks it) · hi (ping)
   Since 20 Dec 2026 (Captain Russell) there are no Done marks and no JFACC commit: the day ends when the clock runs
   out or the White Cell presses Resolve now, and each side's draft goes through as it stands. Nothing about the map
   goes to a device before planning starts. */
/* To a device: {t:"state", ...} (see stateFor) and {t:"err", text}. */
(function () {
"use strict";
var E = window.SFEngine, NAME = E.SIDE_NAME, esc = SFUI.esc;
/* One laptop can run several matches (Captain Russell, 28 Dec 2026): ?m=2 is the second match, with its own save, room
   and lock. The first keeps the plain address and the old save. desk/ shows them side by side, each in a frame. */
var MATCH = Math.max(1, Math.min(9, parseInt(new URLSearchParams(location.search).get("m"), 10) || 1)), SLOT = MATCH > 1 ? "-m" + MATCH : "";
var KEY = "d250-storm-front-host-v1" + SLOT;
var DESK = window.parent !== window && /[?&]desk=1/.test(location.search);
if (DESK) document.documentElement.classList.add("indesk");
var LOCAL = /[?&]local=1/.test(location.search);
/* White Cell screens (21 Dec 2026, Captain Russell: more than one screen can watch as the White Cell): this page opened
   with ?watch=CODE joins the host laptop's room as a watching White Cell screen. It never runs the engine or the
   clock; the host lets it in, then sends it the whole match (both staffs, no fog) and it draws the same console. */
var QS = new URLSearchParams(location.search), WATCHING = QS.has("watch");
var WATCH = (QS.get("watch") || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
var $ = function (id) { return document.getElementById(id); };
var SEAT_IDS = E.SEATS.map(function (s) { return s.id; });

function blank() { return {units: {}, sat: null, sat2: null, mainEffort: null, meLock: false, posture: {}, buy: [], buyA2: [], buyA3: [], buyMob: [], buyJ: [], learn: [], reload: [], mark: [], approve: {}, branch: null}; }
function code4() { var a = "ABCDEFGHJKMNPQRSTUVWXYZ", s = ""; for (var i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function fresh(secs, map, days) {
  return {v: 2, code: code4(), game: E.newGame({seed: Math.floor(Math.random() * 1e9), map: map || null, days: days}), phase: "lobby", secs: secs || 180, mapPick: map ? {kind: "random", layout: map.layout || "", n: map.n || ""} : {kind: "classic", layout: "", n: ""},
    clients: {}, seats: {}, drafts: {usa: blank(), china: blank()}, requests: {usa: [], china: []}, deadline: null, left: null, events: [], turns: [], view: "white", showMoves: false,
    planSecs: 1500, plans: {usa: SFPlan.blank(), china: SFPlan.blank()}};
}
/* Week 4: the plans and the snapshots the debrief replays (one after each day, the first at the start). */
function upgrade(s) {
  E.useMap(s.game.map, s.game.perks, s.game.turns);   /* the plans are checked against the match's own islands */
  if (!s.plans) s.plans = {usa: SFPlan.blank(), china: SFPlan.blank()};
  E.SIDES.forEach(function (sd) { SFPlan.fix(s.plans[sd]); });
  if (!s.planSecs) s.planSecs = 1500;
  if (!s.snaps) s.snaps = [SFPlan.snap(s.game)];
  return s;
}
function load() { try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 2 && s.game && s.game.upgrades && E.mapFits(s.game)) { s.requests = s.requests || {usa: [], china: []}; return upgrade(s); } return null; } catch (e) { return null; } }
var H = WATCHING ? upgrade(fresh()) : load() || upgrade(fresh());
if (WATCHING) H.code = WATCH;
var saveFail = false;   /* the browser has no room left: the phase card says so, so the White Cell saves a file */
function save() { if (WATCHING) return; try { localStorage.setItem(KEY, JSON.stringify(H)); saveFail = false; } catch (e) { saveFail = true; } }

/* ---------- seats and clients ---------- */
function sideOfSeat(sk) { return sk.split(":")[0]; }
function seatsOf(cid) { return Object.keys(H.seats).filter(function (k) { return H.seats[k] === cid; }); }
function sideOf(cid) { var s = seatsOf(cid)[0]; return s ? sideOfSeat(s) : null; }
function who(cid) { var c = H.clients[cid]; return c ? c.name : "Someone"; }
function now() { return Date.now(); }
function leftMs() { return H.left != null ? H.left : H.deadline ? Math.max(0, H.deadline - now()) : null; }

function stateFor(cid) {
  var sd = sideOf(cid), seats = {}, keys = {}, bots = {};
  Object.keys(H.seats).forEach(function (k) { var c = H.clients[H.seats[k]]; seats[k] = c ? c.name : "Taken"; if (c && c.key) keys[k] = c.key; if (isTP(k)) { seats[k] = "Computer"; bots[k] = 1; } });
  var s = {t: "state", code: H.code, phase: H.phase, secs: H.secs, left: H.phase === "replay" ? nextIn() : leftMs(), paused: H.left != null, seats: seats, seatKeys: keys, seatBots: bots, mine: seatsOf(cid),
    turn: H.game.turn, turns: H.game.turns, over: H.game.over, winner: H.game.winner, wonBy: H.game.wonBy};
  /* the lobby gets seats only: no map, units or plan until the White Cell starts planning (Captain Russell, 20 Dec 2026) */
  if (sd) s.side = sd;
  if (sd && H.phase !== "lobby") {
    var same = oneGo && oneGo[sd]; if (same) return Object.assign(s, same);
    s.view = E.view(lookGame(sd), sd, H.drafts[sd], H.drafts[E.OTHER[sd]]);
    s.draft = H.drafts[sd];
    s.requests = H.requests[sd];
    s.events = E.eventsFor(H.game, H.events, sd);
    /* the last day that has played (none yet when an inject is released on day 1) */
    s.lastTurn = !H.events.length ? null : H.phase === "over" ? H.events[0].turn : H.game.turn - 1 || null;
    s.plan = H.plans[sd];
    if (H.phase === "over") s.aar = {game: {winner: H.game.winner, wonBy: H.game.wonBy, vp: H.game.vp, islands: H.game.islands, injects: H.game.injects,
        moe: (function () { var o = {}; o[sd] = (H.game.moe || {})[sd] || []; return o; })(),
        me: (function () { var o = {}; o[sd] = H.game.history.map(function (h) { return h.orders[sd] ? h.orders[sd].mainEffort : null; }); return o; })()}, snaps: H.snaps,
      events: [null].concat(H.turns.map(function (t) { return E.eventsFor(H.game, t.events, sd); }))};
    if (oneGo) { same = oneGo[sd] = {}; ["view", "draft", "requests", "events", "lastTurn", "plan", "aar"].forEach(function (k) { if (k in s) same[k] = s[k]; }); }
  }
  return s;
}
function push(cid) { if (!net || cid === TP || WATCHING) return; var c = H.clients[cid]; if (c && c.white) return pushWhite(cid); net.send(cid, stateFor(cid)); }
/* A White Cell screen gets the whole match, both staffs, at most every 0.6 s. The game's history goes as each day's
   main efforts only (the screen never resolves a day), and the after action review data only at the end. */
function lightGame(g) {
  var o = {}; Object.keys(g).forEach(function (k) { if (k !== "history") o[k] = g[k]; });
  o.history = (g.history || []).map(function (h) { var or = {}; E.SIDES.forEach(function (sd) { or[sd] = {mainEffort: h.orders && h.orders[sd] ? h.orders[sd].mainEffort || null : null}; }); return {turn: h.turn, ended: h.ended, orders: or}; });
  return o;
}
function whiteState(cid) {
  var c = H.clients[cid];
  if (!c || !c.ok) return {t: "wstate", ok: false, code: H.code, gone: !c};
  var people = {};
  Object.keys(H.seats).forEach(function (k) { var x = H.clients[H.seats[k]]; if (x) people[H.seats[k]] = {name: x.name, key: x.key, bot: !!x.bot}; });
  var over = H.phase === "over";
  return {t: "wstate", ok: true, code: H.code, phase: H.phase, secs: H.secs, planSecs: H.planSecs, left: leftMs(), paused: H.left != null,
    game: lightGame(H.game), drafts: H.drafts, events: H.events, plans: H.plans, seats: H.seats, people: people, mapPick: H.mapPick || null,
    devs: Object.keys(H.clients).filter(function (k) { return k !== TP && !H.clients[k].white; }).length,
    vpHist: H.snaps.map(function (q) { return [q.t, q.vp]; }),
    keep: {tpLevel: H.tpLevel, tpStyle: H.tpStyle, hold: H.hold, wait: H.wait, auto: H.auto, quick: H.quick},
    snaps: over ? H.snaps : null, turns: over ? H.turns.map(function (t) { return {turn: t.turn, events: t.events}; }) : null};
}
var wT = {};
function pushWhite(cid) {
  if (wT[cid]) { wT[cid].dirty = true; return; }
  net.send(cid, whiteState(cid)); keepUp(cid); wT[cid] = {dirty: false};
  setTimeout(function () { var w = wT[cid]; delete wT[cid]; if (w && w.dirty) pushWhite(cid); }, 600);
}
/* A White Cell screen also keeps the whole match, so its laptop can carry on if this one dies (2 Jan 2027). The state above
   leaves out the finished days; each goes on its own, once, and again only if it changed (a released inject). */
var sentDays = {};
function keepUp(cid) {
  var c = H.clients[cid]; if (!c || !c.ok) return;
  var g = H.game, hist = g.history || [], n = [H.snaps.length, H.turns.length, hist.length], was = sentDays[cid] || (sentDays[cid] = {mark: "", sig: []}),
    mark = [n, H.events.length, H.phase, g.seed, g.turn].join();
  if (was.mark === mark) return;
  was.mark = mark;
  for (var i = 0; i < Math.max.apply(null, n); i++) {
    var d = {snap: H.snaps[i], turn: H.turns[i], hist: hist[i]}, sig = JSON.stringify(d);
    if (was.sig[i] !== sig) { was.sig[i] = sig; net.send(cid, {t: "wday", i: i, n: n, d: d}); }
  }
}
/* the copy a watching screen keeps, whole once every day is in: the same shape as H, or null */
var KEEP = {d: [], n: null, set: {}, left: null};
function kept() {
  var n = KEEP.n, top = n ? Math.max.apply(null, n) : 0, people = {};
  if (!WATCHING || !top) return null;
  for (var i = 0; i < top; i++) if (!KEEP.d[i]) return null;
  var days = function (f, k) { return KEEP.d.slice(0, n[k]).map(function (q) { return q[f]; }); };
  Object.keys(H.clients).forEach(function (k) { var c = H.clients[k]; people[k] = {name: c.name, key: c.key || "", seen: now()}; if (c.bot) people[k].bot = true; });
  return Object.assign({v: 2, requests: {usa: [], china: []}, deadline: null, view: "white", showMoves: false}, KEEP.set, {code: H.code, game: Object.assign({}, H.game, {history: days("hist", 2)}), phase: H.phase, secs: H.secs, planSecs: H.planSecs, mapPick: H.mapPick,
    clients: people, seats: H.seats, drafts: H.drafts, left: !netBad ? leftMs() : KEEP.left == null ? null : Math.max(60000, KEEP.left), events: H.events, turns: days("turn", 1), snaps: days("snap", 0), plans: H.plans});
}
/* The laptop that ran the match is gone and this one carries on. The room code stays, so every seat finds its way back by
   itself. It goes in a place this browser isn't using (match 1 to 9, see MATCH), and the clock waits. */
function runHere() {
  var m = kept(); if (!m) return;
  m.loaded = true;
  var base = "d250-storm-front-host-v1", go = function (held) {
    var best = 0, rank = 0;
    for (var n = 1; n <= 9; n++) {
      var x = null, sl = n > 1 ? "-m" + n : ""; try { x = JSON.parse(localStorage.getItem(base + sl)); } catch (e) {}
      var r = held.indexOf("storm-front-host" + sl) >= 0 ? 0 : x && x.code === m.code ? 4 : !x ? 3 : x.phase === "over" ? 2 : x.phase === "lobby" ? 1 : 0;
      if (r > rank) { rank = r; best = n; }
    }
    try { if (!best) throw 0; localStorage.setItem(base + (best > 1 ? "-m" + best : ""), JSON.stringify(m)); }
    catch (e) { loadMsg = "This browser has no room left for the match. Press Save game, then load that file on another laptop."; return render(); }
    location.replace("./" + (best > 1 || LOCAL ? "?" + [best > 1 ? "m=" + best : "", LOCAL ? "local=1" : ""].filter(Boolean).join("&") : ""));
  };
  if (navigator.locks && navigator.locks.query) navigator.locks.query().then(function (q) { go((q.held || []).map(function (l) { return l.name; })); }, function () { go([]); });
  else go([]);
}
/* ---------- save and load a game (Captain Russell, 28 Dec 2026: stop a match and go on another day) ----------
   Save game writes the whole match to one file, which any White Cell laptop can load. The clock comes back paused.
   Phones and laptops are new to the room by then, so each seat remembers who held it (H.hold, seat -> {name, key})
   and that person gets it back on joining. Computer seats stay computers. */
var loadMsg = "", loadArmed = 0;
function saveGame() {
  var src = WATCHING ? kept() : H; if (!src) return;
  var m = JSON.parse(JSON.stringify(src)), hold = Object.assign({}, src.hold), d = new Date(), day = H.phase === "lobby" ? "lobby" : H.phase === "plan" ? "planning" : "day" + H.game.turn;
  Object.keys(H.seats).forEach(function (k) { var c = H.clients[H.seats[k]]; if (c && !isTP(k)) { hold[k] = {name: c.name, key: c.key || ""}; delete m.seats[k]; } else if (!c) delete m.seats[k]; });
  m.hold = hold; m.left = WATCHING ? src.left : leftMs(); m.deadline = null; m.clients = {}; delete m.loaded;
  var blob = new Blob([JSON.stringify({app: "storm-front", kind: "saved-game", saved: d.toISOString(), match: m})], {type: "application/json"}), a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = "storm-front-" + H.code + "-" + day + "-" + d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") + ".json";
  document.body.appendChild(a); a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
/* the match in a saved file, checked and ready to run, or a sentence on what is wrong with it */
function readSave(text) {
  var f; try { f = JSON.parse(text, function (k, v) { return typeof v === "string" ? v.replace(/</g, "\u2039") : v; }); } catch (e) { f = null; }   /* no markup from a file */
  var m = f && f.app === "storm-front" && f.kind === "saved-game" && f.match;
  if (!m || !m.game || ["lobby", "plan", "orders", "replay", "over"].indexOf(m.phase) < 0) return "That file isn't a saved Storm Front game.";
  if (m.v !== 2 || !m.game.upgrades || !E.mapFits(m.game)) return "That game was saved on an older version of Storm Front and can't be opened any more.";
  try {
    m = upgrade(Object.assign(fresh(), m));
    m.code = /^[A-Z]{4}$/.test(m.code) ? m.code : code4();
    m.clients = {}; Object.keys(m.seats).forEach(function (k) { if (m.seats[k] !== TP) delete m.seats[k]; });
    if (Object.keys(m.seats).length) m.clients[TP] = {name: "Computer", key: "", seen: now(), bot: true};
    m.deadline = null; if (m.phase === "plan" || m.phase === "orders") m.left = m.left > 0 ? m.left : 60000; else m.left = null;
    E.SIDES.forEach(function (s) { E.view(m.game, s, m.drafts[s], m.drafts[E.OTHER[s]]); });
    m.loaded = true; m.view = "white"; return m;
  } catch (e) { return "That file is damaged and can't be opened."; }
  finally { E.useMap(H.game.map, H.game.perks, H.game.turns); }
}
function loadGame(text) {
  var m = readSave(text);
  if (typeof m !== "string") {
    if (moveRoom(m)) return;   /* the match on screen must not save over it */
    m = "This browser has no room left to open the game. Clear its site data or use another browser.";
  }
  loadMsg = m; render();
}
/* a person who joins gets the seats they held when the game was saved, by Storm HQ profile or by the name a guest typed */
function giveBack(cid) {
  var c = H.clients[cid]; if (!H.hold || !c || c.white) return;
  Object.keys(H.hold).forEach(function (k) {
    var w = H.hold[k], mine = w.key ? w.key === c.key : !c.key && w.name.trim().toLowerCase() === c.name.trim().toLowerCase(), sd = sideOf(cid);
    if (mine && (!sd || sd === sideOfSeat(k)) && (!H.clients[H.seats[k]] || isTP(k))) { H.seats[k] = cid; delete H.hold[k]; }
  });
}
/* Seats whose device went quiet (28 Dec 2026): every device pings every 10 s, a hidden browser tab about once a minute.
   The seat board tags one silent for 75 s as Offline. A person who comes back on a new tab or another device gets the
   seats they left, once the old one has been silent for 25 s. */
var OPENED = Date.now();
function quiet(cid) { var c = H.clients[cid]; return !c || c.bot ? 0 : now() - Math.max(c.seen || 0, OPENED); }
function takeBack(cid) {
  var c = H.clients[cid], got = false; if (!c || c.white || seatsOf(cid).length) return false;
  Object.keys(H.clients).forEach(function (k) {
    var o = H.clients[k]; if (k === cid || o.white || o.bot || quiet(k) < 25000 || (got && sideOf(k) !== sideOf(cid))) return;
    if (o.key ? o.key !== c.key : c.key || o.name.trim().toLowerCase() !== c.name.trim().toLowerCase()) return;
    seatsOf(k).forEach(function (sk) { H.seats[sk] = cid; got = true; });
    if (got) delete H.clients[k];
  });
  return got;
}
/* A new match or a loaded game changes the room code: everyone in the room is told, and their screens follow. */
function moveRoom(m) {
  try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) { return false; }
  save = function () {}; frozen = true;
  if (net) Object.keys(H.clients).forEach(function (k) { if (k !== TP) net.send(k, {t: "moved", code: m.code}); });
  setTimeout(function () { location.reload(); }, 500);
  return true;
}
var frozen = false;   /* leaving for another match, or this match is open in another tab: nothing here runs it any more */
function pushAll() { pushEach(); save(); render(); }
/* the seats of one side see the same match, so each side's view is worked out once per round of updates */
var oneGo = null;
function pushEach() { oneGo = {}; try { Object.keys(H.clients).forEach(push); } finally { oneGo = null; } }
/* One laptop can run five matches with 60 seats (desk/), so it can't redraw and save everything for every click (2 Jan 2027: late in
   a match it froze for seconds when everyone clicked at once). Whoever sent an order gets the answer at once. Everyone else, the save
   and this screen follow together, a fifth of a second apart at most, or longer on a slow laptop. A match that isn't on the desk's
   screen waits to redraw until it is picked (SFHost.shown). */
var soonT = 0, soonAt = 0, soonCost = 0, stale = false;
function pushSoon(cid) {
  var wait = soonAt + Math.max(200, 3 * soonCost) - performance.now();
  if (wait <= 0) return pushNow();
  push(cid);
  if (!soonT) soonT = setTimeout(pushNow, wait);
}
function pushNow() {
  clearTimeout(soonT); soonT = 0; if (frozen) return;
  var t = performance.now(); pushEach(); save();
  if (!DESK || window.frameElement.classList.contains("on")) render(); else stale = true;
  soonAt = performance.now(); soonCost = soonAt - t;
}
addEventListener("pagehide", function () { if (soonT && !frozen) save(); });   /* a refresh right after an order still keeps it */
function err(cid, text) { if (net) net.send(cid, {t: "err", text: text}); }

function onMsg(cid, m) {
  if (!m || typeof m !== "object" || frozen) return;
  var c = H.clients[cid];
  if (m.t === "hi" && c) { c.seen = now(); return takeBack(cid) ? pushAll() : push(cid); }
  if (m.t === "hello") {
    /* a White Cell screen waits until the host lets it in; one let in before keeps its place after a reload */
    var white = m.role === "white", wasOk = !!(c && c.white && c.ok);
    if (white) Object.keys(H.seats).forEach(function (k) { if (H.seats[k] === cid) delete H.seats[k]; });
    H.clients[cid] = {name: String(m.name || (white ? "White Cell screen" : "Cadet")).slice(0, 40), key: String(m.key || "").slice(0, 40), seen: now()};
    if (white) { H.clients[cid].white = true; H.clients[cid].ok = wasOk; delete sentDays[cid]; }
    giveBack(cid); takeBack(cid);
    return pushAll();
  }
  if (!c) return err(cid, "Join the room first.");
  /* a White Cell screen only watches: it never takes a seat, plans or gives orders */
  if (c.white) return;
  c.seen = now();
  if (m.t === "saw") { c.saw = +m.day || 0; return; }   /* this screen has finished watching that day */
  var sd = sideOf(cid), mine = seatsOf(cid);
  if (m.t === "seat") {
    var sk = String(m.seat || ""), p = sk.split(":");
    if (E.SIDES.indexOf(p[0]) < 0 || SEAT_IDS.indexOf(p[1]) < 0) return err(cid, "No such seat.");
    if (m.take) {
      if (H.seats[sk] && H.seats[sk] !== cid && H.clients[H.seats[sk]] && !isTP(sk)) return err(cid, "Someone already has that seat.");
      if (sd && sd !== p[0]) return err(cid, "One device plays one side. Leave your " + NAME[sd] + " seats first.");
      H.seats[sk] = cid; if (H.hold) delete H.hold[sk];
    } else if (H.seats[sk] === cid) delete H.seats[sk];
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
    if (H.phase === "lobby") return err(cid, "Planning starts when the White Cell starts the clock.");
    if (!SFPlan.applyPatch(H.plans[sd], mine.map(function (k) { return k.split(":")[1]; }), H.phase, m.path, m.value, sd)) return err(cid, "That part of the plan isn't yours to change right now.");
    /* the Main Base shows on the White Cell map once the staff locks it in, never before (Captain Russell, 20 Dec 2026) */
    if (m.path === "step" && H.game.turn === 1 && SFPlan.fix(H.plans[sd]).step > SFPlan.SI.bases) E.setBases(H.game, sd, SFPlan.basesOf(H.plans[sd], sd));
    tpPick();
    return pushSoon(cid);
  }
  var playing = H.phase === "orders";
  if (m.t === "request") {
    if (H.phase === "lobby" || H.phase === "plan") return err(cid, "Buying opens on day 1.");
    var en = m.entry || {};
    if (!E.buyInfo(H.game, sd, en)) return err(cid, "That isn't something your side can buy.");
    H.requests[sd].push({id: "q" + now().toString(36) + Math.floor(Math.random() * 99), item: String(en.item), at: en.at ? String(en.at) : null, unit: en.unit ? String(en.unit) : null,
      who: c.name, seat: mine.map(function (k) { return SFUI.SEAT_NAME[k.split(":")[1]].split(" /")[0]; }).join(", ")});
    if (H.requests[sd].length > 20) H.requests[sd].shift();
    return pushSoon(cid);
  }
  if (m.t === "reqdone") {
    if (H.seats[sd + ":A4/A7"] !== cid) return err(cid, "Only A4/A7 works the request queue.");
    H.requests[sd] = H.requests[sd].filter(function (q) { return q.id !== m.id; });
    return pushSoon(cid);
  }
  if (!playing) return err(cid, H.phase === "lobby" ? "Orders open when day 1 starts." : "Orders are closed until the next day starts.");
  if (m.t === "patch") {
    var D = H.drafts[sd], seatIds = mine.map(function (k) { return k.split(":")[1]; });
    Object.keys(m.units || {}).forEach(function (id) {
      var u = E.unitById(H.game, id);
      if (!u || !u.alive || u.side !== sd || !seatIds.some(function (s) { return E.seatOrders(s, u); })) return;
      var o = m.units[id];
      if (o && typeof o === "object") D.units[id] = JSON.parse(JSON.stringify(o)); else delete D.units[id];
      /* a SAM posture locked in takes effect at once and holds for the day (Captain Russell, 21 Dec 2026) */
      if (o && o.modeLock && o.mode) E.lockPosture(H.game, sd, id, o.mode);
      /* a decoy's look locked in shows at once and lasts the match (Captain Russell, 25 Dec 2026) */
      if (o && o.looksLock && o.looks) { E.lockLooks(H.game, sd, id, o.looks); delete D.units[id].looks; delete D.units[id].looksLock; if (!Object.keys(D.units[id]).length) delete D.units[id]; }
      /* the airlifter's cargo locked in loads at once (Captain Russell, 21 Dec 2026) */
      if (o && o.loadLock && o.load) E.lockCargo(H.game, sd, id, o.load, D, !H.seats[sd + ":A4/A7"] || isTP(sd + ":A4/A7"));
      /* and a unit unloaded comes off at once (Captain Russell, 25 Dec 2026) */
      if (o && o.unload && D.units[id]) { E.unloadNow(H.game, sd, id, o.unload); delete D.units[id].unload; if (!Object.keys(D.units[id]).length) delete D.units[id]; }
    });
    var team = [];
    seatIds.forEach(function (s) { team = team.concat(E.seatTeam(s)); });
    var was = D.approve || {};
    /* a locked-in main effort stays as it is for the rest of the day (Captain Russell, 19 Dec 2026) */
    if (D.meLock && m.team) { delete m.team.mainEffort; delete m.team.meLock; }
    Object.keys(m.team || {}).forEach(function (f) { if (team.indexOf(f) >= 0) D[f] = m.team[f] == null ? (f in EMPTY ? JSON.parse(JSON.stringify(EMPTY[f])) : null) : JSON.parse(JSON.stringify(m.team[f])); });
    /* the JFACC's confirmed answers stay as they are: approved is locked in, denied stays denied (Captain Russell, 14 Dec 2026) */
    if (m.team && "approve" in m.team && team.indexOf("approve") >= 0) { D.approve = D.approve || {};
      /* a new answer counts only from the seat that approves it: buildings the A4/A7, the rest the JFACC (Captain Russell, 19 Dec 2026) */
      var byKey = {}; E.spendsOf(H.game, sd, D).forEach(function (x) { byKey[x.key] = x.by; });
      Object.keys(D.approve).forEach(function (k) { if (!(k in was) && seatIds.indexOf(byKey[k] || "JFACC") < 0) delete D.approve[k]; });
      Object.keys(was).forEach(function (k) { if (was[k] === true || was[k] === false) D.approve[k] = was[k]; });
      /* an approval past what is left is taken back (Captain Russell, 19 Dec 2026: funding never goes negative) */
      E.trimApprovals(H.game, sd, D, was); }
    /* Logistics and Research pay out the moment they are locked in (Captain Russell, 21 Dec 2026) */
    if (D.meLock) E.payFocus(H.game, sd, D.mainEffort);
    learnNow(sd);
    allyNow(sd); cyberNow(sd);
    satNow(sd); tpApprove(sd);
    return pushSoon(cid);
  }
}
/* ---------- test players (computer staff in open seats, for solo testing) ---------- */
var TP = "tp";   /* the seats' holder id for a test player; it never sends anything */
function isTP(k) { return H.seats[k] === TP; }
function fillTestPlayers(on) {
  H.clients[TP] = {name: "Computer", key: "", seen: now(), bot: true};
  E.SIDES.forEach(function (s) { SEAT_IDS.forEach(function (id) { var k = s + ":" + id;
    if (on && !H.clients[H.seats[k]]) H.seats[k] = TP;
    if (!on && isTP(k)) delete H.seats[k]; }); });
  if (!on) delete H.clients[TP];
  tpPick();
  if (H.phase === "orders") botDraft();
  pushAll();
}
/* Test players in planning (23 Dec 2026): a test player A5/A9 proposes three of the five COAs, recommends the one of
   its style; a test player JFACC picks the perk (28 Dec 2026) and locks in the recommendation. */
function tpPick() {
  if (H.phase !== "lobby" && H.phase !== "plan") return;
  E.SIDES.forEach(function (s) {
    var p = H.plans[s] = SFPlan.fix(H.plans[s]), sty = (H.tpStyle && H.tpStyle[s]) || "balanced";
    if (SFPlan.planDone(p)) return;
    /* a test player finishes only its own steps: the JFACC the Perk and the Decision, the A5/A9 the rest
       (Captain Russell, 23 and 28 Dec 2026). It keeps the scenario's Main Base spot. */
    var SI = SFPlan.SI, a5 = isTP(s + ":A5"), jf = isTP(s + ":JFACC"), k0 = SFBot.pickCoa(sty);
    if (a5 && p.step < SI.perk) { p.step = SI.perk; p.pick.first = p.pick.first || SFBot.pickTalent(sty, s); }
    if (jf && p.step === SI.perk) { p.pick.perk = p.pick.perk || SFBot.pickPerk(s); p.step = SI.bases; }
    a5 = a5 && p.step >= SI.bases;
    if (a5 && p.step <= SI.coas) { p.bases = E.defaultBases(s); }
    if (a5 && p.step <= SI.coas && !p.coas.some(Boolean)) {
      [k0].concat(["hop", "sweep", "base"].filter(function (k) { return k !== k0; })).slice(0, 3).forEach(function (k, i) { p.coas[i] = SFPlan.newCoa(s, k, p.bases); });
      p.pick.rec = 0;
    }
    if (a5 && p.step <= SI.enemy) {
      ["ml", "md"].forEach(function (w, i) { if (!p.intel[w]) { var k = SFBot.pickCoa(i ? "aggressive" : "balanced"), oth = p.intel[i ? "ml" : "md"];
        if (oth && oth.sch === k) k = Object.keys(SFPlan.SCH).filter(function (q) { return q !== k; })[0];
        p.intel[w] = {sch: k, opt: SFPlan.SCH[k].opt[1][0][0]}; } });
      p.step = SI.decide;
    }
    if (jf && p.step === SI.decide && p.pick.coa == null && p.coas[p.pick.rec]) p.pick.coa = p.pick.rec;
    if (H.game && H.game.turn === 1 && p.step > SI.bases) E.setBases(H.game, s, SFPlan.basesOf(p, s));
  });
}
/* At the start of a day the computer staff (bot.js, from its side's own view) writes the orders for the seats
   test players hold; seats held by people are left alone. */
/* The satellite photo is immediate intel: the A2 aims it, and the host takes it the moment the JFACC
   approves it (Captain Russell, 19 Dec 2026); it can't be moved after. A denied aim is cleared. A side may have
   more than one aim (sat and sat2); each is taken when its own approval comes (SFEngine.satTake). */
function satNow(sd) {
  var D = H.drafts[sd], took = E.satUsed(H.game, sd);
  if (D.mark && D.mark.length) D.mark = E.markIds(D).filter(function (id) { return (D.approve || {})[E.spendKey("mark", id)] !== false; });   /* a denied track comes off */
  if (took) { D.sat = [took.at[0], took.at[1]]; D.sat2 = null; return; }
  /* a test player JFACC approves the A2's photo aims at once */
  if (isTP(sd + ":JFACC")) { D.approve = D.approve || {}; E.actKeys(D).forEach(function (q) { if (D.approve[q.key] == null) D.approve[q.key] = true; }); }
  E.satAims(D).forEach(function (q) {
    var ok = (D.approve || {})[q.key];
    if (ok === false) D[q.f] = null;
    else if (ok === true && !E.satUsed(H.game, sd)) E.satTake(H.game, sd, D, q.at);
  });
  save();
}
/* The A5/A9's research picks are made at once and for good (Captain Russell, 25 Dec 2026) */
function learnNow(sd) { var D = H.drafts[sd]; (D.learn || []).forEach(function (k) { E.learn(H.game, sd, k); }); D.learn = []; }
/* The JFACC's Allied reinforcements pick is at the Main Base at once, for good; a computer JFACC picks as the day opens */
function allyNow(sd) {
  var D = H.drafts[sd], k = isTP(sd + ":JFACC") && window.SFBot ? SFBot.pickAlly(H.game, sd) : D.ally;
  if (k) E.allyPick(H.game, sd, k);
  D.ally = null;
}
/* The USA's Offensive Cyber Team goes to work the moment the JFACC uses it, and both sides see it (Captain Russell, 28 Dec 2026) */
function cyberNow(sd) { var D = H.drafts[sd]; if (D.cyber) E.useCyber(H.game, sd); D.cyber = null; }
var EMPTY = {posture: {}, approve: {}, buy: [], buyA2: [], buyA3: [], buyMob: [], buyJ: [], learn: [], reload: [], mark: []};
function botDraft() {
  if (!window.SFBot) return;
  E.SIDES.forEach(function (s) {
    var bots = SEAT_IDS.filter(function (id) { return isTP(s + ":" + id); }); if (!bots.length) return;
    allyNow(s);
    var P = SFPlan.fix(H.plans[s]), B = SFBot.orders(H.game, s, {seed: H.game.turn * 131 + (s === "usa" ? 1 : 2), style: (H.tpStyle && H.tpStyle[s]) || "balanced", level: (H.tpLevel && H.tpLevel[s]) || "normal", plan: SFPlan.planNow(P, s, E.view(H.game, s)),
      /* a person at the A5/A9 seat picks the main effort, so the computer plans only on what is locked in */
      me: isTP(s + ":A5") ? undefined : H.drafts[s].meLock ? H.drafts[s].mainEffort : null, cyber: isTP(s + ":JFACC")}), D = H.drafts[s];
    H.game.units.forEach(function (u) {
      if (!u.alive || u.side !== s || !bots.some(function (id) { return E.seatOrders(id, u); })) return;
      if (B.units[u.id]) D.units[u.id] = B.units[u.id]; else delete D.units[u.id];
    });
    bots.forEach(function (id) { E.seatTeam(id).forEach(function (f) { if (f !== "approve") D[f] = B[f] == null ? (f in EMPTY ? JSON.parse(JSON.stringify(EMPTY[f])) : null) : JSON.parse(JSON.stringify(B[f])); }); });
    /* a test player A5/A9 calls the plan's main effort */
    var pv = E.view(H.game, s);
    var pc = SFPlan.planNow(P, s, pv);
    if (isTP(s + ":A5") && pc && !P.calls[H.game.turn]) P.calls[H.game.turn] = pc.me[SFPlan.phaseOf(H.game.turn)] || null;
    /* a test player A5/A9 locks its main effort in at once, as a person would (21 Dec 2026) */
    if (isTP(s + ":A5") && D.mainEffort) { D.meLock = true; E.payFocus(H.game, s, D.mainEffort); }
    learnNow(s); cyberNow(s);
    satNow(s); tpApprove(s);
  });
}
/* Each test player approver (JFACC, A4/A7) approves what is its to approve as soon as it is asked, as far as
   the money goes; a person's open decisions stay theirs. No Done marks and no commit since 20 Dec 2026. */
function tpApprove(s) {
  var D = H.drafts[s]; D.approve = D.approve || {};
  E.spendsOf(H.game, s, D).forEach(function (x) { if (D.approve[x.key] == null && isTP(s + ":" + (x.by || "JFACC")) && !E.approveBlock(H.game, s, D, x)) D.approve[x.key] = true; });
}
/* At day end, a side whose JFACC is a test player drops buys it could not approve, so the day resolves cleanly. */
function tpTidy(s) {
  if (!isTP(s + ":JFACC")) return;
  var D = H.drafts[s]; tpApprove(s);
  if (E.validate(H.game, s, D).errors.filter(function (e) { return !/^No unit/.test(e); }).length) { Object.keys(E.BUY_FIELD).forEach(function (k) { D[E.BUY_FIELD[k]] = (D[E.BUY_FIELD[k]] || []).filter(function (b) { return D.approve[b.id] === true; }); }); tpApprove(s); }
}

/* ---------- turns ---------- */
/* a staff's plan becomes its side of the game: its Main Base spot first, then its COA, its perk and its first talent */
function planInto(g, s, P, k, pk) {
  if (P.step > SFPlan.SI.bases) E.setBases(g, s, SFPlan.basesOf(P, s));
  if (k) E.setCoa(g, s, k);
  if (pk) E.setPerk(g, s, pk);
  if (P.pick.first && !E.has(g, s, P.pick.first)) E.learn(g, s, P.pick.first);
}
/* Once a staff's COA is locked in, its seats may look over the game map before day 1 (Captain Russell, 25 Dec 2026).
   They see a copy with their own plan in it; the match itself doesn't change until the White Cell starts day 1. */
function lookGame(sd) {
  var P = H.phase === "plan" && H.game.turn === 1 ? SFPlan.fix(H.plans[sd]) : null;
  if (!P || !SFPlan.planDone(P)) return H.game;
  var g = JSON.parse(JSON.stringify(H.game)); planInto(g, sd, P, SFPlan.activeCoa(P), SFPlan.activePerk(P)); return g;
}
function startTurn() {
  if (H.game.over) return;
  /* Turn 1 locks the plans and hands each staff's COA and perk to the engine (a test player picks its own by its style). */
  if (H.game.turn === 1) E.SIDES.forEach(function (s) {
    var P = SFPlan.fix(H.plans[s]), k = SFPlan.activeCoa(P), pk = SFPlan.activePerk(P), sty = (H.tpStyle && H.tpStyle[s]) || "balanced";
    if (isTP(s + ":JFACC")) { k = k || SFBot.pickCoa(sty); pk = pk || SFBot.pickPerk(s); }
    planInto(H.game, s, P, k, pk);
  });
  /* a staff that never placed its Main Base plays from the default spot, so the White Cell's map shows it from day 1 on */
  if (H.game.turn === 1) H.game.basesSet = {usa: true, china: true};
  /* the after action review starts from where the staffs put their Main Bases */
  if (H.game.turn === 1) H.snaps = [SFPlan.snap(H.game)];
  H.loaded = false; H.wait = false; nextAt = 0; H.phase = "orders"; H.left = null; H.deadline = now() + daySecs() * 1000;
  H.drafts = {usa: blank(), china: blank()};
  botDraft();
  pushAll(); SFFX.banner("Day " + H.game.turn + " of " + H.game.turns, "Orders are open", "gold");
}
function resolveTurn() {
  if (H.phase !== "orders") return;
  /* the day ends on the clock (or Resolve now): each side's draft goes through as it stands, anything not legal dropped */
  var t = H.game.turn, orders = {};
  E.SIDES.forEach(function (s) { tpTidy(s); orders[s] = H.drafts[s]; });
  var r = E.resolve(H.game, orders);
  H.game = r.state; H.events = r.events;
  H.turns.push({turn: t, orders: orders, events: H.events});
  E.SIDES.forEach(function (s) { SFPlan.checkDps(H.plans[s], H.game, s); });
  H.snaps.push(SFPlan.snap(H.game, H.events));
  H.phase = H.game.over ? "over" : "replay"; H.deadline = null; H.left = null; H.wait = false; nextAt = shownAt = 0;
  H.drafts = {usa: blank(), china: blank()};
  ui.sel = null; ui.pick = null;
  SFFX.hold(); pushAll(); watch(H.events, true);
}
/* Week 7: the White Cell screen plays the turn on the map (the projector view): every event in the
   White Cell view, or only what one side saw in that side's view. Seats play their own side on their screens. */
function litLog(i) {
  SFUI.logUpTo(i);
  document.querySelectorAll("#log li.on").forEach(function (li) { li.classList.remove("on"); });
  var li = i >= 0 && document.querySelector('#log li[data-i="' + i + '"]');
  /* scroll only the log's own box, never the page, so the map stays in view while the turn plays */
  if (li) { li.classList.add("on"); var box = document.getElementById("log"); if (box.scrollHeight > box.clientHeight) box.scrollTop += li.getBoundingClientRect().top - box.getBoundingClientRect().top - box.clientHeight / 2; }
}
/* inj: an inject released during a day, so only its card plays, with no end-of-day card */
function watch(list, fresh, inj) {
  var g = H.game, sd = H.view === "white" ? null : H.view;
  if (sd) list = E.eventsFor(g, list, sd);
  SFFX.play($("map"), list, {state: g, side: sd, card: !inj, onStep: function (e) { litLog(H.events.indexOf(e)); }, done: function () {
    litLog(-1); setTimeout(function () { ui.redraw(); }, 0);
    if (fresh && g.over) { render(); SFFX.gameOver(g, g.vp); PL.aarFocus(SFFX.calm() ? 0 : 3700); }
  }});
}
$("replayBtn").addEventListener("click", function () { watch(H.events, false); });
/* the result shows once the last day has played (Captain Russell, 24 Dec 2026: no spoilers) */
SFFX.onIdle(function () { if (H) render(); });
setInterval(function () {
  if (!WATCHING && !frozen && H.phase === "orders" && H.left == null && H.deadline && now() >= H.deadline) resolveTurn();
  else autoNext();
  drawClock();
}, 500);

/* ---------- the next day starts by itself (Captain Russell, 28 Dec 2026) ----------
   Once the day has played here and on every seat's screen, a short count runs and orders open. A slow or hidden screen
   holds it up for 30 seconds at most. Hold stops it for this break, and the box on the Match tab turns it off. Day 1
   starts the same way when planning time runs out and both staffs have locked in their COA and perk. It never runs on
   after a game is loaded, or while nobody is in the room. */
var COUNT = 5000, SLOWEST = 30000, nextAt = 0, shownAt = 0;
function nextIn() { return nextAt ? Math.max(0, nextAt - now()) : null; }
function people() { var o = {}; Object.keys(H.seats).forEach(function (k) { if (!isTP(k) && H.clients[H.seats[k]]) o[H.seats[k]] = 1; }); return Object.keys(o); }
function stillWatching() { return people().filter(function (k) { return quiet(k) < 25000 && (H.clients[k].saw || 0) < H.game.turn - 1; }); }
function noPlan() { return E.SIDES.filter(function (sd) { return !(isTP(sd + ":JFACC") && isTP(sd + ":A5")) && !SFPlan.planDone(SFPlan.fix(H.plans[sd])); }); }
function nobody() { var p = people(); return p.length > 0 && p.every(function (k) { return quiet(k) > 75000; }); }
/* what the start of the next day is waiting for: "" once nothing is */
function waitsFor() {
  if (H.auto === false) return "off";
  if (H.wait) return "hold";
  if (H.loaded) return "loaded";
  if (nobody()) return "nobody";
  if (H.phase === "plan") return H.left != null || leftMs() > 0 ? "clock" : noPlan().length ? "plan" : "";
  if (H.phase !== "replay") return "phase";
  if (SFFX.busy() && !document.hidden) return "play";
  if (!shownAt) shownAt = now();
  return stillWatching().length && now() - shownAt < SLOWEST ? "seats" : "";
}
function autoNext() {
  if (WATCHING || frozen || (H.phase !== "replay" && H.phase !== "plan") || now() - OPENED < 15000 && people().length) return;
  var w = waitsFor();
  if (w) { if (nextAt) { nextAt = 0; pushAll(); } return; }
  if (!nextAt) { nextAt = now() + (SFFX.calm() ? 2 : 1) * COUNT; return pushAll(); }
  if (now() >= nextAt) { SFFX.stop(); startTurn(); }
}
function nextTxt() {
  var d = H.phase === "plan" ? 1 : H.game.turn, w = waitsFor();
  if (nextAt) return "Day " + d + " in " + Math.ceil(nextIn() / 1000);
  if (H.phase === "plan") return "Planning time is up";
  return w === "seats" ? "Waiting for " + stillWatching().length + " to finish watching" : "Day " + (d - 1) + " results";
}

function releaseInject() {
  if (H.game.over || SFFX.busy()) return;   /* a playback finishes first */
  var r = E.releaseInject(H.game); H.game = r.state; H.events = H.events.concat(r.events);
  if (H.turns.length) H.turns[H.turns.length - 1].events = H.events;   /* the after action review lists it too */
  E.SIDES.forEach(allyNow);
  /* an earthquake can take a Main Base, which ends the match */
  if (H.game.over) { H.snaps.push(SFPlan.snap(H.game)); H.phase = "over"; H.deadline = null; H.left = null; }
  ui.released(); SFFX.hold(); pushAll(); watch(r.events, !!H.game.over, true);
}
function endMatch() {
  var r = E.endNow(H.game); H.game = r.state; H.events = r.events;
  H.turns.push({turn: H.game.turn, orders: {}, events: r.events, ended: true});
  H.snaps.push(SFPlan.snap(H.game));
  H.phase = "over"; H.deadline = null; H.left = null;
  pushAll(); SFFX.gameOver(H.game, H.game.vp); PL.aarFocus(SFFX.calm() ? 0 : 3700);
}

/* ---------- the console ---------- */
function hostSide() { return H.view === "white" ? null : H.view; }
var ui = SFUI.make({
  els: {map: $("map"), panel: $("panel")},
  state: function () { return H.game; },
  view: function () { return hostSide() ? E.view(H.game, hostSide(), H.drafts[hostSide()], H.drafts[E.OTHER[hostSide()]]) : null; },
  side: hostSide,
  orders: function () { return hostSide() ? H.drafts[hostSide()] : null; },
  /* the White Cell sees both staffs' planned moves at once, no fog (Captain Russell, 20 Dec 2026) */
  allOrders: function () { return H.drafts; },
  can: function () { return false; },
  team: ["mainEffort", "meLock", "approve", "sat", "sat2", "mark", "posture", "reload", "buy", "buyA2", "buyA3", "buyMob", "buyJ", "learn"],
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
/* the White Cell sees each staff's COA and perk once they are locked in (Captain Russell, 20 Dec 2026) */
function coaLine(p, s, btn) {
  var c = SFPlan.pickedCoa(p), pk = E.perkInfo(SFPlan.activePerk(p));
  return c ? '<span class="coal">' + SFUI.img(SFPlan.SCH[c.sch].art, "", "") + "<span><small>COA locked in</small><b>" + esc(SFPlan.schName(c.sch)) + "</b><small>" + esc(SFPlan.optText(s, SFPlan.basesOf(p, s), c.sch, c.opt)) + " · " + (pk ? "Perk: " + esc(pk.name) : "No perk yet") + "</small></span>" + (btn || "") + "</span>"
    : '<span class="coal none"><small>' + (H.phase === "lobby" || H.phase === "plan" ? "COA not locked in yet" : "No COA or perk locked in") + "</small>" + (btn || "") + "</span>";
}
/* The White Cell layout (Captain Russell, 28 Dec 2026: each part clear at a glance, with a graphic on each). The lobby is
   four numbered cards: cadets join, fill the seats, pick the map, start planning. Planning is a clock bar over one card
   per staff. From day 1 the map has the tabs beside it. Every card and button wears one of these line icons. */
var WI = {
  person: '<circle cx="12" cy="8" r="4"/><path d="M4.500 20.500c.7-4.200 3.500-6.500 7.500-6.500s6.800 2.300 7.500 6.500"/>',
  phone: '<rect x="7" y="2.5" width="10" height="19" rx="2.2"/><path d="M10.5 18.5h3"/>', people: '<circle cx="9" cy="8" r="3.4"/><path d="M2.8 20c.6-3.6 3-5.6 6.2-5.6s5.600 2 6.200 5.600M15.500 4.900a3.400 3.400 0 010 6.300M17.500 14.700c2 .7 3.300 2.500 3.700 5.300"/>',
  map: '<path d="M9 4L3 6.500v13.500l6-2.500 6 2.500 6-2.500V4l-6 2.500zM9 4v13.500M15 6.500V20"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5.300l3.400 2"/>',
  play: '<path d="M7 4.500v15l12-7.500z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3.400"/>', plus: '<path d="M12 5v14M5 12h14"/>', skip: '<path d="M5 5v14l10-7zM19 5v14" fill="currentColor"/>',
  save: '<path d="M12 3v12M7 10.500l5 5 5-5M4 20h16"/>', load: '<path d="M3 19V6h6l2 2.500h10V19z"/>', screen: '<rect x="2.500" y="4" width="19" height="12.500" rx="2"/><path d="M8.500 20.500h7M12 16.500v4"/>',
  slides: '<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M12 16v2.500M8 21l4-2.500 4 2.500M10.300 7.300v5.400l4.500-2.700z"/>', grid: '<rect x="3.500" y="3.500" width="7" height="7" rx="1.500"/><rect x="13.500" y="3.500" width="7" height="7" rx="1.500"/><rect x="3.500" y="13.500" width="7" height="7" rx="1.500"/><rect x="13.500" y="13.500" width="7" height="7" rx="1.500"/>',
  big: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', copy: '<rect x="8.500" y="8.500" width="12" height="12" rx="2"/><path d="M15.500 5.500v-2h-12v12h2"/>', dice: '<path d="M4 12a8 8 0 0114-5.300L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.300L4 15M4 20v-5h5"/>',
  doc: '<path d="M6 2.500h8.500L19 7v14.500H6zM9.500 12h6M9.500 16h6"/>', bolt: '<path d="M13 2.500L5 13.500h6l-1 8 8-11.500h-6z"/>', flag: '<path d="M5 21.500V3.500M5 4.500h13l-3 4.200 3 4.300H5"/>', list: '<path d="M8.500 6h12M8.500 12h12M8.500 18h12M4 6h.1M4 12h.1M4 18h.1"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>'
};
function wi(k) { return '<svg class="wi" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + WI[k] + "</svg>"; }
function flagOf(sd) { return SFUI.img(E.SIDES.indexOf(sd) < 0 ? "" : "flag-" + sd + ".webp", "kflag", ""); }
function wHead(icon, title, more, n) { return '<header class="wch">' + (n ? '<i class="wcn">' + n + "</i>" : "") + wi(icon) + "<h3>" + title + "</h3>" + (more ? "<small>" + more + "</small>" : "") + "</header>"; }
function wBtn(act, icon, label, cls, attrs) { return '<button type="button" class="btn sm wb ' + (cls || "") + '" data-act="' + act + '"' + (attrs || "") + ">" + (icon ? wi(icon) : "") + "<span>" + label + "</span></button>"; }
function wLink(href, icon, label, tab) { return '<a class="btn sm wb" href="' + esc(href) + '"' + (tab ? ' target="_blank" rel="noopener"' : "") + ">" + (icon.charAt(0) === "<" ? icon : wi(icon)) + "<span>" + label + "</span></a>"; }
function wPick(label, act, opts, cur, attrs) {
  return '<div class="wpk"><span>' + label + '</span><div class="seg sm" role="group" aria-label="' + label.replace(/<[^>]*>/g, "") + '">' + opts.map(function (o) {
    return '<button type="button" data-act="' + act + '" data-v="' + o[0] + '" aria-pressed="' + (String(cur) === String(o[0])) + '"' + (attrs || "") + ">" + o[1] + "</button>"; }).join("") + "</div></div>";
}
/* each step of a staff's planning, under the seat that does it */
var STEP_TX = {first: ["A5", "First talent"], perk: ["JFACC", "Perk"], bases: ["A5", "Main Base"], coas: ["A5", "Three COAs"], intel: ["A5", "Enemy COAs"], pick: ["JFACC", "COA picked"]};
function stepTiles(p) {
  return '<div class="wsteps">' + SFPlan.progress(p).map(function (q) { var t = STEP_TX[q.k] || ["A5", q.label];
    return '<span class="' + (q.done ? "ok" : "") + '">' + SFUI.img(SFUI.seatArt(t[0]), "", "") + "<b>" + esc(t[1]) + "</b><i>" + (q.done ? "✓" : "") + "</i></span>"; }).join("") + "</div>";
}
function planBtn(s) { return wBtn("opord", "doc", "Show the plan", "", ' data-side="' + s + '"'); }
function planProg() {
  return '<div class="wcoas">' + E.SIDES.map(function (s) { return '<div class="' + s + '">' + flagOf(s) + coaLine(SFPlan.fix(H.plans[s]), s, planBtn(s)) + "</div>"; }).join("") + "</div>";
}
/* the building days are short on the clock (Captain Russell, 27 Dec 2026: a slower start shouldn't mean a longer match) */
var QUICK_DAYS = 3, QUICK_SECS = 120;
function daySecs() { return H.quick !== false && H.game.turn <= QUICK_DAYS ? Math.min(H.secs, QUICK_SECS) : H.secs; }
function secsSel() { return wPick("Minutes for orders each day", "secs", [[120, "2"], [180, "3"], [240, "4"], [300, "5"]], H.secs) + (H.game && H.game.turn <= QUICK_DAYS ? '<label class="chk"><input type="checkbox" data-act="quick"' + (H.quick !== false ? " checked" : "") + "> 2 minutes for days 1 to " + QUICK_DAYS + "</label>" : ""); }
function autoBox() { return '<label class="chk"><input type="checkbox" data-act="auto"' + (H.auto !== false ? " checked" : "") + "> Start each day automatically</label>"; }
function saveBtn() { return wBtn("savegame", "save", "Save game"); }
function pauseBtn() { return H.left != null ? wBtn("pause", "play", "Resume clock", "wbig") : wBtn("pause", "pause", "Pause clock"); }
var netBad = 0, netT = 0, netWhy = "";   /* since when the room server (on a watching screen, the laptop it watches) has been out of reach */
var NET_WAIT = WATCHING ? 8000 : 20000;
function netOut() { return !!netBad && Date.now() - netBad > NET_WAIT; }
function linked() { return !!(net && net.conns && Object.keys(net.conns).some(function (k) { return net.conns[k] && net.conns[k].open; })); }
function banners() {
  return (netOut() && WATCHING ? '<p class="banner">Lost the laptop that runs this match.' + (kept() && H.phase !== "over" ? " If it isn't coming back, carry on from here. Everyone stays in room <b>" + esc(H.code) + "</b> and comes back by themselves in a minute or two.</p>" + '<div class="row">' + wBtn("runhere", "play", "Run the match here", "go") + "</div>" : " This screen comes back by itself once that laptop does.</p>") : "") +
    (netOut() && !WATCHING ? '<p class="banner">' + (linked() ? "The room server dropped out, so nobody new can join right now. Everyone who's already in can keep playing." : netWhy === "taken" ? "Another laptop still has room <b>" + esc(H.code) + "</b> open. This one takes over by itself as soon as that one lets go, up to two minutes after it dies." :
      "This laptop can't reach the room server, so nobody can join. Try another network, like a phone hotspot. If that doesn't work, press Save game, open Test Game and load that file there to play on one screen.") + "</p>" : "") +
    (loadMsg ? '<p class="banner">' + esc(loadMsg) + "</p>" : "") +
    (saveFail ? '<p class="banner">This browser is out of storage, so a refresh would lose the match. Press Save game to keep it.</p>' : "") +
    (H.loaded && !WATCHING && H.phase === "lobby" ? '<p class="banner ok">Game loaded, with its map, seats and settings. Cadets join with room code <b>' + esc(H.code) + "</b>.</p>" : "") +
    (H.loaded && !WATCHING && H.phase !== "lobby" && H.phase !== "over" ? '<p class="banner ok">Game loaded. Everyone rejoins with room code <b>' + esc(H.code) + "</b> and gets their seat back." + (H.left != null ? " Resume the clock when they're in." : "") + "</p>" : "");
}
/* from day 1: the clock and what comes next, then both staffs' COAs */
function phaseCard() {
  var ph = H.phase, h = '<section class="card">' + wHead("clock", phaseTitle(), ph === "over" ? "" : ph === "orders" ? "Orders are open" : "") + banners();
  /* the clock holds while the day plays on this laptop (Captain Russell, 21 Dec 2026): the next day can't start until the
     playback ends (Skip on the caption bar ends it at once) */
  if (ph === "replay") {
    var busy = !WATCHING && SFFX.busy(), auto = H.auto !== false && !H.wait && !H.loaded;
    h += '<div class="row">' + (busy ? wBtn("", "", "Playing back day " + (H.game.turn - 1) + "...", "go", " disabled") : wBtn("start", "play", "Start day " + H.game.turn + (auto ? " now" : ""), "go") + (auto ? wBtn("hold", "pause", "Hold") : "") + saveBtn()) + "</div>" +
      (busy ? '<p class="note">Skip on the caption bar ends the playback now.</p>' : nobody() ? '<p class="note">Nobody is in the room, so the next day waits for you.</p>' : "") +
      '<div class="wset">' + secsSel() + autoBox() + "</div>";
  }
  /* the last day plays back like any other, so nothing here says the match is over before it shows (1 Jan 2027) */
  var last = ph === "over" && !SFFX.ended(true);
  if (last) h += '<div class="row">' + wBtn("", "", "Playing back day " + H.game.turn + "...", "go", " disabled") + '</div><p class="note">Skip on the caption bar ends the playback now.</p>';
  if (ph === "orders") h += '<div class="row">' + wBtn("resolve", "skip", "Resolve now", "go") + pauseBtn() + wBtn("more", "plus", "1 minute") + saveBtn() + "</div>";
  if (SFFX.ended(ph === "over")) h += '<p class="note">' + esc(E.resultOf(H.game)) + ". " + H.game.vp.usa + " to " + H.game.vp.china + ".</p>";
  h += "</section>" + balanceCard();
  if (ph === "orders" || ph === "replay" || last) h += '<section class="card">' + wHead("flag", "Courses of action") + planProg() + "</section>";
  return h;
}
/* ---------- the map (random maps, Captain Russell, 19 Dec 2026) ----------
   In the lobby the White Cell plays the Classic map or a random one: pick the layout and the number of islands or
   leave either to chance, and Reroll for a new map. The map is a seed, so every seat, the packet and a saved
   match file draw the same one. Changing it starts planning over, since the Main Bases and COAs are drawn on the map. */
var LAYOUT_OPTS = [["", "Random"], ["ew", "E / W"], ["ns", "N / S"], ["nesw", "NE / SW"], ["nwse", "NW / SE"]];
function mapPick() { return H.mapPick || (H.mapPick = {kind: H.game.map ? "random" : "classic", layout: "", n: ""}); }
/* a small picture of the map this match will use, with its islands, their bonuses and both flags */
function mapPreview() {
  var MW = E.mapW(), MH = E.mapH(), at = function (x, y) { return "left:" + (x / MW * 100).toFixed(1) + "%;top:" + (y / MH * 100).toFixed(1) + "%"; };
  return '<div class="wmap" role="img" aria-label="The map for this match">' + SFUI.terrainSvg().replace(/(id="|url\(#)(t[A-Z]\w+)/g, "$1$2-w") +
    E.SCENARIO.islands.map(function (i) { var x = 0, y = 0; i.cells.forEach(function (c) { var m = E.hexMid(c[0], c[1]); x += m[0]; y += m[1]; }); return '<span class="wisl" style="' + at(x / i.cells.length, y / i.cells.length) + '">' + SFUI.prizeIcon(i) + "</span>"; }).join("") +
    E.SIDES.map(function (sd) { var f = SFUI.flagSpot(sd); return '<span class="wfl" style="' + at(f[0], f[1]) + '">' + flagOf(sd) + "</span>"; }).join("") + "</div>";
}
function mapCard() {
  var mp = mapPick(), SCN = E.SCENARIO, g = H.game;
  E.useMap(g.map, g.perks, g.turns);
  var sel = function (label, act, opts, cur) { return '<label class="fld">' + label + '<select data-act="' + act + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(cur) === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>"; };
  return '<section class="card mapcard">' + wHead("map", "Pick the map", SCN.random ? esc(SCN.layoutName) : "", 3) +
    '<div class="wmr">' + mapPreview() + '<div class="wmc">' + wPick("Map", "map-kind", [["classic", "Classic"], ["random", "Random"]], mp.kind) +
      (mp.kind === "random" ? '<div class="wtwo">' + sel("Layout", "map-layout", LAYOUT_OPTS, mp.layout) + sel("Islands", "map-n", [["", "Random"], ["2", "2"], ["3", "3"], ["4", "4"]], mp.n) + "</div>" + wBtn("map-roll", "dice", "Another random map") : "") +
      SFUI.daysRow(g.turns) + "</div></div>" +
    /* the island bonuses are dealt at random each game (Captain Russell, 20 Dec 2026) */
    '<div class="mperks">' + SCN.islands.map(function (i) { return '<span class="mperk-row">' + SFUI.islandPic(i) + SFUI.prizeIcon(i) + "<span><b>" + esc(i.name) + "</b> " + SFUI.vpx(esc(E.islandPerk(i))) + "</span></span>"; }).join("") + "</div>" +
    '<div class="row">' + wBtn("map-deal", "dice", "New island bonuses") + wLink(packetUrl("usa"), flagOf("usa"), "Packet", 1) + wLink(packetUrl("china"), flagOf("china"), "Packet", 1) + "</div></section>";
}
function packetUrl(side) {
  var m = H.game.map, p = H.game.perks; return "../packet/?side=" + side + (m ? "&map=" + encodeURIComponent([m.seed, m.layout, m.n, m.flip ? 1 : 0].join(".")) : "") +
    (H.game.turns !== E.DAYS.def ? "&days=" + H.game.turns : "") +
    (p ? "&perks=" + encodeURIComponent(Object.keys(p).map(function (k) { return k + ":" + p[k]; }).join(",")) : "");
}
function setMap(keep) {
  if (H.phase !== "lobby") return;
  var mp = mapPick(), spec = keep ? H.game.map : mp.kind === "random" ? {seed: String(Math.floor(Math.random() * 1e9)), layout: mp.layout || undefined, n: mp.n ? +mp.n : undefined} : null;
  if (spec && !keep) spec = SFMap.resolveSpec(spec);
  H.game = E.newGame({seed: Math.floor(Math.random() * 1e9), map: spec, days: H.game.turns});
  H.plans = {usa: SFPlan.blank(), china: SFPlan.blank()}; H.snaps = [SFPlan.snap(H.game)];
  H.drafts = {usa: blank(), china: blank()}; H.requests = {usa: [], china: []};
  ui.sel = null; pushAll();
}
function benchUrl() { var u = new URL("../bench/", location.href); u.searchParams.set("room", H.code); if (/[?&]local=1/.test(location.search)) u.searchParams.set("local", "1"); return u.href; }
function joinUrl() {
  var u = new URL("../play/", location.href); u.search = "?room=" + H.code + (LOCAL ? "&local=1" : ""); return u.href;
}
var qrs = {};   /* drawn once per link, not on every redraw */
function qr(text) {
  if (qrs[text]) return qrs[text];
  try { var q = window.qrcode(0, "M"); q.addData(text); q.make(); return (qrs[text] = q.createDataURL(5, 2)); } catch (e) { return ""; }
}
function clockTxt(ms) { if (ms == null) return "--:--"; var s = Math.ceil(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }
function drawClock() {
  var el = $("clock"); if (!el) return;
  var ms = leftMs();
  el.textContent = !WATCHING && (H.phase === "replay" || H.phase === "plan" && ms <= 0) ? nextTxt() : H.phase === "orders" || H.phase === "plan" ? (H.phase === "plan" ? "Planning " : "") + clockTxt(ms) + (H.left != null ? " paused" : "") : H.phase === "lobby" ? "Lobby" : H.phase === "over" ? "" : "Day " + (H.game.turn - 1) + " results";
  el.hidden = !el.textContent;
  var big = document.querySelector("[data-wtime]"); if (big) big.textContent = el.textContent.replace("Planning ", "");
  if (window.SFSound) SFSound.clock(H.phase === "orders" && H.left == null ? ms : null);
  el.className = "clock" + ((H.phase === "orders" || H.phase === "plan") && ms != null && ms < 30000 && H.left == null ? (ms < 10000 ? " low crit" : " low") : "");
}
function seatCol(s, ro) {
  return E.SEATS.map(function (st) {
    var k = s + ":" + st.id, c = H.clients[H.seats[k]], nm = esc(st.name.split(" /")[0]);
    return '<div class="sbrow' + (c ? "" : " open") + '">' + SFUI.img(SFUI.seatArt(st.id), "sbi", "") + '<span class="sbn"><small>' + nm + "</small><b>" + (c ? (c.bot ? "Computer" : esc(c.name)) : H.hold && H.hold[k] ? "Waiting for " + esc(H.hold[k].name) : "Open") + "</b></span>" +
      (c && !c.bot && !ro && !WATCHING && quiet(H.seats[k]) > 75000 ? '<small class="sboff">Offline</small>' : "") +
      (c && c.bot ? SFUI.robot(26) : c && c.key && window.D250Profile ? D250Profile.face(c.key, 26) : c ? '<span class="sbp">' + wi("person") + "</span>" : "") +
      (c && !ro && !WATCHING ? '<button type="button" class="sbx" data-act="kick" data-seat="' + esc(k) + '" aria-label="Free the ' + NAME[s] + " " + nm + ' seat" title="Free this seat">' + wi("x") + "</button>" : "") + "</div>";
  }).join("");
}
function seatBoard(ro) {
  return '<div class="seatboard' + (ro ? " ro" : "") + '">' + E.SIDES.map(function (s) { return '<div class="sbcol ' + s + '"><p class="ph">' + flagOf(s) + "<b>" + NAME[s] + "</b></p>" + seatCol(s, ro) + "</div>"; }).join("") + "</div>";
}
function seatNote() {
  var devs = Object.keys(H.clients).filter(function (k) { return k !== TP && !H.clients[k].white; }).length, n = E.SIDES.length * SEAT_IDS.length, f = Object.keys(H.seats).filter(function (k) { return H.clients[H.seats[k]]; }).length;
  return f + " of " + n + " seats · " + devs + (devs === 1 ? " device" : " devices");
}
/* only the tags change here, so nothing the White Cell is using redraws */
var offSig = "";
if (!WATCHING) setInterval(function () {
  var sig = Object.keys(H.seats).filter(function (k) { return quiet(H.seats[k]) > 75000; }).join(); if (sig === offSig) return; offSig = sig;
  [].forEach.call(document.querySelectorAll(".seatboard:not(.ro)"), function (el) { el.outerHTML = seatBoard(); });
  [].forEach.call(document.querySelectorAll("[data-scol]"), function (el) { el.innerHTML = seatCol(el.dataset.scol); });
}, 5000);
function codeRow() { return '<div class="row">' + wBtn("bigcode", "big", "Full screen", "go") + wBtn("copy", "copy", "Copy join link") + "</div>"; }
function joinAt() { return esc(joinUrl().replace(/^https?:\/\//, "").replace(/\?.*$/, "")); }
function codeBox() {
  return '<div class="lbhead"><img class="qr" src="' + qr(joinUrl()) + '" alt="QR code for the join link" width="180" height="180"><div><small>Room code</small><b class="lbcode">' + esc(H.code) + "</b><p>" + joinAt() + "</p></div></div>";
}
function roomCard() { return '<section class="card room wroom">' + wHead("phone", "Join the room") + codeBox() + codeRow() + "</section>"; }
function watchUrl() { var u = new URL("./", location.href); u.search = "?watch=" + H.code + (LOCAL ? "&local=1" : ""); return u.href; }
/* The host's White Cell screens card: who is waiting to watch, who is watching, and the link to open another screen. */
function whiteCard(bare) {
  var ws = Object.keys(H.clients).filter(function (k) { return H.clients[k].white; });
  var h = wHead("screen", "More White Cell screens") + '<p class="note">Open the link on a second laptop, then let it in here. It watches the match, and it can take over if this laptop dies.</p>' +
    (ws.length ? '<div class="wclist">' + ws.map(function (k) { var c = H.clients[k];
      return '<div class="sbrow">' + (c.key && window.D250Profile ? D250Profile.face(c.key, 26) : "") + "<b>" + esc(c.name) + "</b>" +
        (c.ok ? '<small class="wcok">Watching</small><button type="button" class="lnk" data-act="wc-drop" data-cid="' + esc(k) + '">Remove</button>'
          : '<button type="button" class="btn sm go" data-act="wc-ok" data-cid="' + esc(k) + '">Let in</button><button type="button" class="lnk" data-act="wc-drop" data-cid="' + esc(k) + '">Turn away</button>') + "</div>"; }).join("") + "</div>" : "") +
    '<div class="row">' + wBtn("wc-copy", "copy", "Copy White Cell link") + "</div>";
  return bare ? '<div class="wsub">' + h + "</div>" : '<section class="card wroom">' + h + "</section>";
}
function phaseTitle() { var ph = H.phase; return ph === "over" && !SFFX.ended(true) ? "Day " + H.game.turn + " results" : ph === "lobby" ? "Lobby" : ph === "plan" ? "Mission planning" : ph === "over" ? "Game over" : "Day " + H.game.turn + " of " + H.game.turns; }
/* A White Cell screen's panel: what is happening, read only (the host laptop runs the clock and the match). */
/* The balance strip and Victory Points by day (deep dive, 21 Dec 2026: what a projector needs at a glance, like a
   caster's bar): each side's VP as a share of the total, islands held, aircraft flying and supply, then a line per side
   of the VP after each day. Drawing only. */
var balWas = "";
function balanceCard() {
  var g = H.game; if (!g || H.phase === "lobby" || H.phase === "plan") return "";
  /* the totals wait for the day's playback (Captain Russell, 24 Dec 2026: no spoilers) */
  if (SFFX.busy() && balWas) return balWas;
  var vp = g.vp || {usa: 0, china: 0}, tot = (vp.usa || 0) + (vp.china || 0), share = tot ? (vp.usa || 0) / tot : .5;
  var isl = function (s) { return Object.keys(g.islands || {}).filter(function (k) { return g.islands[k].holder === s; }).length; };
  var air = function (s) { return g.units.filter(function (u) { return u.alive && u.side === s && E.UNITS[u.type] && E.UNITS[u.type].kind === "air"; }).length; };
  var cell = function (s) { return '<div class="bal-s ' + s + '"><b>' + esc(NAME[s]) + " " + SFUI.vpi(s) + " " + (vp[s] || 0) + "</b><span>" + isl(s) + (isl(s) === 1 ? " island · " : " islands · ") + air(s) + " aircraft</span></div>"; };
  var h = '<section class="card balc"><div class="bal">' + cell("usa") + '<div class="bal-bar" title="Share of all Victory Points"><i class="usa" style="width:' + (share * 100).toFixed(1) + '%"></i><i class="china"></i></div>' + cell("china") + "</div>";
  var hist = (WATCHING ? H.vpHist : H.snaps.map(function (q) { return [q.t, q.vp]; })) || [];
  if (hist.length > 1) {   /* the first entry is the start, before day 1 */
    var pts = hist, max = Math.max(4, Math.max.apply(null, pts.map(function (p) { return Math.max(p[1].usa || 0, p[1].china || 0); })));
    var n = Math.max(pts.length - 1, 1), Wd = 300, Ht = 46;
    var line = function (s) { return pts.map(function (p, i) { return (i ? "L" : "M") + (i / n * Wd).toFixed(1) + " " + (Ht - (p[1][s] || 0) / max * Ht).toFixed(1); }).join(" "); };
    h += '<svg class="vpg" viewBox="-4 -6 ' + (Wd + 8) + " " + (Ht + 22) + '" role="img" aria-label="Victory Points after each day">' +
      '<path class="ax" d="M0 ' + Ht + "H" + Wd + '"/>' + E.SIDES.map(function (s) { return '<path class="ln ' + s + '" d="' + line(s) + '"/>'; }).join("") +
      pts.map(function (p, i) { return (i === 1 && n > 6) || (i && n > 10 && (n - i) % 2) ? "" : '<text x="' + (i / n * Wd).toFixed(1) + '" y="' + (Ht + 14) + '"' + (i === 0 ? ' class="s"' : i === n ? ' class="e"' : "") + ">" + (i ? "D" + i : "Start") + "</text>"; }).join("") + "</svg>";
  }
  return (balWas = h + "</section>");
}
function watchPanel() {
  var ph = H.phase, h = balanceCard() + '<section class="card">' + wHead("clock", phaseTitle()) + banners() + '<p class="note">This screen watches both staffs and keeps a copy of the match, so it can take over if the laptop that runs it dies.</p>' + (ph !== "lobby" ? planProg() : "") + (kept() ? '<div class="row">' + saveBtn() + "</div>" : "") + "</section>";
  if (!SFFX.ended(!!H.game.over) && ph !== "lobby" && ph !== "plan") h += '<section class="card">' + wHead("bolt", "Injects", (H.game.deck || []).length + " cards left") + "</section>";
  if (ph !== "lobby" && ph !== "plan") h += '<section class="card wroom">' + wHead("people", "Seats") + seatBoard(true) + "</section>";
  return h;
}
/* One screen, no page scroll (Captain Russell, 23 Dec 2026): before day 1 the cards sit in two columns beside the room
   board; from day 1 the panel beside the map has three tabs, Match (the clock, the COAs, injects and whatever is picked
   on the map), Room (seats, screens, saving) and Log. The cards of the Room tab carry .wroom; style.css shows one tab. */
var wtab = "match";
function drawTabs() {
  var prep = H.phase === "lobby" || H.phase === "plan", el = $("wctabs"), side = $("side");
  el.hidden = prep; side.dataset.tab = prep ? "" : wtab;
  el.innerHTML = [["match", "Match", "clock"], ["room", "Room", "people"], ["log", "Log", "list"]].map(function (q) {
    return '<button type="button" role="tab" data-wt="' + q[0] + '" aria-selected="' + (wtab === q[0]) + '" aria-pressed="' + (wtab === q[0]) + '">' + wi(q[2]) + q[1] + "</button>"; }).join("");
}
$("wctabs").addEventListener("click", function (e) { var b = e.target.closest("[data-wt]"); if (!b) return; wtab = b.dataset.wt; drawTabs(); $("side").scrollTop = 0; });
/* a click on the map or the scores is explained on the Match tab */
[$("map"), $("score"), $("supply")].forEach(function (el) { el.addEventListener("click", function () { if (wtab !== "match") { wtab = "match"; drawTabs(); } }); });
$("lobby").addEventListener("click", function (e) { var b = e.target.closest("button[data-act]"); if (b && !b.disabled) onPanel(b.dataset.act, b); });
$("lobby").addEventListener("change", function (e) { var b = e.target.closest("input[data-act],select[data-act]"); if (b) onPanel(b.dataset.act, b); });
/* how each side's computer seats play, and filling the open ones */
function botSide(sd) {
  return wPick(SFUI.robot(20) + "Level", "tp-level", [["easy", "Easy"], ["normal", "Normal"]], (H.tpLevel && H.tpLevel[sd]) || "normal", ' data-side="' + sd + '"') +
    '<label class="wpk"><span>Style</span><select data-act="tp-style" data-side="' + sd + '" aria-label="' + NAME[sd] + ' computer style">' + [["balanced", "Balanced"], ["aggressive", "Aggressive"], ["defensive", "Defensive"]].map(function (o) { return '<option value="' + o[0] + '"' + (((H.tpStyle && H.tpStyle[sd]) || "balanced") === o[0] ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select></label>";
}
function botRow() {
  return '<div class="row">' + wBtn("tp-on", "", SFUI.robot(20) + "Fill open seats with computers") + (Object.keys(H.seats).some(isTP) ? wBtn("tp-off", "x", "Remove computers") : "") + '<a class="lnk" href="' + esc(benchUrl()) + '" target="_blank" rel="noopener">Play every seat yourself</a></div>';
}
function botBox() { return '<div class="wbots">' + E.SIDES.map(function (sd) { return "<div>" + botSide(sd) + "</div>"; }).join("") + "</div>" + botRow(); }
function seatsCard() { return '<section class="card wroom">' + wHead("people", "Seats", seatNote()) + seatBoard() + botBox() + "</section>"; }
function endBtn() { return '<button type="button" class="lnk" data-act="end">End the match now</button>'; }
function panelHtml() {
  var ph = H.phase, over = SFFX.ended(!!H.game.over);
  if (ph === "lobby" || ph === "plan") return "";   /* these fill #lobby instead */
  if (WATCHING) return watchPanel();
  var h = phaseCard();
  if (!over) h += '<section class="card injc">' + wHead("bolt", "Injects", (H.game.deck || []).length + " cards left") + wBtn("inject", "play", "Release the next one now", "", SFFX.busy() ? " disabled" : "") + "</section>";
  return h + (over ? "" : roomCard()) + seatsCard() + whiteCard() + '<section class="card wroom">' + wHead("save", "This match") + '<div class="row">' + saveBtn() + wBtn("loadgame", "load", "Load a saved game") + (H.game.over ? "" : endBtn()) + "</div></section>";
}
/* Before day 1 the White Cell screen is the lobby, then the planning board. */
function lobbyBoard() { return H.phase === "plan" ? planBoard() : WATCHING ? watchLobby() : lobbyHtml(); }
function lobbyHtml() {
  return banners() + '<div class="wlob"><section class="card">' + wHead("phone", "Cadets join", "", 1) + codeBox() + codeRow() + whiteCard(true) + "</section>" +
    '<section class="card">' + wHead("people", "Fill the seats", seatNote(), 2) + seatBoard() + botBox() + "</section>" + mapCard() +
    '<section class="card wgo">' + wHead("play", "Start", "", 4) + wPick("Minutes to plan", "plansecs", [[600, "10"], [900, "15"], [1200, "20"], [1500, "25"], [1800, "30"]], H.planSecs) +
      '<button type="button" class="btn go wstart" data-act="plan">' + wi("play") + "<span>Start planning</span></button>" +
      '<div class="wtools">' + wLink("../brief/", "slides", "Intro brief", 1) + wLink("../run-sheet/", "doc", "Run sheet", 1) + (DESK ? "" : wLink("../desk/" + (LOCAL ? "?local=1" : ""), "grid", "Run several matches")) + saveBtn() + wBtn("loadgame", "load", "Load a saved game") + "</div></section></div>";
}
function watchLobby() {
  return banners() + '<div class="wlob two"><section class="card">' + wHead("phone", "Join the room") + codeBox() + '<p class="lbph">Waiting for the White Cell to start planning</p></section><section class="card">' + wHead("people", "Seats", seatNote()) + seatBoard(true) + "</section></div>";
}
function planBoard() {
  var bar = WATCHING ? "" : '<div class="row">' + pauseBtn() + wBtn("more5", "plus", "5 minutes") + saveBtn() + '</div><div class="wset">' + secsSel() + autoBox() + '</div><button type="button" class="btn go wstart" data-act="start">' + wi("play") + "<span>Start day 1</span></button>";
  return banners() + '<section class="card wclk">' + wHead("clock", "Mission planning") + '<b class="wtime" data-wtime></b>' + bar + '</section><div class="wlob' + (WATCHING ? " two" : "") + '">' +
    E.SIDES.map(function (s) { var p = SFPlan.fix(H.plans[s]), q = SFPlan.progress(p);
      return '<section class="card wside ' + s + '"><header class="wch">' + flagOf(s) + "<h3>" + NAME[s] + "</h3><small>" + q.filter(function (x) { return x.done; }).length + " of " + q.length + " steps done</small></header>" + stepTiles(p) + coaLine(p, s, planBtn(s)) +
        '<div class="sbcol wide ' + s + '"' + (WATCHING ? "" : ' data-scol="' + s + '"') + ">" + seatCol(s, WATCHING) + "</div>" + (WATCHING ? "" : '<div class="wbots">' + botSide(s) + "</div>") + "</section>"; }).join("") +
    (WATCHING ? "" : '<section class="card">' + wHead("phone", "Join the room", seatNote()) + codeBox() + codeRow() + botRow() + whiteCard(true) + '<div class="row">' + endBtn() + "</div></section>") + "</div>";
}
/* Full screen room code (20 Dec 2026): the code, the QR code and the join link, big, for the projector. Esc or a click closes it. */
function bigCode() {
  var url = joinUrl(), el = document.createElement("div");
  el.className = "bigcode"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Room code"); el.tabIndex = -1;
  el.innerHTML = '<div class="bcin"><small>Join Storm Front</small><b>' + esc(H.code) + '</b><img src="' + qr(url) + '" alt="QR code for the join link"><p>' + esc(url.replace(/^https?:\/\//, "").replace(/&local=1/, "")) + "</p><small>Press Esc or click to close</small></div>";
  var close = function () { el.remove(); document.removeEventListener("keydown", key); };
  var key = function (e) { if (e.key === "Escape") close(); };
  el.addEventListener("click", close); document.addEventListener("keydown", key);
  document.body.appendChild(el); el.focus();
}
var resetArmed = 0, endArmed = 0;
/* a button's words, leaving its icon */
function say(t, x) { (t.querySelector("span") || t).textContent = x; }
/* copies a link, and only says so once it is copied; a browser that blocks the clipboard gets the older way */
function copyLink(t, url) {
  var old = function () {
    var a = document.createElement("textarea"), ok = false; a.value = url; a.readOnly = true; a.style.cssText = "position:fixed;top:0;left:0;opacity:0"; document.body.appendChild(a); a.select();
    try { ok = document.execCommand("copy"); } catch (e) {}
    a.remove(); say(t, ok ? "Copied" : "The browser blocked the copy");
  };
  try { navigator.clipboard.writeText(url).then(function () { say(t, "Copied"); }, old); } catch (e) { old(); }
}
function onPanel(act, t) {
  /* a White Cell screen may open the plans and the room code, nothing that changes the match */
  if (act === "runhere") return WATCHING ? runHere() : undefined;
  if (WATCHING && !(act === "opord" || act === "bigcode" || act === "savegame" || (act && act.indexOf("p-") === 0))) return;
  if (act === "wc-ok" || act === "wc-drop") { var wc = H.clients[t.dataset.cid]; if (!wc || !wc.white) return;
    if (act === "wc-ok") wc.ok = true; else { delete H.clients[t.dataset.cid]; if (net) net.send(t.dataset.cid, {t: "wstate", ok: false, code: H.code, gone: true}); }
    return pushAll(); }
  if (act === "wc-copy") return copyLink(t, watchUrl());
  if (act === "inject") return releaseInject();
  if (act === "savegame") return saveGame();
  if (act === "loadgame") {
    if (H.phase !== "lobby" && now() - loadArmed > 4000) { loadArmed = now(); say(t, "Press again: it replaces this match"); setTimeout(function () { if (t.isConnected) say(t, "Load a saved game"); }, 4000); return; }
    loadArmed = 0; return $("loadFile").click();
  }
  if (act === "end") {
    if (now() - endArmed > 3000) { endArmed = now(); say(t, "Press again to end and score the match"); setTimeout(function () { if (t.isConnected) say(t, "End the match now"); }, 3000); return; }
    endArmed = 0; return endMatch();
  }
  if (act === "start") {
    /* a staff with people at the JFACC or A5/A9 seat and no COA or perk locked in plays without it: ask once more (21 Dec 2026) */
    var noCoa = H.game.turn === 1 && H.phase === "plan" ? noPlan() : [];
    if (noCoa.length && now() - (onPanel.startArmed || 0) > 4000) { onPanel.startArmed = now(); setTimeout(function () { if (t.isConnected) say(t, "Start day 1"); }, 4000); say(t, "No COA and perk locked in for " + noCoa.map(function (sd) { return NAME[sd]; }).join(" and ") + ". Press again to start anyway"); return; }
    if (H.phase === "replay" && SFFX.busy()) return;
    onPanel.startArmed = 0; return startTurn();
  }
  if (act === "plan") { H.phase = "plan"; H.left = null; H.loaded = false; H.deadline = now() + H.planSecs * 1000;
    /* the A5/A9 leads planning and the JFACC picks the perk and the COA: either seat, when nobody holds it, goes to a
       Computer so planning can't stall (Captain Russell, 21 Dec 2026; the JFACC too since 2 Jan 2027). A person can
       still take it. */
    E.SIDES.forEach(function (s) { ["JFACC", "A5"].forEach(function (x) { var k = s + ":" + x; if (!H.clients[H.seats[k]]) { H.clients[TP] = H.clients[TP] || {name: "Computer", key: "", seen: now(), bot: true}; H.seats[k] = TP; } }); });
    tpPick(); return pushAll(); }
  if (act === "bigcode") return bigCode();
  if (act === "plansecs") { H.planSecs = +t.dataset.v; return pushAll(); }
  if (act === "more5") { if (H.left != null) H.left += 300000; else H.deadline += 300000; return pushAll(); }
  if (act === "opord") return PL.showDoc(SFPlan.briefDoc(H.plans[t.dataset.side], t.dataset.side));
  if (act && act.indexOf("p-") === 0) return PL.act(act, t);
  if (act === "resolve") return resolveTurn();
  if (act === "pause") { H.loaded = false; if (H.left != null) { H.deadline = now() + H.left; H.left = null; } else { H.left = leftMs(); } return pushAll(); }
  if (act === "more") { if (H.left != null) H.left += 60000; else H.deadline += 60000; return pushAll(); }
  if (act === "map-deal") return setMap(true);
  if (act === "map-kind") { if (mapPick().kind === t.dataset.v) return; mapPick().kind = t.dataset.v; return setMap(); }
  if (act === "map-layout") { mapPick().layout = t.value; return setMap(); }
  if (act === "map-n") { mapPick().n = t.value; return setMap(); }
  if (act === "map-roll") return setMap();
  if (act === "days") { if (H.phase === "lobby" && E.setDays(H.game, t.value)) pushAll(); return; }
  if (act === "secs") { H.secs = +t.dataset.v; return pushAll(); }
  if (act === "auto") { H.auto = t.checked; H.wait = false; nextAt = 0; return pushAll(); }
  if (act === "hold") { H.wait = true; nextAt = 0; return pushAll(); }
  if (act === "quick") { H.quick = t.checked; save(); return; }
  if (act === "tp-on") return fillTestPlayers(true);
  if (act === "tp-off") return fillTestPlayers(false);
  if (act === "tp-level") { H.tpLevel = H.tpLevel || {}; H.tpLevel[t.dataset.side] = t.dataset.v; return pushAll(); }
  if (act === "tp-style") { H.tpStyle = H.tpStyle || {}; H.tpStyle[t.dataset.side] = t.value; save(); return; }
  if (act === "kick") { delete H.seats[t.dataset.seat]; return pushAll(); }
  if (act === "copy") return copyLink(t, joinUrl());
}
function drawTop() {
  var g = H.game;
  $("turnTxt").textContent = g.over && !SFFX.ended(true) ? "Day " + g.turn + " results" : g.over ? "Game over: " + (g.winner === "draw" ? "a draw" : NAME[g.winner] + " wins") : "Day " + g.turn + " of " + g.turns;
  $("roomTxt").textContent = "Room " + H.code + (WATCHING ? " · Watching" : "");
  [].forEach.call(document.querySelectorAll("#viewSeg button"), function (b) { b.setAttribute("aria-pressed", String(b.dataset.v === H.view)); });
  /* one row per side: Victory Points, supply and research points (Captain Russell, 23 Dec 2026) */
  var pend = {}, rp = {}, inc = {};
  E.SIDES.forEach(function (s) { var o = H.drafts[s]; pend[s] = E.approvedSpend(g, s, o); rp[s] = {have: E.researchOf(g, s), xp: E.xpOf(g, s)}; inc[s] = E.projected(g, s, o); });
  SFFX.score($("score"), g.vp, null); SFFX.supply($("supply"), g.supply, E.SIDES, pend, rp, g.over ? null : inc);
  drawClock();
}
function drawLog() {
  $("logTitle").textContent = H.events.length ? "Day " + H.events[0].turn + " results" : "Last day";
  $("showMoves").checked = H.showMoves;
  $("replayBtn").hidden = SFFX.calm() || !H.events.some(function (e) { return e.at; });
  $("log").innerHTML = SFUI.logHtml(H.events, H.showMoves, "Nothing has happened yet. Each seat will see only what its own side saw.");
  SFUI.logUpTo();
}
function render() {
  SFUI.inGame(H.phase !== "lobby" && !SFFX.ended(H.phase === "over"));
  SFUI.tint(H.phase !== "lobby" && H.phase !== "plan" && hostSide());
  var prep = H.phase === "lobby" || H.phase === "plan";
  $("mapcol").hidden = prep; $("lobby").hidden = !prep; $("viewSeg").hidden = prep;
  document.querySelector(".sfhost").classList.toggle("prep", prep); drawTabs(); fitHost();
  $("side").hidden = prep; $("stages").hidden = !prep;
  $("stages").innerHTML = [["phone", "Lobby", "lobby"], ["map", "Planning", "plan"], ["play", "Days 1 to " + H.game.turns, ""], ["flag", "Debrief", ""]].map(function (q) { return '<li' + (q[2] === H.phase ? ' aria-current="step"' : "") + ">" + wi(q[0]) + q[1] + "</li>"; }).join("");
  if (prep) { var L = $("lobby"), lb = lobbyBoard(); if (L.dataset.sig !== lb) {
    /* a redraw keeps the button or box in use */
    var a = L.contains(document.activeElement) ? document.activeElement.dataset : null, q = a && a.act ? '[data-act="' + a.act + '"]' + (a.v != null ? '[data-v="' + a.v + '"]' : "") + (a.side ? '[data-side="' + a.side + '"]' : "") : "";
    L.innerHTML = lb; L.dataset.sig = lb; drawClock(); if (q && L.querySelector(q)) L.querySelector(q).focus({preventScroll: true}); } }
  ui.redraw(); drawLog(); if (H.phase === "over" || !$("aar").hidden) PL.drawAar();
}

/* The map takes the height the window has under the toolbar, and the panel beside it is exactly as tall, scrolling inside
   itself only when a card needs it (Captain Russell, 23 Dec 2026: no page to scroll). Under 1000 px it all stacks. */
function fitHost() {
  var lay = document.querySelector(".sfhost .layout"), wide = window.matchMedia("(min-width:1000px)").matches;
  if (!wide || $("mapcol").hidden || lay.hidden) { lay.style.removeProperty("--lh"); lay.style.removeProperty("--c"); return; }
  var top = lay.getBoundingClientRect().top + (window.scrollY || 0), lh = Math.max(480, Math.floor(innerHeight - top - 10)), sc = $("map").parentNode;
  var pad = (parseFloat(getComputedStyle(sc).paddingLeft) || 0) * 2 + 4, side = Math.max(330, Math.min(420, lay.clientWidth * .25));
  lay.style.setProperty("--lh", lh + "px");
  lay.style.setProperty("--c", Math.max(22, Math.floor(Math.min((lh - pad) / E.mapH(), (lay.clientWidth - side - 12 - pad) / E.mapW()) * 10) / 10) + "px");
}
window.addEventListener("resize", fitHost);
if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(fitHost); }).observe(document.querySelector(".sfhost .toolbar"));

$("viewSeg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; if (b.dataset.v !== H.view) SFFX.stop(); H.view = b.dataset.v; ui.sel = null; save(); render(); });
$("showMoves").addEventListener("change", function () { H.showMoves = this.checked; save(); drawLog(); });
function hlFrom(li) { ui.highlight(li.dataset.at.split(",").map(Number)); }
$("log").addEventListener("click", function (e) { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); });
$("log").addEventListener("keydown", function (e) { if (e.key === "Enter") { var li = e.target.closest("li[data-at]"); if (li) hlFrom(li); } });
$("resetBtn").addEventListener("click", function () {
  var b = this;
  if (now() - resetArmed > 3000) { resetArmed = now(); b.textContent = "Press again: new match and room"; setTimeout(function () { b.textContent = "Reset Everything"; }, 3000); return; }
  resetArmed = 0; b.textContent = "Reset Everything";
  var old = H, mp = old.mapPick && old.mapPick.kind === "random" ? old.mapPick : null;
  var next = upgrade(fresh(old.secs, mp ? SFMap.resolveSpec({seed: String(Math.floor(Math.random() * 1e9)), layout: mp.layout || undefined, n: mp.n ? +mp.n : undefined}) : null, old.game.turns));
  next.auto = old.auto; next.quick = old.quick; next.planSecs = old.planSecs;
  if (mp) next.mapPick = {kind: "random", layout: mp.layout, n: mp.n};
  if (!moveRoom(next)) { H = next; saveFail = true; render(); }
});
$("loadFile").addEventListener("change", function () {
  var f = this.files[0]; this.value = ""; if (!f) return;
  var r = new FileReader(); r.onload = function () { loadGame(String(r.result)); }; r.readAsText(f);
});
$("legend").innerHTML = SFUI.legendHtml();

/* What desk/ reads and does for this match, called straight from the page around it (same site) */
window.SFHost = {
  shown: function () { if (stale && !frozen) { stale = false; render(); } },
  info: function () {
    var seated = E.SIDES.length * SEAT_IDS.length, filled = Object.keys(H.seats).filter(function (k) { return H.clients[H.seats[k]]; }).length, busy = SFFX.busy(),
      off = Object.keys(H.seats).filter(function (k) { return quiet(H.seats[k]) > 75000; }).length, ph = H.phase, note = "";
    if (frozen) note = "Open in another tab";
    else if (saveFail) note = "Out of storage: save the game";
    else if (H.loaded && ph !== "lobby" && ph !== "over") note = "Loaded, waiting for you";
    else if (H.wait && ph === "replay") note = "On hold";
    else if (ph === "plan" && leftMs() <= 0 && noPlan().length) note = "No COA and perk: " + noPlan().map(function (sd) { return NAME[sd]; }).join(", ");
    else if (ph === "replay" && !busy && nobody()) note = "Nobody is in the room";
    else if (off) note = off + (off === 1 ? " seat offline" : " seats offline");
    else if (filled < seated && ph !== "over") note = (seated - filled) + (seated - filled === 1 ? " open seat" : " open seats");
    var white = Object.keys(H.clients).filter(function (k) { return H.clients[k].white && !H.clients[k].ok; }).length;
    if (white) note = "A White Cell screen is asking to watch";
    return {code: H.code, url: joinUrl(), phase: ph, title: phaseTitle(), clock: $("clock").textContent, paused: H.left != null || (ph === "replay" && !!H.wait), low: / low/.test($("clock").className), filled: filled, seats: seated, note: note,
      vp: busy ? null : H.game.vp, ready: ph === "plan" && !noPlan().length};
  },
  act: function (a) {
    if (frozen) return;
    if (a === "plan" && H.phase === "lobby") onPanel("plan");
    if (a === "start" && H.phase === "plan" && !noPlan().length) startTurn();
    if (a === "pause" || a === "resume") {
      if ((H.phase === "plan" || H.phase === "orders") && (H.left == null) === (a === "pause")) onPanel("pause");
      if (H.phase === "replay" && !!H.wait !== (a === "pause")) { H.wait = a === "pause"; if (a === "resume") H.loaded = false; nextAt = 0; pushAll(); }
    }
  },
  setup: function () { return {secs: H.secs, planSecs: H.planSecs, quick: H.quick, auto: H.auto, map: H.game.map, perks: H.game.perks, days: H.game.turns, mapPick: H.mapPick}; },
  /* the same map, island bonuses, length and clocks as another match; only in the lobby */
  copy: function (q) {
    if (frozen || H.phase !== "lobby") return false;
    q = JSON.parse(JSON.stringify(q));
    ["secs", "planSecs", "quick", "auto", "mapPick"].forEach(function (k) { H[k] = q[k]; });
    H.game = E.newGame({seed: Math.floor(Math.random() * 1e9), map: q.map, perks: q.perks, days: q.days});
    H.plans = {usa: SFPlan.blank(), china: SFPlan.blank()}; H.snaps = [SFPlan.snap(H.game)]; H.drafts = {usa: blank(), china: blank()}; H.requests = {usa: [], china: []};
    ui.sel = null; pushAll(); return true;
  },
  /* the desk closes this match for good: nothing here saves it again */
  close: function () { save = function () {}; frozen = true; try { localStorage.removeItem(KEY); } catch (e) {} }
};

var net = null;
/* ---------- a White Cell screen (?watch=CODE) ---------- */
var WCID = "d250-storm-front-wcid", wLast = "";
function wGate(html) {
  var g = $("wgate");
  ["viewSeg", "turnTxt", "clock", "score"].forEach(function (id) { if ($(id)) $(id).style.visibility = html ? "hidden" : ""; });
  if (html) $("roomTxt").textContent = (H.code ? "Room " + H.code + " · " : "") + "White Cell screen";
  if (!html) { if (g) g.hidden = true; document.querySelector(".sfhost .layout").hidden = false; return; }
  if (!g) { g = document.createElement("section"); g.id = "wgate"; g.className = "wgate"; document.querySelector(".sfhost .toolbar").after(g); }
  g.hidden = false; g.innerHTML = '<div class="card">' + html + "</div>"; document.querySelector(".sfhost .layout").hidden = true;
}
function wCodeForm(msg) {
  wGate("<h2>Watch as the White Cell</h2>" + (msg ? '<p class="banner">' + esc(msg) + "</p>" : "") +
    '<form id="wForm"><label class="fld">Room code<input class="textin code" id="wCode" maxlength="4" autocomplete="off" autocapitalize="characters" required></label>' +
    '<p class="note">The room code is on the host laptop. That laptop lets this screen in, then this screen shows both staffs, the clock and every day\'s playback.</p>' +
    '<div class="row"><button type="submit" class="btn go">Ask to watch</button></div></form>');
  $("wForm").addEventListener("submit", function (e) { e.preventDefault(); var c = $("wCode").value.toUpperCase().replace(/[^A-Z]/g, ""); if (c.length !== 4) return;
    var u = new URL(location.href); u.searchParams.set("watch", c); location.href = u.href; });
}
function wMsg(m) {
  if (m && m.t === "moved") return movedTo(m.code);
  if (m && m.t === "wday") { KEEP.d[m.i] = m.d; KEEP.n = m.n; return; }
  if (!m || m.t !== "wstate") return;
  if (!m.ok) { wLast = ""; return wGate(m.gone ? '<h2>This screen was removed</h2><p class="note">The host laptop took this White Cell screen out of room ' + esc(H.code) + '.</p><div class="row"><button type="button" class="btn go" id="wAgain">Ask again</button></div>'
      : '<h2>Waiting to be let in</h2><p class="note">Room ' + esc(H.code) + ': the host laptop shows this screen under <b>More White Cell screens</b>. Once it presses Let in, the match shows here.</p>'),
    $("wAgain") && ($("wAgain").onclick = wHello); }
  var sig = JSON.stringify(Object.assign({}, m, {left: null}));
  var first = !wLast, same = sig === wLast; wLast = sig; KEEP.left = m.left;
  if (m.paused) { H.left = m.left; H.deadline = null; } else { H.left = null; H.deadline = m.left != null ? now() + m.left : null; }
  if (same) return drawClock();
  wGate(null);
  var prevPhase = H.phase, prevTurn = H.game.turn, prevN = H.events.length;
  H.code = m.code; H.phase = m.phase; H.secs = m.secs; H.planSecs = m.planSecs; H.game = m.game; H.drafts = m.drafts; H.events = m.events || [];
  H.plans = m.plans; H.seats = m.seats || {}; H.clients = m.people || {}; if (m.mapPick) H.mapPick = m.mapPick;
  KEEP.set = m.keep || {};
  if (m.snaps) H.snaps = m.snaps; if (m.turns) H.turns = m.turns; H.vpHist = m.vpHist || null;
  /* the same effects the host laptop plays: the day's playback once it resolves, the day banner, the end */
  var resolved = !first && prevPhase === "orders" && (H.phase === "replay" || H.phase === "over");
  var more = !first && !resolved && (H.phase === "orders" || H.phase === "over") && H.events.length > prevN ? H.events.slice(prevN).filter(function (e) { return e.turn === H.game.turn; }) : [];
  if (more.length) ui.released();
  if (resolved || more.length) SFFX.hold();
  ui.sel = null; render();
  if (first) { if (H.phase === "over") PL.aarFocus(250); return; }
  if (resolved) return watch(H.events, true);
  if (more.length) return watch(more, H.phase === "over", true);
  if (H.phase === "over" && prevPhase !== "over") { SFFX.gameOver(H.game, H.game.vp); return PL.aarFocus(SFFX.calm() ? 0 : 3700); }
  if (H.phase === "orders" && (prevPhase !== "orders" || prevTurn !== H.game.turn)) return SFFX.banner("Day " + H.game.turn + " of " + H.game.turns, "Orders are open", "gold");
  if (H.phase === "plan" && prevPhase !== "plan") SFFX.banner("Mission planning", "Both staffs are planning", "gold");
}
/* the host opened another match: this screen follows it to the new room */
function movedTo(code) {
  var u = new URL(location.href); u.searchParams.set("watch", String(code).replace(/[^A-Z]/g, "").slice(0, 4));
  wGate("<h2>The host opened another match</h2><p class=\"note\">Joining room " + esc(u.searchParams.get("watch")) + ".</p>");
  setTimeout(function () { location.replace(u.href); }, 2500);
}
function wHello() {
  var prof = window.D250Profile && D250Profile.get(), nm = prof ? (D250Profile.pName && D250Profile.pName(prof.key)) || prof.name : "";
  if (net) net.send({t: "hello", role: "white", name: nm || "White Cell screen " + wcid.slice(-3).toUpperCase(), key: prof ? prof.key : ""});
}
var wcid = sessionStorage.getItem(WCID);
if (WATCHING && !wcid) { wcid = "w" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); sessionStorage.setItem(WCID, wcid); }
function status(s) { var el = $("netTxt"); el.textContent = {connecting: WATCHING ? "Connecting" : "Opening the room", live: "Room open", watch: "Connected", error: "Connection trouble, retrying", reconnecting: "Reconnecting", taken: "Reconnecting"}[s] || s; el.className = "net " + (s === "watch" ? "live" : s);
  /* the room server can't be reached (2 Jan 2027): after 20 seconds the console says what still works and what to do about it.
     A watching screen does the same 8 seconds after it has lost the laptop it watches (that takes it up to 35 to notice). */
  if (WATCHING && !KEEP.n) return;
  var was = netOut(), why = netWhy, ok = s === "live" || s === "watch"; clearTimeout(netT);
  netBad = ok ? 0 : netBad || Date.now(); if (s !== "connecting") netWhy = ok ? "" : s;
  if (netBad && !netOut()) netT = setTimeout(function () { if (!frozen) render(); }, NET_WAIT + 100 - (Date.now() - netBad));
  if (was !== netOut() || netOut() && why !== netWhy) render();
}
if (WATCHING) {
  $("resetBtn").hidden = true;
  if (WATCH.length !== 4) wCodeForm();
  else { wGate('<h2>Joining room ' + esc(WATCH) + '</h2><p class="note">Connecting to the host laptop.</p>');
    net = window.SFNet.join(WATCH, wcid, {onMsg: wMsg, onOpen: wHello, onStatus: function (s) { status(s === "live" ? "watch" : s); if (s === "live") wHello(); }}); }
} else {
  render();
  /* one tab runs the match (28 Dec 2026): a second console tab in the same browser would share its save and its room */
  var LOCK = "storm-front-host" + SLOT, SEIZE = "d250-storm-front-seize" + SLOT;
  var openRoom = function () {
    frozen = false;
    net = window.SFNet.host(H.code, {onMsg: onMsg, onStatus: status, onOpen: pushEach});
    setTimeout(pushEach, 300);
  };
  var elsewhere = function () {
    frozen = true; save = function () {}; SFFX.stop(); document.documentElement.classList.add("elsewhere");
    wGate('<h2>This match is open in another tab</h2><p class="note">One tab runs the match. Close this one, or run it here instead.</p><div class="row"><button type="button" class="btn go" id="runHere">Run it here</button></div>');
    $("runHere").onclick = function () { sessionStorage.setItem(SEIZE, "1"); location.reload(); };
  };
  var claimed = false, claim = function (steal, last) {
    navigator.locks.request(LOCK, steal ? {steal: true} : {ifAvailable: true}, function (lock) {
      if (!lock) { if (last) elsewhere(); return; }
      claimed = true; openRoom(); return new Promise(function () {});
    }).catch(function () { if (claimed) { frozen = true; location.reload(); } });   /* another tab took it over */
  };
  frozen = true;
  if (!navigator.locks) openRoom();
  else if (sessionStorage.getItem(SEIZE)) { sessionStorage.removeItem(SEIZE); claim(true); }
  else { claim(false); setTimeout(function () { if (!claimed) claim(false, true); }, 1200); }   /* a refresh may still be letting go of it */
}
})();
