// Storm Front rules engine tests: node tools/storm-front-test.mjs
// Checks the rules in storm-front/COMBAT.md, then plays 300 random games to the end.
import { createRequire } from "module";
import vm from "vm";
import fs from "fs";
const require = createRequire(import.meta.url);
require("../storm-front/data.js");
const E = require("../storm-front/engine.js");
// Most of these tests were written before the tech tree (16 Dec 2026). They play the "classic" opening: the old
// 16-unit force, 10 supply, and every production building already standing at each Main Base. The tech tree's own
// tests (section 20) switch back to the real opening with real().
const SC = globalThis.SF_DATA.SCENARIO, REAL = { start: SC.start, supply: SC.startSupply, stock: SC.salvoStock };
const CLASSIC = {
  usa: [["f22","usa-main"],["f22","usa-main"],["f35","usa-main"],["f35","usa-main"],["b2","usa-main"],["kc46","usa-main"],["kc46","usa-main"],["c17","usa-main"],["e3","usa-main"],
        ["rq4","usa-north"],["rq4","usa-south"],["patriot","usa-main"],["patriot","usa-north"],["patriot","usa-south"],["kh11",null]],
  china: [["j20","cn-main"],["j20","cn-main"],["j35","cn-main"],["j35","cn-main"],["h6k","cn-main"],["yy20","cn-main"],["yy20","cn-main"],["y20","cn-main"],["kj500","cn-main"],
        ["wz7","cn-north"],["wz7","cn-south"],["hq9","cn-main"],["hq9","cn-north"],["hq9","cn-south"],["yaogan",null]]
};
const PROD = ["sqops", "isr", "amh", "ces", "wsa"];
// The two forward bases a side started with before 22 Dec 2026; the classic tests still use them as Outposts.
const FORWARD = [["usa-north","usa","USA Outpost 1",13,2],["usa-south","usa","USA Outpost 2",14,10],["cn-north","china","China Outpost 1",2,2],["cn-south","china","China Outpost 2",4,8]]
  .map(([id,side,name,x,y]) => ({ id, side, kind: "forward", name, x, y }));
const rawNew = E.newGame;
E.newGame = opts => {
  SC.start = CLASSIC; SC.startSupply = { usa: 10, china: 10 }; SC.salvoStock = { "cn-main": 1 };
  const bases = SC.bases; SC.bases = bases.concat(FORWARD);
  const g = rawNew(Object.assign({ perks: "map" }, opts));   /* the map's own bonuses unless a test deals them */
  SC.start = REAL.start; SC.startSupply = REAL.supply; SC.salvoStock = REAL.stock; SC.bases = bases;
  g.outposts = { usa: 2, china: 2 }; g.research = { usa: 5, china: 5 };
  for (const side of ["usa", "china"]) {
    const m = Object.values(g.bases).find(b => b.side === side && b.kind === "main");
    for (const k of PROD) g.buildings.push({ id: "b" + (g.nextId++), side, kind: k, place: m.id, x: m.x, y: m.y, alive: true, built: 0 });
  }
  return g;
};
const real = opts => rawNew(opts);
// Every use of supply needs the JFACC's approval (APPROVE = 0). Tests that don't name approvals get all of theirs;
// tests that pass approve: {...} check the approval rules themselves.
const rawValidate = E.validate, rawResolve = E.resolve;
function okAll(g, side, o) { if (!o || o.approve) return o; o = { ...o, approve: {} }; E.spendsOf(g, side, o).forEach(x => { o.approve[x.key] = true; }); return o; }
E.validate = (g, side, o) => rawValidate(g, side, okAll(g, side, o));
E.resolve = (g, O) => rawResolve(g, { usa: okAll(g, "usa", O && O.usa), china: okAll(g, "china", O && O.china) });

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log("FAIL:", msg); } }
const byLabel = (g, side, label) => g.units.find(u => u.side === side && u.label === label);
function place(g, side, label, x, y) { const u = byLabel(g, side, label); u.x = x; u.y = y; u.parked = false; return u; }
// pack one of the side's garrisons (a bought unit since 21 Dec 2026) aboard an airlifter, making one if none waits
function pack(g, c) {
  let q = g.units.find(u => u.side === c.side && u.type === "garrison" && u.alive && !u.aboard && !E.islandAt(u.x, u.y));
  if (!q) q = E.addUnit(g, c.side, "garrison", [c.x, c.y]);
  q.x = c.x; q.y = c.y; q.aboard = c.id; c.cargo = (Array.isArray(c.cargo) ? c.cargo : []).concat([q.id]); return q;
}

// 0. The hex grid (Captain Russell, 13 Dec 2026: no cheap diagonals)
{
  for (const [x, y] of [[5, 4], [6, 5], [0, 0], [15, 11]]) {
    const nb = E.hexNeighbors(x, y);
    ok(nb.length === 6 && nb.every(([a, b]) => E.dist(x, y, a, b) === 1), "hex: 6 neighbours, each 1 step, from " + x + "," + y);
  }
  let sym = true, tri = true;
  for (let i = 0; i < 400; i++) {
    const a = [i % 16, (i * 7) % 12], b = [(i * 5) % 16, (i * 3) % 12], c = [(i * 11) % 16, (i * 13) % 12];
    if (E.dist(a[0], a[1], b[0], b[1]) !== E.dist(b[0], b[1], a[0], a[1])) sym = false;
    if (E.dist(a[0], a[1], c[0], c[1]) > E.dist(a[0], a[1], b[0], b[1]) + E.dist(b[0], b[1], c[0], c[1])) tri = false;
  }
  { const m = require("../storm-front/mapgen.js").generate({ seed: "size" }); ok(m.h === SC.h && Math.max(...m.coast.usa.concat(m.coast.china).map(c => c[1])) === SC.h - 1, "random maps use the whole board, the same size as Classic"); }
  ok(sym && tri, "hex distance is symmetric and obeys the triangle rule");
  let ring = 0; for (let y = 0; y < 12; y++) for (let x = 0; x < 16; x++) if (E.dist(7, 6, x, y) <= 2) ring++;
  ok(ring === 19, "hex: 19 cells within 2 steps of the centre, got " + ring);
  ok(E.dist(4, 4, 8, 4) === 4 && E.dist(4, 4, 6, 8) === 4 && E.dist(4, 4, 8, 8) === 6, "hex: a diagonal costs more than a straight line");
}

// 1. A new game
{
  const g = E.newGame({ seed: 1 });
  ok(g.units.filter(u => u.side === "usa").length === 15 && g.units.filter(u => u.side === "china").length === 15, "15 units a side");
  ok(E.view(g, "usa").enemies.length === 0 && E.view(g, "china").enemies.length === 0, "nobody sees the other side at the start");
  const r = E.resolve(g, {});
  ok(r.state.supply.usa === 22 && r.state.supply.china === 22, "10 to start plus income 12 each on turn 1, got " + JSON.stringify(r.state.supply));
  ok(r.state.turn === 2, "turn advances");
}

// 2. Same seed and orders give the same turn
{
  const a = E.newGame({ seed: "same" }), b = E.newGame({ seed: "same" });
  [a, b].forEach(g => { place(g, "usa", "F-22 1", 8, 4); place(g, "china", "J-20 1", 8, 4); });
  const ra = E.resolve(a, {}), rb = E.resolve(b, {});
  ok(JSON.stringify(ra.state) === JSON.stringify(rb.state), "deterministic resolve");
}

// 3. Stealth: the F-22 is seen only in the same cell, or by early warning close in
{
  const g = E.newGame({ seed: 3 });
  place(g, "usa", "F-22 1", 8, 4);
  place(g, "china", "J-20 1", 7, 4);
  ok(!E.visibility(g, "china", null).units[byLabel(g, "usa", "F-22 1").id], "J-20 next to an F-22 does not see it");
  ok(E.visibility(g, "usa", null).units[byLabel(g, "china", "J-20 1").id], "F-22 next to a J-20 sees it");
  place(g, "china", "KJ-500 1", 6, 4);
  ok(E.visibility(g, "china", null).units[byLabel(g, "usa", "F-22 1").id], "KJ-500 2 cells away sees the F-22");
  const e = E.newGame({ seed: 3 });
  place(e, "usa", "F-22 1", 8, 4); place(e, "china", "KJ-500 1", 5, 4);
  ok(E.visibility(e, "china", null).units[byLabel(e, "usa", "F-22 1").id], "KJ-500 3 cells away sees the F-22");
  place(e, "china", "KJ-500 1", 4, 4);
  ok(!E.visibility(e, "china", null).units[byLabel(e, "usa", "F-22 1").id], "KJ-500 4 cells away does not see the F-22");
  place(e, "usa", "F-35A 1", 9, 4); place(e, "china", "J-35A 1", 7, 4);
  ok(E.visibility(e, "usa", null).units[byLabel(e, "china", "J-35A 1").id], "F-35A spots a stealth jet 2 cells away");
  ok(!E.visibility(e, "china", null).units[byLabel(e, "usa", "F-35A 1").id], "J-35A does not spot an F-35A 2 cells away");
}

// 4. Air combat: the F-22 sees and shoots; the J-20 can't see it and can't shoot back
{
  let firstShots = 0, j20Shots = 0;
  for (let s = 0; s < 50; s++) {
    const g = E.newGame({ seed: "aa" + s });
    place(g, "usa", "F-22 1", 8, 4); place(g, "china", "J-20 1", 7, 4);
    const r = E.resolve(g, {});
    firstShots += r.events.filter(e => e.k === "shot" && e.side === "usa").length;
    j20Shots += r.events.filter(e => e.k === "shot" && e.side === "china").length;
  }
  ok(firstShots === 50 && j20Shots === 0, "unseen F-22 shoots first every time (" + firstShots + ", " + j20Shots + ")");
  const g = E.newGame({ seed: 4 });
  const f = place(g, "usa", "F-22 1", 8, 4), j = place(g, "china", "J-20 1", 7, 4);
  ok(E.odds(g, f, j, "aa", {}).pct === 70, "F-22 vs J-20 is 70%");
  ok(E.odds(g, j, f, "aa", {}).pct === 40, "J-20 vs F-22 is 40%");
  ok(E.odds(g, f, j, "aa", { mainEffort: "air" }).pct === E.odds(g, f, j, "aa", {}).pct, "main efforts add no dice bonus (abilities since 19 Dec 2026)");
  ok(E.validate(g, "usa", {units: {}, mainEffort: "B2"}).errors.length === 1 && !E.validate(g, "usa", {units: {}, mainEffort: "isr"}).errors.length, "main effort is a focus area, not a sector");
}

// 5. Long-range shot: the J-20 fires from 2 cells at a plain target
{
  const g = E.newGame({ seed: 5 });
  place(g, "china", "J-20 1", 6, 4); place(g, "usa", "RQ-4 1", 8, 4);
  const r = E.resolve(g, {});
  ok(r.events.some(e => e.k === "shot" && e.side === "china"), "J-20 shoots a drone 2 cells away");
}

// 6. Fuel: an aircraft out of reach with no tanker is lost; a tanker saves it
{
  const g = E.newGame({ seed: 6 });
  place(g, "usa", "F-35A 1", 8, 5);           // 5 or more from every US base, reach 4
  let r = E.resolve(g, {});
  ok(!byLabel(r.state, "usa", "F-35A 1").alive, "F-35A out of reach is lost");
  const h = E.newGame({ seed: 6 });
  place(h, "usa", "F-35A 1", 8, 5); place(h, "usa", "KC-46 1", 9, 5);
  r = E.resolve(h, {});
  ok(byLabel(r.state, "usa", "F-35A 1").alive && r.events.some(e => e.k === "refuel"), "tanker refuels it");
}

// 7. Moves: legal cells only; a cratered runway grounds parked aircraft
{
  const g = E.newGame({ seed: 7 });
  const f = byLabel(g, "usa", "F-22 1");
  ok(E.validate(g, "usa", { units: { [f.id]: { to: [9, 5] } } }).errors.length === 1, "5 cells is too far for an F-22");
  ok(E.validate(g, "usa", { units: { [f.id]: { to: [10, 5] } } }).errors.length === 0, "4 cells is fine");
  g.bases["usa-main"].runway = "cratered";
  ok(E.moveCells(g, f).length === 1, "grounded on a cratered runway");
  g.bases["usa-main"].runway = "open"; g.bases["usa-main"].posture = "dispersed";
  ok(E.moveAllowance(g, f) === 3, "dispersed base launches at move - 1");
  const sam = byLabel(g, "usa", "Patriot 1");
  ok(E.moveCells(g, sam).every(c => E.friendlyLand(g, "usa", c[0], c[1]) || (c[0] === sam.x && c[1] === sam.y)), "SAMs stay on friendly land");
}

// 7b. Main effort abilities (Captain Russell, 19 Dec 2026)
{
  const g0 = E.newGame({ seed: "burn" }); const f0 = byLabel(g0, "usa", "F-22 1");
  ok(E.moveAllowance(g0, f0, { mainEffort: "burn" }) === E.moveAllowance(g0, f0, {}) + 1, "afterburners: every aircraft moves 1 farther");
  const sam0 = byLabel(g0, "usa", "Patriot 1");
  ok(E.moveAllowance(g0, sam0, { mainEffort: "burn" }) === E.moveAllowance(g0, sam0, {}), "afterburners: ground units move as before");
  const far = place(g0, "usa", "F-22 1", 7, 5), fc = E.fuelCheck(g0, far, [7, 5]), fb = E.fuelCheck(g0, far, [7, 5], { mainEffort: "burn" });
  ok(fb.reach === fc.reach + 1, "afterburners: fuel range is 1 longer");
  const r0 = E.resolve(E.newGame({ seed: "rs" }), { usa: { units: {}, mainEffort: "research" }, china: { units: {} } }).state;
  ok(r0.research.usa === r0.research.china + 2, "research: +2 research points at the end of the day (" + r0.research.usa + ", " + r0.research.china + ")");
  const gi = E.newGame({ seed: "inc" });
  ok(E.researchFor(gi, "usa").total === 2 && E.incomeFor(gi, "usa").total === 12, "income comes from the bases: Main Base 8 supply + 2 RP, each Outpost 2 supply and no RP");
  gi.bases["usa-north"].runway = "cratered";
  ok(E.researchFor(gi, "usa").total === 2 && E.incomeFor(gi, "usa").total === 10, "a cratered Outpost earns nothing");
  // Force protection is out (Captain Russell, 25 Dec 2026): five main efforts, and nothing hides from the photo
  ok(E.FOCUS.length === 5 && !E.focusOf("protect") && !E.validate(E.newGame(1), "usa", { units: {}, mainEffort: "protect" }).orders.mainEffort, "Force protection is no longer a main effort");
  const h = E.resolve(E.newGame({ seed: "camo" }), { china: { units: {} } }).state, q2 = byLabel(h, "china", "HQ-9 1");
  E.satShot(h, "usa", [q2.x, q2.y]);
  ok(h.known.usa[q2.id] && h.known.usa[q2.id].turn === h.turn, "the photo shows the SAM");
}

// 8. ROE: no strikes on enemy bases until an inject allows them
{
  const g = E.newGame({ seed: 8 });
  const b = place(g, "usa", "B-2 1", 5, 4);
  const v = E.validate(g, "usa", { units: { [b.id]: { salvo: { x: 2, y: 2 } } } });
  ok(v.errors.length === 0 && v.orders.units[b.id].salvo, "a home base can be struck from day 1");
}

// 9. Garrisons, holding an island, income and points
{
  const g = E.newGame({ seed: 9 });
  const c = place(g, "usa", "C-17 1", 8, 5); pack(g, c);
  g.supply.usa = 4;
  const r = E.resolve(g, { usa: { units: { [c.id]: { to: [8, 7], drop: true } } } });
  const s = r.state;
  ok(s.units.some(u => u.type === "garrison" && u.side === "usa"), "garrison landed");
  ok(s.islands.center.holder !== "usa" && s.vp.usa === 0, "a garrison holds the island from the day after it lands");
  { const q = E.resolve(s, {}).state;
    ok(q.islands.center.holder === "usa", "USA holds the center island the next day");
    ok(q.vp.usa === E.SCORE.island, "+" + E.SCORE.island + " VP a day for holding, got " + q.vp.usa);
    ok(q.supply.usa === s.supply.usa + 12 + 1 + 2, "income adds the island and the port, got " + (q.supply.usa - s.supply.usa)); }
  // an enemy fighter next to the island stops the hold
  const j = s.units.find(u => u.label === "J-20 1"); j.x = 6; j.y = 5; j.parked = false;
  const r2 = E.resolve(s, {});
  ok(r2.state.islands.center.holder === null, "enemy fighter within 1 cell contests the island");
}

// 9b. Both sides land on one island in the same turn: both get ashore, nobody holds it
{
  const g = E.newGame({ seed: 91 });
  const c = place(g, "usa", "C-17 1", 8, 5), y = place(g, "china", "Y-20 1", 5, 5); pack(g, c); pack(g, y);
  g.supply.usa = 4; g.supply.china = 4;
  const r = E.resolve(g, { usa: { units: { [c.id]: { to: [8, 7], drop: true } } }, china: { units: { [y.id]: { to: [7, 7], drop: true } } } });
  ok(r.state.units.filter(u => u.type === "garrison").length === 2 && r.state.islands.center.holder === null, "same-turn landings are contested");
}

// 10. Cruise missiles: interception and the stealthy JASSM-ER
{
  const g = E.newGame({ seed: 10 });
  const b = place(g, "usa", "B-2 1", 10, 5), q = byLabel(g, "china", "HQ-9 1");
  ok(E.odds(g, q, b, "intercept", { salvoStealth: true }).pct === 40, "HQ-9 vs JASSM-ER is 40%");
  const h = byLabel(g, "china", "H-6K 1"), p = byLabel(g, "usa", "Patriot 1");
  ok(E.odds(g, p, h, "intercept", { salvoStealth: false }).pct === 70, "Patriot vs CJ-20 is 70%");
  // a salvo at an island garrison
  g.units.push({ id: "gx", type: "garrison", side: "china", label: "Garrison 1", hp: 5, x: 8, y: 5, parked: false, alive: true });
  place(g, "usa", "RQ-4 1", 9, 5);
  const r = E.resolve(g, { usa: { units: { [b.id]: { salvo: { x: 8, y: 5, n: 2 } } } } });
  ok(r.events.filter(e => e.k === "launch").length === 2 && byLabel(r.state, "usa", "B-2 1").salvos === 0, "two salvos fired");
}

// 11. Satellite: only on its own turns, reveals a 4 x 4 area
{
  const g = E.newGame({ seed: 11 });
  ok(E.validate(g, "usa", { sat: [0, 4] }).errors.length === 0, "USA satellite overhead on turn 1");
  ok(E.validate(g, "china", { sat: [12, 4] }).errors.length === 0, "China satellite overhead every day too");
  ok(E.satBox(g, "usa", [8, 6]).join() === "8,6,1,hex" && E.zoneCells(E.satBox(g, "usa", [8, 6])).length === 7, "the photo is the clicked cell and the ring around it: 7 cells");
  ok(E.zoneCells(E.satBox(g, "usa", [0, 5])).length === 6, "at the map edge the cells off the map drop out");
  g.upgrades.usa.done.constellation = true;
  ok(E.zoneCells(E.satBox(g, "usa", [8, 6])).length === 19, "with the constellation: two rings, 19 cells");
  delete g.upgrades.usa.done.constellation;
  const r = E.resolve(g, { usa: { sat: [1, 5] } });
  ok(Object.keys(r.state.known.usa).length > 0, "the photo shows parked Chinese units");
  // immediate intel (Captain Russell, 13 Dec 2026): the photo shows the enemy now, before orders resolve
  const h = E.newGame({ seed: 12 }), cn = h.units.find(u => u.side === "china" && u.parked && u.x != null);
  ok(!E.view(h, "usa").enemies.some(e => e.id === cn.id), "hidden before the photo");
  ok(E.satShot(h, "usa", [cn.x, cn.y]) && E.view(h, "usa").enemies.some(e => e.id === cn.id && e.x === cn.x), "the photo shows it at once, where it is now");
  ok(E.satShot(h, "usa", [5, 5]) === null && !E.validate(h, "usa", { sat: [5, 5] }).orders.sat, "one photo a day, and it can't be moved");
  const v2 = E.view(E.resolve(h, { china: { units: { [cn.id]: { to: [cn.x + (cn.x > 8 ? -1 : 1), cn.y] } } } }).state, "usa");
  ok(!v2.enemies.some(e => e.id === cn.id) && !v2.sat, "the next day it is fog again (the photo never shows where it moved)");
}


// Week 2: seats, what each side hears, and a seat's stand-in state
{
  const g = E.newGame({ seed: 7 });
  ok(E.SEATS.map(s => s.id).join() === "JFACC,DIRMOBFOR,A3,A2,A4/A7,A5" && E.SEATS[3].name.indexOf("A2/A6") === 0, "six seats, same titles on both sides, the A2 is the A2/A6 (24 Dec 2026)");
  ok(g.units.filter(u => u.side === "usa" && E.seatOrders("A5", u)).length === 0 && E.seatTeam("A5").join() === "dp,adv,approve,buyA5" && E.seatTeam("JFACC").join() === "mainEffort,meLock,approve,buyJ", "the A5/A9 picks the decisive points and advantages; the JFACC sets the main effort (24 Dec 2026)");
  const own = (seat) => g.units.filter(u => u.side === "usa" && E.seatOrders(seat, u)).map(u => u.type);
  ok(own("JFACC").length === 0, "the JFACC orders no units itself");
  ok(own("A3").includes("f22") && own("A3").includes("b2") && !own("A3").includes("rq4"), "A3 orders fighters and bombers, not drones");
  ok(own("A2").includes("rq4") && own("A2").includes("e3"), "A2 orders the drones and the E-3G");
  ok(own("DIRMOBFOR").includes("kc46") && own("DIRMOBFOR").includes("c17"), "DIRMOBFOR orders tankers and airlift");
  ok(own("A4/A7").includes("patriot"), "A4/A7 orders the SAMs");
  ok(E.seatTeam("A2").includes("sat") && E.seatTeam("A2").includes("sat2") && !E.SEATS.some(s => s.team.includes("cyber")), "the A2/A6 aims the satellite and nobody has a cyber task");
  ok(!E.seatTeam("A4/A7").includes("posture") && E.seatTeam("A4/A7").includes("buy") && E.seatTeam("A2").join() === "mark,link,sat,sat2,buyA2", "team orders split by seat");
  // every unit with a move belongs to exactly one seat
  ok(g.units.filter(u => E.UNITS[u.type].move && E.UNITS[u.type].kind !== "space" && u.type !== "garrison")
    .every(u => E.SEATS.filter(s => E.seatOrders(s.id, u)).length === 1), "each movable unit has one seat");

  // a seat's stand-in state checks moves the same way the host does
  const v = E.view(g, "usa"), st = E.stateFromView(v);
  const f = byLabel(g, "usa", "F-22 1"), fv = st.units.find(u => u.id === f.id);
  ok(JSON.stringify(E.moveCells(st, fv)) === JSON.stringify(E.moveCells(g, f)), "same move cells on a seat's screen as on the host");
  const to = E.moveCells(g, f)[0], o = { units: { [f.id]: { to } } };
  ok(E.validate(st, "usa", o).errors.length === 0 && E.validate(g, "usa", o).errors.length === 0, "an order valid on the seat is valid on the host");
  ok(!st.units.some(u => u.side === "china"), "the stand-in state holds no unseen enemy units");

  // events: each side hears its own actions and what is done to it, not the other side's quiet moves
  const g2 = E.newGame({ seed: 9 });
  const cf = place(g2, "china", "J-20 1", 3, 3);
  const r = E.resolve(g2, { china: { units: { [cf.id]: { to: [4, 3] } } } });
  const usaHeard = E.eventsFor(r.state, r.events, "usa"), cnHeard = E.eventsFor(r.state, r.events, "china");
  ok(!usaHeard.some(e => e.side === "china" && e.k === "move"), "USA doesn't hear a Chinese move it can't see");
  ok(cnHeard.some(e => e.side === "china"), "China hears its own events");
  ok(usaHeard.every(e => r.events.some(x => x.k === e.k && x.turn === e.turn && String(x.at) === String(e.at))), "eventsFor only filters (and hides enemy unit numbers)");
}


// Week 3: economy, side differences and injects
{
  const blankTurn = (g, o) => E.resolve(g, o || {}).state;
  const pin = (g) => { g.lastInject = 99; return g; };      // no injects in these rule checks
  // prices: China's units 1 less (2 at least), the USA's upgrades 2 less
  ok(E.unitCost("china", "j20") === 5 && E.unitCost("usa", "f22") === 7 && E.unitCost("china", "garrison") === 2, "China's units cost 1 less");
  ok(Object.values(E.UPGRADES).every(u => u.cost === 2 || u.cost === 4), "every upgrade costs 2 or 4 research points");
  {
    const q = pin(E.newGame({ seed: 30 }));
    ok(q.research.usa === 5 && q.research.china === 5, "each side starts with 5 research points (19 Dec 2026)");
    const rr = E.resolve(q, { usa: { buyA3: [{ id: "a", item: "upg:lraam" }] }, china: { buyA3: [{ id: "c", item: "upg:lraam" }] } }), ra = rr.state;
    ok(ra.research.usa === 5 - E.UPGRADES.lraam.cost + E.researchFor(q, "usa").total && ra.research.china === ra.research.usa && ra.supply.usa === q.supply.usa + E.incomeFor(q, "usa").total, "an upgrade costs research points, not supply; research comes from the bases");
    ok(rr.events.some(e => e.k === "upgrade" && e.side === "usa" && /ready today/.test(e.text)) && rr.events.some(e => e.k === "upgrade" && e.side === "china" && !/today/.test(e.text)) && ra.upgrades.china.done.lraam, "the USA's upgrade works the day it is bought, China's from the next day");
    ok(/research points/.test(E.validate(q, "usa", { buyA3: [{ id: "a", item: "upg:lraam" }, { id: "b", item: "upg:pods" }, { id: "c", item: "upg:mags" }], buyA2: [{ id: "d", item: "upg:sensor" }] }).errors.join(" ")), "can't spend research points you don't have");
    ok(E.spendsOf(q, "usa", { buyA3: [{ id: "a", item: "upg:lraam" }] }).some(x => x.res && x.cost === E.UPGRADES.lraam.cost), "the JFACC approves upgrades too");
  }
  ok(E.catalog(E.newGame({ seed: 1 }), "usa").some(c => c.item === "unit:cca") && !E.catalog(E.newGame({ seed: 1 }), "usa").some(c => c.item === "unit:df26"), "only the USA buys CCAs");
  ok(!E.catalog(E.newGame({ seed: 1 }), "china").some(c => c.item === "bld:hangar"), "no underground hangar (23 Dec 2026)");

  // buying a unit: paid now, arrives at the base at the end of the turn
  let g = pin(E.newGame({ seed: 30 })); g.supply.usa = 20;
  g.buildings.push({ id: "bisr2", side: "usa", kind: "isr", place: "usa-north", x: 13, y: 2, alive: true, built: 0 });
  let r = E.resolve(g, { usa: { buyA2: [{ id: "a", item: "unit:rq4", at: "usa-north" }] } });
  const drone = r.state.units.find(u => u.side === "usa" && u.label === "RQ-4 3");
  ok(drone && drone.x === 13 && drone.y === 2 && drone.parked, "a bought drone waits at the base it was sent to");
  ok(r.state.supply.usa === 20 - 3 + 12, "paid 3 and earned 12, got " + r.state.supply.usa);
  // over 6 supply needs the JFACC
  g = pin(E.newGame({ seed: 30 })); g.supply.usa = 20;
  let v = E.validate(g, "usa", { buyA3: [{ id: "b", item: "unit:f22", at: "usa-main" }], approve: {} });
  ok(v.orders.buy.length === 0 && /approval/.test(v.errors[0]), "an F-22 (7) needs the JFACC's approval");
  // every use of supply needs the JFACC (Captain Russell, 13 Dec 2026): garrisons, repairs too; a decoy is a unit since 23 Dec 2026
  const dbuy = { id: "k", item: "unit:decoy", at: "usa-main" };
  ok(/ISR Operations Center/.test(rawValidate(E.newGame({ seed: 30, }), "china", { buyA2: [{ ...dbuy, at: "cn-main" }], approve: { k: true } }).errors[0] || "") === !E.hasB(E.newGame({ seed: 30 }), "china", "isr"), "a decoy needs an ISR Operations Center");
  v = rawValidate(g, "usa", { buyA2: [dbuy], approve: {} });
  ok(v.orders.buy.length === 0 && /approval/.test(v.errors[0] || ""), "a decoy needs the JFACC's approval");
  v = rawValidate(g, "usa", { buyA2: [dbuy], approve: { k: true } });
  ok(v.orders.buy.length === 1 && v.spend === 2 && !v.errors.length, "approved, the decoy goes on order for 2");
  {
    const dv = rawValidate(g, "usa", { buyA2: [dbuy], buyA3: [{ id: "d1", item: "unit:f22", at: "usa-main" }], approve: { k: false, d1: false } });
    ok(!dv.orders.buy.length && !dv.errors.length, "denied by the JFACC: the decoy and the buy are dropped with no error");
    ok(!E.spendsOf(g, "usa", { buyA3: [{ id: "d1", item: "unit:f22", at: "usa-main" }], approve: { d1: false } }).length, "a denied buy leaves the approval list");
  }
  v = E.validate(g, "usa", { buyA3: [{ id: "b", item: "unit:f22", at: "usa-main" }], approve: { b: true } });
  ok(v.orders.buy.length === 1 && v.errors.length === 0, "approved, it goes through");
  g.supply.usa = 12;
  v = E.validate(g, "usa", { buyA3: [{ id: "b", item: "unit:f22", at: "usa-main" }, { id: "c", item: "unit:b2", at: "usa-main" }], approve: { b: true, c: true } });
  ok(v.orders.buy.length === 1 && /not enough supply/.test(v.errors[0]), "can't spend more than you have");
  // upgrades: ready the next day; a seat may buy several the same day (Captain Russell, 13 Dec 2026)
  g = pin(E.newGame({ seed: 31 })); g.supply.china = 40; g.research.china = 10;
  ok(E.validate(g, "china", { buy: [{ id: "u1", item: "upg:agile" }, { id: "u2", item: "upg:rrr" }], approve: { u1: true, u2: true } }).orders.buy.length === 2, "a seat can buy two upgrades in one day");
  ok(E.validate(g, "china", { buy: [{ id: "u1", item: "upg:agile" }, { id: "u2", item: "upg:agile" }], approve: { u1: true, u2: true } }).errors.some(e => /already on its way/.test(e)), "the same upgrade only once");
  ok(E.validate(g, "china", { buy: [{ id: "u1", item: "upg:agile" }], buyA2: [{ id: "u3", item: "upg:constellation" }], approve: { u1: true, u3: true } }).errors.length === 0, "another seat can start its own upgrade at the same time");
  ok(E.validate(g, "china", { buy: [{ id: "u1", item: "upg:agile" }], buyA2: [{ id: "u3", item: "upg:constellation" }], approve: { u1: true } }).errors.some(e => /approval/.test(e)), "every buy needs the JFACC's approval");
  r = E.resolve(g, { china: { buy: [{ id: "u", item: "upg:agile", at: null }], approve: { u: true } } });
  ok(E.has(r.state, "china", "agile") && E.doingOf(r.state.upgrades.china).length === 0 && r.state.turn === 2, "an upgrade is ready the day after purchase");
  // each directorate buys its own upgrades (Captain Russell, 13 Dec 2026); the A4/A7 keeps units and buildings
  // every seat may ask for any item; approvers by kind (Captain Russell, 19 Dec 2026)
  ok(E.validate(g, "china", { buy: [{ id: "x1", item: "upg:lraam" }], approve: { x1: true } }).orders.buy.length === 1, "any seat may ask for another directorate's research");
  ok(E.validate(g, "china", { buyJ: [{ id: "x3", item: "upg:lraam" }], approve: { x3: true } }).orders.buy.length === 1, "the JFACC may ask too");
  ok(E.approverOf("bld:sqops") === "A4/A7" && E.approverOf("upg:lraam") === "A5" && E.approverOf("unit:j20") === "JFACC" && E.approverOf("item:resupply") === "JFACC", "buildings A4/A7, research A5/A9, units and the rest JFACC");
  ok(E.spendsOf(g, "china", { buyA2: [{ id: "q1", item: "bld:depot", at: "cn-main" }, { id: "q2", item: "upg:constellation" }] }).map(x => x.by).join() === "A4/A7,A5", "each spend names its approver");
  ok(E.seatTeam("A4/A7").includes("approve") && E.seatTeam("A5").includes("approve"), "the A4/A7 and A5/A9 approve");
  ok(E.validate(g, "china", { buyA5: [{ id: "x4", item: "upg:lraam" }], approve: {} }).errors.some(e => /A5\/A9's approval/.test(e)), "research waits for the A5/A9");
  ok(E.validate(g, "china", { buyA2: [{ id: "a", item: "upg:sigint" }], buyA3: [{ id: "b", item: "upg:lraam" }] }).orders.buy.length === 2, "two seats' upgrades in one turn");
  ok(E.itemSeat("item:surge") === "A3" && E.itemSeat("item:resupply") === "A4/A7" && E.itemSeat("bld:depot") === "A4/A7" && E.itemSeat("bld:sqops") === "A3" && E.itemSeat("bld:isr") === "A2" && E.itemSeat("upg:constellation") === "A2" && !E.UPGRADES.pattern && !E.UPGRADES.hardnet && !E.BUILDINGS.cyops && E.itemSeat("bld:amh") === "DIRMOBFOR" && E.itemSeat("bld:radar") === "A2", "surge is the A3's, resupply and support buildings the A4/A7's, production buildings their own seat's (19 Dec 2026)");
  let g2 = pin(r.state); g2 = blankTurn(g2); g2.lastInject = 99;
  ok(E.has(g2, "china", "agile") && g2.turn === 3, "the upgrade stays done");
  ok(E.incomeFor(g2, "china").total === 14, "agile logistics adds 2 income");
  // a supply depot adds 2
  g = pin(E.newGame({ seed: 32 })); g.supply.usa = 10;
  r = E.resolve(g, { usa: { buy: [{ id: "d", item: "bld:depot", at: "usa-main" }] } });
  ok(E.buildings(r.state, "usa", "depot").length === 1 && E.incomeFor(r.state, "usa").total === 14, "supply depot: +2 income");
  ok(E.validate(r.state, "usa", { buy: [{ id: "d2", item: "bld:depot", at: "usa-main" }] }).errors.length === 1, "one depot per base");

  // CCA wingman: +1 to the fighter's odds and takes the first hit
  g = pin(E.newGame({ seed: 33 }));
  const lead = place(g, "usa", "F-35A 1", 8, 4);
  const cca = E.newGame({ seed: 33 }); // just to get a fresh id space
  const c1 = { id: "u900", type: "cca", side: "usa", label: "CCA 1", hp: 1, x: 9, y: 4, parked: false, alive: true };
  g.units.push(c1);
  const j = place(g, "china", "J-20 1", 7, 4), j2 = place(g, "china", "J-20 2", 7, 4);
  r = E.resolve(g, { usa: { units: { u900: { to: [8, 4] }, [lead.id]: { to: [8, 4] } } } });
  ok(r.events.some(e => /flies as F-35A 1's wingman/.test(e.text)), "the CCA joins its fighter");
  ok(r.events.some(e => e.k === "shot" && e.unit === lead.id && e.pct === 55 + 15), "the wingman adds a step to the fighter's shot");
  let absorbed = 0;
  for (let s = 0; s < 40; s++) {
    const h = pin(E.newGame({ seed: "w" + s }));
    const l = place(h, "usa", "F-35A 1", 2, 4); h.units.push({ ...c1, x: 2, y: 4 });   // over China's main base SAM, which aims at the F-35A first
    const rr = E.resolve(h, {});
    if (rr.events.some(e => /takes the hit meant for/.test(e.text))) { absorbed++; ok(rr.state.units.find(u => u.id === "u900").alive === false, "the CCA that took the hit is gone"); }
  }
  ok(absorbed > 0, "CCAs take hits meant for their fighter (" + absorbed + " of 40)");

  // DF-26: China only, 8 cells, once every 2 turns, ROE on home bases
  g = pin(E.newGame({ seed: 34 })); g.supply.china = 10;
  r = E.resolve(g, { china: { buyA3: [{ id: "m", item: "unit:df26", at: "cn-main" }] } });
  ok(E.validate(g, "usa", { buyA3: [{ id: "m", item: "unit:df26", at: "usa-main" }] }).errors.length === 1, "the USA can't buy a DF-26");
  g = pin(r.state);
  const df = g.units.find(u => u.type === "df26");
  ok(df && df.x === 1 && df.y === 5, "the DF-26 battery stands at the main base");
  ok(/off limits/.test(E.validate(g, "china", { units: { [df.id]: { fire: { x: 9, y: 5 } } } }).errors[0] || "") === false, "a sea cell in range is fine");
  ok(E.validate(g, "china", { units: { [df.id]: { fire: { x: 14, y: 5 } } } }).errors.length === 1, "out of range, or a home base before the ROE inject");
  const tgt = place(g, "usa", "RQ-4 1", 7, 2);
  r = E.resolve(g, { china: { units: { [df.id]: { fire: { x: 7, y: 2 } } } } });
  ok(r.events.some(e => e.k === "launch" && /DF-26/.test(e.text)), "the DF-26 fires");
  ok(E.validate(pin(r.state), "china", { units: { [df.id]: { fire: { x: 7, y: 2 } } } }).errors.some(e => /reloading/.test(e)), "then reloads for 2 turns");

  // no ACE strips (19 Dec 2026); an airlifter that lands its garrison goes back to a base for the next one
  ok(E.BUILDINGS.ace && E.BUILDINGS.ace.where === "airlift" && !E.catalog(E.newGame(1), "usa").some(c => c.item === "bld:ace"), "no ACE strip from an airlifter or Force Development");
  g = pin(E.newGame({ seed: 35 })); g.supply.usa = 10;
  { const c = byLabel(g, "usa", "C-17 1"); c.cargo = null;
    const tav = E.SCENARIO.islands.find(i => i.id === "south").cells.find(q => E.landingOk(q[0], q[1]));
    ok(/no garrison aboard/.test(rawValidate(g, "usa", { units: { [c.id]: { to: tav, drop: true } }, approve: { ["drop:" + c.id]: true } }).errors.join(" ")), "an empty airlifter can't land another garrison");
    c.x = 14; c.y = 6; c.parked = true;
    ok(E.cargoEmpty(E.resolve(g, {}).state, byLabel(E.resolve(g, {}).state, "usa", "C-17 1")), "back on a base it does NOT load by itself");
    const gar = E.addUnit(g, "usa", "garrison", [14, 6]);
    ok(!E.lockCargo(g, "usa", c.id, "garrison"), "no troops from thin air: the cargo is a garrison unit on the base");
    ok(E.loadable(g, c).some(q => q.id === gar.id) && E.lockCargo(g, "usa", c.id, [gar.id]) && E.garrisonsAboard(g, c) === 1 && gar.aboard === c.id, "on a base the DIRMOBFOR locks in a bought garrison as the cargo");
    ok(!E.lockCargo(g, "usa", c.id, byLabel(g, "usa", "Patriot 1").id), "once locked in, the cargo can't change"); }

  // integrated air defense: +1 SAM range on a Chinese base
  g = pin(E.newGame({ seed: 37 }));
  ok(E.samRangeOf(g, byLabel(g, "china", "HQ-9 1")) === 4 && E.samRangeOf(g, byLabel(g, "usa", "Patriot 1")) === 3, "HQ-9 on a base reaches 4, Patriot 3");

  // decoys: look real to the enemy until exposed
  g = pin(E.newGame({ seed: 38 })); g.supply.usa = 10;
  r = E.resolve(g, { usa: { buyA2: [{ id: "k", item: "unit:decoy", at: "usa-main" }], approve: { k: true } } });
  g = pin(r.state);
  const dcy = g.units.find(u => u.type === "decoy"), hq = g.bases["usa-main"];
  ok(dcy && dcy.x === hq.x && dcy.y === hq.y && dcy.looks === "patriot", "a decoy arrives at the ISR Operations Center's base, looking like a SAM");
  ok(E.seatOrders("A2", dcy) && !E.seatOrders("A3", dcy), "the A2 orders decoys");
  // SAMs drive 2 cells a day and decoys 3, over their own land only (23 Dec 2026)
  for (const [w, n] of [[dcy, 3], [byLabel(g, "usa", "Patriot 1"), 2]]) {
    const cs = E.moveCells(g, w, {}), far = Math.max(...cs.map(c => E.dist(w.x, w.y, c[0], c[1])));
    ok(far === n && cs.every(c => E.friendlyLand(g, "usa", c[0], c[1])), w.label + " drives up to " + n + " cells, on land only");
  }
  { const h = pin(E.newGame({ seed: 38 })), p = byLabel(h, "usa", "Patriot 1");
    SC.islands.forEach(i => { h.islands[i.id].holder = "usa"; });
    let hop = false; for (let x = 0; x < SC.w; x++) for (let y = 0; y < SC.h; y++) if (E.friendlyLand(h, "usa", x, y) && !E.islandAt(x, y)) { p.x = x; p.y = y; p.type = "decoy"; p.looks = "patriot"; if (E.moveCells(h, p, {}).some(c => E.islandAt(c[0], c[1]))) hop = true; }
    p.type = "patriot"; ok(!hop, "a decoy never drives across the sea to an island"); }
  ok(E.UNITS.decoy.see === 2 && E.UNITS.decoy.move === 3 && E.UNITS.decoy.cost === 2, "a decoy costs 2, moves 3 and sees 2 cells");
  ok(/look like/.test(E.validate(g, "usa", { units: { [dcy.id]: { looks: "j20" } } }).errors[0] || ""), "a decoy can't look like the enemy's types");
  g = pin(E.resolve(g, { usa: { units: { [dcy.id]: { looks: "f22" } } } }).state);
  place(g, "usa", "Decoy 1", 14, 10);
  ok(dcy && r.state.supply.usa === 10 - 2 + 12, "a decoy costs 2");
  place(g, "china", "WZ-7 1", 12, 10);
  let cv = E.view(g, "china").enemies.find(e => e.id === dcy.id);
  ok(cv && cv.type === "f22" && /^F-22/.test(cv.label), "China sees the decoy as an F-22");
  place(g, "china", "WZ-7 1", 13, 10);
  g.units.forEach(u => { if (u.side === "usa" && u.type !== "decoy") u.alive = false; });   // nothing left to shoot the drone down
  g = pin(E.resolve(g, {}).state);
  cv = E.view(g, "china").enemies.find(e => e.id === dcy.id);
  ok(cv && cv.type === "f22" && cv.label === "F-22", "decoys last: even next to it China still sees an F-22, with no number (19 Dec 2026)");

  // injects: about one every other turn, the same for the same seed
  let draws = 0;
  for (let s = 0; s < 100; s++) {
    let h = E.newGame({ seed: "inj" + s });
    while (!h.over) h = E.resolve(h, {}).state;
    draws += h.injects.length;
    ok(!h.injects.some(i => i.k === "roe-home"), "no home-base card");
    ok(h.injects.every(i => i.turn >= 2), "no inject before turn 2");
  }
  ok(draws / 100 >= 3 && draws / 100 <= 5, "about one inject every other turn (" + draws / 100 + " a game)");
  console.log(`injects: ${draws / 100} a game`);
  const a = E.newGame({ seed: "same-deck" }), b = E.newGame({ seed: "same-deck" });
  ok(JSON.stringify(E.releaseInject(a).state.injects) === JSON.stringify(E.releaseInject(b).state.injects), "the same seed draws the same inject");
  // the 20 Dec 2026 deck: 15 map-based cards, every one side-neutral
  const KEYS = E.INJECTS.map(c => c.k);
  ok(KEYS.length === 14 && !KEYS.includes("roe-home") && !KEYS.some(k => ["crater", "tanker", "comms", "windfall", "defector", "reinforce", "fuel"].includes(k)), "14 cards: the one-sided ones and the ROE card (a fixed day since 22 Dec 2026) gone");
  const drawn = (k, seed, prep) => { let h = E.newGame({ seed: seed || "card-" + k }); if (prep) prep(h); h.deck = [k]; const rr = E.releaseInject(h); return { g: rr.state, rec: rr.state.injects[0], ev: rr.events }; };
  KEYS.forEach(k => { const d = drawn(k); ok(d.rec.k === k && d.rec.to === "both" && !d.rec.side && d.rec.text.length > 20, k + ": draws for both sides"); });
  ok(E.eventsFor(drawn("solar").g, drawn("solar").ev, "usa").length === 1 && E.eventsFor(drawn("solar").g, drawn("solar").ev, "china").length === 1, "both sides hear an inject");
  // typhoon: tracks 2 cells a day for 3 days, weakening; closed to aircraft, nothing launches from under it
  { const d = drawn("typhoon"), ty = d.g.effects.find(e => e.k === "typhoon");
    ok(ty.path.length === 3 && ty.path.map(p => p[2]).join() === "2,1,0" && E.dist(ty.path[0][0], ty.path[0][1], ty.path[1][0], ty.path[1][1]) >= 2, "a typhoon tracks across the map and weakens");
    ok(ty.path[0][1] <= 1 || ty.path[0][1] >= E.SCENARIO.h - 2, "it forms at the map edge");
    ok(E.closedToAir(d.g, ty.path[0][0], ty.path[0][1]) && E.closedToAir(d.g, ty.path[0][0], ty.path[0][1] + (ty.path[1][1] > ty.path[0][1] ? 2 : -2)), "its area is closed to aircraft today");
    const u = place(d.g, "usa", "F-22 1", ty.path[0][0], ty.path[0][1]); u.parked = true;
    d.g.bases = d.g.bases || {}; ok(E.moveCells(d.g, u, {}).length <= 1, "an aircraft can't launch from under the typhoon");
    d.g.lastInject = 99; const nx = E.resolve(d.g, {}).state;
    ok(E.closedToAir(nx, ty.path[1][0], ty.path[1][1]) && E.effectArea(nx.effects.find(e => e.k === "typhoon"), nx.turn)[2] === 1, "next day it has moved on, smaller"); }
  // earthquake: every runway within 2 cells closes, either side's
  { let hitOne = false;
    for (let n = 0; n < 40 && !hitOne; n++) { const d = drawn("quake", "q" + n), a = d.g.effects.find(e => e.k === "quake").area;
      const near = Object.values(d.g.bases).filter(b => E.dist(a[0], a[1], b.x, b.y) <= 2);
      if (near.length) { hitOne = true; ok(near.every(b => b.runway === "cratered"), "an earthquake closes every runway in reach"); } }
    ok(hitOne, "an earthquake can reach a base"); }
  // ash: 1 shorter fuel range inside, tankers there can't refuel
  { const d = drawn("ash"), a = E.effectArea(d.g.effects.find(e => e.k === "ash"), d.g.turn), f = place(d.g, "usa", "F-22 1", a[0], a[1]);
    ok(E.fuelCheck(d.g, f, [a[0], a[1]], {}).reach === E.UNITS.f22.reach - 1, "volcanic ash: 1 less fuel range inside");
    ok(d.g.effects.find(e => e.k === "ash").path.length === 2, "the ash cloud drifts for 2 days"); }
  // GPS jamming drifts for 2 days
  { const d = drawn("gps"), e = d.g.effects.find(q => q.k === "gps");
    ok(e.path.length === 2 && E.dist(e.path[0][0], e.path[0][1], e.path[1][0], e.path[1][1]) <= 2 && E.inEffect(d.g, "gps", e.path[0][0], e.path[0][1]), "GPS jamming drifts 1 cell a day"); }
  // solar storm: one-cell photos
  { const d = drawn("solar"); ok(E.satShot(d.g, "usa", [8, 5]).length && E.zoneCells(E.satShot(d.g, "china", [8, 5]) || [8, 5, 0, "hex"]).length === 1, "solar storm: a satellite photo is one cell"); }
  // fishing fleet: both sides see everyone in it
  { const d = drawn("fishing"), a = d.g.effects.find(e => e.k === "fishing").area; place(d.g, "china", "J-20 1", a[0], a[1]);
    ok(E.view(d.g, "usa").enemies.some(e => e.label && /J-20/.test(e.label)), "fishing fleet: an enemy in it is seen"); }
  // sea fog: seen only from the same cell, sensors blind
  { const d = drawn("seafog"), a = d.g.effects.find(e => e.k === "seafog").area;
    place(d.g, "china", "J-20 1", a[0], a[1]); place(d.g, "usa", "RQ-4 1", a[0] + (a[0] > 8 ? -1 : 1), a[1]);
    d.g.units.filter(u => u.side === "usa" && u.label !== "RQ-4 1").forEach(u => { if (u.x != null && E.dist(u.x, u.y, a[0], a[1]) <= 6) { u.x = null; } });
    ok(!E.view(d.g, "usa").enemies.length, "sea fog: a unit inside isn't seen from the next cell"); }
  // evacuation: a 2 day no-strike area
  { const d = drawn("evac"), e = d.g.effects.find(q => q.k === "nostrike"); ok(e && e.to === e.from + 1 && E.inEffect(d.g, "nostrike", e.area[0], e.area[1]), "evacuation: no strikes there for 2 days"); }
  // shipping lane: +1 a day per island it touches for its holder
  { const d = drawn("shipping"), e = d.g.effects.find(q => q.k === "shipping"), id = e.islands[0];
    const before = E.incomeFor(d.g, "usa").total; d.g.islands[id].holder = "usa";
    ok(e.islands.length >= 1 && e.to === e.from + 2 && E.incomeFor(d.g, "usa").parts.includes("shipping lane 1"), "a shipping lane pays +1 to the island's holder");
    ok(d.g.shipping.length > 0 && !d.g.shipping.some(c => E.islandAt(c[0], c[1])), "the lane is at sea"); }
  // supply cache: the first garrison there collects 5
  { const d = drawn("cache"), e = d.g.effects.find(q => q.k === "cache"), isl = E.SCENARIO.islands.find(i => i.id === e.island), c = isl.cells[0];
    d.g.units.push({ id: "gc", type: "garrison", side: "china", label: "Garrison 8", hp: 2, x: c[0], y: c[1], parked: false, alive: true }); d.g.lastInject = 99;
    const rr = E.resolve(d.g, {}); ok(rr.events.some(q => /finds the supply cache/.test(q.text)) && !rr.state.effects.some(q => q.k === "cache"), "a garrison collects the supply cache once"); }
  // space debris: both satellites out today
  { const d = drawn("debris"); ok(!E.satTurn(d.g, "usa") && !E.satTurn(d.g, "china"), "space debris: no satellite photo for either side"); }
  // fuel depot fire: no income, no refuel there
  { const d = drawn("depotfire"), e = d.g.effects.find(q => q.k === "depotfire"); d.g.islands[e.island].holder = "usa";
    ok(E.incomeFor(d.g, "usa").parts.some(p => /depot fire/.test(p)) && e.to === e.from + 1, "a depot fire stops the island's income for 2 days"); }
  // monsoon: no airlift landing on that island
  { const d = drawn("monsoon"), e = d.g.effects.find(q => q.k === "monsoon"), isl = E.SCENARIO.islands.find(i => i.id === e.island);
    ok(isl.cells.every(c => !E.landingOk(c[0], c[1], d.g)), "monsoon: no airlift landings on the island"); }
  // rogue wave: garrisons on the beach lose 1 hit point
  { const isl = E.SCENARIO.islands.find(i => i.cells.some(c => E.tileAt(c[0], c[1]) === "beach")), c = isl.cells.find(q => E.tileAt(q[0], q[1]) === "beach");
    const d = drawn("wave", "wave", h => h.units.push({ id: "gw", type: "garrison", side: "usa", label: "Garrison 7", hp: 2, x: c[0], y: c[1], parked: false, alive: true }));
    ok(d.g.units.find(u => u.id === "gw").hp === 1, "a rogue wave costs a beach garrison 1 hit point"); }
  // the White Cell can end the match early; the game scores it
  g = E.newGame({ seed: 42 });
  const end = E.endNow(g).state;
  ok(end.over && end.winner === "draw", "ending early scores it as it stands");
}

{
  const pin = (g) => { g.lastInject = 99; return g; };
  let g, r;
  g = pin(E.newGame({ seed: 62 }));
  const p1 = byLabel(g, "usa", "C-17 1"), p2 = byLabel(g, "usa", "KC-46 1");
  // no escort order any more; the ACE strip and every upgrade need the JFACC
  ok(!rawValidate(g, "usa", { units: { [p1.id]: { escort: p2.id } } }).orders.units[p1.id].escort, "no escort order");
  // decoys: a satellite photo shows them as the unit they imitate; only a unit next to one exposes it
  g = pin(E.newGame({ seed: 64 }));
  r = E.resolve(g, { china: { buyA2: [{ id: "k", item: "unit:decoy", at: "cn-main" }], approve: { k: true } } });
  g = r.state; g.lastInject = 99;
  const dc = g.units.find(u => u.type === "decoy"); dc.x = 0; dc.y = 9;
  g = E.resolve(g, { china: { units: { [dc.id]: { looks: "j20" } } } }).state; g.lastInject = 99;
  E.satShot(g, "usa", [0, 9]);
  const seen = E.view(g, "usa").enemies.find(e => e.id === dc.id);
  ok(seen && seen.type === "j20" && !g.units.find(u => u.id === dc.id).exposed, "the satellite sees a decoy as the unit it imitates");
}

// 12. Random games to the end: no crashes, scores stay sane
{
  let games = 0, draws = 0, wins = { usa: 0, china: 0 }, bought = 0;
  for (let s = 0; s < 300; s++) {
    let g = E.newGame({ seed: "rand" + s }), rnd = mul(s + 1);
    while (!g.over) {
      const orders = {};
      for (const side of E.SIDES) {
        const o = { units: {} };
        for (const u of g.units.filter(u => u.alive && u.side === side)) {
          const cells = E.moveCells(g, u, o, true); if (!cells.length) continue;
          const to = cells[Math.floor(rnd() * cells.length)], c = { to };
          if (E.UNITS[u.type].carry) { const lg = E.loadable(g, u).filter(q => q.type === "garrison").slice(0, E.cargoCap(g, u)).map(q => q.id); if (lg.length && !E.loadWhy(g, side, u, lg)) c.load = lg; }
          if (E.UNITS[u.type].carry && E.islandAt(to[0], to[1])) { c.drop = true; if (E.validate(g, side, { units: { [u.id]: c } }).errors.length) delete c.drop; }
          if (E.UNITS[u.type].sam) c.mode = E.SAM_MODE_KEYS[Math.floor(rnd() * E.SAM_MODE_KEYS.length)];
          o.units[u.id] = c;
        }
        if (E.satTurn(g, side)) o.sat = [Math.floor(rnd() * 13), Math.floor(rnd() * 9)];
        // week 3: random purchases, kept only when they are legal
        if (rnd() < .6) {
          const cat = E.catalog(g, side), c = cat[Math.floor(rnd() * cat.length)];
          const b = { id: "r" + g.turn, item: c.item };
          if (c.item.startsWith("unit:")) b.at = E.arrivalsFor(g, side, c.item.slice(5))[0];
          if (c.item.startsWith("bld:")) { const pl = E.placesFor(g, side, c.item.slice(4)); if (pl.length) b.at = pl[0].place; }
          if (c.item === "item:surge") { const a = g.units.find(u => u.alive && u.side === side && E.isAir(u)); if (a) b.unit = a.id; }
          const f = E.buyField(E.itemSeat(c.item)), t = { ...o, [f]: [b], approve: { [b.id]: true } };
          if (!E.validate(g, side, t).errors.length) { o[f] = t[f]; o.approve = t.approve; }
        }
        const v = E.validate(g, side, o);
        if (v.errors.length) { ok(false, "random orders rejected: " + v.errors[0]); }
        orders[side] = o;
      }
      g = E.resolve(g, orders).state;
    }
    games++; bought += g.history.reduce((n, h) => n + E.SIDES.reduce((m, sd) => m + ((h.orders[sd] || {}).buy || []).length, 0), 0);
    if (g.winner === "draw") draws++; else wins[g.winner]++;
    ok(g.units.every(u => !u.alive || u.hp > 0), "no living unit at 0 hp");
    ok(g.history.length === 10, "10 turns played");
  }
  console.log(`random games: ${games}, USA ${wins.usa}, China ${wins.china}, draws ${draws}, ${bought} purchases`);
}
// 13. Week 6: the computer staff (bot.js) plays legal orders from its own fogged view
{
  globalThis.SFEngine = E;
  const Bot = require("../storm-front/bot.js");
  let rejected = 0, games = 0, fogOk = true;
  for (let s = 0; s < 12; s++) {
    let g = E.newGame({ seed: "bot" + s });
    while (!g.over) {
      const orders = {};
      for (const side of E.SIDES) {
        const style = Bot.STYLES[s % 3];
        orders[side] = Bot.orders(g, side, { seed: s + 1, style });
        if (E.validate(g, side, orders[side]).errors.length) rejected++;
        // moving an enemy unit it can't see must not change its orders
        const them = E.OTHER[side], seen = new Set(E.view(g, side).enemies.map(q => q.id));
        const hid = g.units.find(u => u.alive && u.side === them && !seen.has(u.id) && E.isAir(u) && u.x != null);
        if (hid && g.turn % 3 === 0) {
          const g2 = JSON.parse(JSON.stringify(g)), h2 = g2.units.find(u => u.id === hid.id), cells = E.moveCells(g2, h2);
          const to = cells.find(c => { h2.x = c[0]; h2.y = c[1]; return !E.view(g2, side).enemies.some(q => q.id === hid.id); });
          if (to) { h2.x = to[0]; h2.y = to[1]; if (JSON.stringify(Bot.orders(g2, side, { seed: s + 1, style })) !== JSON.stringify(orders[side])) fogOk = false; }
        }
      }
      g = E.resolve(g, orders).state;
    }
    games++;
  }
  ok(rejected === 0, "the computer staff's orders are always legal, " + rejected + " rejected");
  ok(fogOk, "the computer staff doesn't see through the fog");
  ok(games === 12, "12 computer-run games to the end");
}
function mul(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/* ---------- week 4: plans, decision points, debrief snapshots (plan.js) ---------- */
{
  const P = require("../storm-front/plan.js");
  const p = P.blank();
  p.step = 4;
  ok(P.applyPatch(p, ["A5"], "lobby", "intel.likely", "x") && !P.applyPatch(p, ["A2"], "lobby", "intel.likely", "x2"), "the A5/A9 writes the enemy COAs, not the A2");
  ok(!P.applyPatch(p, ["A3"], "lobby", "intel.likely", "y"), "A3 can't write the intel estimate");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "intel.dangerous", "m") && !P.applyPatch(p, ["JFACC"], "plan", "bases.main", [15, 4], "usa"), "the JFACC can't do the A5/A9's planning (bases, COAs, enemy picture)");
  p.step = 3;
  ok(P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "hop"), "usa") && p.coas[0].sch === "hop", "the A5/A9 builds a COA");
  ok(!P.applyPatch(p, ["A3"], "plan", "coas.1", P.newCoa("usa", "sweep"), "usa"), "only the A5/A9 builds COAs");
  ok(!P.applyPatch(p, ["A3"], "plan", "pick.coa", 0), "only the JFACC picks the COA");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 2) && !P.applyPatch(p, ["JFACC"], "plan", "pick.coa", "seize"), "the COA must be one the A5/A9 built");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0), "the JFACC can't pick before the Decision step");
  p.step = P.SI.perk;
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.perk", "air") && !P.applyPatch(p, ["A5"], "plan", "pick.perk", "nope") && !P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.applyPatch(p, ["A5"], "plan", "pick.perk", "air") && P.activePerk(p) === "air" && p.step === P.SI.decide && !P.planDone(p), "the A5/A9 picks the perk, not the JFACC, which opens the Decision");
  ok(!P.applyPatch(p, ["JFACC"], "orders", "pick.coa", 0), "the plan locks once play starts");
  ok(P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.activeCoa(p) === "hop" && P.planDone(p), "the JFACC picks a COA, and planning is done");
  ok(!P.applyPatch(p, ["A5"], "plan", "pick.perk", "isr") && p.pick.perk === "air", "the perk locks once picked");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "opord.mission", "m"), "the OPORD is gone");
  const p9 = P.blank(); p9.step = 4;
  ok(P.applyPatch(p9, ["A5"], "plan", "intel.likely", "x".repeat(900)) && p9.intel.likely.length === 240, "text is cut to its limit");
  const old = {intel: {likely: "a", dangerous: "b"}, coas: [], pick: {coa: 0, why: ""}, opord: {}, dps: []};
  P.fix(old);
  ok(old.pick.coa === null && !old.opord && old.intel.likely === "a" && old.aar, "an old plan becomes the new shape");
  const g = E.newGame({seed: 7});
  g.islands.center.holder = "china";
  ok(P.applyPatch(p, ["A3"], "over", "aar.comms.good", "chat worked") && !P.applyPatch(p, ["A3"], "orders", "aar.comms.good", "x"), "debrief notes only after the match");
  const sn = P.snap(g);
  ok(sn.see.usa.length === SC.w * SC.h && sn.u.length > 20 && sn.isl[1] === "china", "a snapshot keeps positions, what each side saw and the islands");
  ok(JSON.stringify(sn).length < 4000, "a snapshot stays small enough to send to every seat");
}

// Five COAs and six perks (23 Dec 2026): the COA is the plan, the perk is one ability all match long; both lock
{
  ok(Object.keys(E.COAS).join() === "hop,sweep,base,turtle,feint" && Object.values(E.COAS).every(c => c.name && c.text && c.risk), "five COAs, each with what it does and its risk");
  ok(E.PERKS.length === 6 && new Set(E.PERKS.map(q => q.name)).size === 6 && E.PERKS.every(q => q.fx && q.effect && !q.grant), "six different perks");
  const g = E.newGame({seed: 11});
  const n0 = g.units.length, b0 = g.buildings.length;
  ok(!E.setCoa(g, "usa", "nope") && !E.setCoa(g, "usa", ["seize"][0]) && E.setCoa(g, "usa", "hop") && g.coa.usa === "hop", "setCoa takes only one of the five COAs");
  ok(!E.setPerk(g, "usa", "nope") && !E.setPerk(g, "usa", "hop") && E.setPerk(g, "usa", "seize") && E.hasPerk(g, "usa", "seize") && !E.hasPerk(g, "china", "seize"), "setPerk takes only one of the six perks, for its own side");
  ok(g.units.length === n0 && g.buildings.length === b0, "a COA and a perk add no unit and no building");
  ok(!E.setCoa(g, "usa", "sweep") && g.coa.usa === "hop" && !E.setPerk(g, "usa", "air") && E.hasPerk(g, "usa", "seize"), "both are locked once set");
  E.setCoa(g, "china", "base"); E.setPerk(g, "china", "strike");
  const g2 = E.newGame({seed: 11}); E.setPerk(g2, "usa", "air"); E.setPerk(g2, "china", "air");
  const us = g2.units.find(u => u.side === "usa" && u.type === "f22"), cn = g2.units.find(u => u.side === "china" && u.type === "j20");
  ok(E.odds(g2, us, cn, "aa", {}).parts.every(p => !/COA|[Pp]erk/.test(p[0])), "no COA or perk stat boost on a first shot");
  const v = E.view(g, "usa");
  ok(v.coa === "hop" && !/"base"|"strike"/.test(JSON.stringify([v.coa, v.sidePerk])) && JSON.stringify(v.sidePerk).includes("seize"), "each side sees only its own COA and perk");
  const r = E.resolve(g, {usa: {units: {}}, china: {units: {}}}).state;
  ok(r.coa.china === "base" && E.hasPerk(r, "china", "strike"), "the COA and the perk hold day to day");
  const P = require("../storm-front/plan.js"), p = P.blank(); p.step = 3;
  P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "sweep"), "usa"); P.applyPatch(p, ["A5"], "plan", "coas.1", P.newCoa("usa", "base"), "usa");
  p.step = P.SI.perk;
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.applyPatch(p, ["A5"], "plan", "pick.perk", "air") && P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && !P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 1) && P.activeCoa(p) === "sweep", "no COA before the perk; the COA locks once picked");
  ok(!P.applyPatch(p, ["A5"], "plan", "coas.1", null) && p.coas[1], "the COAs lock with the pick");
}

// Planning since the COA rework (18 Dec 2026): five COAs with targets (23 Dec 2026), no war-game, no branch, MOEs
{
  const P = require("../storm-front/plan.js");
  globalThis.SFBot = require("../storm-front/bot.js");
  const g = E.newGame({seed: 21}); E.setCoa(g, "usa", "sweep"); E.setPerk(g, "china", "seize");
  ok(E.garrisonCost(g, "china") === E.UNITS.garrison.cost, "garrisons cost the same whatever the perk");
  ok(!E.seatTeam("JFACC").includes("branch") && !("branch" in E.validate(g, "usa", {branch: "base"}).orders), "there is no branch");
  let r = E.resolve(g, {usa: {units: {}}, china: {units: {}}});
  // measures of effectiveness, each day
  const m = r.state.moe.usa;
  ok(m.length === 1 && m[0].d === 1 && "isl" in m[0] && "air" in m[0] && "kills" in m[0] && "airLost" in m[0], "a day records the side's measures of effectiveness");
  ok(E.view(r.state, "usa").moe.length === 1 && E.view(r.state, "china").moe.length === 1, "each side sees its own MOEs");
  // a COA: one of the five and its target
  const p = P.blank(); p.step = 3;
  const t = P.newCoa("china", "base");
  ok(t.sch === "base" && t.opt === "gar" && P.newCoa("china", "air") === null, "a new COA comes with its first target; a perk is not a COA");
  ok(Object.keys(P.SCH).join() === Object.keys(E.COAS).join() && Object.values(P.SCH).every(s => s.opt[1].length >= 2), "five COAs, each with a few targets");
  let allOk = true;
  E.SIDES.forEach(sd => Object.keys(P.SCH).forEach(k => P.SCH[k].opt[1].forEach(o => {
    const x = P.expand(sd, {sch: k, opt: o[0]});
    if (x.isl.length !== 3 || new Set(x.isl).size !== 3 || x.me.length !== 0 || !x.arrows.length) allOk = false;
  })));
  ok(allOk, "every COA and target gives an island order, a build order and arrows, and no main effort (19 Dec 2026)");
  ok(P.expand("usa", {sch: "hop", opt: "port"}).isl[0] === "center" && P.expand("usa", {sch: "hop", opt: "far"}).isl[0] !== "center", "the target picks the first island");
  ok(P.expand("usa", {sch: "sweep", opt: "port"}).arrows.every(a => a[0] === 14 && a[1] === 6), "every arrow starts at the Main Base");
  const bad = P.cleanCoa("usa", {sch: "hop", opt: "zzz", risk: "x"});
  ok(bad.sch === "hop" && bad.opt && bad.opt !== "zzz" && !("risk" in bad) && P.cleanCoa("usa", {sch: "nope"}) === undefined, "a COA is cleaned: one of the five and a real target");
  ok(P.applyPatch(p, ["A5"], "plan", "coas.0", t, "china") && P.applyPatch(p, ["A5"], "plan", "coas.1", P.newCoa("china", "sweep"), "china"), "the A5/A9 proposes two COAs");
  ok(!P.applyPatch(p, ["A5"], "plan", "coas.2", P.newCoa("china", "sweep"), "china"), "the same COA can't be proposed twice");
  ok(!P.applyPatch(p, ["A5"], "plan", "wgReq", 0) && !("wg" in p), "the war-game is gone");
  // an old plan with block-built COAs becomes the new shape
  const old = {coas: [{name: "x", loe: "air", isl: [], me: [], build: [], arrows: []}, null, null], wg: [null, null, null], wgRun: null, pick: {coa: 0, backup: 1, rec: 0, trigger: "air3"}};
  P.fix(old);
  ok(old.coas.every(c => c === null) && old.pick.coa === null && !("backup" in old.pick) && !("wg" in old), "an old block-built plan is cleared");
  const o2 = P.fix({v: 2, step: 5, coas: [{sch: "hop", opt: "port"}, {k: "isr", sch: "hop", opt: "far"}, null], pick: {coa: null, rec: 0}});
  ok(o2.coas[0].sch === "hop" && !("k" in o2.coas[0]) && o2.coas[1] === null, "a plan from before the split keeps its schemes as COAs, each once");
  // the bot follows the COA
  const bg = E.newGame({seed: 3}); E.setCoa(bg, "usa", "feint");
  const plan = P.expand("usa", {sch: "feint", opt: "far"});
  const bo = globalThis.SFBot.orders(bg, "usa", {seed: 1, style: "balanced", plan});
  ok(E.FOCUS.some(f => f.k === bo.mainEffort), "the computer staff picks a main effort itself");
  // the decision: recommend, lock
  ok(P.applyPatch(p, ["A5"], "plan", "pick.rec", 1) && !P.applyPatch(p, ["A3"], "plan", "pick.rec", 0), "the A5/A9 recommends a COA");
  p.step = P.SI.perk;
  ok(P.applyPatch(p, ["A5"], "plan", "pick.perk", "air") && P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 1) && P.activeCoa(p) === "sweep" && P.planDone(p), "lock in the perk, then the COA");
  const o3 = P.fix({v: 3, step: 6, coas: [{sch: "hop", opt: "port"}, null, null], pick: {coa: 0, rec: 0, perk: null}}), o4 = P.fix({v: 3, step: 6, coas: [{sch: "hop", opt: "port"}, null, null], pick: {coa: 0, rec: 0, perk: "isr"}});
  ok(o3.step === P.SI.perk && o3.pick.coa === null && P.planDone(o4) && o4.step === P.SI.decide, "a plan saved before the Perk moved picks its perk first; a finished one stays finished");
  // daily calls during play
  ok(P.applyPatch(p, ["A5"], "orders", "calls.3", "research") && !P.applyPatch(p, ["A5"], "plan", "calls.3", "burn") && !P.applyPatch(p, ["A2"], "orders", "calls.3", "burn") && !P.applyPatch(p, ["A5"], "orders", "calls.3", "x"), "the A5/A9 makes the daily call during play");
  // the screens draw
  const ords = Array.from({length: 40}, () => P.blank().ord);
  ok(ords.every(o => o.slice().sort().join() === "0,1,2,3,4,5") && new Set(ords.map(o => o[0])).size > 1, "each plan shows the COAs and perks in its own shuffled order");
  ok(!E.catalog(E.newGame(1), "usa").some(c => /^item:/.test(c.item)), "no Munitions Resupply or Surge Sortie in Force Development");
  ok(/Risk Consideration/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas", tip: "coa:sweep"})) && !/<textarea[^>]*risk/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas"})), "Risk Consideration is read only");
  ok(["mission", "traits", "bases", "coas", "enemy", "decide", "perk"].every(tab => P.planHtml(p, "china", {seats: ["A5"], phase: "plan", tab}).length > 500), "every planning step draws");
  ok(!/War-game|war-game/.test(P.planHtml(p, "china", {seats: ["A5"], phase: "plan", tab: "coas"}) + P.planHtml(p, "china", {seats: ["A5"], phase: "plan", tab: "decide"})), "no war-game on the planning screens");
  let fg = E.newGame({seed: 5}); E.setCoa(fg, "china", "sweep"); E.setPerk(fg, "china", "air"); E.setCoa(fg, "usa", "hop"); E.setPerk(fg, "usa", "seize");
  const snaps = [P.snap(fg)];
  while (!fg.over) { fg = E.resolve(fg, {usa: globalThis.SFBot.orders(fg, "usa", {seed: 2}), china: globalThis.SFBot.orders(fg, "china", {seed: 2, plan: P.expand("china", p.coas[1])})}).state; snaps.push(P.snap(fg)); }
  const pc = {china: p, usa: P.blank()};
  ok(/A9 assessment/.test(P.aarHtml({game: fg, snaps, plans: pc, side: null})), "the debrief has the A9 assessment");
}

// Week 5: ground types and a map that is not mirrored
{
  const pin = (g) => { g.lastInject = 99; return g; };
  const T = E.tileAt;
  ok(T(6, 2) === "jungle" && T(5, 2) === "beach" && T(2, 6) === "city" && T(1, 3) === "hills" && T(1, 5) === "coast", "tile types read from the scenario (a base is where the staff puts it, on coast)");
  ok(T(2, 3) === "sea" && T(6, 7) === "sea" && T(6, 8) === "sea" && T(0, 0) === "coast" && !E.TILES.shallow, "water next to land is open sea (no shallows)");
  const SC = E.SCENARIO, mir = SC.bases.filter(b => b.side === "usa").every(b => SC.bases.some(c => c.side === "china" && c.x === 15 - b.x && c.y === b.y));
  ok(!mir, "the bases are not a mirror image");
  const cx = SC.islands.map(i => i.cells.reduce((n, c) => n + c[0], 0) / i.cells.length);
  ok(cx.some(x => x < 7) && cx.some(x => x > 8.5), "the islands are not all in the middle columns");
  // each side has one island 3 cells from a good Outpost site, and the port is 6 steps from each Main Base, 4 or 6 from each side's nearest field (hex grid)
  const near = (side, id) => Math.min(...SC.bases.concat(FORWARD).filter(b => b.side === side).map(b => Math.min(...SC.islands.find(i => i.id === id).cells.map(c => E.dist(b.x, b.y, c[0], c[1])))));
  ok(near("china", "north") === 3 && near("usa", "south") === 3 && near("china", "center") === 4 && near("usa", "center") === 6, "island distances are fair, just not the same islands");
  // jungle: no landings; ground units hidden except from next door
  let g = pin(E.newGame({ seed: 51 }));
  const c17 = place(g, "usa", "C-17 1", 9, 6); pack(g, c17); g.supply.usa = 6;
  ok(/jungle/.test(E.validate(g, "usa", { units: { [c17.id]: { to: [8, 6], drop: true } } }).errors[0] || ""), "airlift can't land a garrison in jungle");
  ok(E.validate(g, "usa", { units: { [c17.id]: { to: [8, 7], drop: true } } }).errors.length === 0, "a beach is fine");
  const pat = byLabel(g, "usa", "Patriot 1"); pat.x = 8; pat.y = 6; pat.mode = "silent";
  g.units.forEach(u => { if (u.side === "china" && u.x != null) { u.x = 0; u.y = 0; u.parked = true; } });
  const wz = place(g, "china", "WZ-7 1", 6, 6);
  ok(!E.visibility(g, "china").units[pat.id], "a silent SAM in jungle is hidden 2 cells away");
  wz.x = 7; ok(!E.visibility(g, "china").units[pat.id], "a Stealth SAM stays hidden even from the next cell");
  pat.shot = g.turn; ok(E.visibility(g, "china").units[pat.id], "until it shoots");
  delete pat.shot; pat.mode = "active"; wz.x = 6; ok(E.visibility(g, "china").units[pat.id], "an Enhanced Sensors SAM's radar still gives it away");
  // high ground: +1 SAM reach
  g = pin(E.newGame({ seed: 53 }));
  const p2 = byLabel(g, "usa", "Patriot 1"), r0 = E.samRangeOf(g, p2); p2.x = 13; p2.y = 5;
  ok(E.samRangeOf(g, p2) === r0 + 1, "a SAM on high ground reaches 1 farther");
  // city: a strike into a city costs the striker 2 points
  g = pin(E.newGame({ seed: 54 }));
  const hq = byLabel(g, "china", "HQ-9 1"); hq.x = 2; hq.y = 6; g.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; });   /* SAMs out of missiles, so none can damage the striker first */
  const f = place(g, "usa", "F-35A 1", 3, 6); f.loadout = "strike";
  const rr = E.resolve(g, { usa: { units: { [f.id]: { strike: { x: 2, y: 6, target: hq.id } } } } });
  ok(rr.events.some(e => e.k === "vp" && e.side === "usa" && e.vp === -2 && /Lianshan/.test(e.text)), "striking into Lianshan costs 2 points");
}

// 20. The tech tree (Captain Russell, 16 Dec 2026): a small opening, buildings unlock units and upgrades
{
  const pin = (g) => { g.lastInject = 99; return g; };
  let g = pin(real({ seed: 70 }));
  ok(g.units.filter(u => u.side === "usa").length === 8 && g.units.filter(u => u.side === "china").length === 8, "tech tree: 8 starting units a side");
  ok(g.supply.usa === 20 && g.supply.china === 20 && !g.buildings.length, "tech tree: 20 supply and no buildings to start");
  ok(!g.units.some(u => E.UNITS[u.type].role === "Bomber"), "tech tree: no bombers to start");
  let cat = E.catalog(g, "usa");
  ok(cat.find(c => c.item === "unit:f35").locked && cat.find(c => c.item === "unit:f35").needs === "sqops", "fighters are locked until Squadron Operations stands");
  ok(!cat.find(c => c.item === "bld:sqops").locked && cat.find(c => c.item === "bld:wsa").locked, "Squadron Operations is open, the Weapons Storage Area needs it");
  ok(cat.find(c => c.item === "upg:lraam").locked && !cat.find(c => c.item === "bld:ces").locked && !cat.find(c => c.item === "bld:depot"), "upgrades wait for their seat's building; a production building is open; the depot is off sale");
  let v = E.validate(g, "usa", { buyA3: [{ id: "f", item: "unit:f35", at: "usa-main" }] });
  ok(/needs a Squadron Operations/.test(v.errors[0] || ""), "can't buy a fighter without Squadron Operations");
  v = E.validate(g, "usa", { buyA3: [{ id: "w", item: "bld:wsa", at: "usa-main" }] });
  ok(/needs a Squadron Operations/.test(v.errors[0] || ""), "can't build a Weapons Storage Area first");
  // build Squadron Operations at an Outpost: ready the next day, fighters then arrive there and only there
  const op = E.addOutpost(g, "usa", 14, 10);
  let r = E.resolve(g, { usa: { buyA3: [{ id: "s", item: "bld:sqops", at: op.id }] } });
  ok(r.state.buildings.some(b => b.kind === "sqops" && b.place === op.id), "Squadron Operations stands the next day");
  g = pin(r.state);
  ok(!E.catalog(g, "usa").find(c => c.item === "unit:f35").locked, "fighters unlock once it stands");
  ok(E.arrivalsFor(g, "usa", "f35").join() === op.id, "fighters arrive only at the base with Squadron Operations");
  v = E.validate(g, "usa", { buyA3: [{ id: "f", item: "unit:f35", at: "usa-main" }] });
  ok(/arrives at a base with a Squadron Operations/.test(v.errors[0] || ""), "a fighter can't arrive at a base without it");
  v = E.validate(g, "usa", { buyA3: [{ id: "f", item: "unit:f35", at: op.id }] });
  ok(!v.errors.length && v.orders.buy.length === 1, "the A3 buys its fighter at the Outpost");
  ok(E.validate(g, "usa", { buy: [{ id: "f", item: "unit:f35", at: op.id }] }).orders.buy.length === 1, "the A4/A7 may ask for the A3's fighters (19 Dec 2026)");
  ok(!E.catalog(g, "usa").find(c => c.item === "bld:wsa").locked, "the Weapons Storage Area opens after Squadron Operations");
  // a destroyed production building locks its units again
  g.buildings.find(b => b.kind === "sqops").alive = false;
  ok(E.catalog(g, "usa").find(c => c.item === "unit:f35").locked, "losing Squadron Operations locks fighters again");
  // the computer staff builds up from the small opening
  let h = pin(real({ seed: 71 }));
  const SFBot = require("../storm-front/bot.js");
  for (let d = 0; d < 6 && !h.over; d++) {
    const O = { usa: SFBot.orders(h, "usa", { style: "balanced" }), china: SFBot.orders(h, "china", { style: "aggressive" }) };
    ok(!E.validate(h, "usa", O.usa).errors.length && !E.validate(h, "china", O.china).errors.length, "computer staff orders are legal on day " + h.turn);
    h = rawResolve(h, O).state;
  }
  ok(h.buildings.filter(b => b.side === "usa").length >= 2 && h.buildings.filter(b => b.side === "china").length >= 2, "computer staffs build production buildings");
  ok(h.units.filter(u => u.side === "usa").length > 10 || h.units.filter(u => u.side === "china").length > 10, "computer staffs buy units from them");
}
// Base locations (19 Dec 2026): each staff picks its Main Base on its own land (Outposts are built since 22 Dec 2026)
{
  const g = E.newGame({ seed: 80 });
  ok(E.basesOk("usa", E.defaultBases("usa")) === null && E.basesOk("china", E.defaultBases("china")) === null, "the scenario's spots are legal");
  ok(/own home land/.test(E.baseSpotOk("usa", 8, 6) || "") && /city/.test(E.baseSpotOk("usa", 14, 7) || "") && /2 cells/.test(E.baseSpotOk("usa", 15, 6, [[15, 5]]) || ""), "a base goes on your own land, not a city, 2 apart");
  const f22 = g.units.find(u => u.side === "usa" && u.type === "f22");
  ok(E.setBases(g, "usa", { main: [15, 4] }) && g.bases["usa-main"].x === 15 && g.bases["usa-main"].y === 4 && f22.x === 15 && f22.y === 4, "setBases moves the base and what stands on it");
  ok(!E.view(g, "china").bases.some(b => b.side === "usa" && b.kind === "main"), "an enemy base is hidden until seen");
  ok(E.view(g, "usa").bases.filter(b => b.side === "usa").length === 3, "your own bases always show");
}

// Planning steps (Captain Russell, 19 Dec 2026): Mission analysis, Bases, Build COAs, Enemy COAs, Decision, in order, each locked once done
{
  const P = require("../storm-front/plan.js"), p = P.blank();
  ok(p.step === 0 && P.STEPS.map(s => s.k).join() === "mission,traits,bases,coas,enemy,perk,decide", "seven planning steps, starting at Mission analysis");
  ok(P.STEPS.every(s => s.who.join() === (s.k === "decide" ? "JFACC" : "A5")), "the A5/A9 leads every step but the Decision");
  ok(!P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "sweep"), "usa") && !P.applyPatch(p, ["A5"], "plan", "bases.main", [15, 4], "usa"), "nothing past the current step can change");
  ok(!P.applyPatch(p, ["A3"], "plan", "step", 1) && !P.applyPatch(p, ["JFACC"], "plan", "step", 1) && !P.applyPatch(p, ["A5"], "plan", "step", 2) && P.applyPatch(p, ["A5"], "plan", "step", 1) && p.step === 1, "the A5/A9 finishes mission analysis; steps can't be skipped");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "step", 2) && P.applyPatch(p, ["A5"], "plan", "step", 2) && p.step === 2 && /ptile/.test(P.planHtml(P.blank(), "usa", {seats: ["JFACC"], phase: "plan", tab: "traits"})) === false, "Traits is step 2, the A5/A9's, and opens only once reached");
  { const t = P.blank(); t.step = 1; const th = P.planHtml(t, "usa", {seats: ["A5"], phase: "plan", tab: "traits"});
    ok(/ptile usa/.test(th) && /Next: Main Base/.test(th) && !/See China/.test(P.planHtml(t, "usa", {seats: ["A5"], phase: "plan", tab: "mission"})), "the Traits step shows your side with a switch to the enemy's; no traits links on other steps");
    const old = {step: 3, coas: [null, null, null]}; ok(P.fix(old).step === 4, "an older plan moves up one step past Mission analysis"); }
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 3, "usa"), "the Main Base step needs its spot");
  ok(!P.applyPatch(p, ["A5"], "plan", "bases.main", [2, 4], "usa"), "a base must be on your own home land");
  ok(!P.applyPatch(p, ["A4/A7"], "plan", "bases.main", [15, 4], "usa") && P.applyPatch(p, ["A5"], "plan", "bases.main", [15, 4], "usa") && !P.applyPatch(p, ["A5"], "plan", "bases.o1", [15, 9], "usa"), "only the A5/A9 places the Main Base, and no Outposts in planning");
  ok(P.applyPatch(p, ["A5"], "plan", "step", 3, "usa") && p.step === 3 && !P.applyPatch(p, ["A5"], "plan", "bases.main", [15, 7], "usa"), "lock in locations: the bases can't change after");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 4, "usa"), "Build COAs needs at least one COA");
  P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "sweep"), "usa");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 4, "usa") && P.stepBlock(p, "usa") === "Build all three COAs.", "Build COAs needs all three COAs");
  P.applyPatch(p, ["A5"], "plan", "coas.1", P.newCoa("usa", "hop"), "usa"); P.applyPatch(p, ["A5"], "plan", "coas.2", P.newCoa("usa", "feint"), "usa");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 4, "usa") && P.stepBlock(p, "usa") === "Recommend one COA to the JFACC.", "Build COAs needs a recommendation");
  ok(!P.applyPatch(p, ["A2"], "plan", "pick.rec", 0) && P.applyPatch(p, ["A5"], "plan", "pick.rec", 0) && /★ Recommended/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas"})), "the A5/A9 recommends on Build COAs");
  ok(!P.applyPatch(p, ["A5"], "plan", "intel.likely", "x") && P.applyPatch(p, ["A5"], "plan", "step", 4, "usa"), "the enemy picture waits for the COAs");
  ok(!P.applyPatch(p, ["A5"], "plan", "coas.1", P.newCoa("usa", "base"), "usa") && P.applyPatch(p, ["A5"], "plan", "intel.likely", "x"), "the COAs lock; the A5/A9 writes the enemy COAs");
  {
    // the Intelligence main effort shows as soon as it is locked in, and ends when the day resolves (21 Dec 2026)
    const g0 = E.newGame({seed: 77}), base = Object.keys(E.view(g0, "usa").cells).length;
    const lk = Object.keys(E.view(g0, "usa", {mainEffort: "isr", meLock: true}).cells).length, un = Object.keys(E.view(g0, "usa", {mainEffort: "isr"}).cells).length;
    ok(lk > base && un === base, "Intelligence widens the map once locked in (" + base + " -> " + lk + " cells)");
    const r = E.resolve(g0, {usa: {units: {}, mainEffort: "isr", meLock: true}, china: {units: {}}});
    const nx = JSON.parse(JSON.stringify(r.state)); delete nx.meVis;
    ok(Object.keys(E.view(r.state, "usa").cells).length === Object.keys(E.view(nx, "usa").cells).length, "the Intelligence boost is gone the next day");
  }
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 5, "usa") && P.stepBlock(p, "usa") === "Pick the enemy's most likely and most dangerous COA.", "the enemy COAs need both picked");
  ok(P.applyPatch(p, ["A5"], "plan", "intel.ml", {sch: "hop", opt: "i:" + E.SCENARIO.islands[0].id}) && p.intel.ml.opt === "i:" + E.SCENARIO.islands[0].id && P.applyPatch(p, ["A5"], "plan", "intel.md", {sch: "base", opt: "nope"}) && p.intel.md.opt === "gar" && !P.applyPatch(p, ["A5"], "plan", "intel.md", {sch: "zzz"}), "enemy schemes are checked: any island, a bad option falls back");
  ok(P.enemyArrows(p, "usa").length === 2 && P.enemyArrows(p, "usa")[0].x.arrows.length > 0, "both enemy COAs draw arrows");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && !P.applyPatch(p, ["A2"], "plan", "step", 5) && P.applyPatch(p, ["A5"], "plan", "step", 5) && !P.applyPatch(p, ["A5"], "plan", "step", 6) && P.stepSeat(p) === "A5" && P.applyPatch(p, ["A5"], "plan", "pick.perk", "defend") && P.stepSeat(p) === "JFACC" && /Our perk/.test(P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab: "decide"})) && P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.stepSeat(p) === "", "the A5/A9 picks the perk, then the JFACC decides");
  ok(!P.applyPatch(p, ["A5"], "plan", "intel.likely", "y") && p.intel.likely === "x", "the enemy picture locks too");
  ok(!P.applyPatch(p, ["A5"], "plan", "pick.rec", 0), "the recommendation is locked after Build COAs");
  const B = P.basesOf(p, "usa"), x = P.expand("usa", {sch: "sweep", opt: "port"}, B);
  ok(x.arrows.every(a => a[0] === 15 && a[1] === 4), "the COA arrows start at the chosen Main Base");
  const xb = P.expand("usa", {sch: "base", opt: "main"}, B);
  ok(xb.arrows.some(a => a[4]) && xb.arrows.every(a => !a[4] || E.homeCell("china", a[2], a[3])), "Strike their base points at their coast, marked unknown");
  const ords = Array.from({length: 40}, () => P.blank().ord);
  ok(ords.every(o => o.slice().sort().join() === "0,1,2,3,4,5") && new Set(ords.map(o => o[0])).size > 1, "each plan shows the COAs and perks in its own shuffled order");
  ok(!E.catalog(E.newGame(1), "usa").some(c => /^item:/.test(c.item)), "no Munitions Resupply or Surge Sortie in Force Development");
  ok(/Risk Consideration/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas", tip: "coa:sweep"})) && !/<textarea[^>]*risk/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas"})), "Risk Consideration is read only");
  ok(["mission", "traits", "bases", "coas", "enemy", "decide", "perk"].every(tab => P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab}).length > 500), "every step draws");
  const mh = P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab: "mission"});
  ok(/hland usa/.test(mh) && /hland china/.test(mh) && !/pbase china/.test(mh), "mission analysis shades both home lands and shows no enemy base");
  const dh = P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab: "decide"});
  const dq = P.blank(); dq.step = P.SI.decide; dq.pick.perk = "air"; dq.coas[0] = P.newCoa("usa", "sweep"); dq.coas[1] = P.newCoa("usa", "hop"); dq.pick.rec = 1;
  const dqh = P.planHtml(dq, "usa", {seats: ["JFACC"], phase: "plan", tab: "decide", tent: {}});
  ok(!/dcard usa on/.test(dqh) && /Select a COA\./.test(dqh) && /★ A5\/A9 recommends/.test(dqh) && !/data-act="p-rec"/.test(dqh), "the JFACC starts with nothing selected; the recommendation is read only");
  ok((dqh.match(/class="dcard usa/g) || []).length === 2 && /pmapc/.test(dqh), "the Decision has a card per COA beside the full map");
  ok(p.pick.coa == null || (/ccard lockd/.test(dh) && !/class="dcard/.test(dh)), "once locked in, only the picked COA shows");
  ok(!/Islands:/.test(dqh) && !/<th>Islands<\/th>/.test(dqh), "no Islands line in the matrix");
  const q = P.blank(); q.step = 3; q.coas[0] = P.newCoa("usa", "sweep");
  ok(P.planHtml(q, "usa", {seats: ["A3"], phase: "plan", tab: "decide"}).indexOf("dcard") < 0, "a later step's tab can't be opened");
}
// Tanker refuel plans (Captain Russell, 21 Dec 2026): a tanker picks the aircraft it means to refuel; they are served first
{
  const g = E.newGame({seed: 3});
  const us = g.units.filter(u => u.side === "usa" && u.alive), tk = us.find(u => u.type === "kc46"), fs = us.filter(u => u.type === "f22");
  const extra = JSON.parse(JSON.stringify(fs[0])); extra.id = "u99"; extra.label = "F-22 9"; g.units.push(extra);
  const put = (u, x, y) => { u.x = x; u.y = y; u.parked = false; };
  put(tk, 5, 2); put(fs[0], 5, 1); put(fs[1], 5, 3); put(extra, 6, 2);
  g.units.forEach(u => { if (u.side === "china") u.alive = false; });   /* nothing shoots */
  ok(E.tankCap(g, "usa", tk) === 2, "a KC-46 refuels 2 aircraft a day");
  const v1 = E.validate(g, "usa", {units: {[tk.id]: {tank: [fs[0].id, fs[1].id, "u99"]}}});
  ok(v1.errors.some(e => /at most 2/.test(e)), "a refuel plan can't pass the tanker's capacity");
  ok(E.validate(g, "usa", {units: {[fs[0].id]: {tank: [fs[1].id]}}}).errors.some(e => /only a tanker/.test(e)), "only a tanker plans refuels");
  const r = E.resolve(g, {usa: {units: {[tk.id]: {tank: ["u99"]}}}, china: {units: {}}});
  const alive = id => r.state.units.find(u => u.id === id).alive;
  ok(alive("u99") && r.events.some(e => e.k === "refuel" && /F-22 9 as planned/.test(e.text)), "the planned aircraft is refuelled first");
  ok([fs[0].id, fs[1].id].filter(alive).length === 1, "the tanker's other slot goes to the next aircraft short of fuel; the third is lost");
}
// No sectors (Captain Russell, 19 Dec 2026): places by name, map injects on random hex areas
{
  ok(!("sectorOf" in E) && !("sectors" in E), "the sectors are gone");
  ok(E.placeOf(SC_ISL()[0][0], SC_ISL()[0][1]) === E.SCENARIO.islands[0].name, "an island cell is named for the island");
  ok(/coast/.test(E.placeOf(15, 4)) && /coast/.test(E.placeOf(0, 4)) && /sea/.test(E.placeOf(8, 0)), "home land is a coast, open water the sea");
  const g = E.newGame({seed: 9}); g.effects = [{k: "nostrike", area: [8, 5, 2, "hex"], from: 1, to: 2}, {k: "gps", area: [8, 5, 2, "hex"], from: 1, to: 1}];
  ok(E.noStrikeAt(g, 8, 5) && E.noStrikeAt(g, 9, 6) && !E.noStrikeAt(g, 13, 5), "the no-strike area is a hex patch");
  let areas = 0; for (let sd = 1; sd < 60 && areas < 3; sd++) { let h = E.newGame({seed: sd}); for (let t = 0; t < 13; t++) h = E.releaseInject(h).state; (h.effects || []).forEach(e => { if ((e.k === "gps" || e.k === "nostrike") && e.area && e.area[3] === "hex" && !("sector" in e)) areas++; }); }
  ok(areas >= 3, "GPS jamming and no-strike injects pick random hex areas");
}
// Wave 9 (Captain Russell, 19 Dec 2026): the satellite photo waits on the JFACC, then it fires
{
  const g = E.newGame({seed: 4}), air = g.units.find(u => u.side === "usa" && E.isAir(u));
  const o = {sat: [8, 6]};
  const keys = E.spendsOf(g, "usa", o).map(x => x.key);
  ok(keys.join() === "sat:8,6", "the satellite aim waits on the JFACC");
  ok(E.spendsOf(g, "usa", o).every(x => x.act && x.seat === "A2" && x.cost === 0), "it costs nothing and belongs to the A2/A6");
  const v0 = rawValidate(g, "usa", o);
  ok(!v0.orders.sat && v0.errors.some(e => /Satellite photo needs the JFACC/.test(e)), "without approval it isn't taken");
  const v1 = rawValidate(g, "usa", {...o, approve: {"sat:8,6": true}}), v2 = rawValidate(g, "usa", {...o, approve: {"sat:8,6": false}});
  {
    // Second look: both photos aimed at once, each waiting on its own approval (Captain Russell, 23 Dec 2026)
    const h = E.newGame({seed: 5}), one = rawValidate(h, "usa", {sat: [8, 6], sat2: [4, 4], approve: {"sat:8,6": true, "sat:4,4": true}});
    ok(one.orders.sat && !one.orders.sat2, "one photo a day without Second look, even with two aims");
    E.setPerk(h, "usa", "isr");
    const d = {sat: [8, 6], sat2: [4, 4], approve: {}}, ks = E.spendsOf(h, "usa", d).map(x => x.key);
    ok(ks.includes("sat:8,6") && ks.includes("sat:4,4") && rawValidate(h, "usa", d).errors.filter(e => /atellite photo needs/.test(e)).length === 2, "both aims wait on the JFACC together");
    d.approve = {"sat:4,4": true, "sat:8,6": true};
    const two = rawValidate(h, "usa", d); ok(two.orders.sat && two.orders.sat2, "both go through once approved");
    ok(E.satTake(h, "usa", d, [4, 4]) && d.sat2 === null && d.sat.join() === "8,6" && E.satLeft(h, "usa") === 1 && !("sat:4,4" in d.approve), "the second aim can be taken first; the other stays aimed");
    ok(E.satTake(h, "usa", d, [8, 6]) && E.satLeft(h, "usa") === 0 && d.sat.join() === "8,6" && E.satAreas(h, "usa").length === 2, "then the other, and both photos show");
    const h2 = E.newGame({seed: 5}); E.setPerk(h2, "usa", "isr");
    ok(rawResolve(h2, {usa: {sat: [8, 6], sat2: [4, 4], approve: {"sat:8,6": true, "sat:4,4": true}}, china: {}}).events.filter(e => e.k === "sat" && e.side === "usa").length === 2, "both approved aims are taken when the day resolves");
  }
  ok(v1.orders.sat && v1.orders.sat.join() === "8,6" && !v2.orders.sat && !v2.errors.length, "approved fires; denied drops quietly");
  const r = rawResolve(g, {usa: {sat: [1, 5]}, china: {}});
  ok(!E.satUsed(r.state, "usa") && Object.keys(r.state.known.usa).length === Object.keys(E.resolve(g, {}).state.known.usa).length, "an unapproved photo is never taken at day end");
}
// Funding never goes negative (Captain Russell, 19 Dec 2026): no approval past what is left
{
  const g = E.newGame({seed: 6}), have = g.supply.usa, dc = E.UNITS.decoy.cost, n = Math.floor(have / dc) + 2;
  const buyA2 = Array.from({length: n}, (_, i) => ({id: "d" + i, item: "unit:decoy", at: "usa-main"}));
  const o = {buyA2, approve: {}};
  const xs = E.spendsOf(g, "usa", o);
  xs.forEach(x => { if (!E.approveBlock(g, "usa", o, x)) o.approve[x.key] = true; });
  ok(E.approvedSpend(g, "usa", o) <= have && E.budgetLeft(g, "usa", o).sup >= 0, "approving one by one stops at the supply left");
  ok(/Not enough supply/.test(E.approveBlock(g, "usa", o, xs[xs.length - 1])), "the next one says there isn't enough supply");
  const o2 = {buyA2, approve: {}}; xs.forEach(x => { o2.approve[x.key] = true; });
  const keep = {}; keep[xs[0].key] = true;
  const back = E.trimApprovals(g, "usa", o2, keep);
  ok(back.length && E.approvedSpend(g, "usa", o2) <= have && o2.approve[xs[0].key] === true, "the host takes back approvals past the budget and keeps the locked-in ones");
  ok(/Not enough supply/.test(E.approveBlock(g, "usa", {buyA2, approve: {}}, xs[0], {sup: have})), "promised but unconfirmed picks count against what is left");
}
// ---------- 22 Dec 2026: Outposts are built, bases can be destroyed, COA abilities, odds in percent ----------
{
  const quiet = (g) => { g.lastInject = 99; return g; };
  const clear = (g, keep = []) => g.units.forEach(u => { if (!keep.includes(u.id) && E.UNITS[u.type].kind !== "space") u.alive = false; });
  // building an Outpost
  let g = quiet(real({ seed: 120 }));
  ok(Object.keys(g.bases).length === 2 && g.research.usa === 3 && E.researchFor(g, "usa").total === 2 && E.incomeFor(g, "usa").total === 8, "a side starts with its Main Base alone: 8 supply and 2 RP a day, 3 RP on hand");
  ok(E.outpostWhy(g, "usa", 14, 10) === "" && /must hold/.test(E.outpostWhy(g, "usa", 8, 6)) && /home land/.test(E.outpostWhy(g, "usa", 6, 1)) && /2 cells/.test(E.outpostWhy(g, "usa", 14, 5) || E.outpostWhy(g, "usa", 15, 6)) && E.outpostCells(g, "usa").length > 5, "an Outpost goes on home land, 2 cells from another base, not on an island nobody holds");
  // an engineer team builds it (24 Dec 2026): start one day, open at the end of the next
  const team = (g, s = "usa") => g.units.find(u => u.side === s && E.UNITS[u.type].eng && u.alive);
  const put = (g, x, y, s) => { const t = team(g, s); t.x = x; t.y = y; return t; };
  const work = (g, s) => ({ [s || "usa"]: { units: { [team(g, s).id]: { op: true } } } });
  ok(E.validate(g, "usa", { buy: [{ id: "o", item: "bld:outpost", at: "cell:14,10" }] }).errors.length === 1 && !E.catalog(g, "usa").some(c => c.item === "bld:outpost"), "an Outpost can't be bought");
  ok(E.catalog(g, "usa").some(c => c.item === "unit:redhorse") && E.catalog(g, "china").some(c => c.item === "unit:cneng") && !E.catalog(g, "china").some(c => c.item === "unit:redhorse"), "each side buys its own engineer team");
  ok(/base already/.test(E.validate(g, "usa", okAll(g, "usa", work(g).usa)).errors[0] || ""), "no Outpost beside the Main Base");
  ok(E.seatOrders(g, "A4/A7", team(g).id) !== false && E.approverOf(E.spendsOf(g, "usa", work(g).usa)[0].item || "op") !== undefined, "the A4/A7 orders the team");
  ok(E.moveCells(g, team(g)).every(c => E.dist(c[0], c[1], team(g).x, team(g).y) <= 2), "the team drives 2 cells over land");
  put(g, 14, 10);
  ok(E.spendsOf(g, "usa", work(g).usa)[0].cost === 5 && /approval/.test(E.validate(g, "usa", { units: work(g).usa.units, approve: {} }).errors[0]), "starting an Outpost costs 5 and waits for approval");
  let r = E.resolve(g, work(g));
  const fwd = (st, s = "usa") => Object.values(st.bases).filter(b => b.side === s && b.kind === "forward" && !b.out);
  ok(team(r.state).work && !fwd(r.state).length && r.state.supply.usa === g.supply.usa - 5 + 8, "day 1: the work starts and is paid, nothing is open yet");
  ok(E.moveCells(r.state, team(r.state)).every(c => c[0] === 14 && c[1] === 10) && E.validate(r.state, "usa", okAll(r.state, "usa", work(r.state).usa)).errors.length === 1, "a team at work can't drive off or start again");
  const lost = structuredClone(r.state); team(lost).alive = false;
  ok(!fwd(E.resolve(quiet(lost), {}).state).length, "no team, no Outpost");
  const mid = r.state; r = E.resolve(quiet(mid), {});
  const op = fwd(r.state)[0];
  ok(op && op.x === 14 && op.y === 10 && op.hp === E.BASE_HP.forward && !team(r.state).work && E.incomeFor(r.state, "usa").total === 10, "day 2: the Outpost opens, pays 2 supply a day, and the team is free");
  ok(E.researchFor(r.state, "usa").total === 2, "an Outpost sends no research points");
  ok(E.validate(r.state, "usa", okAll(r.state, "usa", work(r.state).usa)).errors.length === 1, "no second Outpost on the same cell");
  const s2 = structuredClone(r.state); E.addOutpost(s2, "usa", 13, 2); E.addOutpost(s2, "usa", 15, 0); put(s2, 15, 13);
  ok(E.validate(s2, "usa", okAll(s2, "usa", work(s2).usa)).errors.some(e => /at most|Three|3/.test(e)), "at most " + E.OUTPOST_MAX + " Outposts");
  const sc = quiet(real({ seed: 122 })); E.setPerk(sc, "usa", "sustain"); put(sc, 14, 10);
  ok(E.resolve(sc, work(sc)).state.supply.usa === sc.supply.usa - 3 + 8, "Fast builders: an Outpost costs 3");
  // by air: the airlifter carries the team alone, to an island a garrison holds
  for (const [s, home] of [["usa", "usa-main"], ["china", "cn-main"]]) {
    const f = quiet(real({ seed: 123 })), t = team(f, s), al = f.units.find(u => u.side === s && E.UNITS[u.type].role === "Airlift"), gar = f.units.find(u => u.side === s && u.type === "garrison");
    ok(E.loadWhy(f, s, al, [t.id]) === "" && /whole airlifter/.test(E.loadWhy(f, s, al, [t.id, gar.id])), s + ": the team flies alone");
    E.lockCargo(f, s, al.id, [t.id]);
    ok(t.aboard === al.id && E.aboardSam(f, al) === t, s + ": the team is aboard");
    const isl = E.SCENARIO.islands[1], land = isl.cells.find(c => E.landingOk(c[0], c[1], f));
    al.x = land[0]; al.y = land[1]; al.parked = false;
    const lift = { [s]: { units: { [al.id]: { lift: t.id } } } };
    ok(E.validate(f, s, lift[s]).errors.some(e => /must hold/.test(e)), s + ": not onto an island nobody holds");
    gar.x = land[0]; gar.y = land[1]; f.islands[isl.id].holder = s;
    let q = E.resolve(f, lift); const t2 = team(q.state, s);
    ok(!t2.aboard && t2.x === land[0] && t2.y === land[1], s + ": the team lands");
    q = E.resolve(quiet(q.state), work(q.state, s)); ok(team(q.state, s).work, s + ": it starts work on the island");
    const g2 = structuredClone(q.state); g2.units.filter(u => u.type === "garrison").forEach(u => { u.alive = false; });
    g2.islands[isl.id].holder = null;
    const w = E.resolve(quiet(g2), {}).state; ok(!fwd(w, s).length && team(w, s).work, s + ": with the garrison gone the Outpost waits");
    q = E.resolve(quiet(q.state), {}); ok(fwd(q.state, s).length === 1 && fwd(q.state, s)[0].x === land[0], s + ": the island Outpost opens");
  }
  // engineers repair bases (24 Dec 2026)
  for (const s of ["usa", "china"]) {
    const fix = (g) => ({ [s]: { units: { [team(g, s).id]: { fix: true } } } }), errs = (g, o) => E.validate(g, s, okAll(g, s, o[s])).errors;
    const h = quiet(real({ seed: 131 })), mb = h.bases[s === "usa" ? "usa-main" : "cn-main"]; put(h, mb.x, mb.y, s);
    ok(/Nothing to repair/.test(errs(h, fix(h))[0] || ""), s + ": no repair on a healthy base");
    mb.runway = "cratered"; mb.hp = 5;
    const off = structuredClone(h); put(off, mb.x + (s === "usa" ? 1 : -1), mb.y, s); off.bases = structuredClone(h.bases);
    ok(/on one of your bases/.test(errs(off, fix(off))[0] || ""), s + ": the team must stand on the base");
    ok(E.spendsOf(h, s, fix(h)[s])[0].cost === 2 && E.spendsOf(h, s, fix(h)[s])[0].by === "JFACC" && !errs(h, fix(h)).length, s + ": a repair costs 2, approved by the JFACC");
    const none = E.resolve(quiet(structuredClone(h)), {}).state;
    ok(none.bases[mb.id].runway === "cratered" && none.bases[mb.id].hp === 5, s + ": nothing repairs itself without engineers");
    let q = E.resolve(quiet(structuredClone(h)), fix(h)).state, b1 = q.bases[mb.id];
    ok(b1.runway === "cratered" && team(q, s).work.fix === mb.id && q.supply[s] === h.supply[s] - 2 + 8 && E.moveCells(q, team(q, s)).length <= 1 && errs(q, fix(q)).length === 1, s + ": the first day the team works, is paid and stays put");
    const gone = structuredClone(q); team(gone, s).alive = false;
    ok(E.resolve(quiet(gone), {}).state.bases[mb.id].runway === "cratered", s + ": the repair is lost with the team");
    const back = structuredClone(q); team(back, s).work.turn = back.turn;   // what a new hit does
    ok(E.resolve(quiet(back), {}).state.bases[mb.id].runway === "cratered", s + ": work set back a day isn't done today");
    q = E.resolve(quiet(q), {}).state;
    ok(q.bases[mb.id].runway === "open" && q.bases[mb.id].hp === 7 && !team(q, s).work && Object.keys(q.bases).length === 2, s + ": the next day the runway opens, 2 hit points are back and the team is free");
    q = E.resolve(quiet(E.resolve(quiet(q), fix(q)).state), {}).state;
    ok(q.bases[mb.id].hp === E.BASE_HP.main, s + ": repairs never pass full hit points");
    const fast = structuredClone(h); fast.upgrades[s].done.rrr = true;
    const f1 = E.resolve(quiet(fast), fix(fast)).state;
    ok(E.fixCost(fast, s) === 1 && f1.bases[mb.id].runway === "open" && f1.bases[mb.id].hp === 7 && !team(f1, s).work, s + ": Rapid runway repair finishes the same day for 1");
  }
  // hitting an Outpost: 3 hit points, 8 VP, its buildings go with it
  const strike = (coa) => {
    const q = quiet(E.newGame({ seed: 124 })); if (coa) E.setPerk(q, "usa", coa);
    const b = byLabel(q, "usa", "B-2 1"); clear(q, [b.id]); b.x = 4; b.y = 9; b.parked = false; b.salvos = 1;
    q.bases["cn-south"].hp = 1; q.buildings.push({ id: "bx", side: "china", kind: "radar", place: "cn-south", x: 4, y: 8, alive: true, built: 0 });
    q.supply.china = 10;
    for (let sd = 0; sd < 30; sd++) { q.seed = "s" + sd; const z = E.resolve(q, { usa: { units: { [b.id]: { salvo: { x: 4, y: 8, target: "cn-south" } } } } }); if (z.events.some(e => e.k === "basefall")) return z; }
    return null;
  };
  r = strike();
  ok(r && !r.state.bases["cn-south"] && r.state.vp.usa >= E.SCORE.outpost && !r.state.buildings.some(b => b.id === "bx" && b.alive), "an Outpost at 0 hit points is destroyed with its buildings for " + E.SCORE.outpost + " VP");
  ok(r && !r.events.some(e => e.k === "burn"), "no stockpile burned without the Strike COA");
  const rb = strike("strike");
  ok(rb && rb.events.some(e => e.k === "burn") && rb.state.supply.china === r.state.supply.china - 2, "Strike COA: a hit on an enemy base also burns 2 supply");
  // a Main Base destroyed ends the match on the spot (Captain Russell, 24 Dec 2026)
  {
    const q = quiet(E.newGame({ seed: 125 }));
    const b = byLabel(q, "usa", "B-2 1"), m = q.bases["cn-main"]; clear(q, [b.id]); b.x = m.x + 1; b.y = m.y; b.parked = false; b.salvos = 1; m.hp = 1;
    let z = null;
    for (let sd = 0; sd < 30 && !z; sd++) { q.seed = "k" + sd; const y = E.resolve(q, { usa: { units: { [b.id]: { salvo: { x: m.x, y: m.y, target: "cn-main" } } } } }); if (y.events.some(e => e.k === "basefall")) z = y; }
    ok(z && z.state.over && z.state.winner === "usa" && z.state.wonBy === "base", "a Main Base at 0 ends the match and its attacker wins");
    ok(z && z.state.turn === q.turn && z.events[z.events.length - 1].k === "end" && !z.events.some(e => e.k === "income" || e.k === "arrive" || /at the end/.test(e.text)), "nothing later that day is played or scored");
    ok(z && /China's Main Base is destroyed/.test(E.resultOf(z.state)) && E.view(z.state, "china").wonBy === "base", "every screen can say how it was won");
    { const p = JSON.parse(JSON.stringify(q)); p.vp.china = 90; const y = E.resolve(p, { usa: { units: { [b.id]: { salvo: { x: m.x, y: m.y, target: "cn-main" } } } } }); ok(y.state.winner === "usa", "even when it is behind on points"); }
    { const p = quiet(E.newGame({ seed: 125 })), um = p.bases["usa-main"], cm = p.bases["cn-main"], u = byLabel(p, "usa", "B-2 1"), c = byLabel(p, "china", "H-6K 1"); clear(p, [u.id, c.id]);
      u.x = cm.x + 1; u.y = cm.y; c.x = um.x - 1; c.y = um.y; u.parked = c.parked = false; u.salvos = c.salvos = 1; um.hp = cm.hp = 1; p.vp.china = 90; let y = null;
      for (let sd = 0; sd < 60 && !(y && y.state.bases["usa-main"].out && y.state.bases["cn-main"].out); sd++) { p.seed = "b" + sd; y = E.resolve(p, { usa: { units: { [u.id]: { salvo: { x: cm.x, y: cm.y, target: "cn-main" } } } }, china: { units: { [c.id]: { salvo: { x: um.x, y: um.y, target: "usa-main" } } } } }); }
      ok(y.state.over && y.state.wonBy === "points" && y.state.winner === "china", "both Main Bases down in one exchange: the points decide"); }
    { const e = E.endNow(E.newGame({ seed: 3 })).state; ok(e.over && e.wonBy === "points", "a match ended early is won on points"); }
  }
  // Seize: a garrison holds the day it lands
  {
    const land = (coa) => { const q = quiet(E.newGame({ seed: 9 })); if (coa) E.setPerk(q, "usa", coa); const c = place(q, "usa", "C-17 1", 8, 5); pack(q, c); return E.resolve(q, { usa: { units: { [c.id]: { to: [8, 7], drop: true } } } }).state; };
    ok(land("seize").islands.center.holder === "usa" && land("air").islands.center.holder !== "usa", "Seize COA: the island is held, and scored, the day the garrison lands");
  }
  // ISR: two photos a day
  {
    const q = E.newGame({ seed: 12 }); E.setPerk(q, "usa", "isr");
    ok(E.satLeft(q, "usa") === 2 && E.satLeft(q, "china") === 1 && E.satShot(q, "usa", [2, 2]) && E.satLeft(q, "usa") === 1 && E.satShot(q, "usa", [4, 8]) && !E.satShot(q, "usa", [8, 6]) && E.satShots(E.satTaken(q, "usa")).length === 2, "ISR COA: two photos a day, then none");
    ok(E.view(q, "usa").satLeft === 0 && E.view(q, "china").satLeft === 1, "the view says how many photos are left");
  }
  // Scramble: a parked fighter shoots at an enemy aircraft within 2 cells
  {
    const go = (coa) => { const q = quiet(E.newGame({ seed: 131 })); if (coa) E.setPerk(q, "usa", coa); const f = byLabel(q, "usa", "F-22 1"), e = byLabel(q, "china", "H-6K 1"); clear(q, [f.id, e.id]); e.x = f.x - 2; e.y = f.y; e.parked = false; return E.resolve(q, {}).events.some(x => /scrambles/.test(x.text)); };
    ok(go("defend") && !go("air") && !go(null), "Defend COA: a parked fighter scrambles at an aircraft 2 cells away; without it, it can't shoot");
  }
  // Aces: a kill makes the fighter an ace, +15 points from then on
  {
    const q = quiet(E.newGame({ seed: 132 })); E.setPerk(q, "usa", "air");
    const f = byLabel(q, "usa", "F-22 1"), e = byLabel(q, "china", "WZ-7 1"); clear(q, [f.id, e.id]); f.x = 8; f.y = 4; f.parked = false; e.x = 7; e.y = 4; e.parked = false; e.hp = 1;
    const p0 = E.odds(q, f, e, "aa", {}).pct; let z = null;
    for (let sd = 0; sd < 20 && !z; sd++) { q.seed = "a" + sd; const y = E.resolve(q, { usa: { units: { [f.id]: { to: [8, 4] } } }, china: { units: { [e.id]: { to: [7, 4] } } } }); if (y.events.some(x => x.k === "ace")) z = y; }
    const j = z && byLabel(z.state, "china", "J-20 1"), a = z && byLabel(z.state, "usa", "F-22 1");
    if (j) { j.alive = true; j.x = 7; j.y = 4; j.parked = false; }
    const o = z && E.odds(z.state, a, j, "aa", {}), n = z && (a.ace = false, E.odds(z.state, a, j, "aa", {}));
    ok(z && o.pct - n.pct === 15, "Air COA: an ace hits 15% more often (" + (n && n.pct) + "% to " + (o && o.pct) + "%), " + p0);
  }
  // odds explain themselves in percent
  {
    const q = E.newGame({ seed: 133 }), us = q.units.filter(u => u.side === "usa"), cn = q.units.filter(u => u.side === "china"); let good = 0, bad = 0;
    us.filter(u => /f22|f35|patriot/.test(u.type)).forEach(u => cn.filter(E.isAir).forEach(e => { const o = E.odds(q, u, e, E.UNITS[u.type].sam ? "sam" : "aa", {}); if (o.steps && o.steps.reduce((n, s) => n + s[1], 0) === o.pct) good++; else bad++; }));
    ok(good > 10 && !bad, "every hit chance is a starting chance plus percent changes that add up");
  }
}
function SC_ISL() { return E.SCENARIO.islands[0].cells; }
// ---------- 30. random maps (Captain Russell, 19 Dec 2026) ----------
{
  const M = require("../storm-front/mapgen.js");
  globalThis.SFEngine = E; const Bot = require("../storm-front/bot.js");
  const keyOf = c => c[0] + "," + c[1];
  let made = 0, fairOk = true, shapeOk = true, nsThin = true, sameTwice = true, groundOk = true;
  for (const layout of M.LAYOUTS) for (const n of [2, 3, 4]) for (let s = 0; s < 12; s++) {
    const m = M.generate({ seed: "rt" + s, layout, n }); if (!m) continue; made++;
    if (JSON.stringify(M.generate({ seed: "rt" + s, layout, n }).islands) !== JSON.stringify(m.islands)) sameTwice = false;
    if (m.islands.length !== n || m.bases.length !== 2 || !m.spots || m.layout !== layout) shapeOk = false;
    const f = m.fair, sum = a => a.reduce((x, y) => x + y, 0);
    if (Math.abs(sum(f.usa) - sum(f.china)) > n + 1 || f.usa.concat(f.china).some(d => d < 3 || d > 12)) fairOk = false;
    if (layout === "ns" && (f.land.usa > 35 || f.land.china > 35)) nsThin = false;
    E.useMap({ seed: "rt" + s, layout, n });
    const land = {}; ["usa", "china"].forEach(sd => m.coast[sd].forEach(c => { land[keyOf(c)] = sd; }));
    for (const b of m.bases) if (land[keyOf([b.x, b.y])] !== b.side) groundOk = false;
    for (const i of m.islands) for (const c of i.cells) if (land[keyOf(c)] || !E.islandAt(c[0], c[1])) groundOk = false;
    for (const c of m.tiles.city) if (!E.cityAt(c[0], c[1])) groundOk = false;
  }
  E.useMap(null);
  ok(made === 4 * 3 * 12, "a random map is made for every layout and island count");
  ok(sameTwice, "the same seed always makes the same map");
  ok(shapeOk, "each random map has the asked layout, island count and a Main Base each");
  ok(fairOk, "every island is 3 to 12 steps from each Main Base and the totals stay within the loose fairness limit");
  ok(nsThin, "north / south home lands are thinner (35 cells or fewer)");
  ok(groundOk, "bases sit on their own home land, islands at sea, cities where the engine reads them");
  ok(E.SCENARIO.islands.length === 3 && E.SCENARIO.islands[0].name === "Banoka Island" && E.mapKey() === "classic", "switching back puts the Classic map back exactly");
  const spec = { seed: "rt-play", layout: "nwse", n: 4 };
  let g = rawNew({ seed: 9, map: spec }), rejected = 0;
  ok(g.map && g.map.layout === "nwse" && g.map.n === 4 && Object.keys(g.islands).length === 4, "a new game keeps its map spec and its islands");
  const v = E.view(g, "usa"); E.useMap(null);
  ok(v.map && v.map.seed === "rt-play" && E.stateFromView(v).map.seed === "rt-play" && E.mapKey() !== "classic", "a view carries the map, and reading it switches to that map");
  E.setCoa(g, "usa", Bot.pickCoa("balanced")); E.setPerk(g, "usa", Bot.pickPerk("balanced")); E.setCoa(g, "china", Bot.pickCoa("aggressive")); E.setPerk(g, "china", Bot.pickPerk("aggressive"));
  while (!g.over) {
    const o = {}; for (const sd of E.SIDES) { o[sd] = Bot.orders(g, sd, { seed: 3, style: sd === "usa" ? "balanced" : "aggressive" }); if (E.validate(g, sd, o[sd]).errors.length) rejected++; }
    E.useMap(null); g = E.resolve(g, o).state;
  }
  ok(g.over && rejected === 0, "computer staffs play a random map to the end with no rejected orders");
  E.useMap(null);
}

/* wave 14: a garrison moves 1 cell a day, only on its own island */
{
  const g = real({ seed: 77 });
  const isl = SC.islands[0], c = isl.cells[0];
  g.units.push({ id: "gm", type: "garrison", side: "usa", label: "Garrison 9", hp: 2, x: c[0], y: c[1], parked: false, alive: true });
  const cells = E.moveCells(g, g.units[g.units.length - 1], { units: {} });
  ok(cells.length > 0, "a garrison can move on its island");
  ok(cells.every(p => E.dist(p[0], p[1], c[0], c[1]) <= 1 && E.islandAt(p[0], p[1]) && E.islandAt(p[0], p[1]).id === isl.id), "a garrison moves at most 1 cell and never off its island");
}
/* island bonuses dealt at random each game (Captain Russell, 20 Dec 2026) */
{
  const keys = Object.keys(E.ISL_BONUS);
  ok(keys.length === 7, "there are 7 island bonuses");
  const seen = {}; let dealtOk = true;
  for (let i = 0; i < 60; i++) {
    const g = rawNew({ seed: "perk" + i }); const p = g.perks;
    const vals = Object.values(p); vals.forEach(v => seen[v] = 1);
    if (!p || vals.length !== 3 || new Set(vals).size !== 3 || vals.some(v => !E.ISL_BONUS[v])) dealtOk = false;
    if (SC.islands.some(isl => isl.bonus !== p[isl.id])) dealtOk = false;
  }
  ok(dealtOk, "each game deals a different bonus to every island and the scenario shows it");
  ok(Object.keys(seen).length === keys.length, "every bonus turns up over 60 games");
  const a = rawNew({ seed: "same-perks" }), b = rawNew({ seed: "same-perks" });
  ok(JSON.stringify(a.perks) === JSON.stringify(b.perks), "the same seed deals the same bonuses");
  const v = E.view(a, "usa"); E.useMap(null);
  ok(JSON.stringify(E.stateFromView(v).perks) === JSON.stringify(a.perks), "a view carries the bonuses");
  E.view(a, "usa"); ok(SC.islands.every(isl => isl.bonus === a.perks[isl.id]), "reading a game puts its bonuses on the islands");
  E.useMap(null); ok(SC.islands[1].bonus === "port" && SC.islands[1].income === 2 && E.mapKey() === "classic", "with no deal the Classic bonuses come back");
  /* each bonus does what it says */
  const hold = (g, id, side) => { g.islands[id].holder = side; };
  const set = { north: "lab", center: "capital", south: "ground" };
  let g = rawNew({ seed: 5, perks: set });
  hold(g, "north", "usa");
  ok(E.researchFor(g, "usa").total === E.researchFor(g, "china").total + 1, "a research station adds 1 research point a day");
  const s0 = E.satBox(g, "usa", [8, 6])[2]; hold(g, "south", "usa");
  ok(E.satBox(g, "usa", [8, 6])[2] === s0 + 1, "a ground station widens the satellite photo by one ring");
  g = rawNew({ seed: 5, perks: { north: "radar", center: "stockpile", south: "fuel" } });
  ok(E.islandBonus(SC.islands[1]).indexOf("Stockpile") === 0 && E.islandBonus(SC.islands[0]).indexOf("Radar") === 0 && SC.islands.every(i => E.islandPerk(i).indexOf(E.islandVp(i) + " VP a day, ") === 0), "labels name each bonus");
}

// A4/A7 work (Captain Russell, 21 Dec 2026): SAM posture, munitions and airlifting a SAM
{
  const pin = (g) => { g.lastInject = 99; return g; };
  ok(E.SAM_MODE_KEYS.join() === "sensors,stealth,scoot" && /Enhanced Sensors/.test(E.SAM_MODES.sensors.name) && /Stealth/.test(E.SAM_MODES.stealth.name) && /Hit and Run/.test(E.SAM_MODES.scoot.name), "three SAM postures with his names");
  const g = pin(E.newGame({ seed: 31 })), pat = byLabel(g, "usa", "Patriot 1");
  ok(pat.mode === "sensors" && E.magOf(pat) === (E.UNITS.patriot.mag || 4), "a SAM starts in Enhanced Sensors with a full magazine");
  ok(E.samMode({ mode: "silent" }) === "stealth" && E.samMode({ mode: "active" }) === "sensors", "old Active / Silent read as Enhanced Sensors / Stealth");
  ok(!E.validate(g, "usa", { units: { [pat.id]: { mode: "stealth" } } }).errors.length && E.validate(g, "usa", { units: { [byLabel(g, "usa", "F-22 1").id]: { mode: "stealth" } } }).errors.length, "only a SAM takes a posture");
  const r1 = E.resolve(g, { usa: { units: { [pat.id]: { mode: "stealth" } } } });
  const p1 = r1.state.units.find(u => u.id === pat.id);
  ok(p1.mode === "stealth" && E.samHidden(r1.state, p1), "a Stealth SAM is hidden");
  p1.shot = r1.state.turn - 1;
  ok(!E.samHidden(r1.state, p1), "a Stealth SAM that fired is seen through the next day");
  // a posture is locked in like the main effort: at once, and only once a day
  const g5 = pin(E.newGame({ seed: 35 })), p5 = byLabel(g5, "usa", "Patriot 2");
  ok(E.lockPosture(g5, "usa", p5.id, "stealth") && p5.mode === "stealth" && E.samHidden(g5, p5), "a locked-in Stealth posture hides the SAM at once");
  ok(!E.lockPosture(g5, "usa", p5.id, "sensors") && p5.mode === "stealth", "a locked posture can't change the same day");
  ok(!E.validate(g5, "usa", { units: { [p5.id]: { mode: "sensors" } } }).orders.units[p5.id] || !E.validate(g5, "usa", { units: { [p5.id]: { mode: "sensors" } } }).orders.units[p5.id].mode, "an order can't undo a locked posture");
  ok(!E.lockPosture(g5, "china", p5.id, "scoot") && !E.lockPosture(g5, "usa", byLabel(g5, "usa", "F-22 1").id, "scoot"), "only your own SAMs lock a posture");
  const r5 = E.resolve(g5, { usa: { units: {} } }), q5 = r5.state.units.find(u => u.id === p5.id);
  ok(q5.mode === "stealth" && !E.postureLocked(r5.state, q5) && E.lockPosture(r5.state, "usa", q5.id, "scoot"), "the next day the posture can change again");
  // ammo: a SAM out of missiles can't fire; a reload fills it
  const g2 = pin(E.newGame({ seed: 32 })), p2 = byLabel(g2, "usa", "Patriot 1");
  p2.ammo = 0;
  ok(E.magOf(p2) === 0, "a SAM can run dry");
  ok(E.reloadsFor(g2, "usa") === 2, "two reloads a day with no munitions storage");
  const v2 = E.validate(g2, "usa", { units: {}, reload: [p2.id] });
  ok(!v2.errors.length && v2.orders.reload.length === 1, "the A4/A7 reloads an empty SAM");
  ok(E.validate(g2, "usa", { units: {}, reload: [byLabel(g2, "usa", "Patriot 2").id] }).errors.length, "a full SAM takes no reload");
  ok(E.validate(g2, "usa", { units: {}, reload: [p2.id, p2.id] }).errors.length, "one reload per unit a day");
  const r2 = E.resolve(g2, { usa: { units: {}, reload: [p2.id] } });
  ok(E.magOf(r2.state.units.find(u => u.id === p2.id)) === (E.UNITS.patriot.mag || 4), "the reload fills the SAM");
  ok(E.SEATS.find(q => q.id === "A4/A7").team.indexOf("reload") >= 0, "reloads are the A4/A7's");
  // airlift a SAM to a held island
  const g3 = pin(E.newGame({ seed: 33 })), c17 = byLabel(g3, "usa", "C-17 1"), p3 = byLabel(g3, "usa", "Patriot 1");
  const spot = E.moveCells(g3, c17).find(([x, y]) => E.islandAt(x, y) && E.landingOk(x, y, g3)), isl = spot && E.islandAt(spot[0], spot[1]);
  if (spot) {
    ok(E.validate(g3, "usa", { units: { [c17.id]: { to: spot, lift: p3.id } } }).errors.some(e => /load it first/.test(e)), "a SAM must be loaded and locked in first");
    ok(E.validate(g3, "usa", { units: { [c17.id]: { to: spot, load: p3.id, lift: p3.id } } }).errors.length, "a SAM goes only to an island your side holds");
    g3.islands[isl.id].holder = "usa";
    const v3 = E.validate(g3, "usa", { units: { [c17.id]: { to: spot, load: p3.id, lift: p3.id } } });
    ok(!v3.errors.length && v3.orders.units[c17.id].lift === p3.id, "the DIRMOBFOR airlifts a SAM to a held island");
    ok(E.validate(g3, "usa", { units: { [c17.id]: { to: spot, load: p3.id, lift: p3.id }, [p3.id]: { to: E.moveCells(g3, p3)[0] } } }).errors.length || !E.moveCells(g3, p3).length, "an airlifted SAM can't also move itself");
    const r3 = E.resolve(g3, { usa: { units: { [c17.id]: { to: spot, load: p3.id, lift: p3.id } } } });
    const q3 = r3.state.units.find(u => u.id === p3.id);
    ok(q3.x === spot[0] && q3.y === spot[1] && !q3.aboard, "the SAM lands with the airlifter");
    ok(r3.events.filter(e => e.unit === p3.id && e.k === "move").every(e => e.carrier === c17.id) && r3.events.some(e => e.unit === p3.id && e.land), "a carried SAM's events name its airlifter, so the playback never flies it by itself");
    { const g5 = pin(E.newGame({ seed: 33 })), a5 = byLabel(g5, "usa", "C-17 1"), s5 = byLabel(g5, "usa", "Patriot 1");
      ok(E.lockCargo(g5, "usa", a5.id, s5.id) && s5.aboard === a5.id, "locking in a SAM packs it aboard at once");
      ok(E.validate(g5, "usa", { units: { [a5.id]: { to: spot, drop: true } } }).errors.some(e => /no garrison aboard/.test(e)), "with a SAM aboard there is no garrison to land");
      ok(E.validate(g5, "usa", { units: { [s5.id]: { mode: "stealth" } } }).errors.length, "a packed SAM takes no orders");
      const r5 = E.resolve(g5, { usa: { units: { [a5.id]: { to: spot } } } }), q5 = r5.state.units.find(u => u.id === s5.id);
      ok(q5.x === spot[0] && q5.y === spot[1] && q5.aboard === a5.id, "without a deliver order it stays aboard and rides along");
      ok(!E.visibility(r5.state, "china", null).units[s5.id], "a packed SAM can't be seen"); }
    ok(E.validate(r3.state, "usa", { units: { [c17.id]: { lift: byLabel(r3.state, "usa", "Patriot 2").id } } }).errors.length, "the airlifter must go home to load again");
  } else ok(false, "found an island cell for the airlift test");
  // Hit and Run: a SAM that fires moves to a next cell
  const g4 = pin(E.newGame({ seed: 34 })), p4 = byLabel(g4, "usa", "Patriot 1"), j = byLabel(g4, "china", "J-20 1");
  const nb = E.hexNeighbors ? E.hexNeighbors(p4.x, p4.y) : [];
  const tgt = nb.find(([x, y]) => x >= 0 && y >= 0) || [p4.x, p4.y];
  j.x = tgt[0]; j.y = tgt[1]; j.parked = false;
  const r4 = E.resolve(g4, { usa: { units: { [p4.id]: { mode: "scoot" } } } });
  const q4 = r4.state.units.find(u => u.id === p4.id);
  const fired = r4.events.some(e => e.k === "sam" && e.side === "usa") || q4.shot != null;
  ok(!fired || q4.x !== p4.x || q4.y !== p4.y, "a Hit and Run SAM moves to a next cell after it fires");
  ok(!fired || E.magOf(q4) < (E.UNITS.patriot.mag || 4), "each shot uses a missile");
}


// USA ACE strip (Captain Russell, 21 Dec 2026): a US garrison builds it on its island, 3 supply, JFACC approves
{
  const pin = (g) => { g.lastInject = 99; return g; };
  const g = pin(E.newGame({ seed: 41 })), isl = E.SCENARIO.islands[0], cell = isl.cells.find(([x, y]) => E.landingOk(x, y)) || isl.cells[0];
  const mk = (gg, side, at) => { const u = { id: "tg" + (gg.nextId++), side, type: "garrison", label: "Garrison 1", x: at[0], y: at[1], hp: 2, alive: true }; gg.units.push(u); return u; };
  const gu = mk(g, "usa", cell); g.islands[isl.id].holder = "usa";
  ok(E.BUILDINGS.ace && E.BUILDINGS.ace.cost === 3 && !E.catalog(g, "usa").some(c => c.item === "bld:ace"), "the ACE strip costs 3 and isn't in Force Development");
  const v = E.validate(g, "usa", { units: { [gu.id]: { ace: true } } });
  ok(!v.errors.length && v.orders.units[gu.id].ace, "a US garrison on a held island builds an ACE strip");
  ok(E.spendsOf(g, "usa", { units: { [gu.id]: { ace: true } } }).some(x => x.key === E.spendKey("ace", gu.id) && x.cost === 3), "the JFACC approves it like a garrison");
  ok(E.validate(g, "usa", { units: { [gu.id]: { ace: true, to: (E.moveCells(g, gu)[0] || cell) } } }).errors.length, "the garrison must stay put to build");
  const sup = g.supply.usa, r = E.resolve(g, { usa: { units: { [gu.id]: { ace: true } } } });
  ok(r.state.buildings.some(b => b.kind === "ace" && b.side === "usa" && b.place === "isl:" + isl.id) && r.state.supply.usa <= sup + 50, "the strip stands after the day");
  ok(E.fieldAt(r.state, "usa", cell[0], cell[1]) === "isl:" + isl.id, "US aircraft can refuel and park there");
  ok(E.validate(r.state, "usa", { units: { [gu.id]: { ace: true } } }).errors.length, "one strip an island");
  const g2 = pin(E.newGame({ seed: 42 })), cg = mk(g2, "china", cell); g2.islands[isl.id].holder = "china";
  ok(E.validate(g2, "china", { units: { [cg.id]: { ace: true } } }).errors.length, "China can't build ACE strips");
}

// USA Decentralized execution (Captain Russell, 22 Dec 2026): a US strike or salvo whose target is gone picks another in reach
{
  const run = (side, foes, mark, kind) => {
    const g = E.newGame({ seed: 43 }); g.lastInject = 99; g.injects = [];
    const them = side === "usa" ? "china" : "usa", type = kind === "salvo" ? (side === "usa" ? "b2" : "h6k") : side === "usa" ? "f35" : "j35";
    g.units.forEach(u => { if (E.UNITS[u.type].kind !== "sat" && E.UNITS[u.type].move) u.alive = false; });
    const a = { id: "shooter", side, type, label: "Shooter 1", hp: E.UNITS[type].hp, alive: true, salvos: 2 }; g.units.push(a);
    a.x = 7; a.y = 7; a.parked = false; a.loadout = "strike";
    foes.forEach((c, i) => g.units.push({ id: "foe" + i, side: them, type: c[2] || "garrison", label: "Foe " + i, x: c[0], y: c[1], hp: 2, alive: true, parked: false }));
    const o = { units: { [a.id]: kind === "salvo" ? { salvo: { x: 8, y: 7, target: "gone", n: 1 } } : { loadout: "strike", strike: { x: 8, y: 7, target: "gone" } } }, mark: mark || [], approve: {} };
    const r = E.resolve(g, { [side]: o });
    return { ev: r.events, a: a.id, salvos: (r.state.units.find(u => u.id === a.id) || {}).salvos };
  };
  const ad = r => r.ev.filter(e => e.k === "adapt"), st = r => r.ev.filter(e => e.k === "strike" && e.unit === r.a);
  let r = run("usa", [[6, 7]]);
  ok(ad(r).length === 1 && st(r).length === 1 && st(r)[0].target === "foe0", "a US strike with its target gone hits another target in reach");
  r = run("china", [[6, 7]]);
  ok(!ad(r).length && !st(r).length && r.ev.some(e => /found nothing it could see/.test(e.text || "")), "a Chinese strike with its target gone finds nothing");
  r = run("usa", [[8, 7], [6, 7]]);
  ok(!ad(r).length && st(r)[0].target === "foe0", "a US strike never leaves a cell that still holds a target");
  r = run("usa", [[7, 9]]);
  ok(!ad(r).length && !st(r).length, "a US strike never reaches past 1 cell");
  r = run("usa", []);
  ok(!ad(r).length && !st(r).length, "with nothing else in reach a US strike finds nothing too");
  r = run("usa", [[6, 7], [7, 6]], ["foe1"]);
  ok(st(r)[0].target === "foe1", "it takes an A2 designated target first");
  r = run("usa", [[6, 7]], [], "salvo");
  ok(ad(r).length === 1 && r.ev.some(e => e.k === "launch" && e.at[0] === 6 && e.at[1] === 7), "a US salvo is retargeted before it launches");
  r = run("usa", [], [], "salvo");
  ok(!r.ev.some(e => e.k === "launch") && r.ev.some(e => e.k === "hold") && r.salvos === 2, "with nothing in range a US bomber keeps its salvo");
  r = run("china", [], [], "salvo");
  ok(r.ev.some(e => e.k === "launch") && r.salvos === 1, "a Chinese bomber spends it");
  r = run("china", [[6, 7]], [], "salvo");
  ok(!ad(r).length && r.ev.some(e => e.k === "launch" && e.at[0] === 8), "a Chinese salvo flies to the empty cell");
}

// Gameplay review core package (Captain Russell, 21 Dec 2026)
{
  const pin = (g) => { g.lastInject = 99; return g; };
  const noSams = (g) => g.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; });
  // damaged aircraft: can't shoot or strike, fly home by themselves, repaired after a full day parked
  let g = pin(E.newGame({ seed: 71 })); noSams(g);
  const f = place(g, "usa", "F-35A 1", 10, 4); f.hp = 1; f.loadout = "strike";
  ok(E.damaged(f) && !E.shootsAir(f), "a hit aircraft is damaged and can't shoot");
  let v = E.validate(g, "usa", { units: { [f.id]: { to: [9, 4], strike: { x: 9, y: 5 } } } });
  ok(v.errors.some(e => /damaged/.test(e)) && !v.orders.units[f.id].strike && v.orders.units[f.id].to, "a damaged aircraft can't strike; its only order is home");
  const home = E.rtbCell(g, f, {});
  ok(E.fieldAt(g, "usa", home[0], home[1]), "it heads for a friendly field it can reach (" + home + ")");
  let r = E.resolve(g, { usa: { units: { [f.id]: { to: [6, 4] } } } });
  let f2 = r.state.units.find(u => u.id === f.id);
  ok(f2.parked && f2.x === home[0] && f2.y === home[1] && f2.hp === 1, "it flies home whatever it was ordered, and is still damaged the day it lands");
  ok(E.moveAllowance(r.state, f2, {}) === 0, "a damaged aircraft on the ramp can't launch");
  r = E.resolve(pin(r.state), {});
  f2 = r.state.units.find(u => u.id === f.id);
  ok(f2.hp === E.UNITS.f35.hp && !E.damaged(f2), "after a full day parked it is repaired");
  // a maintenance hangar repairs it the day it lands
  g = pin(E.newGame({ seed: 71 })); noSams(g);
  const f3 = place(g, "usa", "F-35A 1", 12, 6); f3.hp = 1;
  g.buildings.push({ id: "b960", side: "usa", kind: "maint", place: "usa-main", x: 14, y: 6, alive: true });
  r = E.resolve(g, {});
  ok(r.state.units.find(u => u.id === f3.id).hp === E.UNITS.f35.hp, "a maintenance hangar repairs it the day it lands");
  // one hit damages a fighter; a damaged fighter isn't a screen any more
  g = pin(E.newGame({ seed: 72 })); noSams(g);
  const ja = place(g, "china", "J-20 1", 8, 3); ja.hp = 1;
  const fb = place(g, "usa", "F-22 1", 8, 4);
  r = E.resolve(g, {});
  ok(!r.events.some(e => e.k === "shot" && e.unit === ja.id), "a damaged fighter doesn't fire");
  // the B-2 is the best striker
  ok(E.UNITS.b2.strike >= E.UNITS.f35.strike, "the B-2 strikes at least as well as the F-35A");
  // scoring: kills a quarter of the cost, islands 2 a day (capital 3), 8 at the end
  ok(E.killPts("f22") === 2 && E.killPts("b2") === 3 && E.killPts("garrison") === 1 && E.SCORE.end === 8, "kills are worth a quarter of the cost, rounded up");
  // ground fight on a contested island
  g = pin(E.newGame({ seed: 73 })); noSams(g);
  const mk = (gg, side, at, id) => { const u = { id, side, type: "garrison", label: "Garrison 1", x: at[0], y: at[1], hp: 2, alive: true }; gg.units.push(u); return u; };
  mk(g, "usa", [8, 6], "gu"); mk(g, "china", [7, 7], "gc");
  r = E.resolve(g, {});
  const gf = r.events.filter(e => e.k === "ground");
  ok(gf.length === 2 && gf.every(e => e.pct === 40) && gf.every(e => e.both), "both garrisons fight (40%), and both sides see it");
  ok(r.state.islands.center.holder === null, "a contested island has no holder");
  g = pin(E.newGame({ seed: 73 })); noSams(g);
  mk(g, "usa", [8, 6], "gu"); mk(g, "china", [7, 7], "gc");
  const b2 = place(g, "usa", "B-2 1", 9, 6);
  r = E.resolve(g, {});
  ok(r.events.find(e => e.k === "ground" && e.side === "usa").pct === 55 && r.events.find(e => e.k === "ground" && e.side === "china").pct === 40, "a strike aircraft next to the island adds close air support");
  // over a few days the fight ends with one holder
  g = pin(E.newGame({ seed: 74 })); noSams(g);
  mk(g, "usa", [8, 6], "gu"); mk(g, "china", [7, 7], "gc");
  for (let d = 0; d < 8 && g.units.filter(u => u.type === "garrison" && u.alive && E.islandAt(u.x, u.y) && E.islandAt(u.x, u.y).id === "center").length > 1; d++) g = pin(E.resolve(g, {}).state);
  ok(g.units.filter(u => u.type === "garrison" && u.alive && E.islandAt(u.x, u.y) && E.islandAt(u.x, u.y).id === "center").length <= 1, "a ground fight ends within a few days");
  // whoever holds the air: enemy fighters near the island stop a hold only while none of yours are there
  g = pin(E.newGame({ seed: 75 })); noSams(g);
  mk(g, "usa", [8, 6], "gu");
  place(g, "china", "J-20 1", 6, 6);
  r = E.resolve(g, {});
  ok(r.state.islands.center.holder === null, "an enemy fighter next to the island stops the hold");
  g = pin(E.newGame({ seed: 75 })); noSams(g);
  mk(g, "usa", [8, 6], "gu");
  place(g, "china", "J-20 1", 6, 6); place(g, "usa", "F-22 1", 9, 6); place(g, "usa", "F-22 2", 9, 7);
  r = E.resolve(g, {});
  const still = r.state.units.filter(u => u.side === "usa" && u.type === "f22" && u.alive && E.shootsAir(u)).some(u => [[7, 6],[8, 6],[7, 7],[8, 7]].some(c => E.dist(c[0], c[1], u.x, u.y) <= 1));
  ok(!still || r.state.islands.center.holder === "usa", "with your own fighters there too, the garrison still holds it");
}

// Gameplay review deeper options (Captain Russell, 21 Dec 2026): SAMs on the flight path, tanker reach 3,
// fighter Sweep / Hunt, the SEAD loadout and A2 target designation
{
  const pin = (g) => { g.lastInject = 99; return g; };
  const noSams = (g) => g.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; });
  const add = (g, side, type, label, x, y, extra) => { const u = Object.assign({ id: "t" + (g.nextId++), side, type, label, x, y, hp: E.UNITS[type].hp, alive: true, parked: false }, extra || {}); g.units.push(u); return u; };
  // D1 run the gauntlet: a SAM shoots at an aircraft its radar sees fly through its reach
  let g = pin(E.newGame({ seed: 81 })); noSams(g);
  let p = add(g, "usa", "patriot", "Patriot 9", 9, 5, { ammo: 4 });
  let h = add(g, "china", "h6k", "H-6K 9", 9, 2);
  ok(E.dist(9, 5, 12, 2) > 3, "the bomber ends the day out of the SAM's reach");
  let r = E.resolve(g, { china: { units: { [h.id]: { to: [12, 2] } } } });
  let gs = r.events.filter(e => e.k === "sam" && e.gauntlet && e.unit === p.id);
  ok(gs.length === 1 && gs[0].target === h.id && E.dist(9, 5, gs[0].at[0], gs[0].at[1]) <= 3, "a SAM takes one shot at an aircraft that flies through its reach");
  ok(r.state.units.find(u => u.id === p.id).ammo === 3, "the shot uses a missile");
  g = pin(E.newGame({ seed: 81 })); noSams(g);
  p = add(g, "usa", "patriot", "Patriot 9", 9, 5, { ammo: 0 });
  h = add(g, "china", "h6k", "H-6K 9", 7, 3);
  r = E.resolve(g, { china: { units: { [h.id]: { to: [10, 2] } } } });
  ok(!r.events.some(e => e.k === "sam" && e.gauntlet), "an empty SAM can't shoot at it");
  // ending in reach: shot at once (the normal SAM shot), never again on the way in
  g = pin(E.newGame({ seed: 81 })); noSams(g);
  p = add(g, "usa", "patriot", "Patriot 9", 9, 5, { ammo: 4, mode: "stealth" });
  h = add(g, "china", "h6k", "H-6K 9", 7, 3);
  r = E.resolve(g, { china: { units: { [h.id]: { to: [9, 3] } } } });
  ok(r.events.filter(e => e.k === "sam" && e.target === h.id).every(e => !e.gauntlet) && r.events.some(e => e.k === "sam" && e.target === h.id), "an aircraft ending in reach gets the normal shot, not a flight path shot too");
  // a stealth fighter far enough out isn't seen on its way past
  g = pin(E.newGame({ seed: 81 })); noSams(g);
  p = add(g, "usa", "patriot", "Patriot 9", 9, 5, { ammo: 4 });
  const j = add(g, "china", "j20", "J-20 9", 7, 3);
  r = E.resolve(g, { china: { units: { [j.id]: { to: [10, 2] } } } });
  ok(!r.events.some(e => e.k === "sam" && e.target === j.id), "a stealth fighter 2 cells out slips past");
  // tanker reach 3
  ok(E.TANKER_REACH === 3, "a tanker refuels aircraft within 3 cells");
  g = pin(E.newGame({ seed: 82 })); noSams(g);
  const ff = place(g, "usa", "F-22 1", 4, 4), tk = place(g, "usa", "KC-46 1", 7, 4);
  ok(E.dist(4, 4, 7, 4) === 3, "the tanker is 3 cells away");
  r = E.resolve(g, {});
  ok(r.state.units.find(u => u.id === ff.id).alive && r.events.some(e => e.k === "refuel" && e.from[0] === 7), "a fighter out of fuel range is refueled by a tanker 3 cells away");
  // D2 Sweep / Hunt
  g = pin(E.newGame({ seed: 83 })); noSams(g);
  let fa = place(g, "usa", "F-22 1", 8, 4);
  const fj = place(g, "china", "J-20 1", 8, 3), fh = place(g, "china", "H-6K 1", 7, 3);
  let v = E.validate(g, "usa", { units: { [fa.id]: { task: "hunt" } } });
  ok(v.orders.units[fa.id].task === "hunt" && !v.errors.length, "the A3 can set a fighter to Hunt");
  v = E.validate(g, "china", { units: { [fh.id]: { task: "hunt" } } });
  ok(v.errors.length && !v.orders.units[fh.id].task, "a bomber takes no fighter task");
  ok(E.taskOf(fa) === "sweep", "fighters start on Sweep");
  r = E.resolve(g, {});
  let sh = r.events.find(e => e.k === "shot" && e.unit === fa.id);
  ok(sh && sh.target === fj.id, "on Sweep a fighter fights the enemy fighter first");
  g = pin(E.newGame({ seed: 83 })); noSams(g);
  fa = place(g, "usa", "F-22 1", 8, 4); place(g, "china", "J-20 1", 8, 3); place(g, "china", "H-6K 1", 7, 3);
  r = E.resolve(g, { usa: { units: { [fa.id]: { task: "hunt" } } } });
  sh = r.events.find(e => e.k === "shot" && e.unit === fa.id);
  ok(sh && sh.target === byLabel(g, "china", "H-6K 1").id && sh.hunt, "on Hunt it goes for the bomber");
  const o1 = E.odds(g, fa, byLabel(g, "china", "H-6K 1"), "aa", {}), o2 = E.odds(g, fa, byLabel(g, "china", "H-6K 1"), "aa", { hunt: true });
  ok(sh.pct === o2.pct && o2.net === o1.net - 1, "slipping past the enemy fighter costs -1");
  ok(r.state.units.find(u => u.id === fa.id).task === "hunt", "the task stays set until the A3 changes it");
  g = pin(E.newGame({ seed: 83 })); noSams(g);
  fa = place(g, "usa", "F-22 1", 8, 4); fa.task = "hunt"; place(g, "china", "H-6K 1", 7, 3);
  r = E.resolve(g, {});
  sh = r.events.find(e => e.k === "shot" && e.unit === fa.id);
  ok(sh && sh.pct === E.odds(g, fa, byLabel(g, "china", "H-6K 1"), "aa", {}).pct, "with no enemy fighters near, Hunt has no penalty");
  // focus fire (24 Dec 2026): the fighters in range put their shots on one aircraft until it is down
  let spread = 0, wasted = 0, downed = 0;
  for (let i = 0; i < 40; i++) {
    g = pin(E.newGame({ seed: 900 + i })); noSams(g);
    const f1 = place(g, "usa", "F-22 1", 8, 4), f2 = place(g, "usa", "F-22 2", 7, 4);
    place(g, "china", "J-20 1", 8, 3); place(g, "china", "J-20 2", 7, 3);
    const hp = {}; g.units.forEach(u => { hp[u.id] = u.hp; });
    r = E.resolve(g, {});
    const ss = r.events.filter(e => e.k === "shot" && e.side === "usa"); let cur = null; const seen = new Set();
    ss.forEach(e => {
      if (e.target !== cur) { if (cur && hp[cur] > 0) spread++; if (seen.has(e.target)) spread++; cur = e.target; seen.add(cur); }
      if (hp[e.target] <= 0) wasted++;
      if (e.hit && --hp[e.target] === 0) downed++;
    });
    if (ss.length !== 2 || !ss.some(e => e.unit === f1.id) || !ss.some(e => e.unit === f2.id)) wasted++;
  }
  ok(!spread && !wasted, "fighters focus one aircraft until it is down, and never shoot at one already down (" + spread + ", " + wasted + ")");
  ok(downed > 0, "two fighters on one target shoot some down (" + downed + " of 40)");
  // the A2's designated target comes first, for a fighter on Sweep and for a SAM (24 Dec 2026)
  g = pin(E.newGame({ seed: 83 })); noSams(g);
  fa = place(g, "usa", "F-22 1", 8, 4); place(g, "china", "J-20 1", 8, 3);
  const dh = place(g, "china", "H-6K 1", 7, 3);
  r = E.resolve(g, { usa: { mark: [dh.id] } });
  sh = r.events.find(e => e.k === "shot" && e.unit === fa.id);
  ok(sh && sh.target === dh.id && sh.pct === E.odds(g, fa, dh, "aa", { hunt: true }).pct, "a fighter goes for the A2's designated bomber first, past the enemy fighter");
  // D3 SEAD loadout
  g = pin(E.newGame({ seed: 84 })); noSams(g);
  const f35 = place(g, "usa", "F-35A 1", 6, 4);
  const hq = place(g, "china", "HQ-9 1", 4, 5); hq.ammo = 4;
  ok(!E.baseAt(g, 4, 5) && !E.cityAt(4, 5), "the test SAM sits off any base");
  v = E.validate(g, "usa", { units: { [f35.id]: { loadout: "sead" } } });
  ok(v.orders.units[f35.id].loadout === "sead" && !v.errors.length, "a multirole jet can take the SEAD loadout");
  v = E.validate(g, "usa", { units: { [byLabel(g, "usa", "F-22 1").id]: { loadout: "sead" } } });
  ok(v.errors.length > 0, "an air superiority fighter has no SEAD loadout");
  f35.loadout = "sead";
  ok(!E.shootsAir(f35), "on SEAD it doesn't fight in the air");
  v = E.validate(g, "usa", { units: { [f35.id]: { strike: { x: 5, y: 4 } } } });
  ok(v.errors.some(e => /strike loadout/.test(e)), "on SEAD it can't strike");
  f35.loadout = "aa";
  let hitSeed = 0, missSeed = 0;
  for (let sd = 84; sd < 130 && (!hitSeed || !missSeed); sd++) {
    g = pin(E.newGame({ seed: sd })); noSams(g);
    const fx = place(g, "usa", "F-35A 1", 6, 4), hx = place(g, "china", "HQ-9 1", 4, 5); hx.ammo = 4;
    place(g, "usa", "KC-46 1", 5, 5);   /* a target the SAM can see */
    r = E.resolve(g, { usa: { units: { [fx.id]: { loadout: "sead" } } } });
    const se = r.events.find(e => e.k === "sead" && e.unit === fx.id);
    if (!se) break;
    if (se.hit && !hitSeed) {
      hitSeed = sd;
      ok(se.target === hx.id && se.pct === 70, "SEAD fires at the radiating SAM at 70% (3, +1 radar on)");
      ok(!r.events.some(e => (e.k === "sam" || e.k === "intercept") && e.unit === hx.id), "a silenced SAM doesn't fire for the day");
      ok(r.events.indexOf(se) < r.events.findIndex(e => e.k === "sam" || e.k === "strike" || e.k === "salvo") || !r.events.some(e => e.k === "sam"), "SEAD goes in before the SAMs fire");
    }
    if (!se.hit && !missSeed) { missSeed = sd; ok(r.events.some(e => e.k === "sam" && e.unit === hx.id), "a SAM that the missile missed still fires"); }
  }
  ok(hitSeed && missSeed, "found a SEAD hit and a miss");
  g = pin(E.newGame({ seed: 84 })); noSams(g);
  let fx = place(g, "usa", "F-35A 1", 6, 4); let hx = place(g, "china", "HQ-9 1", 4, 5); hx.ammo = 4; hx.mode = "stealth";
  r = E.resolve(g, { usa: { units: { [fx.id]: { loadout: "sead" } } } });
  ok(!r.events.some(e => e.k === "sead"), "a Stealth SAM that hasn't fired can't be targeted");
  g = pin(E.newGame({ seed: 84 })); noSams(g);
  fx = place(g, "usa", "F-35A 1", 3, 5); hx = byLabel(g, "china", "HQ-9 1"); hx.ammo = 4;
  ok(E.baseAt(g, hx.x, hx.y) && E.baseAt(g, hx.x, hx.y).side === "china", "HQ-9 1 sits on China's Main Base");
  r = E.resolve(g, { usa: { units: { [fx.id]: { loadout: "sead" } } } });
  ok(r.events.some(e => e.k === "sead"), "SEAD can hit a SAM on a home base from day 1");
  // D4 A2 target designation
  ok(E.seatTeam("A2").indexOf("mark") >= 0, "the A2 writes the designations");
  g = pin(E.newGame({ seed: 85 })); noSams(g);
  const tgt = place(g, "china", "J-35A 1", 9, 6); tgt.parked = true;
  const far = byLabel(g, "china", "J-20 1");
  const seen = E.visNow(g, "usa", {}).units;
  const sm = g.units.filter(u => u.side === "china" && u.alive && seen[u.id]).map(u => u.id);
  v = E.validate(g, "usa", { mark: [far.id] });
  ok(!seen[far.id] && !v.orders.mark.length && v.errors.some(e => /Designation/.test(e)), "the A2 can't mark a target the side doesn't see");
  if (sm.length) { v = E.validate(g, "usa", { mark: sm.slice(0, 1) }); ok(v.orders.mark.length === 1 && !v.errors.length, "the A2 can mark a target the side sees"); }
  // a strike on a designated target gets +1, and an unnamed strike goes for the designated target in the cell
  g = pin(E.newGame({ seed: 85 })); noSams(g);
  const ta = place(g, "china", "J-35A 1", 9, 6); ta.parked = true;
  const tb = place(g, "china", "J-35A 2", 9, 6); tb.parked = true;
  const sk = place(g, "usa", "B-2 1", 10, 6), eye = place(g, "usa", "E-3G 1", 11, 6);
  const sees2 = E.visNow(g, "usa", {}).units;
  ok(sees2[ta.id] && sees2[tb.id], "the E-3G sees both jets");
  let rA = E.resolve(g, { usa: { units: { [sk.id]: { strike: { x: 9, y: 6 } } } } });
  let rB = E.resolve(g, { usa: { units: { [sk.id]: { strike: { x: 9, y: 6 } } }, mark: [tb.id] } });
  const sA = rA.events.find(e => e.k === "strike" && e.unit === sk.id), sB = rB.events.find(e => e.k === "strike" && e.unit === sk.id);
  ok(sB && sB.target === tb.id, "an unnamed strike goes for the designated target");
  ok(sA && sB && sB.pct === Math.min(95, sA.pct + 15), "a designated target gives the strike +1 (" + (sA && sA.pct) + "% to " + (sB && sB.pct) + "%)");
  v = E.validate(g, "usa", { mark: [ta.id, tb.id, eye.id] });
  ok(v.orders.mark.length <= 2, "two designations a day at most");
}

// Logistics and Research pay out the moment they are locked in (Captain Russell, 21 Dec 2026)
{
  const g = E.newGame({ seed: 77 }), s0 = g.supply.usa, r0 = E.researchOf(g, "usa");
  ok(E.payFocus(g, "usa", "logistics") && g.supply.usa === s0 + 4, "locking in Logistics adds 4 supply at once");
  ok(!E.payFocus(g, "usa", "logistics") && g.supply.usa === s0 + 4, "only once a day");
  ok(!E.incomeFor(g, "usa", "logistics").parts.some(p => /logistics/.test(p)), "and not again at day end");
  const g2 = E.newGame({ seed: 77 });
  ok(!E.payFocus(g2, "usa", "isr") && !E.payFocus(g2, "usa", "burn"), "other main efforts pay nothing");
  const base = E.resolve(E.newGame({ seed: 78 }), {}).state.supply.usa, withMe = E.resolve(E.newGame({ seed: 78 }), { usa: { units: {}, mainEffort: "logistics", meLock: true } }).state.supply.usa;
  ok(withMe === base + 4, "a computer staff's Logistics pays once in resolve, got " + (withMe - base));
  const g3 = E.newGame({ seed: 79 }); E.payFocus(g3, "usa", "logistics");
  ok(E.resolve(g3, { usa: { units: {}, mainEffort: "logistics", meLock: true } }).state.supply.usa === E.resolve(E.newGame({ seed: 79 }), {}).state.supply.usa + 4, "paid at lock-in, not paid twice at resolve");
  const g4 = E.newGame({ seed: 80 }); ok(E.payFocus(g4, "usa", "research") && E.researchOf(g4, "usa") === r0 + 2, "Research adds 2 research points at once");
  const g5 = E.newGame({ seed: 81 }), v0 = g5.vp.usa;
  ok(E.payFocus(g5, "usa", "show") && g5.vp.usa === v0 + 1 && !E.payFocus(g5, "usa", "show") && g5.vp.usa === v0 + 1, "Show of force adds 1 Victory Point at once, once a day");
  ok(E.resolve(g5, { usa: { units: {}, mainEffort: "show", meLock: true } }).state.vp.usa === E.resolve(E.newGame({ seed: 81 }), {}).state.vp.usa + 1, "paid at lock-in, not again at resolve");
  const r6 = E.resolve(E.newGame({ seed: 81 }), { usa: { units: {}, mainEffort: "show", meLock: true } }); ok(r6.state.vp.usa === E.resolve(E.newGame({ seed: 81 }), {}).state.vp.usa + 1 && r6.events.some(e => e.k === "vp" && /Show of force/.test(e.text)), "a computer staff's Show of force pays once in resolve");
}

// Garrisons are bought units (Captain Russell, 21 Dec 2026: no troops from thin air)
{
  const g0 = real({ seed: 81 });
  const cat = E.catalog(g0, "usa").find(c => c.item === "unit:garrison");
  ok(cat && cat.needs === "amh" && cat.seat === "DIRMOBFOR" && cat.cost === 2, "a garrison is a DIRMOBFOR unit in Force Development, 2 supply, needs an Air Mobility Hangar");
  ok(g0.units.some(u => u.side === "usa" && u.type === "garrison" && !E.islandAt(u.x, u.y)), "each side starts with one garrison waiting at its Main Base");
  const g = E.newGame({ seed: 82 }), main = Object.values(g.bases).find(b => b.side === "usa" && b.kind === "main");
  const v = E.validate(g, "usa", { buyMob: [{ id: "bg1", item: "unit:garrison", at: main.id }] });
  ok(!v.errors.length, "the DIRMOBFOR can buy a garrison: " + v.errors.join(" "));
  const r = E.resolve(g, { usa: { buyMob: [{ id: "bg1", item: "unit:garrison", at: main.id }] } });
  const ng = r.state.units.filter(u => u.side === "usa" && u.type === "garrison");
  ok(ng.length === 1 && ng[0].x === main.x && ng[0].y === main.y, "a bought garrison arrives at the base");
  const s2 = r.state, gq = ng[0];
  ok(!E.moveCells(s2, gq).some(p => p[0] !== gq.x || p[1] !== gq.y), "a garrison on a base can't walk off it");
  const c = byLabel(s2, "usa", "C-17 1"); c.x = main.x; c.y = main.y; c.parked = true;
  ok(E.lockCargo(s2, "usa", c.id, [gq.id]) && gq.aboard === c.id, "it is loaded onto the airlifter");
  const tav = E.moveCells(s2, c).find(q => E.islandAt(q[0], q[1]) && E.landingOk(q[0], q[1], s2));
  const sup = s2.supply.usa, r2 = E.resolve(s2, { usa: { units: { [c.id]: { to: tav, drop: true } } } });
  const landed = r2.state.units.find(u => u.id === gq.id);
  ok(landed && !landed.aboard && landed.x === tav[0] && landed.y === tav[1] && E.cargoEmpty(r2.state, byLabel(r2.state, "usa", "C-17 1")), "the same garrison lands on the island and the airlifter is empty");
  ok(!r2.events.some(e => e.k === "drop" && /supply/.test(e.text)) && r2.state.units.filter(u => u.side === "usa" && u.type === "garrison").length === 1, "landing costs nothing more and makes no new troops");
  // packed troops don't hold an island the airlifter flies over
  const s3 = E.newGame({ seed: 83 }), c3 = byLabel(s3, "usa", "C-17 1"), cen = E.SCENARIO.islands.find(i => i.id === "center").cells[0];
  c3.x = cen[0]; c3.y = cen[1]; pack(s3, c3);
  ok(E.islandOwner(s3, E.islandAt(cen[0], cen[1])) === null, "a garrison still aboard doesn't hold the island under it");
  const sam = byLabel(s3, "usa", "Patriot 1"), c4 = byLabel(s3, "usa", "C-17 1"); c4.cargo = null; s3.units.forEach(u => { if (u.aboard === c4.id) u.aboard = null; });
  c4.x = sam.x; c4.y = sam.y; const g4 = E.addUnit(s3, "usa", "garrison", [sam.x, sam.y]);
  ok(/fills the whole/.test(E.loadWhy(s3, "usa", c4, [sam.id, g4.id])), "a SAM fills the airlifter alone");
}

// one aircraft a side to an open cell; bases and a CCA with its fighter are the exceptions (22 Dec 2026)
{
  const g = E.newGame({ seed: 91 }), f1 = byLabel(g, "usa", "F-22 1"), f2 = byLabel(g, "usa", "F-22 2"), base = [f1.x, f1.y];
  const open = E.moveCells(g, f1).find(c => !E.fieldAt(g, "usa", c[0], c[1])), O = { units: { [f1.id]: { to: open } } };
  const has = (u, o, c) => E.moveCells(g, u, o).some(q => q[0] === c[0] && q[1] === c[1]);
  ok(has(f2, {}, open) && !has(f2, O, open), "a second fighter can't end the day in an open cell the first one took");
  const V = E.validate(g, "usa", { units: { [f1.id]: { to: open }, [f2.id]: { to: open } } });
  ok(V.errors.length === 1 && /One aircraft to an open tile/.test(V.errors[0]) && V.orders.units[f1.id].to && !(V.orders.units[f2.id] || {}).to, "two orders into one open cell: the first keeps it, the second is refused");
  f1.x = open[0]; f1.y = open[1]; f1.parked = false; f2.x = f1.x + 1; f2.y = f1.y; f2.parked = false;
  ok(!has(f2, {}, open), "an aircraft that stays put keeps its cell"); 
  ok(has(f1, {}, base) && has(f2, { units: { [f1.id]: { to: base } } }, base), "any number may land on a base");
  ok(has(f2, { units: { [f1.id]: { to: base } } }, open), "a cell is free once its aircraft is ordered away");
  const cca = E.addUnit(g, "usa", "cca", base); cca.parked = true;
  ok(has(cca, {}, open), "a CCA may join its fighter's cell");
  const j = byLabel(g, "china", "J-20 1"); j.x = open[0] - 1; j.y = open[1]; j.parked = false;
  ok(has(j, {}, open), "the enemy's aircraft don't block a cell");
}

// full game review (23 Dec 2026): the fog, sea fog, Hit and Run, lost fields and what a log line tells the other side
{
  const g = E.newGame({ seed: 201 }), far = [];
  const v = E.view(g, "usa"), eyes = g.units.filter(u => u.side === "usa" && u.alive && u.x != null && !u.aboard);
  const most = Math.max(...eyes.map(u => (E.UNITS[u.type].see || 0) + 1), 2);
  Object.keys(v.cells).forEach(k => { const [x, y] = k.split(",").map(Number); if (v.cells[k] && !eyes.some(u => E.dist(u.x, u.y, x, y) <= most)) far.push(k); });
  ok(!far.length, "no cell clears farther off than a sensor reaches in hex steps " + far.join(" "));
}
{
  const ev = [{ k: "shot", side: "usa", both: true, text: "USA F-22 1 fires at J-20 2 (55%): miss." }];
  const g = E.newGame({ seed: 202 });
  const us = E.eventsFor(g, ev, "usa").map(e => e.text).join(" "), cn = E.eventsFor(g, ev, "china").map(e => e.text).join(" ");
  ok(/F-22 1 /.test(us) && !/J-20 2/.test(us), "the USA log keeps its own unit's number and hides the enemy's: " + us);
  ok(!/F-22 1 /.test(cn) && /J-20 2/.test(cn), "and the China log the other way around: " + cn);
}
{
  // an aircraft parked at an Outpost that has fallen is no longer parked there the next day
  const g = E.newGame({ seed: 203 }), b = Object.values(g.bases).find(q => q.id === "usa-south"), f = byLabel(g, "usa", "F-22 1");
  f.x = b.x; f.y = b.y; f.parked = true; delete g.bases[b.id];
  const r = E.resolve(g, { usa: {}, china: {} }), f2 = r.state.units.find(u => u.id === f.id);
  ok(!f2.alive || !f2.parked, "an aircraft can't stay parked where its side has no field");
}

{
  // two damaged jets flying home the same way don't end the day in one open cell
  const g = E.newGame({ seed: 204 }), a = byLabel(g, "usa", "F-22 1"), b = byLabel(g, "usa", "F-22 2");
  a.x = 1; a.y = 6; b.x = 1; b.y = 7; a.hp = b.hp = 1; a.parked = b.parked = false;
  const p = E.rtbCell(g, a, { units: {} }), q = E.rtbCell(g, b, { units: {} });
  ok(E.fieldAt(g, "usa", p[0], p[1]) || p.join() !== q.join(), "two damaged jets keep to separate cells on the way home: " + p + " / " + q);
}

// Messages between the White Cell laptop and the seats (Captain Russell, 24 Dec 2026): PeerJS refuses a JSON message of
// 16,300 bytes or more, so net.js must split big ones, in both directions, and put them back together
{ let refused = 0; const hosts = {};
  const emitter = () => { const f = {}; return { on: (k, fn) => { (f[k] = f[k] || []).push(fn); }, emit: (k, v) => (f[k] || []).forEach(fn => fn(v)) }; };
  class Peer { constructor(id) { Object.assign(this, emitter()); this.open = true; if (typeof id === "string") hosts[id] = this; }
    connect(id) { const a = emitter(), b = emitter(); a.open = b.open = true; a.close = b.close = () => {};
      const link = (to) => (m) => { const s = JSON.stringify(m); if (new TextEncoder().encode(s).length >= 16300) refused++; else to.emit("data", JSON.parse(s)); };
      a.send = link(b); b.send = link(a); hosts[id].emit("connection", b); this.conn = a; return a; } }
  let last; const box = { Peer: class extends Peer { constructor(...x) { super(...x); last = this; } }, location: { search: "" }, document: { addEventListener() {}, visibilityState: "visible" },
    addEventListener() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, TextEncoder, console };
  box.window = box; vm.createContext(box); vm.runInContext(fs.readFileSync(new URL("../storm-front/net.js", import.meta.url), "utf8"), box);
  const atHost = [], atSeat = [];
  const H = box.SFNet.host("ABCD", { onMsg: (cid, m) => atHost.push(m) });
  const S = box.SFNet.join("ABCD", "c1", { onMsg: m => atSeat.push(m), onOpen() {}, onStatus() {} });
  last.emit("open"); last.conn.emit("open");
  const msgs = [{ t: "hi" }, { t: "state", s: "x".repeat(17000) }, { t: "state", s: '"\\'.repeat(30000) }, { t: "state", s: "\u4e2d".repeat(40000) }, { t: "state", s: "y".repeat(900000) }];
  msgs.forEach(m => S.send(m)); msgs.forEach(m => H.send("c1", m));
  ok(refused === 0 && JSON.stringify(atHost) === JSON.stringify(msgs) && JSON.stringify(atSeat) === JSON.stringify(msgs), "big messages arrive whole both ways, under PeerJS's size limit"); }

// The six-seat rework (Captain Russell, 24 Dec 2026): fighter missiles, supply runs, tankers that extend range, the
// datalink, decisive points and advantages
{
  const pin = (g) => { g.lastInject = 99; g.deck = []; return g; };
  const add = (g, side, type, label, x, y, extra) => { const u = Object.assign({ id: "w" + (g.nextId++), side, type, label, x, y, hp: E.UNITS[type].hp, alive: true, parked: false }, extra || {}); g.units.push(u); return u; };
  const bare = (seed) => { const g = pin(E.newGame({ seed })); g.units = []; return g; };
  const at = (st, id) => st.units.find(u => u.id === id);
  // missiles: a fighter holds two, a shot uses one, an empty one can't fire, a parked one reloads before it takes off
  let g = bare(301), f = add(g, "usa", "f22", "F-22 9", 8, 5, { ammo: 1 }), j = add(g, "china", "yy20", "YY-20 9", 8, 6);
  let r = E.resolve(g, {});
  ok(r.events.filter(e => e.k === "shot" && e.unit === f.id).length === 1 && at(r.state, f.id).ammo === 0, "a fighter's shot uses one of its missiles");
  g = bare(301); f = add(g, "usa", "f22", "F-22 9", 8, 5, { ammo: 0 }); add(g, "china", "yy20", "YY-20 9", 8, 6);
  ok(!E.resolve(g, {}).events.some(e => e.k === "shot"), "a fighter with no missiles can't shoot");
  ok(E.validate(g, "usa", { units: {}, reload: [f.id] }).errors.length === 1, "a fighter in the air takes no reload");
  const home = g.bases["usa-main"];
  f.x = home.x; f.y = home.y; f.parked = true;
  let v = E.validate(g, "usa", { units: {}, reload: [f.id] });
  ok(!v.errors.length && v.orders.reload.length === 1, "a fighter parked on a base takes a reload");
  r = E.resolve(g, { usa: { units: {}, reload: [f.id] } });
  ok(at(r.state, f.id).ammo === 2, "the reload fills the fighter");
  // reloaded before it moves: it fires the same day
  g = bare(302); const hb = g.bases["usa-main"]; f = add(g, "usa", "f22", "F-22 9", hb.x, hb.y, { ammo: 0, parked: true });
  const go = E.moveCells(g, f).find(c => E.dist(c[0], c[1], hb.x, hb.y) === 2), near = E.hexNeighbors(go[0], go[1]).find(c => E.dist(c[0], c[1], hb.x, hb.y) >= 2);
  add(g, "china", "yy20", "YY-20 9", near[0], near[1]);
  r = E.resolve(g, { usa: { units: { [f.id]: { to: go } }, reload: [f.id] } });
  ok(r.events.some(e => e.k === "shot" && e.unit === f.id), "a reloaded fighter flies and fires the same day");
  // tankers: an aircraft on the plan flies 2 cells farther, only near where its tanker ends the day
  g = bare(303); f = add(g, "usa", "f22", "F-22 9", 4, 5); const t = add(g, "usa", "kc46", "KC-46 9", 7, 5);
  const m = E.moveAllowance(g, f), far = (o) => E.moveCells(g, f, o).filter(c => E.dist(4, 5, c[0], c[1]) > m);
  ok(!far({ units: {} }).length, "with no tanker plan a fighter keeps to its own move");
  const plan = { units: { [t.id]: { tank: [f.id] } } }, cells = far(plan);
  ok(cells.length > 0 && cells.every(c => E.dist(4, 5, c[0], c[1]) <= m + E.TANK_MOVE && E.dist(7, 5, c[0], c[1]) <= E.TANKER_REACH), "on a tanker's plan it flies up to 2 cells farther, near the tanker");
  const to = cells[0], o3 = { units: { [t.id]: { tank: [f.id] }, [f.id]: { to } } };
  ok(!E.validate(g, "usa", o3).errors.length && E.validate(g, "usa", { units: { [f.id]: { to } } }).errors.length > 0, "the longer move is legal only with the plan");
  r = E.resolve(g, { usa: o3 });
  ok(at(r.state, f.id).x === to[0] && r.events.some(e => e.k === "refuel" && e.leg && e.unit === f.id), "it flies the longer leg and uses a refuel");
  ok(r.events.filter(e => e.k === "refuel" && e.unit === f.id).length === 1, "one refuel covers the whole day");
  // supply runs: loaded at the Main Base, dropped at a held island
  g = bare(304); const mb = g.bases["usa-main"], c = add(g, "usa", "c17", "C-17 9", mb.x, mb.y, { parked: true, cargo: null });
  ok(!E.loadWhy(g, "usa", c, ["supply"]) && E.lockCargo(g, "usa", c.id, ["supply"]) && !E.cargoEmpty(g, c), "supplies load at the Main Base");
  ok(!E.lockCargo(g, "usa", c.id, ["supply"]), "a loaded airlifter takes nothing more");
  const isl = E.SCENARIO.islands.slice().reverse().find(i => i.cells.some(q => E.landingOk(q[0], q[1], g))), cell = isl.cells.find(q => E.landingOk(q[0], q[1], g));
  c.x = cell[0]; c.y = cell[1]; c.parked = false;
  ok(E.deliverWorth(g, "usa", cell[0], cell[1]) === 0, "no delivery to an island you don't hold");
  add(g, "usa", "garrison", "Garrison 9", cell[0], cell[1]); g.islands[isl.id].holder = "usa";
  ok(E.deliverWorth(g, "usa", cell[0], cell[1]) === E.SUPPLY_RUN.island && E.SUPPLY_RUN.island > E.SUPPLY_RUN.home, "an island delivery pays more than one along the coast");
  r = E.resolve(g, { usa: { units: { [c.id]: { deliver: true } } } });
  const dv = r.events.find(e => e.k === "deliver");
  ok(dv && dv.sup === E.SUPPLY_RUN.island && !at(r.state, c.id).stores, "the airlifter delivers and is empty again");
  ok(E.validate(r.state, "usa", { units: { [c.id]: { deliver: true } } }).errors.length > 0, "an empty airlifter has nothing to deliver");
  // the datalink: one cell farther, only at what that sensor sees
  g = bare(305); f = add(g, "usa", "f22", "F-22 9", 6, 5); const dr = add(g, "usa", "rq4", "RQ-4 9", 7, 6), tg = add(g, "china", "yy20", "YY-20 9", 8, 5);
  ok(E.dist(6, 5, 8, 5) === 2 && !E.resolve(g, {}).events.some(e => e.k === "shot"), "an F-22 can't reach 2 cells by itself");
  v = E.validate(g, "usa", { units: {}, link: { s: dr.id, f: f.id } });
  ok(!v.errors.length && v.orders.link.f === f.id, "the A2/A6 links a drone to a fighter");
  const lk = E.resolve(g, { usa: { units: {}, link: { s: dr.id, f: f.id } } }).events.find(e => e.k === "shot");
  ok(lk && lk.link === dr.id && lk.target === tg.id, "through the datalink it fires from 1 cell farther");
  dr.x = 1; dr.y = 9;
  ok(!E.resolve(g, { usa: { units: {}, link: { s: dr.id, f: f.id } } }).events.some(e => e.k === "shot"), "the linked sensor must see the target");
  ok(E.validate(g, "usa", { units: {}, link: { s: f.id, f: f.id } }).errors.length === 1, "only a drone or radar plane feeds the link");
  // decisive points: picked today, counted when each day ends
  g = bare(306); const is2 = E.SCENARIO.islands[0], cc = is2.cells[0], nx = E.hexNeighbors(cc[0], cc[1])[0];
  const only = (q, k, side = "usa") => { q.dp[side].board = [k]; return q; }, res = (q, dp) => E.resolve(q, { usa: { units: {}, dp } });
  ok(g.dp.usa.board.length >= 5 && g.dp.usa.board.includes("take") && E.POINTS.every(p => p.name && p.text && p.n && p.days >= p.min), "day 1 deals a list, with an island to take on it");
  ok(E.dpWhy(only(g, "sky"), "usa", { k: "sam" }) && !E.dpWhy(g, "usa", { k: "sky" }) && E.dpWhy(only(g, "take"), "usa", { k: "take" }) && !E.dpWhy(g, "usa", { k: "take", id: is2.id }), "only a point on the list, and an island to take has to be named");
  r = res(g, { k: "take", id: is2.id });
  ok(r.state.dp.usa.now && r.state.dp.usa.now.id === is2.id && r.state.dp.usa.now.have === 0 && !r.events.some(e => e.k === "dp"), "the point is under way and nothing is counted yet");
  add(r.state, "usa", "garrison", "Garrison 9", cc[0], cc[1]); r.state.islands[is2.id].holder = "usa"; pin(r.state);
  let r2 = E.resolve(r.state, {}); ok(r2.state.dp.usa.now.have === 1, "one day held is halfway");
  pin(r2.state); r2 = E.resolve(r2.state, {}); const ge = r2.events.find(e => e.k === "dp");
  ok(ge && ge.met && ge.side === "usa" && !r2.state.dp.usa.now && r2.state.dp.usa.wait.length === 1 && r2.state.dp.usa.wait[0].offer.length === 3 && r2.state.dp.usa.wait[0].offer.every(k => E.advOf(k).tier === "major"), "two days held reaches it and offers three major advantages");
  ok(!E.eventsFor(r2.state, r2.events, "china").some(e => e.k === "dp") && !JSON.stringify(E.view(r.state, "china").dp).includes(is2.id), "the other side never sees your point");
  ok(E.stateFromView(E.view(r2.state, "usa")).dp.usa.wait.length === 1, "a seat's screen gets its own side's advantages");
  // out of time, and starting over
  let q = bare(306); q.dp.usa.now = { k: "sam", id: null, name: "Open a corridor", tier: "major", from: 1, until: 1, have: 0, n: 1 };
  r = E.resolve(q, {}); ok(r.events.find(e => e.k === "dp").met === false && !r.state.dp.usa.now && !r.state.dp.usa.wait.length && r.state.dp.usa.board.indexOf("sam") < 0, "not reached by its last day: closed, no advantage, off the next list");
  q = bare(306); q.dp.usa.now = { k: "take", id: is2.id, name: "x", tier: "major", from: 1, until: 5, have: 1, n: 2 };
  ok(E.resolve(q, {}).state.dp.usa.now.have === 0, "days in a row start over when a day misses");
  ok(E.dpPlan(only(q, "sky"), "usa", { dp: { k: "sky" } }).have === 0 && E.dpPlan(q, "usa", {}).k === "take", "switching starts the new point from zero");
  // what each kind of point counts, read from a day's events
  q = bare(306); const mine = add(q, "usa", "f35", "F-35A 9", 6, 5), jet = add(q, "china", "j20", "J-20 9", 7, 5), hq = add(q, "china", "hq9", "HQ-9 9", 2, 5), dec = add(q, "china", "decoy", "Decoy 9", 2, 6);
  const day = (ev, marks = []) => E.dpDay(q, "usa", ev, marks, 5), cnt = (k, d) => E.pointOf(k).count(d);
  ok(cnt("sky", day([{ k: "shot", side: "usa", hit: true, target: jet.id }, { k: "shot", side: "usa", hit: false, target: jet.id }, { k: "shot", side: "china", hit: true, target: mine.id }])) === 1, "only our hits on their aircraft count");
  ok(cnt("sam", day([{ k: "sead", side: "usa", hit: true, target: hq.id }])) === 1 && cnt("sam", day([{ k: "strike", side: "usa", hit: true, target: dec.id }])) === 0, "silencing a SAM counts, a decoy doesn't");
  ok(cnt("air4", day([{ k: "kill", side: "usa", unit: jet.id }, { k: "kill", side: "china", unit: mine.id }])) === 1, "a shootdown counts for the side that made it");
  ok(cnt("base", day([{ k: "basehit", side: "usa" }, { k: "basefall", side: "usa" }, { k: "basehit", side: "china" }])) === 2 && cnt("fuel", day([{ k: "refuel", side: "usa" }])) === 1 && cnt("lift", day([{ k: "drop", side: "usa" }, { k: "deliver", side: "usa" }])) === 2, "base hits, refuels and airlifted loads");
  ok(cnt("mark", day([{ k: "shot", side: "usa", hit: true, target: jet.id }], [jet.id])) === 1 && cnt("mark", day([{ k: "shot", side: "usa", hit: true, target: jet.id }])) === 0 && cnt("look", day([])) === 5, "a designated target hit, and the enemy in sight");
  ok(cnt("build", day([{ k: "build", side: "usa", what: "sqops" }, { k: "build", side: "usa", what: "opwork" }])) === 1 && cnt("outpost", day([{ k: "build", side: "usa", what: "outpost" }])) === 1, "buildings and Outposts are counted apart");
  const fly = [6, 7, 8].map(x => ({ k: "move", side: "usa", unit: add(q, "usa", "f35", "F " + x, x, 7).id }));
  ok(cnt("home", day(fly)) && !cnt("home", day(fly.slice(1))) && !cnt("home", day(fly.concat({ k: "kill", side: "china", unit: mine.id }))), "bring everyone home: 3 flown and nobody lost");
  // advantages work at once
  const give = (k) => { const w = bare(306); w.dp.usa.wait = [{ tier: E.advOf(k).tier, name: "x", offer: [k] }]; return w; };
  g = give("stock"); const sup = g.supply.usa; ok(E.takeAdv(g, "usa", "stock") && g.supply.usa === sup + 4 && !E.takeAdv(g, "usa", "stock"), "one advantage for each point, paid at once");
  g = give("jet"); const nu = g.units.length; ok(E.takeAdv(g, "usa", "jet") && g.units.length === nu + 1 && g.units[nu].type === "f35" && g.units[nu].parked && !E.dpNow(g, "usa").got.jet, "reinforcements land at the Main Base");
  g = give("surge"); const hurtJ = add(g, "usa", "f22", "F-22 9", 7, 5); hurtJ.hp = 1; hurtJ.ammo = 0; E.takeAdv(g, "usa", "surge"); ok(!E.damaged(hurtJ) && E.magOf(hurtJ) === 2, "full recovery repairs and reloads");
  g = give("news"); const v0 = g.vp.usa; ok(E.takeAdv(g, "usa", "news") && g.vp.usa === v0 + 4, "world opinion pays 4 Victory Points");
  // each lasting advantage's effect
  const has = (k) => { const q = bare(307); q.dp.usa.got[k] = 1; return q; };
  const pct = (q, a, b, kind) => E.odds(q, a, b, kind, {}).pct, base = bare(307);
  const pair = (q, kind) => { const a = add(q, "china", kind === "sam" ? "hq9" : "j20", "A 9", 6, 5), b = add(q, "usa", "f35", "F-35A 9", 7, 5); return pct(q, a, b, kind); };
  ok(pair(has("jink"), "sam") === pair(bare(307), "sam") - 15 && pair(has("tactics"), "aa") === pair(bare(307), "aa") - 15, "enemy SAMs and fighters hit 15% less often");
  ok(E.reloadsFor(has("racks"), "usa") === 3 && E.marksFor(has("share"), "usa") === 3 && E.marksFor(base, "usa") === 2, "one more reload, one more designation");
  const mv = (q, ty) => E.moveAllowance(q, add(q, "usa", ty, "X 9", 7, 5));
  ok(mv(has("patrol"), "rq4") === mv(bare(307), "rq4") + 1 && mv(has("patrol"), "f22") === mv(bare(307), "f22") && mv(has("road"), "redhorse") === mv(bare(307), "redhorse") + 1, "wider patrols and ready convoys move 1 farther");
  const fu = (q) => add(q, "usa", "f22", "F-22 9", 7, 5);
  ok(E.magMax(has("rails"), fu(has("rails"))) === 3 && E.magMax(base, fu(base)) === 2, "full racks: 3 missiles, not 2");
  const sees = (q) => { const s = E.sensorOf(q, add(q, "usa", "f22", "F-22 9", 7, 5), 0); return s.sams; };
  ok(sees(has("radars")) && !sees(bare(307)), "aircraft spot SAMs from farther");
  ok(E.ADVS.every(l => l.name && l.fx && l.tier), "every advantage has its words");
  // Extended-range interceptors reach farther against missiles only
  g = bare(308); const pt = add(g, "usa", "patriot", "Patriot 9", 3, 5); g.upgrades.usa.done.erint = true;
  ok(E.samRangeOf(g, pt) === 3 && E.interceptRangeOf(g, pt) === 5, "extended-range interceptors: 5 cells against missiles, 3 against aircraft");
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
