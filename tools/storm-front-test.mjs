// Storm Front rules engine tests: node tools/storm-front-test.mjs
// Checks the rules in storm-front/COMBAT.md, then plays 300 random games to the end.
import { createRequire } from "module";
import vm from "vm";
import fs from "fs";
const require = createRequire(import.meta.url);
require("../storm-front/data.js");
const E = require("../storm-front/engine.js");
globalThis.window = globalThis; globalThis.SFEngine = globalThis.SFEngine || E;
require("../storm-front/ui.js");   // the planning step draws the talent tree with it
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
const PROD = ["sqops", "isr", "datalink", "amh", "adsite", "wsa"];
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
    /* each on its own tile beside the Main Base (27 Dec 2026) */
    const spots = E.siteCells(g, side, "sqops");
    spots.sort((a, b) => E.dist(m.x, m.y, a[0], a[1]) - E.dist(m.x, m.y, b[0], b[1]));
    PROD.forEach((k, i) => g.buildings.push({ id: "b" + (g.nextId++), side, kind: k, place: m.id, x: (spots[i] || [m.x])[0], y: (spots[i] || [0, m.y])[1], hp: E.BLD_HP, alive: true, built: 0 }));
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
// pack one of the side's infantry (a bought unit since 21 Dec 2026) aboard an airlifter, making one if none waits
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
  ok(r.state.supply.usa === 18 && r.state.supply.china === 18, "10 to start plus income 8 each on turn 1, got " + JSON.stringify(r.state.supply));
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
  place(g, "usa", "F-35A 1", 7, 5);           // 5 or more from every US field, reach 4
  let r = E.resolve(g, {});
  ok(!byLabel(r.state, "usa", "F-35A 1").alive, "F-35A out of reach is lost");
  const h = E.newGame({ seed: 6 });
  place(h, "usa", "F-35A 1", 7, 5); place(h, "usa", "KC-46 1", 8, 5);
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
  ok(r0.xp.usa === 8 && r0.xp.china === 3, "research: +5 XP beside the 3 that come every day");
  const gi = E.newGame({ seed: "inc" });
  ok(E.xpFor(gi, "usa").total === 3 && E.incomeFor(gi, "usa").total === 8, "income comes from the Main Base: 8 supply, none from an Outpost; 3 XP every day");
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

// 9. Infantry, holding an island, income and points
{
  const g = E.newGame({ seed: 9 });
  const c = place(g, "usa", "C-17 1", 8, 5); pack(g, c);
  g.supply.usa = 4;
  const r = E.resolve(g, { usa: { units: { [c.id]: { to: [8, 7], drop: true } } } });
  const s = r.state;
  ok(s.units.some(u => u.type === "garrison" && u.side === "usa"), "garrison landed");
  ok(s.islands.center.holder === null && s.vp.usa === 0, "an infantry unit alone doesn't claim the island: it takes an Outpost (26 Dec 2026)");
  E.addOutpost(s, "usa", 8, 6); s.islands.center.holder = "usa"; s.vp.usa = E.SCORE.island;
  { const q = E.resolve(s, {}).state;
    ok(q.islands.center.holder === "usa", "USA still holds the center island the next day");
    ok(q.vp.usa === 2 * E.SCORE.island, "+" + E.SCORE.island + " VP each day for holding, got " + q.vp.usa);
    ok(q.supply.usa === s.supply.usa + 8 + 1 + 2, "income adds the island and the port, nothing for the Outpost, got " + (q.supply.usa - s.supply.usa)); }
  // an enemy fighter next to the island stops the hold
  const j = s.units.find(u => u.label === "J-20 1"); j.x = 6; j.y = 5; j.parked = false;
  const r2 = E.resolve(s, {});
  ok(r2.state.islands.center.holder === null, "enemy fighter within 1 cell contests the island");
}

// 9b. Both sides land on one island in the same turn: both get ashore and fight, nobody holds it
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
  ok(E.odds(g, p, h, "intercept", { salvoStealth: false }).pct === 55, "Patriot vs CJ-20 is 55%");
  // a salvo at an island infantry
  g.units.push({ id: "gx", type: "garrison", side: "china", label: "Infantry 1", hp: 5, x: 8, y: 5, parked: false, alive: true });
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
  g.upgrades.usa.done.constellation = 1;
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
  ok(E.SEATS.map(s => s.id).join() === "JFACC,DIRMOBFOR,A2,A3,A4/A7,A5" && E.SEATS[2].name === "A2 / ISR", "six seats, same titles on both sides, the A2 is plain A2 (25 Dec 2026)");
  ok(g.units.filter(u => u.side === "usa" && E.seatOrders("A5", u)).length === 0 && E.seatTeam("A5").join() === "mainEffort,meLock,learn", "the A5/A9 orders no units, sets the main effort and picks research");
  const own = (seat) => g.units.filter(u => u.side === "usa" && E.seatOrders(seat, u)).map(u => u.type);
  ok(own("JFACC").length === 0, "the JFACC orders no units itself");
  ok(own("A3").includes("f22") && own("A3").includes("b2") && !own("A3").includes("rq4"), "A3 orders fighters and bombers, not drones");
  ok(own("A2").includes("rq4") && own("A2").includes("e3"), "A2 orders the drones and the E-3G");
  ok(own("DIRMOBFOR").includes("kc46") && own("DIRMOBFOR").includes("c17"), "DIRMOBFOR orders tankers and airlift");
  ok(own("A4/A7").includes("patriot"), "A4/A7 orders the SAMs");
  ok(E.seatTeam("A2").includes("sat") && E.seatTeam("A2").includes("sat2") && E.SEATS.filter(s => s.team.includes("cyber")).map(s => s.id).join() === "JFACC", "the A2 aims the satellite and the JFACC has the cyber attack");
  ok(E.seatTeam("JFACC").join() === "approve,buyJ,ally,cyber" && !E.seatTeam("A4/A7").includes("posture") && E.seatTeam("A4/A7").includes("buy") && E.seatTeam("A2").join() === "mark,sat,sat2,buyA2", "team orders split by seat");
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
  ok(E.unitCost(E.newGame({ seed: 1 }), "china", "j20") === 6 && E.unitCost(E.newGame({ seed: 1 }), "usa", "f22") === 7, "both sides pay the listed price until a talent says otherwise");
  // Modernization: a talent tree a side, and the XP bar (Captain Russell, 25 Dec 2026)
  {
    const U2 = E.UPGRADES, ks = Object.keys(U2), of = b => ks.filter(k => U2[k].branch === b), tier = k => U2[k].req ? 1 + tier(U2[k].req) : 1;
    ok(ks.length === 24 && ["usa", "china"].every(s => E.BRANCHES.filter(b => b.side === s).length === 3 && ks.filter(k => U2[k].side === s).length === 12), "12 talents a side in three branches");
    ok(E.BRANCHES.every(b => of(b.k).map(tier).sort().join() === "1,2,3,4" && of(b.k).every(k => U2[k].side === b.side && (!U2[k].req || U2[U2[k].req].branch === b.k))), "four tiers a branch, each waiting on the one above it");
    ok(ks.every(k => !U2[k].ranks && !U2[k].rk), "every talent is a single point");
    ok(ks.every(k => fs.existsSync(new URL("../storm-front/art/" + U2[k].art + ".webp", import.meta.url))), "every talent has its photo");
    const q = pin(E.newGame({ seed: 30 })); q.research = { usa: 5, china: 5 };
    ok(!E.catalog(q, "usa").some(c => c.item.indexOf("upg:") === 0), "talents aren't bought");
    ok(E.learnWhy(q, "usa", "pods") === "req" && !E.learn(q, "usa", "pods") && q.research.usa === 5, "a locked talent can't be picked and costs nothing");
    ok(E.learnWhy(q, "usa", "delivery") !== "" && !E.learn(q, "usa", "delivery") && !E.learn(q, "china", "cruise"), "a side can't pick from the other side's tree");
    ok(E.learn(q, "usa", "cruise") && E.learnWhy(q, "usa", "swing") === "req" && E.learn(q, "usa", "pods") && q.research.usa === 3 && E.learnWhy(q, "usa", "pods") === "max" && E.learnWhy(q, "usa", "swing") === "", "one point a talent, and it opens the next");
    const inc0 = E.incomeFor(q, "china").total;
    ok(E.learn(q, "china", "delivery") && E.learn(q, "china", "warres") && E.incomeFor(q, "china").total === inc0 && E.perBase(q, "china", "depot") === 2 && E.perBase(q, "usa", "depot") === 1, "China's talents work at once too: War reserves allows a second Supply depot at each base");
    const n1 = E.resolve(q, {}).state;
    ok(E.has(n1, "china", "warres") && E.has(n1, "usa", "pods"), "for the rest of the match");
    q.research.usa = 0; ok(E.learnWhy(q, "usa", "awacs") === "points" && !E.learn(q, "usa", "awacs"), "no point, no pick");
    const x = pin(rawNew({ seed: 30 })), x1 = E.resolve(x, {}).state; let x2 = x1; for (let i = 0; i < 3; i++) x2 = E.resolve(pin(x2), {}).state;
    ok(x.research.usa === 1 && x1.xp.usa === 3 && x1.research.usa === 1 && x2.xp.usa === 2 && x2.research.usa === 2, "3 XP a day: a full bar of 10 is one research point");
    const b = pin(rawNew({ seed: 30 })); b.xp.usa = 8;
    ok(E.gainXp(b, "usa", 15) === 2 && b.xp.usa === 3 && b.research.usa === 3, "what is left over stays on the bar");
    E.learn(b, "usa", "cruise");
    const v2 = E.view(b, "usa"), vc = E.view(b, "china");
    ok(v2.xp === 3 && v2.research === 2 && v2.xpInc === 3 && vc.xp === 0 && !JSON.stringify(vc.upgrades).includes("cruise"), "a side sees its own bar and talents only");
    const o = E.resolve(pin(E.newGame({ seed: 30 })), { usa: { learn: ["cruise", "nothing", "delivery"] } });
    ok(E.has(o.state, "usa", "cruise") && !E.has(o.state, "usa", "delivery") && o.events.some(e => e.k === "upgrade" && e.side === "usa"), "the computer staff's picks are made as the day starts");
  }
  // what each talent does
  {
    const give = (g, side, o) => { Object.assign(g.upgrades[side].done, o); return g; }, N = (n) => pin(E.newGame({ seed: n }));
    const add = (g, side, type, label, x, y, o) => { const u = { id: "t" + (g.nextId++), side, type, label, hp: E.UNITS[type].hp, x, y, parked: false, alive: true, ...(o || {}) }; g.units.push(u); return u; };
    let g = N(40), a = byLabel(g, "usa", "F-22 1"), n0 = Math.max(...E.moveCells(g, a).map(c => E.dist(a.x, a.y, c[0], c[1])));
    give(g, "usa", { cruise: 1 }); ok(n0 === 4 && Math.max(...E.moveCells(g, a).map(c => E.dist(a.x, a.y, c[0], c[1]))) === 5, "Supercruise: the F-22 moves 5, up from 4");
    { const q = E.newGame({ seed: 30 }), f = q.units.find(u => u.type === "f22"), far = () => Math.max(...E.moveCells(q, f).map(c => E.dist(f.x, f.y, c[0], c[1])));
      f.type = "f35"; const before = far(); give(q, "usa", { cruise: 1 }); ok(before === 4 && far() === 5, "Supercruise: the F-35A moves 5 too, up from 4"); }
    { const f = place(g, "usa", "F-35A 1", 8, 4), t = byLabel(g, "china", "HQ-9 1"), b2 = place(g, "usa", "B-2 1", 8, 5), o = { target: [t.x, t.y] };
      const s0 = E.odds(g, f, t, "strike", o).pct, m0 = E.odds(g, b2, t, "salvo", o).pct; give(g, "usa", { pods: 1 });
      const s1 = E.odds(g, f, t, "strike", o).pct, m1 = E.odds(g, b2, t, "salvo", o).pct;
      ok(s0 === 70 && s1 === 85 && m1 === m0 + 15, "Targeting pods: strikes 70 to 85%, and cruise missiles 15% better"); }
    { const run = (sw) => { const h = N(41); if (sw) { give(h, "usa", { cruise: 1, pods: 1 }); h.research.usa = 1; E.learn(h, "usa", "swing"); } h.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; });
        const f = place(h, "usa", "F-35A 1", 9, 4), e = add(h, "china", "wz7", "WZ-7 9", 8, 4), t = add(h, "china", "garrison", "Infantry 9", 9, 5);
        return E.resolve(h, { usa: { units: { [f.id]: { loadout: "strike", strike: { x: 9, y: 5, target: t.id } } } } }).events.filter(x => x.unit === f.id && (x.k === "shot" || x.k === "strike")).map(x => x.k); };
      const no = run(false), yes = run(true); ok(!no.includes("shot") && no.includes("strike") && yes.includes("shot") && yes.includes("strike"), "Swing role: an F-35A shoots and strikes the same day (" + yes.join() + ")"); }
    { const run = (fl) => { const h = N(42); if (fl) give(h, "usa", { firstlook: 1 }); const f = place(h, "usa", "F-22 1", 9, 4), e = add(h, "china", "wz7", "WZ-7 9", 7, 4); return E.resolve(h, {}).events.some(x => x.k === "shot" && x.unit === f.id && x.target === e.id); };
      ok(!run(false) && run(true), "First look, first shot: US fighters shoot from 2 cells away"); }
    g = N(43); const isl = E.SCENARIO.islands[0], ic = isl.cells[0]; add(g, "usa", "garrison", "Infantry 9", ic[0], ic[1]);
    ok(!E.UPGRADES.islbase && !E.fieldAt(g, "usa", ic[0], ic[1]), "Island bases is gone: an infantry unit alone is no runway"); g = N(43);
    { const c = byLabel(g, "usa", "C-17 1"), k = byLabel(g, "usa", "KC-46 1"); ok(E.cargoCap(g, c) === 2 && E.tankCap(g, "usa", k) === 2 && E.tankerReach(g, "usa") === 3, "two aboard, two refueled, 3 cells at the start");
      give(g, "usa", { lift: 1, boom: 1 }); ok(E.cargoCap(g, c) === 3 && E.tankCap(g, "usa", k) === 2 && E.tankerReach(g, "usa") === 3 && E.endlessFuel(g, k) && !E.endlessFuel(g, c) && E.fuelCheck(g, k, [0, 0]) === null, "Strategic airlift carries 3; Tanker boom takes the fuel limit off tankers alone");
      { const far = (boom) => { const h = N(44), t = byLabel(h, "usa", "KC-46 1"); if (boom) give(h, "usa", { boom: 1 }); h.units = h.units.filter(u => u.side === "usa" && u.id === t.id || !E.isAir(u) && u.type !== "hq9"); t.x = 0; t.y = 0; t.parked = false;
          const r = E.resolve(h, {}); return r.events.some(x => x.k === "lost" && x.unit === t.id); };
        ok(far(false) && !far(true), "a tanker far from every field is lost without Tanker boom, and flies on with it"); }
      const q1 = E.addUnit(g, "usa", "garrison", [c.x, c.y]), q2 = E.addUnit(g, "usa", "redhorse", [c.x, c.y]), sm = g.units.find(u => u.type === "patriot" && u.x === c.x && u.y === c.y);
      ok(E.loadWhy(g, "usa", c, [q1.id, q2.id]) === "" && E.lockCargo(g, "usa", c.id, [q1.id, q2.id]) && q1.aboard === c.id && q2.aboard === c.id, "an infantry unit and a RED HORSE team ride together");
      /* one at a time (his bug, 25 Dec 2026): the second slot was empty with no way to fill it */
      E.unloadNow(g, "usa", c.id, q1.id); E.unloadNow(g, "usa", c.id, q2.id); E.lockCargo(g, "usa", c.id, [q2.id]);
      ok(E.cargoRoom(g, c) === 2 && E.loadWhy(g, "usa", c, [sm.id]) === "" && !E.lockCargo(g, "usa", c.id, [q2.id]), "one aboard, two spaces open: a SAM fits, and the same team never loads twice");
      const v = E.validate(g, "usa", { units: { [c.id]: { load: [q1.id] } } }), r = E.resolve(g, { usa: { units: { [c.id]: { load: [q1.id] } } } }).state;
      ok(!v.errors.length && E.unitById(r, q1.id).aboard === c.id && E.unitById(r, q2.id).aboard === c.id, "a load order adds to what is aboard");
      ok(E.lockCargo(g, "usa", c.id, [q1.id]) && q1.aboard === c.id && q2.aboard === c.id && E.cargoRoom(g, c) === 1 && !E.validate(g, "usa", { units: { [c.id]: { load: [q1.id], loadLock: true } } }).errors.length, "the infantry joins the RED HORSE team already aboard");
      /* orders given before the unit was packed don't linger, and a packed unit has no moves (25 Dec 2026) */
      E.unloadNow(g, "usa", c.id, q2.id); const od = { units: { [q2.id]: { to: [c.x, c.y] }, [c.id]: { load: [q2.id], loadLock: true } } };
      ok(E.busyToday(q2, od) && !E.lockCargo(g, "usa", c.id, [q2.id], od) && !!od.units[q2.id] && !q2.aboard && /The A4\/A7 has orders for RED HORSE/.test(E.loadWhy(g, "usa", c, [q2.id], od)), "a team the A4/A7 gave a job today can't be loaded");
      ok(!E.busyToday(sm, { units: { [sm.id]: { mode: "sensors", modeLock: true } } }) && !E.busyToday(q1, { units: { [q1.id]: { to: [c.x, c.y] } } }), "a SAM's posture and an infantry unit's orders don't hold the airlifter up");
      ok(E.lockCargo(g, "usa", c.id, [q2.id], od, true) && !od.units[q2.id] && od.units[c.id] && E.moveCells(g, q2, od).length <= 1 && !E.validate(g, "usa", od).errors.length, "with nobody on the A4/A7 it loads and its orders go, and it can't move while packed"); }
    // Airborne early warning brings the first E-3G, at once and once (Captain Russell, 27 Dec 2026)
    { const d1 = N(46), n = () => d1.units.filter(u => u.type === "e3" && u.alive); const z = n().length; d1.research.usa = 4; ok(E.learn(d1, "usa", "awacs") && n().length === z + 1 && !E.learn(d1, "usa", "awacs"), "Airborne early warning: one E-3G joins at once");
      const nw = n().pop(), mb = d1.bases["usa-main"]; ok(nw.x === mb.x && nw.y === mb.y && nw.parked && E.moveCells(d1, nw).length > 0, "at the Main Base, ready to fly the same day");
      ok(E.learnWhy(d1, "usa", "constellation") === "req" && E.learn(d1, "usa", "abm") && E.learnWhy(d1, "usa", "constellation") === "req" && E.learn(d1, "usa", "sigint") && E.learn(d1, "usa", "constellation"), "Signals intelligence comes third and Satellite constellation last"); }
    // Supercruise: 1 more move and 1 more fuel range for the F-22 and F-35A, nothing else
    { const s2 = N(47), far = (type, side, n) => { const q = E.addUnit(s2, side, type, [8, 6]); q.parked = false; const c = E.fuelCheck(s2, q, [8, 6], {}); q.alive = false; return c.reach; };
      const a = ["f22", "f35", "b2"].map(t => far(t, "usa")), m = E.addUnit(s2, "usa", "f22", [14, 6]), m0 = E.moveAllowance(s2, m, {}); give(s2, "usa", { cruise: 1 }); const b = ["f22", "f35", "b2"].map(t => far(t, "usa"));
      ok(b[0] === a[0] + 1 && b[1] === a[1] + 1 && b[2] === a[2] && E.moveAllowance(s2, m, {}) === m0 + 1, "Supercruise: fuel range " + b[0] + ", up from " + a[0] + ", and 1 more move"); }
    // each radar plane tracks one unit a day, two with Air battle managers (Captain Russell, 26 Dec 2026)
    { const s1 = N(31); s1.units = []; const p1 = E.addUnit(s1, "usa", "e3", [14, 2]); p1.parked = false; E.addUnit(s1, "usa", "f22", [8, 3]).parked = false; E.addUnit(s1, "usa", "f22", [8, 11]).parked = false;
      const t = [[8, 2], [8, 3], [7, 11]].map(c => { const u = E.addUnit(s1, "china", "h6k", c); u.parked = false; return u; }), v = m => E.validate(s1, "usa", { mark: m.map(i => t[i].id) });
      ok(E.trackCap(s1, "usa") === 1 && v([0]).orders.mark.length === 1 && v([0, 1]).orders.mark.length === 1 && v([0, 1]).errors.some(e => /tracks 1 a day/.test(e)), "one radar plane, one track");
      give(s1, "usa", { abm: 1 }); ok(E.trackCap(s1, "usa") === 2 && v([0, 1]).orders.mark.length === 2 && !v([0, 1]).errors.length && v([0, 2]).orders.mark.length === 1, "two with Air battle managers, each within 8 tiles");
      const r = E.resolve(s1, { usa: { mark: [t[0].id, t[1].id] } }), vw = E.view(r.state, "usa"); ok(r.state.track.usa.length === 2 && vw.track.length === 2, "both stay in sight the next day");
      s1.upgrades.usa.done = {}; const p2 = E.addUnit(s1, "usa", "e3", [14, 12]); p2.parked = false;
      ok(E.trackCap(s1, "usa") === 2 && !v([0, 2]).errors.length && v([0, 1]).orders.mark.length === 1, "a second radar plane tracks a second unit, near it");
      p2.x = 13; p2.y = 6; const both = E.trackPlan(s1, "usa", [t[1].id, t[2].id]); ok(both[t[2].id] === p2.id && both[t[1].id] === p1.id, "the plane that reaches both leaves the near one to the other");
      const d0 = { mark: [t[0].id], approve: {} }; p2.alive = false; ok(E.trackAdd(s1, "usa", d0, t[1].id).join() === t[1].id, "a new pick takes the place of one still waiting");
      d0.approve["mark:" + t[0].id] = true; ok(E.trackAdd(s1, "usa", d0, t[1].id) === null, "but never of one the JFACC approved"); }
    { const s1 = N(44), hq = s1.units.filter(u => u.type === "hq9"), n = () => hq.filter(u => E.visibility(s1, "usa", null).units[u.id]).length, z = n(); give(s1, "usa", { sigint: 1 }); ok(z === 0 && n() === hq.length, "Signals intelligence: every Chinese SAM shows, all the time");
      const d9 = add(s1, "china", "df26", "DF-26 9", 1, 6), sees9 = () => !!E.visibility(s1, "usa", null).units[d9.id]; ok(sees9(), "and every DF-26"); s1.upgrades.usa.done.sigint = 0; ok(!sees9(), "which hides without it"); }
    // China
    g = N(45); ok(!E.unlocked(g, "china", "unit:df26"), "no DF-26 before its talent"); give(g, "china", { tel: 1 }); ok(E.unlocked(g, "china", "unit:df26"), "the DF-26 talent opens it");
    { const d = add(g, "china", "df26", "DF-26 9", 2, 5), h = byLabel(g, "china", "H-6K 1"), t = add(g, "usa", "garrison", "Infantry 9", 8, 5), o = { target: [8, 5] }, od = () => [E.odds(g, d, t, "salvo", o).pct, E.odds(g, h, t, "salvo", o).pct]; const z0 = od();
      give(g, "china", { sattgt: 1 }); const z1 = od(); ok(z1[0] === z0[0] + 15 && z1[1] === z0[1] + 15, "Missile Targeting: the DF-26 and cruise missiles hit 15% more, with no image needed (" + [z0, z1].join(" | ") + ")");
      ok(E.salvoCap(g, h) === 1 && E.salvoCap(give(g, "china", { heavy: 1 }), h) === 2, "Heavier loads: the H-6K carries 2 salvos");
      const day = (rl) => { const q = structuredClone(g); if (rl) q.upgrades.china.done.relaunch = 1; const y = pin(E.resolve(q, { china: { units: { [d.id]: { fire: { x: 8, y: 5 } } } } }).state); return !E.validate(y, "china", { units: { [d.id]: { fire: { x: 8, y: 5 } } } }).errors.length; };
      ok(!day(false) && day(true), "Rapid relaunch: the DF-26 fires every day"); }
    { const s1 = N(46), hq = byLabel(s1, "china", "HQ-9 1"), off = add(s1, "china", "hq9", "HQ-9 9", 5, 6), z = [E.samRangeOf(s1, hq), E.samRangeOf(s1, off)]; give(s1, "china", { home: 1 }); ok(E.samRangeOf(s1, hq) === z[0] + 1 && E.samRangeOf(s1, off) === z[1], "Home defense: only an HQ-9 on a base reaches farther"); }
    { const day = (o = {}) => { const h = N(52); h.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; }); const sd = o.side || "china", th = sd === "usa" ? "china" : "usa", big = th === "usa" ? ["b2", "B-2 9"] : ["h6k", "H-6K 9"];
        const isl = E.SCENARIO.islands[0], c = o.home ? Object.values(h.bases).filter(b => b.side === sd).map(b => [b.x, b.y])[0] : isl.cells[0], gr = add(h, sd, "garrison", "Infantry 9", c[0], c[1]); if (o.aboard) { gr.aboard = byLabel(h, "china", "Y-20 1").id; }
        const at = o.far ? E.hexNeighbors(c[0], c[1]).flatMap(n => E.hexNeighbors(n[0], n[1])).find(n => E.dist(n[0], n[1], c[0], c[1]) === 2) : c, a = add(h, th, "kc46", "KC-46 9", at[0], at[1]), b = add(h, th, big[0], big[1], at[0], at[1]);
        const pct = E.odds(h, gr, a, "sam", {}).pct, ev = E.resolve(h, {}).events.filter(x => x.k === "sam" && x.unit === gr.id); return { n: ev.length, b2: ev[0] && ev[0].target === b.id, pct, usa: E.eventsFor(h, ev, th).length }; };
      const y = day(); ok(y.n === 1 && y.b2 && y.usa === 1 && y.pct === 55, "an infantry unit on an island fires at an aircraft once a day, at the bomber first, at 55% (" + JSON.stringify(y) + ")");
      ok(day({ side: "usa" }).n === 1 && day({ home: true }).n === 1, "the same for both sides, and on the mainland");
      ok(!day({ far: true }).n && !day({ aboard: true }).n, "and never from 2 cells or aboard an airlifter");
      { const h = N(53), gr = add(h, "china", "garrison", "Infantry 9", 8, 6), z = [E.flakOf(h, gr).range, E.sensorOf(h, gr, 0).see]; give(h, "china", { garrange: 1 }); ok(E.flakOf(h, gr).range === z[0] + 1 && E.sensorOf(h, gr, 0).see === z[1] + 1 && E.flakOf(h, { ...gr, side: "usa" }).range === 1, "Longer-range infantry: 1 more cell of reach and vision, China only"); }
      const pd = (tal, d) => { const h = N(52); h.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; if (u.type === "garrison") u.alive = false; }); if (tal) give(h, "china", { pointdef: 1 }); const c = [8, 6]; h.buildings.push({ id: "bpd", side: "china", kind: "adsite", place: Object.values(h.bases).find(b => b.side === "china").id, x: c[0], y: c[1], hp: 2, alive: true, built: 0 }); add(h, "china", "wz7", "WZ-7 9", 8, 6); const t = add(h, "usa", "kc46", "KC-46 9", c[0] + d, c[1]); return E.resolve(h, {}).events.filter(x => x.k === "sam" && x.unit === "bpd" && x.target === t.id && x.pct === 55).length; };
      ok(pd(1, 2) === 1 && !pd(0, 2) && !pd(1, 3), "Point defense: an Air Defense Site fires once at an aircraft within 2 cells"); }
    { const shots = (r, spot) => { const h = N(47); h.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; }); give(h, "china", r); const m = add(h, "china", "hq9", "HQ-9 9", 5, 6, { ammo: 4 }), b = add(h, "usa", "b2", "B-2 9", 7, 6); if (spot) add(h, "china", spot, "Spot 9", 7, 6);
        return E.resolve(h, {}).events.some(x => x.k === "sam" && x.unit === m.id && x.target === b.id); };
      ok(!shots({}, "wz7"), "an HQ-9 fires only at what its own radar sees"); }
    { const sh = (l) => { const h = N(48); if (l) give(h, "china", { layered: 1 }); h.units.forEach(u => { if (E.UNITS[u.type].sam) u.ammo = 0; }); const m = byLabel(h, "china", "HQ-9 1"); m.ammo = 4; [[0, 1], [1, 0], [1, 1], [2, 0]].forEach((c, i) => add(h, "usa", "kc46", "KC-46 " + (7 + i), m.x + c[0], m.y + c[1])); const r = E.resolve(h, {}); return [r.events.filter(x => x.k === "sam" && x.unit === m.id && !x.gauntlet).length, r.state.units.find(u => u.id === m.id).ammo]; };
      const a0 = sh(false), a1 = sh(true); ok(a0[0] === 2 && a1[0] === 3 && a1[1] === 4 && a0[1] < 4, "Layered defense: 3 aircraft a day and full missiles by morning (" + a0 + " | " + a1 + ")"); }
    { const s1 = N(49), n = () => s1.units.filter(u => u.side === "china" && u.type === "y20" && u.alive).length, z = n(), nu = s1.units.length; ok(E.learn(s1, "china", "delivery") && n() === z + 1 && s1.units.length === nu + 1 && E.baseAt(s1, s1.units[nu].x, s1.units[nu].y).kind === "main", "Strategic delivery: a Y-20 at the Main Base at once");
      const c0 = E.unitCost(s1, "china", "j20"); give(s1, "china", { massprod: 1 }); ok(E.unitCost(s1, "china", "j20") === c0 - 1 && E.unitCost(s1, "usa", "f22") === 7, "Mass production: every unit costs 1 less");
      ok(E.catalog(s1, "china").filter(c => /^unit:/.test(c.item)).every(c => c.cost >= 1) && E.unitCost(s1, "china", "decoy") === 1, "and none is free: a decoy still costs 1"); }
    { const s1 = N(50), j = place(s1, "china", "J-20 1", 8, 4), t = place(s1, "usa", "F-35A 1", 9, 4), w = place(s1, "china", "J-20 2", 7, 4), pc = () => E.odds(s1, j, t, "aa", {}).pct, z = pc(); give(s1, "china", { swarm: 1 }); const z1 = pc(); w.x = 5; ok(z1 === z + 15 && pc() === z, "Swarm: 15% more with another fighter in the next cell, nothing alone (" + z + " to " + z1 + ")"); }
    { const s1 = N(51); ok(!E.UNITS.cca && !E.BUILDINGS.ace && E.SAM_MODE_KEYS.join() === "sensors,rapid" && E.catalog(s1, "usa").every(c => !/cca|ace/.test(c.item)), "the CCA, the ACE strip and the Stealth posture are gone"); }
  }
  ok(!E.catalog(E.newGame({ seed: 1 }), "china").some(c => c.item === "bld:hangar"), "no underground hangar (23 Dec 2026)");

  // buying a unit: paid now, arrives at the base at the end of the turn
  let g = pin(E.newGame({ seed: 30 })); g.supply.usa = 20;
  g.buildings.push({ id: "bisr2", side: "usa", kind: "isr", place: "usa-north", x: 13, y: 2, alive: true, built: 0 });
  let r = E.resolve(g, { usa: { buyA2: [{ id: "a", item: "unit:rq4", at: "usa-north" }] } });
  const drone = r.state.units.find(u => u.side === "usa" && u.label === "RQ-4 3");
  ok(drone && drone.x === 13 && drone.y === 2 && drone.parked, "a bought drone waits at the base it was sent to");
  ok(r.state.supply.usa === 20 - 2 + 8, "paid 2 and earned 8, got " + r.state.supply.usa);
  // over 6 supply needs the JFACC
  g = pin(E.newGame({ seed: 30 })); g.supply.usa = 20;
  let v = E.validate(g, "usa", { buyA3: [{ id: "b", item: "unit:f22", at: "usa-main" }], approve: {} });
  ok(v.orders.buy.length === 0 && /approval/.test(v.errors[0]), "an F-22 (7) needs the JFACC's approval");
  // every use of supply needs the JFACC (Captain Russell, 13 Dec 2026): infantry, repairs too; a decoy is a unit since 23 Dec 2026
  const dbuy = { id: "k", item: "unit:decoy", at: "usa-main" };
  ok(/ISR Operations Center/.test(rawValidate(E.newGame({ seed: 30, }), "china", { buyA2: [{ ...dbuy, at: "cn-main" }], approve: { k: true } }).errors[0] || "") === !E.hasB(E.newGame({ seed: 30 }), "china", "isr"), "a decoy needs an ISR Operations Center");
  v = rawValidate(g, "usa", { buyA2: [dbuy], approve: {} });
  ok(v.orders.buy.length === 0 && /approval/.test(v.errors[0] || ""), "a decoy needs the JFACC's approval");
  v = rawValidate(g, "usa", { buyA2: [dbuy], approve: { k: true } });
  ok(v.orders.buy.length === 1 && v.spend === 1 && !v.errors.length, "approved, the decoy goes on order for 1");
  {
    const dv = rawValidate(g, "usa", { buyA2: [dbuy], buyA3: [{ id: "d1", item: "unit:f22", at: "usa-main" }], approve: { k: false, d1: false } });
    ok(!dv.orders.buy.length && !dv.errors.length, "denied by the JFACC: the decoy and the buy are dropped with no error");
    ok(!E.spendsOf(g, "usa", { buyA3: [{ id: "d1", item: "unit:f22", at: "usa-main" }], approve: { d1: false } }).length, "a denied buy leaves the approval list");
  }
  v = E.validate(g, "usa", { buyA3: [{ id: "b", item: "unit:f22", at: "usa-main" }], approve: { b: true } });
  ok(v.orders.buy.length === 1 && v.errors.length === 0, "approved, it goes through");
  g.supply.usa = 12;
  v = E.validate(g, "usa", { buyA3: [{ id: "b", item: "unit:f22", at: "usa-main" }, { id: "c", item: "unit:b2", at: "usa-main" }], approve: { b: true, c: true } });
  ok(v.orders.buy.length === 1 && /not enough supply/i.test(v.errors[0]), "can't spend more than you have");
  g = pin(E.newGame({ seed: 31 })); g.supply.china = 40;
  ok(E.approverOf("bld:sqops") === "A4/A7" && E.approverOf("unit:j20") === "JFACC" && E.approverOf("item:resupply") === "JFACC", "buildings A4/A7, units and the rest JFACC");
  ok(E.seatTeam("A4/A7").includes("approve") && !E.seatTeam("A5").includes("approve"), "the A4/A7 approves; the A5/A9 has nothing to approve");
  ok(E.itemSeat("item:surge") === "A3" && E.itemSeat("item:resupply") === "A4/A7" && E.itemSeat("bld:depot") === "A4/A7" && E.itemSeat("bld:sqops") === "A3" && E.itemSeat("bld:isr") === "A2" && !E.UPGRADES.pattern && !E.UPGRADES.hardnet && !E.BUILDINGS.cyops && E.itemSeat("bld:amh") === "DIRMOBFOR" && E.itemSeat("bld:radar") === "A2", "surge is the A3's, resupply and support buildings the A4/A7's, production buildings their own seat's (19 Dec 2026)");
  let g2 = pin(blankTurn(g)); g2 = blankTurn(g2); g2.lastInject = 99;
  // a supply depot adds 2
  g = pin(E.newGame({ seed: 32 })); g.supply.usa = 10;
  ok(/engineer/i.test(E.validate(g, "usa", { buy: [{ id: "d", item: "bld:depot", at: "usa-main" }] }).errors[0] || ""), "a building is never bought");
  { const dp = structuredClone(g), sp = E.siteCells(dp, "usa", "depot")[0]; E.addBuilding(dp, "usa", "depot", sp[0], sp[1], "usa-main", 0);
    ok(E.incomeFor(dp, "usa").total === 10, "supply depot: +2 income");
    ok(E.siteCells(dp, "usa", "depot").length > 0 && E.siteCells(dp, "usa", "depot").every(c => E.siteBase(dp, "usa", "depot", c[0], c[1]).base !== "usa-main"), "one depot per base"); }

  // DF-26: China only, 8 cells, once every 2 turns, ROE on home bases
  g = pin(E.newGame({ seed: 34 })); g.supply.china = 10; g.upgrades.china.done.tel = 1;
  r = E.resolve(g, { china: { buy: [{ id: "m", item: "unit:df26", at: "cn-main" }] } });
  ok(E.validate(g, "usa", { buy: [{ id: "m", item: "unit:df26", at: "usa-main" }] }).errors.length === 1, "the USA can't buy a DF-26");
  g = pin(r.state);
  const df = g.units.find(u => u.type === "df26");
  const wsa = E.buildings(g, "china", "adsite")[0];
  ok(df && df.x === wsa.x && df.y === wsa.y, "the DF-26 battery stands at the Air Defense Site that made it");
  ok(/off limits/.test(E.validate(g, "china", { units: { [df.id]: { fire: { x: 9, y: 5 } } } }).errors[0] || "") === false, "a sea cell in range is fine");
  ok(E.validate(g, "china", { units: { [df.id]: { fire: { x: 14, y: 5 } } } }).errors.length === 1, "out of range, or a home base before the ROE inject");
  const tgt = place(g, "usa", "RQ-4 1", 7, 2);
  r = E.resolve(g, { china: { units: { [df.id]: { fire: { x: 7, y: 2 } } } } });
  ok(r.events.some(e => e.k === "launch" && /DF-26/.test(e.text)), "the DF-26 fires");
  ok(E.validate(pin(r.state), "china", { units: { [df.id]: { fire: { x: 7, y: 2 } } } }).errors.some(e => /reloading/.test(e)), "then reloads for 2 turns");
  // it drives 1 cell a day over its own land and fires from where it ends the day (Captain Russell, 25 Dec 2026)
  { const go = E.moveCells(g, df).filter(c => c[0] !== df.x || c[1] !== df.y);
    ok(go.length > 0 && go.every(c => E.dist(c[0], c[1], df.x, df.y) === 1 && E.friendlyLand(g, "china", c[0], c[1])), "the DF-26 can move 1 cell over its own land (" + go.length + " cells)");
    let hit = null;
    for (const c of go) for (let y = 0; y < SC.h && !hit; y++) for (let x = 0; x < SC.w && !hit; x++) if (E.dist(c[0], c[1], x, y) === 8 && E.dist(df.x, df.y, x, y) === 9) hit = { to: c, fire: { x, y } };
    ok(hit && !E.validate(g, "china", { units: { [df.id]: hit } }).errors.length, "moving up puts a target 9 cells away in range");
    ok(E.validate(g, "china", { units: { [df.id]: { fire: hit.fire } } }).errors.length === 1, "which is out of range if it stays put");
    const z = E.resolve(g, { china: { units: { [df.id]: hit } } }), d2 = z.state.units.find(u => u.id === df.id);
    ok(d2.x === hit.to[0] && d2.y === hit.to[1] && z.events.some(e => e.k === "launch" && /DF-26/.test(e.text)), "it moves, then fires the same day"); }

  // an airlifter that lands its infantry goes back to a base for the next one
  g = pin(E.newGame({ seed: 35 })); g.supply.usa = 10;
  { const c = byLabel(g, "usa", "C-17 1"); c.cargo = null;
    const tav = E.SCENARIO.islands.find(i => i.id === "south").cells[0];
    ok(/no infantry aboard/.test(rawValidate(g, "usa", { units: { [c.id]: { to: tav, drop: true } }, approve: { ["drop:" + c.id]: true } }).errors.join(" ")), "an empty airlifter can't land another infantry unit");
    c.x = 14; c.y = 6; c.parked = true;
    ok(E.cargoEmpty(E.resolve(g, {}).state, byLabel(E.resolve(g, {}).state, "usa", "C-17 1")), "back on a base it does NOT load by itself");
    const gar = E.addUnit(g, "usa", "garrison", [14, 6]);
    ok(!E.lockCargo(g, "usa", c.id, "garrison"), "no troops from thin air: the cargo is an infantry unit unit on the base");
    ok(E.loadable(g, c).some(q => q.id === gar.id) && E.lockCargo(g, "usa", c.id, [gar.id]) && E.garrisonsAboard(g, c) === 1 && gar.aboard === c.id, "on a base the DIRMOBFOR locks in a bought infantry unit as the cargo");
    ok(!E.lockCargo(g, "usa", c.id, byLabel(g, "usa", "Patriot 1").id), "once locked in, the cargo can't change"); }

  // the same SAM reach on both sides until a talent changes it
  g = pin(E.newGame({ seed: 37 }));
  ok(E.samRangeOf(g, byLabel(g, "china", "HQ-9 1")) === 2 && E.samRangeOf(g, byLabel(g, "usa", "Patriot 1")) === 2, "HQ-9 and Patriot both reach 2");

  // decoys: look real to the enemy until exposed
  g = pin(E.newGame({ seed: 38 })); g.supply.usa = 10;
  r = E.resolve(g, { usa: { buyA2: [{ id: "k", item: "unit:decoy", at: "usa-main" }], approve: { k: true } } });
  g = pin(r.state);
  const dcy = g.units.find(u => u.type === "decoy"), hq = E.buildings(g, "usa", "isr")[0];
  ok(dcy && dcy.x === hq.x && dcy.y === hq.y && E.plainDecoy(dcy), "a decoy arrives at the ISR Operations Center as a plain decoy");
  // packed up until its look is locked in, once, for the match (Captain Russell, 25 Dec 2026)
  { const h = JSON.parse(JSON.stringify(g)), q = h.units.find(u => u.id === dcy.id), at = u => E.addUnit(h, "china", "kj500", [u.x, u.y]), seen = () => E.view(h, "china").enemies.find(e => e.id === q.id); at(q).parked = false;
    ok(E.moveCells(h, q, {}).length === 1, "a plain decoy can't move"); ok(!seen(), "and the enemy never sees it");
    ok(E.moveCells(h, q, { units: { [q.id]: { looks: "f22" } } }).length > 1, "with a look picked it can");
    ok(!E.lockLooks(h, "usa", q.id, "j20") && !E.lockLooks(h, "china", q.id, "hq9"), "only its own side locks in one of its own types");
    ok(E.lockLooks(h, "usa", q.id, "f22") && q.looks === "f22" && seen() && seen().type === "f22", "locked in, it shows as an F-22 at once");
    ok(!E.lockLooks(h, "usa", q.id, "b2") && q.looks === "f22", "and can't be changed again");
    const z = E.resolve(h, { usa: { units: { [q.id]: { looks: "b2" } } } }).state.units.find(u => u.id === q.id); ok(!z || z.looks === "f22", "an order can't change it either"); }
  ok(E.seatOrders("A2", dcy) && !E.seatOrders("A3", dcy), "the A2 orders decoys");
  // SAMs drive 2 cells a day and decoys 3, over their own land only (23 Dec 2026)
  for (const [w, n] of [[dcy, 3], [byLabel(g, "usa", "Patriot 1"), 2]]) {
    const cs = E.moveCells(g, w, { units: { [dcy.id]: { looks: "patriot" } } }), far = Math.max(...cs.map(c => E.dist(w.x, w.y, c[0], c[1])));
    ok(far === n && cs.every(c => E.friendlyLand(g, "usa", c[0], c[1])), w.label + " drives up to " + n + " cells, on land only");
  }
  { const h = pin(E.newGame({ seed: 38 })), p = byLabel(h, "usa", "Patriot 1");
    SC.islands.forEach(i => { h.islands[i.id].holder = "usa"; });
    let hop = false; for (let x = 0; x < SC.w; x++) for (let y = 0; y < SC.h; y++) if (E.friendlyLand(h, "usa", x, y) && !E.islandAt(x, y)) { p.x = x; p.y = y; p.type = "decoy"; p.looks = "patriot"; if (E.moveCells(h, p, {}).some(c => E.islandAt(c[0], c[1]))) hop = true; }
    p.type = "patriot"; ok(!hop, "a decoy never drives across the sea to an island"); }
  ok(E.UNITS.decoy.see === 2 && E.UNITS.decoy.move === 3 && E.UNITS.decoy.cost === 1, "a decoy costs 1, moves 3 and sees 2 cells");
  ok(/look like/.test(E.validate(g, "usa", { units: { [dcy.id]: { looks: "j20" } } }).errors[0] || ""), "a decoy can't look like the enemy's types");
  g = pin(E.resolve(g, { usa: { units: { [dcy.id]: { looks: "f22" } } } }).state);
  place(g, "usa", "Decoy 1", 14, 10);
  ok(dcy && r.state.supply.usa === 10 - 1 + 8, "a decoy costs 1");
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
  // the 25 Dec 2026 deck: ten cards, every one the same for both sides
  const KEYS = E.INJECTS.map(c => c.k);
  ok(KEYS.slice().sort().join() === "allies,fishing,funding,quake,seafog,shortage,solar,spotlight,tailwind,typhoon", "the ten cards");
  const drawn = (k, seed, prep) => { let h = E.newGame({ seed: seed || "card-" + k }); if (prep) prep(h); h.deck = [k]; const rr = E.releaseInject(h); return { g: rr.state, rec: rr.state.injects[0], ev: rr.events }; };
  KEYS.forEach(k => { const d = drawn(k); ok(d.rec.k === k && d.rec.to === "both" && !d.rec.side && d.rec.text.length > 20, k + ": draws for both sides"); });
  ok(E.eventsFor(drawn("solar").g, drawn("solar").ev, "usa").length === 1 && E.eventsFor(drawn("solar").g, drawn("solar").ev, "china").length === 1, "both sides hear an inject");
  const calm = h => { h.lastInject = 99; return h; }, B = require("../storm-front/bot.js"), M = require("../storm-front/mapgen.js");
  // typhoon: three big patches through the middle, the whole path known on day 1; every aircraft in it at day end is lost
  { const d = drawn("typhoon"), ty = d.g.effects.find(e => e.k === "typhoon"), p = ty.path, C = E.SCENARIO;
    ok(ty.to === ty.from + 2 && p.length === 3 && p.every(q => q[2] === 2), "a typhoon lasts 3 days, 19 cells each day");
    const m = E.hexMid(p[1][0], p[1][1]); ok(Math.hypot(m[0] - E.mapW() / 2, m[1] - E.mapH() / 2) < 1, "day 2 is over the middle of the map");
    ok([0, 1, 2].every(n => Object.values(d.g.bases).every(b => E.dist(b.x, b.y, p[n][0], p[n][1]) > 2)), "it never reaches a Main Base");
    const u = place(d.g, "usa", "F-22 1", p[0][0], p[0][1]), j = place(d.g, "china", "J-20 1", p[0][0], p[0][1] > 6 ? p[0][1] - 1 : p[0][1] + 1), vp = JSON.stringify(d.g.vp);
    ok(E.moveCells(d.g, u, {}).some(c => !E.inStorm(d.g, c[0], c[1])), "an aircraft inside can still fly out");
    const r = E.resolve(calm(d.g), {});
    ok([u, j].every(q => !r.state.units.find(x => x.id === q.id).alive), "both sides' aircraft in it are lost");
    ok(r.events.filter(e => e.k === "lost" && e.storm).length === 2 && JSON.stringify(r.state.vp) === vp, "logged as lost to the typhoon, for no points");
    ok(E.inStorm(r.state, p[1][0], p[1][1]) && !E.inStorm(r.state, p[0][0], p[0][1]), "next day it has moved on"); }
  // a damaged aircraft's own way home goes around the storm; the computer never ends a day in it
  { const d = drawn("typhoon"), p = d.g.effects.find(e => e.k === "typhoon").path; let bad = 0;
    d.g.units.filter(u => E.isAir(u)).forEach((u, i) => { u.x = p[0][0] + (i % 3) - 1; u.y = p[0][1]; u.parked = false; });
    for (const s of ["usa", "china"]) for (const style of B.STYLES) { const o = B.orders(d.g, s, { seed: 3, style });
      d.g.units.filter(u => u.side === s && E.isAir(u)).forEach(u => { const e = (o.units[u.id] || {}).to || [u.x, u.y]; if (E.inStorm(d.g, e[0], e[1])) bad++; }); }
    ok(!bad, "computer staffs fly their aircraft out of the typhoon (" + bad + " left in it)"); }
  // earthquake: 2 off every base and Outpost, no crater; at 2 or fewer it falls, a Main Base ends the match
  { const op = h => { h.bases.uop = { id: "uop", side: "usa", kind: "forward", x: 12, y: 3, name: "USA Outpost 1", runway: "open", hp: 2 }; h.buildings.push({ id: "bq", side: "usa", kind: "sqops", place: "uop", x: 12, y: 3, alive: true }); };
    const d = drawn("quake", "q1", op), mb = s => Object.values(d.g.bases).find(b => b.side === s && b.kind === "main");
    ok(["usa", "china"].every(s => mb(s).hp === E.BASE_HP.main - 2 && mb(s).runway !== "cratered"), "an earthquake takes 2 hit points off both Main Bases and leaves the runways open");
    ok(!d.g.bases.uop && !d.g.buildings.find(b => b.id === "bq").alive && !d.g.vp.china && !d.g.over, "an Outpost on 2 points falls with its buildings, for no points");
    ok(!E.eventsFor(d.g, d.ev, "china").some(e => /USA/.test(e.text)), "the other side isn't told about it");
    const one = s => h => { Object.values(h.bases).forEach(b => { if (s.includes(b.side) && b.kind === "main") b.hp = 2; }); };
    const k = drawn("quake", "q2", one(["usa"])).g; ok(k.over && k.winner === "china" && k.wonBy === "base", "a Main Base on 2 points is destroyed and the match ends");
    const b2 = drawn("quake", "q3", h => { one(["usa", "china"])(h); h.vp.usa = 5; }).g; ok(b2.over && b2.winner === "usa" && b2.wonBy === "points", "both at once: the points decide"); }
  // solar storm: one-cell photos
  { const d = drawn("solar"); ok(E.zoneCells(E.satBox(d.g, "usa", [8, 5])).length === 1 && E.zoneCells(E.satBox(d.g, "china", [8, 5])).length === 1, "solar storm: a satellite photo is one cell"); }
  const sea = E.seaCell, openSea = h => { for (let x = 6; x < 10; x++) for (let y = 1; y < 12; y++) if (sea(x, y) && sea(x + 1, y) && sea(x + 2, y)) return [x, y]; };
  const alone = (h, keep) => h.units.forEach(u => { if (!keep.includes(u.id) && u.type !== "kh11" && u.type !== "yaogan") u.alive = false; });
  // sea fog: over water only the next cell; land is as clear as ever
  { const d = drawn("seafog"), [x, y] = openSea(d.g), t = place(d.g, "china", "WZ-7 1", x, y), s = place(d.g, "usa", "RQ-4 1", x + 2, y);
    alone(d.g, [t.id, s.id]); const seen = () => E.view(d.g, "usa").enemies.some(e => e.id === t.id);
    ok(!seen(), "sea fog: a drone two cells off over water isn't seen"); s.x = x + 1; ok(seen(), "but it is from the next cell"); s.x = x + 2;
    ok(E.view(d.g, "usa").cells && !E.view(d.g, "usa").cells[x + "," + y], "its cell is under the fog");
    d.g.effects = []; ok(seen(), "on a clear day two cells is close enough"); }
  // fishing season: everything over water shows to both sides, stealth included
  { const d = drawn("fishing"), [x, y] = openSea(d.g), j = place(d.g, "china", "J-20 1", x, y), f = place(d.g, "usa", "F-22 1", x + 2, y); alone(d.g, [j.id, f.id]);
    ok(E.view(d.g, "usa").enemies.some(e => e.id === j.id) && E.view(d.g, "china").enemies.some(e => e.id === f.id), "fishing season: stealth fighters over water are seen by the other side");
    ok(Object.keys(E.view(d.g, "usa").cells).length > 60, "and all the water is clear"); }
  // tailwinds and the fuel shortage
  { const base = E.newGame({ seed: 5 }), f0 = base.units.find(u => u.label === "F-22 1"), m0 = E.moveAllowance(base, f0, {}), gr = base.units.find(u => u.type === "patriot");
    const w = drawn("tailwind").g, s = drawn("shortage").g, at = [f0.x, f0.y];
    ok(E.moveAllowance(w, w.units.find(u => u.id === f0.id), {}) === m0 + 2 && E.fuelCheck(w, w.units.find(u => u.id === f0.id), [8, 6]).reach === E.UNITS.f22.reach + 2, "tailwinds: 2 more cells and 2 more fuel range");
    ok(!gr || E.moveAllowance(w, w.units.find(u => u.id === gr.id), {}) === E.moveAllowance(base, gr, {}), "but only for aircraft");
    ok(E.fuelCheck(s, s.units.find(u => u.id === f0.id), [8, 6]).reach === E.UNITS.f22.reach - 2 && E.moveAllowance(s, s.units.find(u => u.id === f0.id), {}) === m0, "fuel shortage: 2 less fuel range, the same move");
    const e = s.effects.find(q => q.k === "shortage"); ok(e.to === e.from + 1, "it lasts 2 days");
    const mb = Object.values(s.bases).find(b => b.side === "usa" && b.kind === "main"), far = r => { const g = JSON.parse(JSON.stringify(r)); calm(g); const u = g.units.find(q => q.id === f0.id);
      for (let x = 0; x < 16; x++) for (let y = 0; y < 14; y++) if (sea(x, y) && E.dist(x, y, mb.x, mb.y) === E.UNITS.f22.reach) { u.x = x; u.y = y; u.parked = false; alone(g, [u.id]); return E.resolve(g, {}).state.units.find(q => q.id === u.id).alive; } };
    ok(far(base) === true && far(s) === false && far(w) === true, "an F-22 at its normal fuel range is lost in a shortage"); }
  // emergency funding: both sides, at once
  { const b = E.newGame({ seed: "card-funding" }), d = drawn("funding").g; ok(["usa", "china"].every(s => d.supply[s] === b.supply[s] + 5 && d.research[s] === b.research[s] + 1), "emergency funding: +5 supply and +1 research point each, now"); }
  // allied reinforcements: the same three roles, one pick each, at the Main Base at once
  { const d = drawn("allies").g, a = E.alliesOf(d, "usa"), c = E.alliesOf(d, "china"), n = d.units.length;
    ok(a.opts.length === 3 && new Set(a.opts).size === 3 && a.opts.every((t, i) => E.ALLIES.some(q => q[0] === t && q[1] === c.opts[i])), "three choices, the same roles for both sides");
    ok(!E.allyPick(d, "usa", "garrison") && d.units.length === n, "only one of the three");
    const u = E.allyPick(d, "usa", a.opts[1]), mb = Object.values(d.bases).find(b => b.side === "usa" && b.kind === "main");
    ok(u && u.x === mb.x && u.y === mb.y && u.type === a.opts[1] && d.supply.usa === E.newGame({ seed: "card-allies" }).supply.usa, "it stands at the Main Base, free");
    ok(!E.allyPick(d, "usa", a.opts[0]), "one pick");
    ok(E.view(d, "usa").ally.pick === u.type && !E.view(d, "china").ally.pick && JSON.stringify(E.view(d, "china").ally).indexOf(u.type) < 0, "the other side isn't told the pick");
    ok(E.alliesOf(E.stateFromView(E.view(d, "usa")), "usa").pick === u.type, "a seat reads it from its view");
    ok(c.opts.includes(B.pickAlly(d, "china")), "a computer staff picks one");
    const r = E.resolve(calm(d), {}); ok(r.state.units.some(q => q.side === "china" && q.id !== u.id && q.type === c.opts[0] && !d.units.some(o => o.id === q.id)) && !r.state.ally, "a side that never picked gets the first one when the day ends");
    ok(r.state.units.filter(q => q.side === "usa").length === d.units.filter(q => q.side === "usa").length, "and nobody gets two"); }
  // world spotlight: the island nearest the middle pays double to the end
  { for (const bonus of Object.keys(E.ISL_BONUS)) {
      const d = drawn("spotlight", "spot", h => { h.perks = h.perks || {}; }).g, e = d.effects.find(q => q.k === "spotlight"), isl = E.SCENARIO.islands.find(i => i.id === e.island), was = [isl.bonus, isl.income];
      isl.bonus = bonus; isl.income = bonus === "port" ? 2 : 0;
      ok(E.islandVp(isl, d) === 2 * E.islandVp(isl) && E.islandSupply(isl, d) === 2 * E.islandSupply(isl) && E.islandXp(isl, d) === 2 * E.islandXp(isl), bonus + ": points, supply and XP double");
      ok(E.ISL_BONUS[bonus].label2 && E.islandPerk(isl, d) !== E.islandPerk(isl), bonus + ": its line says so");
      isl.bonus = was[0]; isl.income = was[1]; }
    const d = drawn("spotlight").g, e = d.effects.find(q => q.k === "spotlight"), isl = E.SCENARIO.islands.find(i => i.id === e.island), other = E.SCENARIO.islands.find(i => i !== isl);
    ok(e.island === E.middleIsland().id && E.spotOf(d, other) === 1, "only the island nearest the middle");
    const c = isl.cells[0]; alone(d, []); d.units.push({ id: "gs", type: "garrison", side: "usa", label: "Infantry 9", hp: 2, x: c[0], y: c[1], parked: false, alive: true });
    E.addOutpost(d, "usa", c[0], c[1]); d.islands[isl.id].holder = "usa"; const r = E.resolve(calm(d), {}); ok(r.state.vp.usa - d.vp.usa === E.islandVp(isl, d), "its holder scores double (" + (r.state.vp.usa - d.vp.usa) + ")");
    let h = r.state; while (!h.over) h = E.resolve(calm(h), {}).state; ok(E.spotOf(h, isl) === 2, "through the last day"); }
  // random maps: the storm stays off the Main Bases and the middle island exists on every layout
  { for (const layout of ["ew", "ns", "nesw", "nwse"]) for (let n = 1; n < 9; n++) { const h = E.newGame({ seed: "rm" + n, map: M.generate({ seed: "rm" + n, layout, n: 2 + n % 3 }) }); h.deck = ["typhoon", "spotlight"]; let q = E.releaseInject(h).state; q = E.releaseInject(q).state;
      const p = q.effects.find(e => e.k === "typhoon").path; ok(p.every(a => Object.values(q.bases).every(b => E.dist(b.x, b.y, a[0], a[1]) > 2)) && q.effects.find(e => e.k === "spotlight").island, layout + n + ": a fair path"); } }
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
        const o = { units: {} }, aboard = new Set();
        for (const u of g.units.filter(u => u.alive && u.side === side)) {
          if (aboard.has(u.id) || u.aboard) continue;
          const cells = E.moveCells(g, u, o, true); if (!cells.length) continue;
          const to = cells[Math.floor(rnd() * cells.length)], c = { to };
          if (E.UNITS[u.type].carry) { const lg = E.loadable(g, u).filter(q => q.type === "garrison").slice(0, E.cargoCap(g, u)).map(q => q.id); if (lg.length && !lg.some(q => aboard.has(q)) && !E.loadWhy(g, side, u, lg)) { c.load = lg; lg.forEach(q => { delete o.units[q]; aboard.add(q); }); } }
          if (E.UNITS[u.type].carry && E.islandAt(to[0], to[1])) { c.drop = true; if (E.validate(g, side, { units: { [u.id]: c } }).errors.length) delete c.drop; }
          if (E.UNITS[u.type].sam) c.mode = E.SAM_MODE_KEYS[Math.floor(rnd() * E.SAM_MODE_KEYS.length)];
          // engineers put up something random (27 Dec 2026)
          if (E.UNITS[u.type].eng && !u.work) { const ks = Object.keys(E.BUILDINGS), k = ks[Math.floor(rnd() * ks.length)], t = { ...c };
            if (k === "outpost") t.op = true; else t.site = k;
            if (!E.validate(g, side, { ...o, units: { ...o.units, [u.id]: t } }).errors.length) Object.assign(c, t); }
          o.units[u.id] = c;
        }
        if (E.satTurn(g, side)) o.sat = [Math.floor(rnd() * 13), Math.floor(rnd() * 9)];
        // week 3: random purchases, kept only when they are legal
        if (rnd() < .6) {
          const cat = E.catalog(g, side).filter(c => c.item.startsWith("unit:")), c = cat[Math.floor(rnd() * cat.length)];
          const b = { id: "r" + g.turn, item: c.item };
          if (c.item.startsWith("unit:")) b.at = E.arrivalsFor(g, side, c.item.slice(5))[0];
          if (c.item === "item:surge") { const a = g.units.find(u => u.alive && u.side === side && E.isAir(u)); if (a) b.unit = a.id; }
          const f = E.buyField(E.itemSeat(c.item)), t = { ...o, [f]: [b], approve: { ...okAll(g, side, { units: o.units, sat: o.sat }).approve, [b.id]: true } };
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
    ok(g.history.length === g.turn - (g.over ? 0 : 1) || g.history.length === E.SCENARIO.turns, "every turn played");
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
  p.step = P.SI.enemy; p.pick.perk = "cyber";
  ok(P.applyPatch(p, ["A5"], "lobby", "intel.likely", "x") && !P.applyPatch(p, ["A2"], "lobby", "intel.likely", "x2"), "the A5/A9 writes the enemy COAs, not the A2");
  ok(!P.applyPatch(p, ["A3"], "lobby", "intel.likely", "y"), "A3 can't write the intel estimate");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "intel.dangerous", "m") && !P.applyPatch(p, ["JFACC"], "plan", "bases.main", [15, 4], "usa"), "the JFACC can't do the A5/A9's planning (bases, COAs, enemy picture)");
  p.step = P.SI.coas;
  ok(P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "hop"), "usa") && p.coas[0].sch === "hop", "the A5/A9 builds a COA");
  ok(!P.applyPatch(p, ["A3"], "plan", "coas.1", P.newCoa("usa", "sweep"), "usa"), "only the A5/A9 builds COAs");
  ok(!P.applyPatch(p, ["A3"], "plan", "pick.coa", 0), "only the JFACC picks the COA");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 2) && !P.applyPatch(p, ["JFACC"], "plan", "pick.coa", "seize"), "the COA must be one the A5/A9 built");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0), "the JFACC can't pick before the Decision step");
  p.step = P.SI.perk; p.pick.perk = null;
  ok(!P.applyPatch(p, ["A5"], "plan", "pick.perk", "cyber") && !P.applyPatch(p, ["JFACC"], "plan", "pick.perk", "nope") && !P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.applyPatch(p, ["JFACC"], "plan", "pick.perk", "cyber") && P.activePerk(p) === "cyber" && p.step === P.SI.bases && !P.planDone(p), "the JFACC picks the perk, not the A5/A9, which opens Main Base"); p.step = P.SI.decide;
  ok(!P.applyPatch(p, ["JFACC"], "orders", "pick.coa", 0), "the plan locks once play starts");
  ok(P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.activeCoa(p) === "hop" && P.planDone(p), "the JFACC picks a COA, and planning is done");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.perk", null) && p.pick.perk === "cyber", "the perk locks once picked");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "opord.mission", "m"), "the OPORD is gone");
  const p9 = P.blank(); p9.step = P.SI.enemy; p9.pick.perk = "cyber";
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

// Five COAs and the perks (23 Dec 2026): the COA is the plan, the perk is one ability all match long; both lock
{
  ok(Object.keys(E.COAS).join() === "hop,sweep,base,turtle,feint" && Object.values(E.COAS).every(c => c.name && c.text && c.risk), "five COAs, each with what it does and its risk");
  ok(E.PERKS.map(q => q.side + ":" + q.k).join() === "usa:cyber,china:fleet" && E.PERKS.every(q => q.fx && q.effect) && E.PERK_SLOTS === 3 && E.perksFor("usa").length === 1, "one perk a side so far, each its own, with room for three");
  const g = E.newGame({seed: 11});
  const n0 = g.units.length, b0 = g.buildings.length;
  ok(!E.setCoa(g, "usa", "nope") && !E.setCoa(g, "usa", ["seize"][0]) && E.setCoa(g, "usa", "hop") && g.coa.usa === "hop", "setCoa takes only one of the five COAs");
  ok(!E.setPerk(g, "usa", "nope") && !E.setPerk(g, "usa", "hop") && !E.setPerk(g, "usa", "fleet") && !E.setPerk(g, "china", "cyber") && E.setPerk(g, "usa", "cyber") && E.hasPerk(g, "usa", "cyber") && !E.hasPerk(g, "china", "cyber"), "setPerk takes only one of the perks, for its own side");
  ok(g.units.length === n0 && g.buildings.length === b0, "a COA and the Offensive Cyber Team add no unit and no building");
  ok(!E.setCoa(g, "usa", "sweep") && g.coa.usa === "hop" && !E.setPerk(g, "usa", "nope") && E.hasPerk(g, "usa", "cyber"), "both are locked once set");
  E.setCoa(g, "china", "base"); E.setPerk(g, "china", "fleet");
  const g2 = E.newGame({seed: 11}); E.setPerk(g2, "usa", "cyber"); E.setPerk(g2, "china", "fleet");
  const us = g2.units.find(u => u.side === "usa" && u.type === "f22"), cn = g2.units.find(u => u.side === "china" && u.type === "j20");
  ok(E.odds(g2, us, cn, "aa", {}).parts.every(p => !/COA|[Pp]erk/.test(p[0])), "no COA or perk stat boost on a first shot");
  const v = E.view(g, "usa");
  ok(v.coa === "hop" && !/"base"|"fleet"/.test(JSON.stringify([v.coa, v.sidePerk])) && JSON.stringify(v.sidePerk).includes("cyber"), "each side sees only its own COA and perk");
  const r = E.resolve(g, {usa: {units: {}}, china: {units: {}}}).state;
  ok(r.coa.china === "base" && E.hasPerk(r, "china", "fleet"), "the COA and the perk hold day to day");
  const P = require("../storm-front/plan.js"), p = P.blank(); p.step = P.SI.coas; p.pick.perk = "cyber";
  P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "sweep"), "usa"); P.applyPatch(p, ["A5"], "plan", "coas.1", P.newCoa("usa", "base"), "usa");
  p.step = P.SI.perk; p.pick.perk = null;
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.applyPatch(p, ["JFACC"], "plan", "pick.perk", "cyber") && (p.step = P.SI.decide) && P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && !P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 1) && P.activeCoa(p) === "sweep", "no COA before the perk; the COA locks once picked");
  ok(!P.applyPatch(p, ["A5"], "plan", "coas.1", null) && p.coas[1], "the COAs lock with the pick");
}

// Planning since the COA rework (18 Dec 2026): five COAs with targets (23 Dec 2026), no war-game, no branch, MOEs
{
  const P = require("../storm-front/plan.js");
  globalThis.SFBot = require("../storm-front/bot.js");
  const g = E.newGame({seed: 21}); E.setCoa(g, "usa", "sweep"); E.setPerk(g, "china", "fleet");
  ok(E.garrisonCost(g, "china") === E.UNITS.garrison.cost, "garrisons cost the same whatever the perk");
  ok(!E.seatTeam("JFACC").includes("branch") && !("branch" in E.validate(g, "usa", {branch: "base"}).orders), "there is no branch");
  let r = E.resolve(g, {usa: {units: {}}, china: {units: {}}});
  // measures of effectiveness, each day
  const m = r.state.moe.usa;
  ok(m.length === 1 && m[0].d === 1 && "isl" in m[0] && "air" in m[0] && "kills" in m[0] && "airLost" in m[0], "a day records the side's measures of effectiveness");
  ok(E.view(r.state, "usa").moe.length === 1 && E.view(r.state, "china").moe.length === 1, "each side sees its own MOEs");
  // a COA: one of the five and its target
  const p = P.blank(); p.step = P.SI.coas; p.pick.perk = "cyber";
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
  p.step = P.SI.perk; p.pick.perk = null;
  ok(P.applyPatch(p, ["JFACC"], "plan", "pick.perk", "cyber") && (p.step = P.SI.decide) && P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 1) && P.activeCoa(p) === "sweep" && P.planDone(p), "lock in the perk, then the COA");
  const o3 = P.fix({v: 3, step: 6, coas: [{sch: "hop", opt: "port"}, null, null], pick: {coa: 0, rec: 0, perk: null}}), o4 = P.fix({v: 3, step: 6, coas: [{sch: "hop", opt: "port"}, null, null], pick: {coa: 0, rec: 0, perk: "cyber"}});
  ok(o3.step === P.SI.perk && o3.pick.coa === null && P.planDone(o4) && o4.step === P.SI.decide, "a plan saved before the Perk moved picks its perk first; a finished one stays finished");
  // daily calls during play
  ok(P.applyPatch(p, ["A5"], "orders", "calls.3", "research") && !P.applyPatch(p, ["A5"], "plan", "calls.3", "burn") && !P.applyPatch(p, ["A2"], "orders", "calls.3", "burn") && !P.applyPatch(p, ["A5"], "orders", "calls.3", "x"), "the A5/A9 makes the daily call during play");
  // the screens draw
  const ords = Array.from({length: 40}, () => P.blank().ord);
  ok(ords.every(o => o.slice().sort().join() === "0,1,2,3,4,5") && new Set(ords.map(o => o[0])).size > 1, "each plan shows the COAs and perks in its own shuffled order");
  ok(!E.catalog(E.newGame(1), "usa").some(c => /^item:/.test(c.item)), "no Munitions Resupply or Surge Sortie in Force Development");
  ok(/Risk Consideration/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas", tip: "coa:sweep"})) && !/<textarea[^>]*risk/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas"})), "Risk Consideration is read only");
  ok(["mission", "mod", "bases", "coas", "enemy", "decide", "perk"].every(tab => P.planHtml(p, "china", {seats: ["A5"], phase: "plan", tab}).length > 500), "every planning step draws");
  ok(!/War-game|war-game/.test(P.planHtml(p, "china", {seats: ["A5"], phase: "plan", tab: "coas"}) + P.planHtml(p, "china", {seats: ["A5"], phase: "plan", tab: "decide"})), "no war-game on the planning screens");
  let fg = E.newGame({seed: 5}); E.setCoa(fg, "china", "sweep"); E.setPerk(fg, "china", "fleet"); E.setCoa(fg, "usa", "hop"); E.setPerk(fg, "usa", "cyber");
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
  // jungle: airlift lands (Captain Russell, 25 Dec 2026); ground units hidden except from next door
  let g = pin(E.newGame({ seed: 51 }));
  const c17 = place(g, "usa", "C-17 1", 9, 6); pack(g, c17); g.supply.usa = 6;
  ok(!E.validate(g, "usa", { units: { [c17.id]: { to: [8, 6], drop: true } } }).errors.length, "airlift can land an infantry unit in jungle");
  ok(E.validate(g, "usa", { units: { [c17.id]: { to: [8, 7], drop: true } } }).errors.length === 0, "a beach is fine");
  const pat = byLabel(g, "usa", "Patriot 1"); pat.x = 8; pat.y = 6; pat.mode = "rapid";
  g.units.forEach(u => { if (u.side === "china" && u.x != null) { u.x = 0; u.y = 0; u.parked = true; } });
  const wz = place(g, "china", "WZ-7 1", 6, 6);
  ok(!E.visibility(g, "china").units[pat.id], "a Rapid Deployment SAM in jungle is hidden 2 cells away");
  wz.x = 7; ok(!!E.visibility(g, "china").units[pat.id], "and seen from the next cell");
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
  /* base building (Captain Russell, 27 Dec 2026): engineers build, buildings make units */
  const types = sd => g.units.filter(u => u.side === sd).map(u => u.type).sort().join();
  ok(types("usa") === "f35,garrison,kh11,patriot,redhorse,redhorse,rq4" && types("china") === "cneng,cneng,garrison,hq9,j35,wz7,yaogan", "start: one fighter, a scout drone, a SAM, an infantry unit, two engineer teams and the satellite");
  ok(["usa", "china"].every(sd => g.units.filter(u => u.side === sd && E.UNITS[u.type].eng).map(E.seatOf).join() === "A4/A7,A4/A7"), "both engineer teams are the A4/A7's");
  ok(g.supply.usa === 10 && g.supply.china === 10 && !g.buildings.length && E.SCENARIO.turns === 12, "10 supply, no buildings, 12 days");
  let cat = E.catalog(g, "usa"); const item = k => E.catalog(g, "usa").find(c => c.item === k);
  ok(item("unit:f35").locked && item("unit:f35").needs === "sqops" && item("unit:patriot").needs === "adsite", "fighters need Squadron Operations, SAMs an Air Defense Site");
  ok(!item("unit:garrison").locked && !item("unit:redhorse").locked && E.makes("usa", "main").sort().join() === "garrison,redhorse", "the Main Base makes infantry and engineers from day 1");
  ok(!item("bld:sqops").locked && item("bld:wsa").locked && !item("bld:datalink").locked && !item("bld:radar").locked, "Squadron Operations, the Data-link and the Radar site are open; the Weapons Storage Area needs another building first");
  ok(!E.satTurn(g, "usa"), "no satellite photo without a Data-link");
  const eng = (st, n = 0, s = "usa") => st.units.filter(u => u.side === s && u.alive && E.UNITS[u.type].eng)[n];
  const go = (st, k, to, n = 0) => ({ [eng(st, n).id]: { to, site: k } });
  const near = E.siteCells(g, "usa", "sqops").filter(c => E.moveCells(g, eng(g)).some(m => m[0] === c[0] && m[1] === c[1]));
  ok(near.length >= 4, "open tiles for a first building within reach, " + near.length);
  let v = rawValidate(g, "usa", { units: go(g, "sqops", near[0]), approve: {} });
  ok(/approval/.test(v.errors[0] || ""), "a new building waits for approval");
  const sp = E.spendsOf(g, "usa", { units: go(g, "sqops", near[0]) })[0];
  ok(sp.cost === 4 && sp.by === "A4/A7" && sp.key === `site:${eng(g).id}:sqops:${near[0]}`, "4 supply, approved by the A4/A7, under a key for that building on that tile");
  v = rawValidate(g, "usa", { units: go(g, "sqops", near[1]), approve: { [sp.key]: true } });
  ok(/approval/.test(v.errors[0] || ""), "an approval doesn't carry over to another tile");
  ok(E.validate(g, "usa", { units: go(g, "wsa", near[0]) }).errors.length === 1, "can't build a Weapons Storage Area first");
  let r = E.resolve(g, { usa: { units: go(g, "sqops", near[0]) } });
  ok(E.buildings(r.state, "usa", "sqops").length === 1 && E.buildingAt(r.state, near[0][0], near[0][1]).hp === E.BLD_HP && r.state.supply.usa === 10 - 4 + 8, "a one day building stands at the end of the day");
  g = pin(r.state);
  ok(!item("unit:f35").locked && !item("bld:wsa").locked, "fighters and the Weapons Storage Area open once it stands");
  ok(E.makeLeft(g, "usa", "f35", "usa-main", {}) === 2 && E.makeLeft(g, "usa", "f35", "usa-main", { buyA3: [{ id: "a", item: "unit:f22", at: "usa-main" }] }) === 1, "a building makes 2 units a day");
  { const rich = structuredClone(g); rich.supply.usa = 60; const b3 = ["a", "b", "c"].map(id => ({ id, item: "unit:f35", at: "usa-main" }));
    ok(!E.validate(rich, "usa", { buyA3: b3.slice(0, 2) }).errors.length && E.validate(rich, "usa", { buyA3: b3 }).errors.length === 1, "the third in a day is refused");
    const free = E.siteCells(rich, "usa", "wsa").filter(c => [0, 1].every(n => E.moveCells(rich, eng(rich, n)).some(m => m[0] === c[0] && m[1] === c[1])))[0];
    let one = pin(E.resolve(rich, { usa: { units: go(rich, "wsa", free) } }).state);
    ok(!E.buildings(one, "usa", "wsa").length && E.allBuildings(one, "usa").filter(b => b.kind === "wsa").length === 1 && eng(one).work && E.moveCells(one, eng(one)).every(c => c[0] === free[0] && c[1] === free[1]), "a two day building is a site first, and its team stays put");
    ok(E.buildings(E.resolve(one, {}).state, "usa", "wsa").length === 1, "and it stands at the end of the second day");
    const two = E.resolve(rich, { usa: { units: { ...go(rich, "wsa", free), ...go(rich, "wsa", free, 1) } } }).state;
    ok(E.buildings(two, "usa", "wsa").length === 1 && two.supply.usa === 60 - 5 + 8, "two teams finish it in one day for one price");
    const dead = structuredClone(one); eng(dead).alive = false;
    ok(!E.buildings(E.resolve(pin(dead), {}).state, "usa", "wsa").length, "no team, no progress"); }
  // units appear at the building that made them, and there can be more than one (Captain Russell, 27 Dec 2026)
  { const h = structuredClone(g), m = h.bases["usa-main"], sq = E.buildings(h, "usa", "sqops")[0]; h.supply.usa = 60;
    const spot = E.siteCells(h, "usa", "sqops")[0]; ok(spot, "a second Squadron Operations may go up at the same base");
    const sq2 = { ...sq, id: "b-two", x: spot[0], y: spot[1] }; h.buildings.push(sq2);
    ok(E.arrivalsFor(h, "usa", "f35").join() === [sq.id, "b-two"].join() && E.arrivalsFor(h, "usa", "garrison").join() === "usa-main", "fighters come from either, infantry from the Main Base");
    const buy = ["a", "b", "c", "d"].map((id, i) => ({ id, item: "unit:f35", at: i < 2 ? sq.id : "b-two" })), A = { a: true, b: true, c: true, d: true };
    ok(!E.validate(h, "usa", { buyA3: buy }).errors.length && E.makeLeft(h, "usa", "f35", "b-two", { buyA3: buy.slice(0, 3) }) === 1, "each makes 2 a day");
    const before = new Set(h.units.map(u => u.id)), n = pin(E.resolve(h, { usa: { buyA3: buy, approve: A } }).state), made = n.units.filter(u => !before.has(u.id) && u.side === "usa");
    ok(made.length === 4 && made.filter(u => u.x === sq.x && u.y === sq.y).length === 2 && made.filter(u => u.x === sq2.x && u.y === sq2.y).length === 2 && made.every(u => u.parked), "each pair appears parked on its own building's tile");
    ok(E.fieldAt(n, "usa", sq.x, sq.y) === "usa-main" && E.fieldCells(n, "usa").length === 3 && E.moveAllowance(n, made[0], {}) > 0, "the ramp is a field of the base it serves");
    const later = E.resolve(n, {}).state; ok(made.every(u => later.units.find(q => q.id === u.id).alive), "aircraft left there need no fuel");
    n.bases["usa-main"].runway = "cratered"; ok(E.moveAllowance(n, made[0], {}) === 0, "a cratered base keeps them on the ground"); n.bases["usa-main"].runway = "open";
    // the whole base loads: an airlifter on its hangar takes the infantry waiting at the Main Base
    const c17 = { id: "u900", type: "c17", side: "usa", label: "C-17 9", hp: 2, x: sq2.x, y: sq2.y, parked: true, alive: true, cargo: null }; n.units.push(c17);
    const gar = n.units.find(u => u.type === "garrison" && u.side === "usa") || (n.units.push({ id: "u901", type: "garrison", side: "usa", label: "Infantry 9", hp: 2, x: m.x, y: m.y, alive: true }), n.units.at(-1));
    ok(gar.x === m.x && E.loadable(n, c17).includes(gar) && E.lockCargo(n, "usa", c17.id, [gar.id]) && gar.x === c17.x && gar.aboard === c17.id, "it loads from anywhere on its base");
    n.buildings.find(b => b.id === "b-two").alive = false; const gone = pin(E.resolve(n, {}).state);
    ok(!E.fieldAt(gone, "usa", sq2.x, sq2.y) && gone.units.filter(u => u.alive && u.x === sq2.x && u.y === sq2.y && u.type === "f35").every(u => !u.parked), "without the building the tile is no ramp");
    const dep = structuredClone(h); dep.buildings.push({ ...sq, id: "b-dep", kind: "depot", x: 0, y: 0 });
    ok(E.siteCells(dep, "usa", "depot").every(c => E.siteBase(dep, "usa", "depot", c[0], c[1]).base !== "usa-main") && E.siteCells(dep, "usa", "sqops").length > 0, "only the Supply depot is limited to one a base"); }
  { // War reserves: a second depot at each base, never a third (27 Dec 2026)
    const w = pin(E.newGame({ seed: 33 })), B = E.BUILDINGS, add = () => { const s = E.siteCells(w, "china", "depot")[0]; return s ? E.addBuilding(w, "china", "depot", s[0], s[1], "cn-main", 0) : null; };
    const inc = E.incomeFor(w, "china").total; add();
    const atMain = () => E.siteCells(w, "china", "depot").some(c => E.siteBase(w, "china", "depot", c[0], c[1]).base === "cn-main");
    ok(!atMain(), "one depot at the Main Base without the talent");
    w.upgrades.china.done.warres = 1; ok(atMain(), "War reserves opens a second one there");
    const c0 = E.siteCells(w, "china", "depot").find(c => E.siteBase(w, "china", "depot", c[0], c[1]).base === "cn-main");
    ok(E.siteBase(w, "china", "depot", c0[0], c0[1], [{ k: "depot", x: 0, y: 0, place: "cn-main" }]).base !== "cn-main", "a depot another team starts today counts");
    E.addBuilding(w, "china", "depot", c0[0], c0[1], "cn-main", 0);
    ok(!atMain() && E.incomeFor(w, "china").total === inc + 4, "two depots pay 4 supply a day, and a third has no room");
    ok(Object.keys(B).filter(k => B[k].one).join() === "depot", "the Supply depot is the only unique building"); }
  // damage, repair and the enemy's memory of it
  { const h = structuredClone(g), b = E.buildings(h, "usa", "sqops")[0]; b.hp = 1; h.supply.usa = 10; const t = eng(h);
    t.x = b.x; t.y = b.y; ok(E.hurtAt(h, "usa", b.x, b.y) === b && E.fixCost(h, "usa", t) === 1, "a damaged building can be repaired for 1");
    const s0 = h.supply.usa, inc = E.resolve(structuredClone(h), {}).state.supply.usa - s0;
    let q = pin(E.resolve(h, { usa: { units: { [t.id]: { fix: true } } } }).state);
    ok(E.buildings(q, "usa", "sqops")[0].hp === E.BLD_HP && !E.unitById(q, t.id).work && q.supply.usa === s0 + inc - 1, "and is back to full the same day, with the team free again");
    // from another tile: drive there and repair it the same day
    const from = E.moveCells(h, t).find(c => E.dist(c[0], c[1], b.x, b.y) === E.UNITS[t.type].move || E.dist(c[0], c[1], b.x, b.y) === 1); t.x = from[0]; t.y = from[1];
    const go = { [t.id]: { to: [b.x, b.y], fix: true } }, two = h.units.filter(u => E.UNITS[u.type].eng && u.side === "usa")[1];
    ok(!E.validate(h, "usa", { units: go, approve: { [E.buildKey(h, t.id, go[t.id])]: true } }).errors.length && E.spendsOf(h, "usa", { units: go })[0].cost === 1, "a team may move to a building and repair it in one day");
    q = E.resolve(h, { usa: { units: go } }).state; ok(E.buildings(q, "usa", "sqops")[0].hp === E.BLD_HP && E.unitById(q, t.id).x === b.x, "it drives there and the building is back to full that day");
    if (two) { two.x = b.x; two.y = b.y; ok(/Another team/.test(E.fixWhy(h, "usa", two, { units: go })), "one team to a repair, also when it is still on its way"); } }
  ok(Object.keys(E.BUILDINGS).filter(k => E.BUILDINGS[k].days > 1).sort().join() === "outpost,wsa", "only an Outpost and the Weapons Storage Area take 2 days");
  // losing the building locks its units again
  g.buildings.find(b => b.kind === "sqops").alive = false;
  ok(item("unit:f35").locked, "losing Squadron Operations locks fighters again");
  // Easy computer (Captain Russell, 25 Dec 2026): legal orders, every ability, just slower
  { let e = pin(real({ seed: 72 })), used = 0; const spent = { usa: 0, china: 0 }; const Bot = require("../storm-front/bot.js");
    while (!e.over) { const day = e.turn, O = {};
      for (const s of ["usa", "china"]) { O[s] = Bot.orders(e, s, { seed: 3, level: "easy" });
        const w = E.validate(e, s, O[s]); if (w.errors.length) { used = -99; console.log("easy", day, w.errors); }
        if (!O[s].mainEffort || (day % 2 === 0 && O[s].learn.length)) used = -99;
        const nb = Object.keys(E.BUY_FIELD).flatMap(k => O[s][E.BUY_FIELD[k]] || []).length + E.spendsOf(e, s, O[s]).filter(q => /^site:/.test(q.key)).length; if (nb > 3) used = -99; }
      e = rawResolve(e, O).state; used++; }
    ok(used >= e.turns, "an Easy staff plays a whole match with legal orders, no more than three new things a day and a talent every other day");
    ok(e.units.filter(u => u.type === "garrison" && E.islandAt(u.x, u.y)).length > 0, "an Easy staff still takes an island"); }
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
  ok(/own home land/.test(E.baseSpotOk("usa", 8, 6) || "") && /city/.test(E.baseSpotOk("usa", 14, 7) || "") && /2 tiles/.test(E.baseSpotOk("usa", 15, 6, [[15, 5]]) || ""), "a base goes on your own land, not a city, 2 apart");
  const f22 = g.units.find(u => u.side === "usa" && u.type === "f22");
  ok(E.setBases(g, "usa", { main: [15, 4] }) && g.bases["usa-main"].x === 15 && g.bases["usa-main"].y === 4 && f22.x === 15 && f22.y === 4, "setBases moves the base and what stands on it");
  ok(!E.view(g, "china").bases.some(b => b.side === "usa" && b.kind === "main"), "an enemy base is hidden until seen");
  ok(E.view(g, "usa").bases.filter(b => b.side === "usa").length === 3, "your own bases always show");
}

// Planning steps (Captain Russell, 19 Dec 2026): Mission analysis, Bases, Build COAs, Enemy COAs, Decision, in order, each locked once done
{
  const P = require("../storm-front/plan.js"), p = P.blank();
  ok(p.step === 0 && P.STEPS.map(s => s.k).join() === "mission,mod,perk,bases,coas,enemy,decide", "seven planning steps, starting at Mission analysis");
  ok(P.STEPS.every(s => s.who.join() === (s.k === "decide" || s.k === "perk" ? "JFACC" : "A5")), "the Perk and the Decision are the JFACC's, the rest the A5/A9's");
  ok(!P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "sweep"), "usa") && !P.applyPatch(p, ["A5"], "plan", "bases.main", [15, 4], "usa"), "nothing past the current step can change");
  ok(!P.applyPatch(p, ["A3"], "plan", "step", 1) && !P.applyPatch(p, ["JFACC"], "plan", "step", 1) && !P.applyPatch(p, ["A5"], "plan", "step", 2) && P.applyPatch(p, ["A5"], "plan", "step", 1) && p.step === 1, "the A5/A9 finishes mission analysis; steps can't be skipped");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "step", 2) && !P.applyPatch(p, ["A5"], "plan", "step", 2, "usa") && p.step === 1, "Modernization is step 2, the A5/A9's, and waits for the first talent");
  ok(!P.applyPatch(p, ["A5"], "plan", "pick.first", "pods", "usa") && !P.applyPatch(p, ["A5"], "plan", "pick.first", "delivery", "usa") && !P.applyPatch(p, ["JFACC"], "plan", "pick.first", "cruise", "usa"), "the first talent is a top one from your own tree, picked by the A5/A9");
  ok(P.applyPatch(p, ["A5"], "plan", "pick.first", "cruise", "usa") && p.pick.first === "cruise" && p.step === P.SI.perk && !P.applyPatch(p, ["A5"], "plan", "pick.first", "awacs", "usa"), "locking it in opens the Perk, and it can't change");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 3, "usa") && P.stepBlock(p, "usa") === "Lock in a perk." && P.applyPatch(p, ["JFACC"], "plan", "pick.perk", "cyber", "usa") && p.step === P.SI.bases, "the Perk is step 3 and opens Main Base");
  { const t = P.blank(); t.step = 1; const th = P.planHtml(t, "usa", {seats: ["A5"], phase: "plan", tab: "mod"});
    ok(/Supercruise/.test(th) && /Lock in a talent/.test(th) && /data-w="enemy"/.test(th), "the step shows your side's tree with a switch to the enemy's");
    const old = {step: 3, coas: [null, null, null]}; ok(P.fix(old).step === P.SI.perk, "an older plan past Modernization with no perk picks it now");
    const o5 = P.fix({v: 4, step: 3, coas: [{sch: "hop", opt: "port"}, null, null], pick: {coa: null, rec: 0, perk: null}}), o6 = P.fix({v: 4, step: 6, coas: [{sch: "hop", opt: "port"}, null, null], pick: {coa: null, rec: 0, perk: "cyber"}});
    ok(o5.step === P.SI.perk && o5.coas[0].sch === "hop" && o6.step === P.SI.decide && P.fix(o6).step === P.SI.decide, "a plan saved before the Perk moved up picks it next and keeps its COAs; one at the Decision stays there");
    const mb = P.planHtml(P.blank(), "usa", {seats: ["A5"], phase: "plan", tab: "mission"});
    ok(/Mission objective<\/h2>/.test(mb) && mb.split("Alternatively, you may destroy the enemy Main Base to instantly win the wargame.").length === 2 && !/study the map/.test(mb), "Mission analysis opens on the mission objective, said once"); }
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 4, "usa"), "the Main Base step needs its spot");
  ok(!P.applyPatch(p, ["A5"], "plan", "bases.main", [2, 4], "usa"), "a base must be on your own home land");
  ok(!P.applyPatch(p, ["A4/A7"], "plan", "bases.main", [15, 4], "usa") && P.applyPatch(p, ["A5"], "plan", "bases.main", [15, 4], "usa") && !P.applyPatch(p, ["A5"], "plan", "bases.o1", [15, 9], "usa"), "only the A5/A9 places the Main Base, and no Outposts in planning");
  { const h = P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "bases"}), d = (/class="hbuild usa" d="([^"]+)"/.exec(h) || [])[1] || ""; ok(d.split("M").length > 5 && !/Build first/.test(h), "the Main Base step lights up where the engineers can build"); }
  ok(P.applyPatch(p, ["A5"], "plan", "step", 4, "usa") && p.step === 4 && !P.applyPatch(p, ["A5"], "plan", "bases.main", [15, 7], "usa"), "lock in locations: the bases can't change after");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 5, "usa"), "Build COAs needs at least one COA");
  P.applyPatch(p, ["A5"], "plan", "coas.0", P.newCoa("usa", "sweep"), "usa");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 5, "usa") && P.stepBlock(p, "usa") === "Build all three COAs.", "Build COAs needs all three COAs");
  P.applyPatch(p, ["A5"], "plan", "coas.1", P.newCoa("usa", "hop"), "usa"); P.applyPatch(p, ["A5"], "plan", "coas.2", P.newCoa("usa", "feint"), "usa");
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 5, "usa") && P.stepBlock(p, "usa") === "Recommend one COA to the JFACC.", "Build COAs needs a recommendation");
  ok(!P.applyPatch(p, ["A2"], "plan", "pick.rec", 0) && P.applyPatch(p, ["A5"], "plan", "pick.rec", 0) && /★ Recommended/.test(P.planHtml(p, "usa", {seats: ["A5"], phase: "plan", tab: "coas"})), "the A5/A9 recommends on Build COAs");
  ok(!P.applyPatch(p, ["A5"], "plan", "intel.likely", "x") && P.applyPatch(p, ["A5"], "plan", "step", 5, "usa"), "the enemy picture waits for the COAs");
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
  ok(!P.applyPatch(p, ["A5"], "plan", "step", 6, "usa") && P.stepBlock(p, "usa") === "Pick the enemy's most likely and most dangerous COA.", "the enemy COAs need both picked");
  ok(P.applyPatch(p, ["A5"], "plan", "intel.ml", {sch: "hop", opt: "i:" + E.SCENARIO.islands[0].id}) && p.intel.ml.opt === "i:" + E.SCENARIO.islands[0].id && P.applyPatch(p, ["A5"], "plan", "intel.md", {sch: "base", opt: "nope"}) && p.intel.md.opt === "gar" && !P.applyPatch(p, ["A5"], "plan", "intel.md", {sch: "zzz"}), "enemy schemes are checked: any island, a bad option falls back");
  ok(!P.applyPatch(p, ["A5"], "plan", "intel.md", {sch: "hop", opt: "near"}) && P.applyPatch(p, ["A5"], "plan", "intel.ml", null) && P.stepBlock(p, "usa") && P.applyPatch(p, ["A5"], "plan", "intel.ml", {sch: "hop", opt: "i:" + E.SCENARIO.islands[0].id}), "the two are different COAs, and one can be taken off again");
  ok(P.enemyArrows(p, "usa").length === 2 && P.enemyArrows(p, "usa")[0].x.arrows.length > 0, "both enemy COAs draw arrows");
  ok(!P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && !P.applyPatch(p, ["A2"], "plan", "step", 6) && P.stepSeat(p) === "A5" && P.applyPatch(p, ["A5"], "plan", "step", 6) && !P.applyPatch(p, ["A5"], "plan", "step", 7) && P.stepSeat(p) === "JFACC" && /Our perk/.test(P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab: "decide"})) && P.applyPatch(p, ["JFACC"], "plan", "pick.coa", 0) && P.stepSeat(p) === "", "the A5/A9 finishes the enemy COAs, then the JFACC decides");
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
  ok(["mission", "mod", "bases", "coas", "enemy", "decide", "perk"].every(tab => P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab}).length > 500), "every step draws");
  const mh = P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab: "mission"});
  ok(/hland usa/.test(mh) && /hland china/.test(mh) && !/pbase china/.test(mh), "mission analysis shades both home lands and shows no enemy base");
  const dh = P.planHtml(p, "usa", {seats: ["JFACC"], phase: "plan", tab: "decide"});
  const dq = P.blank(); dq.step = P.SI.decide; dq.pick.perk = "cyber"; dq.coas[0] = P.newCoa("usa", "sweep"); dq.coas[1] = P.newCoa("usa", "hop"); dq.pick.rec = 1;
  const dqh = P.planHtml(dq, "usa", {seats: ["JFACC"], phase: "plan", tab: "decide", tent: {}});
  ok(!/dcard usa on/.test(dqh) && /Select a COA\./.test(dqh) && /★ A5\/A9 recommends/.test(dqh) && !/data-act="p-rec"/.test(dqh), "the JFACC starts with nothing selected; the recommendation is read only");
  ok((dqh.match(/class="dcard usa/g) || []).length === 2 && /pmapc/.test(dqh), "the Decision has a card per COA beside the full map");
  ok(p.pick.coa == null || (/ccard lockd/.test(dh) && !/class="dcard/.test(dh)), "once locked in, only the picked COA shows");
  ok(!/Islands:/.test(dqh) && !/<th>Islands<\/th>/.test(dqh), "no Islands line in the matrix");
  const q = P.blank(); q.step = P.SI.coas; q.pick.perk = "cyber"; q.coas[0] = P.newCoa("usa", "sweep");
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
// No sectors (Captain Russell, 19 Dec 2026): places by name
{
  ok(!("sectorOf" in E) && !("sectors" in E), "the sectors are gone");
  ok(E.placeOf(SC_ISL()[0][0], SC_ISL()[0][1]) === E.SCENARIO.islands[0].name, "an island cell is named for the island");
  ok(/coast/.test(E.placeOf(15, 4)) && /coast/.test(E.placeOf(0, 4)) && /sea/.test(E.placeOf(8, 0)), "home land is a coast, open water the sea");
}
// Wave 9 (Captain Russell, 19 Dec 2026): the satellite photo waits on the JFACC, then it fires
{
  const g = E.newGame({seed: 4}), air = g.units.find(u => u.side === "usa" && E.isAir(u));
  const o = {sat: [8, 6]};
  const keys = E.spendsOf(g, "usa", o).map(x => x.key);
  ok(keys.join() === "sat:8,6", "the satellite aim waits on the JFACC");
  ok(E.spendsOf(g, "usa", o).every(x => x.act && x.seat === "A2" && x.cost === 0), "it costs nothing and belongs to the A2");
  const v0 = rawValidate(g, "usa", o);
  ok(!v0.orders.sat && v0.errors.some(e => /Satellite photo needs the JFACC/.test(e)), "without approval it isn't taken");
  const v1 = rawValidate(g, "usa", {...o, approve: {"sat:8,6": true}}), v2 = rawValidate(g, "usa", {...o, approve: {"sat:8,6": false}});
  {
    const h = E.newGame({seed: 5}), one = rawValidate(h, "usa", {sat: [8, 6], sat2: [4, 4], approve: {"sat:8,6": true, "sat:4,4": true}});
    ok(one.orders.sat && !one.orders.sat2, "one photo a day, even with two aims");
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
  ok(Object.keys(g.bases).length === 2 && g.research.usa === 1 && E.incomeFor(g, "usa").total === 8, "a side starts with its Main Base alone: 8 supply a day, 1 research point on hand");
  ok(E.outpostWhy(g, "usa", 14, 10) === "" && E.outpostWhy(g, "usa", 8, 6) === "" && /home land/.test(E.outpostWhy(g, "usa", 6, 1)) && /2 tiles/.test(E.outpostWhy(g, "usa", 14, 5) || E.outpostWhy(g, "usa", 15, 6)) && E.outpostCells(g, "usa").length > 5, "an Outpost goes on home land, 2 cells from another base, or on any island the enemy isn't on");
  // an engineer team builds it (24 Dec 2026): start one day, open at the end of the next
  const team = (g, s = "usa") => g.units.find(u => u.side === s && E.UNITS[u.type].eng && u.alive);
  const put = (g, x, y, s) => { const t = team(g, s); t.x = x; t.y = y; return t; };
  const work = (g, s) => ({ [s || "usa"]: { units: { [team(g, s).id]: { op: true } } } });
  ok(E.validate(g, "usa", { buy: [{ id: "o", item: "bld:outpost", at: "cell:14,10" }] }).errors.length === 1, "an Outpost can't be bought");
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
  ok(op && op.x === 14 && op.y === 10 && op.hp === E.BASE_HP.forward && !team(r.state).work && E.incomeFor(r.state, "usa").total === 8, "day 2: the Outpost opens, pays no supply, and the team is free");
  ok(E.xpFor(r.state, "usa").total === 3, "an Outpost sends no XP");
  ok(E.validate(r.state, "usa", okAll(r.state, "usa", work(r.state).usa)).errors.length === 1, "no second Outpost on the same cell");
  // 3 Outposts at a time, anywhere (1 Jan 2027)
  const s2 = structuredClone(r.state); E.addOutpost(s2, "usa", 13, 2); put(s2, 15, 13);
  ok(!E.validate(s2, "usa", okAll(s2, "usa", work(s2).usa)).errors.length, "a third Outpost on the home land is fine");
  { const I = E.SCENARIO.islands[1], i = I.cells[0]; E.addOutpost(s2, "usa", i[0], i[1]);
    ok(E.outpostWhy(s2, "usa", 15, 13) === "You have all 3 Outposts you can have at a time." && !E.outpostCells(s2, "usa").length, "at most " + E.OUTPOST_MAX + " Outposts at a time");
    ok(I.cells.every(c => /enemy has/.test(E.outpostWhy(s2, "china", c[0], c[1]))), "no Outpost on an island the enemy's stands on");
    const t = put(s2, 15, 13); t.work = { turn: 1 }; ok(E.outpostWhy(s2, "usa", 15, 13, null, t.id) === "", "an Outpost already in work still opens"); t.work = null;
    delete s2.bases[Object.keys(s2.bases).find(k => s2.bases[k].side === "usa" && s2.bases[k].x === 13)]; ok(E.outpostWhy(s2, "usa", 15, 13) === "", "one falls and its place opens up");
    const far = I.cells.find(c => E.outpostWhy(s2, "usa", c[0], c[1]) === ""); ok(!!far, "a second Outpost on an island is allowed");
    const inc = E.incomeFor(s2, "usa").total; E.addOutpost(s2, "usa", far[0], far[1]); ok(E.incomeFor(s2, "usa").total === inc && E.islandOwner(s2, I) === "usa", "and earns nothing more"); }
  // by air: an infantry unit and its engineers fly together, and the Outpost claims the island (26 Dec 2026)
  for (const [s, home] of [["usa", "usa-main"], ["china", "cn-main"]]) {
    const f = quiet(real({ seed: 123 })); ok(E.learn(f, s, s === "usa" ? "mobility" : "delivery"), s + ": the first airlifter comes from a talent");
    const t = team(f, s), al = f.units.find(u => u.side === s && E.UNITS[u.type].role === "Airlift"), gar = f.units.find(u => u.side === s && u.type === "garrison");
    ok(E.loadWhy(f, s, al, [t.id, gar.id]) === "", s + ": an infantry unit and the team share a trip");
    E.lockCargo(f, s, al.id, [t.id, gar.id]);
    ok(t.aboard === al.id && gar.aboard === al.id && E.aboardSam(f, al) === t, s + ": both are aboard");
    const isl = E.SCENARIO.islands[1], hm = f.bases[home], land = isl.cells.find(c => E.dist(c[0], c[1], hm.x, hm.y) <= 6);
    al.x = land[0]; al.y = land[1]; al.parked = false;
    const lift = { [s]: { units: { [al.id]: { drop: true, lift: t.id } } } };
    ok(!E.validate(f, s, lift[s]).errors.length, s + ": both can land on an island nobody holds");
    let q = E.resolve(f, lift); const t2 = team(q.state, s), g1 = E.unitById(q.state, gar.id);
    ok(!t2.aboard && t2.x === land[0] && t2.y === land[1] && !g1.aboard && E.ashore(q.state, s, isl) && q.state.islands[isl.id].holder === null, s + ": the infantry and the team land, and the island isn't claimed yet");
    q = E.resolve(quiet(q.state), work(q.state, s)); ok(team(q.state, s).work && q.state.islands[isl.id].holder === null, s + ": it starts work on the island");
    const foe = s === "usa" ? "china" : "usa", bad = structuredClone(q.state); bad.units.filter(u => u.type === "garrison").forEach(u => { u.alive = false; });
    const alone = structuredClone(bad), eg = E.addUnit(bad, foe, "garrison", land); bad.seed = 5;
    const w = E.resolve(quiet(bad), {}); ok(!fwd(w.state, s).length && (team(w.state, s) ? team(w.state, s).work : w.events.some(e => e.k === "ground" && e.target === t.id && e.hit)), s + ": with enemy troops alone on the island the Outpost waits");
    ok(w.events.some(e => e.k === "ground" && e.side === foe && e.target === t.id && e.pct === 55), s + ": an unprotected team is attacked at 55%");
    ok(fwd(E.resolve(quiet(alone), {}).state, s).length === 1, s + ": with nobody there the team finishes without an infantry unit");
    const v0 = q.state.vp[s]; q = E.resolve(quiet(q.state), {});
    ok(fwd(q.state, s).length === 1 && fwd(q.state, s)[0].x === land[0] && q.state.islands[isl.id].holder === s && q.state.vp[s] === v0 + E.islandVp(isl, q.state), s + ": the Outpost opens, claims the island and scores it that day");
    // the enemy lands beside it: the infantry is hit before the Outpost, and the Outpost falls once nobody protects it
    const h = structuredClone(q.state); E.addUnit(h, foe, "garrison", land);
    for (let sd = 0, seen = 0; sd < 40 && seen < 3; sd++) {
    let n = quiet(structuredClone(h)), k = 0, order = []; n.seed = 11 + sd;
    while (k++ < 9 && !n.over && fwd(n, s).length && E.ashore(n, foe, isl)) { const z = E.resolve(n, {}); z.events.filter(e => e.k === "ground" && e.side === foe && e.hit).forEach(e => order.push(e.target ? E.unitById(z.state, e.target).type : "outpost")); n = quiet(z.state); }
    if (order.length > 1) seen++; else continue;
    ok((order.indexOf("outpost") < 0 || order.indexOf("outpost") === order.length - 1), s + ": infantry first, the Outpost last (" + order.join(", ") + ")");
    }
    const bare = structuredClone(q.state); bare.units.filter(u => u.side === s && E.islandAt(u.x, u.y) === isl).forEach(u => { u.alive = false; }); E.addUnit(bare, foe, "garrison", land);
    let hit = null; for (let i = 0; i < 40 && !hit; i++) { const z = structuredClone(bare); z.seed = 300 + i; const e = E.resolve(quiet(z), {}); ok(e.state.islands[isl.id].holder === null, s + ": enemy troops alone ashore stop the hold"); if (e.events.some(x => x.k === "ground" && x.hit)) hit = e; }
    ok(hit && !fwd(hit.state, s).length && hit.state.vp[foe] >= E.SCORE.outpost, s + ": an unprotected Outpost is overrun");
    // a landing on an island the enemy holds: only an infantry unit goes ashore first
    const m = structuredClone(q.state); if (!m.units.some(u => u.side === foe && E.UNITS[u.type].role === "Airlift")) E.addUnit(m, foe, foe === "usa" ? "c17" : "y20", null);
    const al2 = E.unitById(m, m.units.find(u => u.side === foe && E.UNITS[u.type].role === "Airlift").id), tm = m.units.find(u => u.side === foe && E.UNITS[u.type].eng && u.alive), gg = m.units.find(u => u.side === foe && u.type === "garrison" && u.alive);
    al2.cargo = [tm.id]; tm.aboard = al2.id; al2.x = land[0]; al2.y = land[1]; al2.parked = false;
    ok(/Land an infantry unit there first/.test(E.validate(m, foe, { units: { [al2.id]: { lift: tm.id } } }).errors[0] || ""), foe + ": engineers alone can't land on a held island");
    al2.cargo = [tm.id, gg.id]; gg.aboard = al2.id;
    ok(!E.validate(m, foe, { units: { [al2.id]: { drop: true, lift: tm.id } } }).errors.length, foe + ": with an infantry unit they can");
    const z2 = E.resolve(quiet(m), { [foe]: { units: { [al2.id]: { drop: true, lift: tm.id } } } }); al2.x = land[0]; ok(E.ashore(z2.state, foe, isl) || z2.events.some(e => e.k === "drop") || !E.unitById(z2.state, al2.id).alive, foe + ": the landing goes ahead under fire " + z2.events.map(e => e.text).join(" | "));
  }
  // both sides open an Outpost on one island the same day: only one stands
  for (let i = 0; i < 12; i++) {
    const f = quiet(real({ seed: 400 + i })), isl = E.SCENARIO.islands[1];
    ["usa", "china"].forEach((s, j) => { const t = team(f, s), c = isl.cells[j]; t.x = c[0]; t.y = c[1]; t.work = { turn: 0 }; });
    const z = E.resolve(f, {}).state; ok(Object.values(z.bases).filter(b => E.islandAt(b.x, b.y) === isl).length === 1 && z.islands[isl.id].holder, "one Outpost to an island, even on the same day");
  }
  // engineers repair bases (24 Dec 2026)
  for (const s of ["usa", "china"]) {
    const fix = (g) => ({ [s]: { units: { [team(g, s).id]: { fix: true } } } }), errs = (g, o) => E.validate(g, s, okAll(g, s, o[s])).errors;
    const h = quiet(real({ seed: 131 })), mb = h.bases[s === "usa" ? "usa-main" : "cn-main"]; put(h, mb.x, mb.y, s);
    ok(/Nothing to repair/.test(errs(h, fix(h))[0] || ""), s + ": no repair on a healthy base");
    mb.runway = "cratered"; mb.hp = 3;
    const off = structuredClone(h); put(off, mb.x + (s === "usa" ? 1 : -1), mb.y, s); off.bases = structuredClone(h.bases);
    ok(/on one of your bases/.test(errs(off, fix(off))[0] || ""), s + ": the team must stand on the base");
    ok(E.spendsOf(h, s, fix(h)[s])[0].cost === 1 && E.spendsOf(h, s, fix(h)[s])[0].by === "JFACC" && !errs(h, fix(h)).length, s + ": a repair costs 1, approved by the JFACC");
    const none = E.resolve(quiet(structuredClone(h)), {}).state;
    ok(none.bases[mb.id].runway === "cratered" && none.bases[mb.id].hp === 3, s + ": nothing repairs itself without engineers");
    let q = E.resolve(quiet(structuredClone(h)), fix(h)).state, b1 = q.bases[mb.id];
    ok(b1.runway === "cratered" && team(q, s).work.fix === mb.id && q.supply[s] === h.supply[s] - 1 + 8 && E.moveCells(q, team(q, s)).length <= 1 && errs(q, fix(q)).length === 1, s + ": the first day the team works, is paid and stays put");
    const gone = structuredClone(q); team(gone, s).alive = false;
    ok(E.resolve(quiet(gone), {}).state.bases[mb.id].runway === "cratered", s + ": the repair is lost with the team");
    const back = structuredClone(q); team(back, s).work.turn = back.turn;   // what a new hit does
    ok(E.resolve(quiet(back), {}).state.bases[mb.id].runway === "cratered", s + ": work set back a day isn't done today");
    q = E.resolve(quiet(q), {}).state;
    ok(q.bases[mb.id].runway === "open" && q.bases[mb.id].hp === 5 && !team(q, s).work && Object.keys(q.bases).length === 2, s + ": the next day the runway opens, 2 hit points are back and the team is free");
    q = E.resolve(quiet(E.resolve(quiet(q), fix(q)).state), {}).state;
    ok(q.bases[mb.id].hp === E.BASE_HP.main, s + ": repairs never pass full hit points");
    const tm = team(off, s), drive = E.resolve(quiet(structuredClone(off)), { [s]: { units: { [tm.id]: { to: [mb.x, mb.y], fix: true } } } }).state;
    ok(team(drive, s).work.fix === mb.id && drive.bases[mb.id].runway === "cratered" && E.resolve(quiet(drive), {}).state.bases[mb.id].runway === "open", s + ": a team may drive to a base and start on it the same day");
  }
  // hitting an Outpost: 3 hit points, 8 VP, its buildings go with it
  const strike = () => {
    const q = quiet(E.newGame({ seed: 124 }));
    const b = byLabel(q, "usa", "B-2 1"); clear(q, [b.id]); b.x = 4; b.y = 9; b.parked = false; b.salvos = 1;
    q.bases["cn-south"].hp = 1; q.buildings.push({ id: "bx", side: "china", kind: "radar", place: "cn-south", x: 4, y: 8, alive: true, built: 0 });
    q.supply.china = 10;
    for (let sd = 0; sd < 30; sd++) { q.seed = "s" + sd; const z = E.resolve(q, { usa: { units: { [b.id]: { salvo: { x: 4, y: 8, target: "cn-south" } } } } }); if (z.events.some(e => e.k === "basefall")) return z; }
    return null;
  };
  r = strike();
  ok(r && !r.state.bases["cn-south"] && r.state.vp.usa >= E.SCORE.outpost && !r.state.buildings.some(b => b.id === "bx" && b.alive), "an Outpost at 0 hit points is destroyed with its buildings for " + E.SCORE.outpost + " VP");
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
  // An infantry unit alone claims nothing (26 Dec 2026)
  {
    const land = (coa) => { const q = quiet(E.newGame({ seed: 9 })); if (coa) E.setPerk(q, "usa", coa); const c = place(q, "usa", "C-17 1", 8, 5); pack(q, c); return E.resolve(q, { usa: { units: { [c.id]: { to: [8, 7], drop: true } } } }).state; };
    ok(["", "cyber"].every(k => E.ashore(land(k), "usa", E.SCENARIO.islands[1]) && land(k).islands.center.holder === null), "an infantry unit ashore protects the island but doesn't claim it, whatever the perk");
  }
  // Offensive Cyber Team (Captain Russell, 28 Dec 2026): once a match, every enemy SAM offline for 2 days, at once
  {
    const q = quiet(E.newGame({ seed: 12 }));
    ok(!E.useCyber(q, "usa"), "no cyber attack without the perk");
    E.setPerk(q, "usa", "cyber"); E.setPerk(q, "china", "fleet");
    ok(!E.setPerk(E.newGame({ seed: 12 }), "china", "cyber") && !E.useCyber(q, "china") && !E.view(q, "china").cyber, "it is the USA's alone, and China isn't told the USA has it");
    const hq = q.units.find(u => u.type === "hq9"), pat = q.units.find(u => u.type === "patriot"), jet = place(q, "usa", "F-35A 1", hq.x, hq.y + 1); jet.loadout = "aa"; jet.parked = false;
    const cells0 = Object.keys(E.view(q, "china").cells).length;
    const shots = r => r.events.filter(e => e.k === "sam" && e.unit === hq.id).length;
    ok(shots(E.resolve(q, { usa: {}, china: {} })) > 0, "the HQ-9 fires at a jet beside it");
    ok(E.useCyber(q, "usa") && !E.useCyber(q, "usa"), "the JFACC uses it once");
    ok(E.samDown(q, hq) && !E.samDown(q, pat) && E.sensorOf(q, hq, 0).see === 0 && Object.keys(E.view(q, "china").cells).length <= cells0, "China's SAMs go dark, the USA's don't");
    ok(E.view(q, "china").cyber.by === "usa" && E.view(q, "usa").cyber.turn === q.turn && E.samDown(E.stateFromView(E.view(q, "china")), hq), "both sides are told at once");
    const d1 = E.resolve(q, { usa: {}, china: {} });
    ok(!shots(d1) && d1.events.some(e => e.k === "cyber" && e.both), "no SAM fires that day");
    const d2 = E.resolve(quiet(d1.state), { usa: {}, china: {} });
    ok(E.samsDown(d1.state, "china") && !shots(d2) && !E.samsDown(d2.state, "china") && !E.cyberReady(d2.state, "usa"), "nor the next day; on the third they are back, and it can't be used again");
    const auto = quiet(E.newGame({ seed: 12 })); E.setPerk(auto, "usa", "cyber");
    ok(E.resolve(auto, { usa: { cyber: true }, china: {} }).state.cyber.by === "usa", "a computer JFACC's order works as the day resolves");
  }
  // Infantry on the enemy's coast (Captain Russell, 28 Dec 2026): they may attack everything, the Main Base included
  {
    const base = () => { const q = quiet(real({ seed: 31 })); q.units = q.units.filter(u => u.side === "usa" || !["garrison", "cneng", "hq9", "j35", "wz7"].includes(u.type)); return q; };
    const near = (q, m) => E.hexNeighbors(m.x, m.y).find(c => E.raidCell("usa", c[0], c[1]));
    const q = base(), m = q.bases["cn-main"], c = near(q, m), air = E.addUnit(q, "usa", "c17", { x: c[0] + 4, y: c[1] }), inf = q.units.find(u => u.side === "usa" && u.type === "garrison"); inf.aboard = air.id; inf.x = air.x; inf.y = air.y; E.addOutpost(q, "usa", air.x, air.y); /* fuel to get there */ air.cargo = [inf.id]; E.addUnit(q, "usa", "kc46", { x: c[0] + 4, y: c[1] - 1 }).parked = false;
    ok(rawValidate(q, "usa", { units: { [air.id]: { to: c, drop: true } } }).orders.units[air.id].drop, "an airlifter can land infantry on the enemy's coast");
    const l = E.resolve(q, { usa: { units: { [air.id]: { to: c, drop: true } } }, china: {} }), g = l.state.units.find(u => u.side === "usa" && u.type === "garrison");
    ok(!g.aboard && g.x === c[0] && g.y === c[1], "and they are ashore that day");
    let hits = 0, tries = 0;
    for (let n = 0; n < 40; n++) {
      const z = base(), w = z.units.find(u => u.side === "usa" && u.type === "garrison"); z.seed = "raid" + n; w.x = c[0]; w.y = c[1];
      const r = E.resolve(z, { usa: {}, china: {} }), e = r.events.find(e => e.k === "ground" && e.unit === w.id), b = r.state.bases["cn-main"]; tries++;
      if (e.hit) { hits++; ok(b.hp === 5 && b.runway === "open", "a hit takes 1 off the Main Base and leaves the runway open"); } else if (b.hp !== 6) ok(false, "a miss does nothing");
    }
    ok(hits > 12 && hits < 32, "about 55% of attacks hit (" + hits + " of " + tries + ")");
    let won = false;
    for (let n = 0; n < 12 && !won; n++) { const z = base(), w = z.units.find(u => u.side === "usa" && u.type === "garrison"); z.seed = "win" + n; w.x = c[0]; w.y = c[1]; z.bases["cn-main"].hp = 1; const r = E.resolve(z, { usa: {}, china: {} }); won = r.state.over && r.state.winner === "usa" && r.state.wonBy === "base"; }
    ok(won, "infantry can take the Main Base, which wins the match");
    { const z = base(), w = z.units.find(u => u.side === "usa" && u.type === "garrison"); w.x = c[0]; w.y = c[1];
      const f = E.addUnit(z, "china", "garrison", m); ok(E.attackerFoe(z, w).unit === f && E.attackerFoe(z, f).unit === w, "defending troops come first, and they fight back");
      f.alive = false; const bc = E.hexNeighbors(c[0], c[1]).find(p => E.raidCell("usa", p[0], p[1]) && E.dist(p[0], p[1], m.x, m.y) > 0);
      ok(E.moveCells(z, w).some(p => p[0] === bc[0] && p[1] === bc[1]), "ashore they walk 1 tile a day");
      m.x; z.bases["cn-main"].out = true; z.buildings.push({ id: "bx1", side: "china", kind: "sqops", place: "cn-main", x: bc[0], y: bc[1], alive: true, built: 0 });
      ok(E.attackerFoe(z, w).b.id === "bx1", "with nothing else in reach they attack a building"); }
    const sam = q.units.find(u => u.side === "usa" && u.type === "patriot"); ok(!!E.setDownWhy(q, "usa", sam, c[0], c[1]), "only infantry can land there");
  }
  // Fishing Fleet (Captain Russell, 25 Dec 2026): China's free boat. It moves at sea only, sees 2, and nobody can fire on it
  {
    const boatOf = q => q.units.find(u => u.type === "boat"), sea = c => E.tileAt(c[0], c[1]) === "sea";
    for (const layout of [null, "ew", "ns", "nesw", "nwse"]) for (let n = 0; n < (layout ? 6 : 1); n++) {
      const q = rawNew({ seed: "boat" + n, map: layout ? { seed: "m" + n, layout, n: 3 } : undefined }); E.setPerk(q, "china", "fleet");
      const b = boatOf(q), m = q.bases["cn-main"], cells = E.moveCells(q, b);
      ok(b && sea([b.x, b.y]) && cells.length > 6 && cells.every(c => sea(c) && E.dist(c[0], c[1], b.x, b.y) <= 3), (layout || "classic") + " " + n + ": the boat starts at sea by the Main Base (" + E.dist(b.x, b.y, m.x, m.y) + " steps) and stays on the water");
    }
    const q = quiet(rawNew({ seed: 131 })); E.setPerk(q, "china", "fleet"); E.setPerk(q, "china", "fleet");
    ok(q.units.filter(u => u.type === "boat").length === 1 && !E.catalog(q, "china").some(c => /boat/.test(c.item)) && E.validate(q, "china", { buyA2: [{ item: "unit:boat" }] }).errors.length > 0, "one boat, and no way to buy another");
    const d = structuredClone(q), was = [boatOf(d).x, boatOf(d).y].join(); let far = null;
    for (let y = 0; y < SC.h; y++) for (let x = 0; x < SC.w; x++) if (!E.baseSpotOk("china", x, y) && (!far || E.dist(x, y, 1, 5) > E.dist(far[0], far[1], 1, 5))) far = [x, y];
    ok(E.setBases(d, "china", { main: far }) && sea([boatOf(d).x, boatOf(d).y]) && [boatOf(d).x, boatOf(d).y].join() !== was, "a Main Base placed later takes the boat with it");
    // the USA sees it but can't hit it, whatever it fires
    const h = quiet(E.newGame({ seed: 132 })); E.setPerk(h, "china", "fleet"); const bt = boatOf(h), f = byLabel(h, "usa", "F-35A 1"), b2 = byLabel(h, "usa", "B-2 1"); clear(h, [bt.id, f.id, b2.id]);
    bt.x = 7; bt.y = 5; f.x = 8; f.y = 5; f.parked = false; b2.x = 9; b2.y = 5; b2.parked = false; b2.salvos = 2;
    ok(E.view(h, "usa").enemies.some(u => u.id === bt.id), "the USA sees the boat");
    for (const o of [{ [f.id]: { mode: "strike", to: [8, 5], strike: { x: 7, y: 5, target: bt.id } } }, { [b2.id]: { to: [9, 5], salvo: { x: 7, y: 5, target: bt.id } } }, { [f.id]: { mode: "aa", to: [8, 5] } }]) {
      const z = E.resolve(h, { usa: { units: o } }); ok(boatOf(z.state).alive && boatOf(z.state).hp === 1 && !z.events.some(e => e.target === bt.id), "nothing the USA fires hits the boat");
    }
    // its sight opens the fog, and it moves with the day
    const s0 = E.visibility(h, "china"), to = E.moveCells(h, bt).find(c => E.dist(c[0], c[1], bt.x, bt.y) === 3), z = E.resolve(h, { china: { units: { [bt.id]: { to } } } });
    ok(boatOf(z.state).x === to[0] && boatOf(z.state).y === to[1] && s0.cells["7,3"], "the boat sees 2 cells and moves 3 cells a day at sea");
    // an older save with a perk that is gone plays on without one
    const old = quiet(E.newGame({ seed: 133 })); old.sidePerk = { usa: "air", china: "sustain" };
    ok(!E.hasPerk(old, "usa", "air") && E.outpostCost(old, "china") === 5 && E.resolve(old, {}).state && E.view(old, "usa"), "a perk that left the game counts as none in an older save");
    const P = globalThis.SFPlan;
    ok(P.fix({ v: 4, step: 6, pick: { perk: "defend" } }).pick.perk === null, "an older plan's perk that is gone is picked again");
    const pl = P.blank("china"); pl.step = P.SI.perk; const hc = P.planHtml(pl, "china", { seats: ["A5"], phase: "plan", tab: "perk" }), hu = P.planHtml(pl, "usa", { seats: ["A5"], phase: "plan", tab: "perk" });
    ok(/Fishing Fleet/.test(hc) && !/Offensive Cyber Team/.test(hc) && /Offensive Cyber Team/.test(hu) && !/Fishing Fleet/.test(hu) && hc.split(">TBD<").length === 3 && hu.split(">TBD<").length === 3, "the Perk step shows the side's own perk and two TBD slots");
    ok(!P.applyPatch(pl, ["JFACC"], "plan", "pick.perk", "cyber", "china") && P.applyPatch(pl, ["JFACC"], "plan", "pick.perk", "fleet", "china"), "a staff can only pick its own side's perk");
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
  E.setCoa(g, "usa", Bot.pickCoa("balanced")); E.setPerk(g, "usa", Bot.pickPerk("usa")); E.setCoa(g, "china", Bot.pickCoa("aggressive")); E.setPerk(g, "china", Bot.pickPerk("china"));
  while (!g.over) {
    const o = {}; for (const sd of E.SIDES) { o[sd] = Bot.orders(g, sd, { seed: 3, style: sd === "usa" ? "balanced" : "aggressive" }); if (E.validate(g, sd, o[sd]).errors.length) rejected++; }
    E.useMap(null); g = E.resolve(g, o).state;
  }
  ok(g.over && rejected === 0, "computer staffs play a random map to the end with no rejected orders");
  E.useMap(null);
}

/* wave 14: an infantry unit moves 1 cell a day, only on its own island */
{
  const g = real({ seed: 77 });
  const isl = SC.islands[0], c = isl.cells[0];
  g.units.push({ id: "gm", type: "garrison", side: "usa", label: "Infantry 9", hp: 2, x: c[0], y: c[1], parked: false, alive: true });
  const cells = E.moveCells(g, g.units[g.units.length - 1], { units: {} });
  ok(cells.length > 0, "an infantry unit can move on its island");
  ok(cells.every(p => E.dist(p[0], p[1], c[0], c[1]) <= 1 && E.islandAt(p[0], p[1]) && E.islandAt(p[0], p[1]).id === isl.id), "an infantry unit moves at most 1 cell and never off its island");
}
/* island bonuses dealt at random each game (Captain Russell, 20 Dec 2026) */
{
  const keys = Object.keys(E.ISL_BONUS);
  ok(keys.length === 8, "there are 8 island bonuses");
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
  ok(E.xpFor(g, "usa").total === E.xpFor(g, "china").total + 7, "holding the research station: +2 XP as an island and +5 of its own");
  const s0 = E.satBox(g, "usa", [8, 6])[2]; hold(g, "south", "usa");
  ok(E.satBox(g, "usa", [8, 6])[2] === s0 + 1, "a ground station widens the satellite photo by one ring");
  g = rawNew({ seed: 5, perks: { north: "radar", center: "stockpile", south: "fuel" } });
  ok(E.islandBonus(SC.islands[1]).indexOf("Stockpile") === 0 && E.islandBonus(SC.islands[0]).indexOf("Radar") === 0 && SC.islands.every(i => E.islandPerk(i).indexOf(E.islandVp(i) + " VP a day, ") === 0), "labels name each bonus");
  /* the radar island sees stealth, an F-22 too, at its full 3 cells (25 Dec 2026) */
  hold(g, "north", "china");
  const rc = SC.islands[0].cells[0], f22 = byLabel(g, "usa", "F-35A 1"); f22.type = "f22";
  g.units.filter(u => u.side === "china").forEach(u => { u.alive = false; });
  const farOf = c => Math.min(...SC.islands[0].cells.map(q => E.dist(q[0], q[1], c[0], c[1])));
  const at = n => { for (let x = 0; x < SC.w; x++) for (let y = 0; y < SC.h; y++) if (farOf([x, y]) === n && E.dist(x, y, g.bases["cn-main"].x, g.bases["cn-main"].y) > 4) return [x, y]; };
  f22.parked = false; [f22.x, f22.y] = at(3);
  ok(rc && E.visibility(g, "china", null).units[f22.id], "a radar island sees an F-22 3 cells away");
  [f22.x, f22.y] = at(4);
  ok(!E.visibility(g, "china", null).units[f22.id], "and not at 4");
  /* the Listening post finds one hidden enemy unit each morning, for its holder only */
  {
    let h = rawNew({ seed: 9, perks: { north: "listen", center: "port", south: "fuel" } }); h.lastInject = 99;
    const c = SC.islands[0].cells[0], u = Object.assign({}, h.units.find(q => q.side === "usa" && q.type === "garrison"), { x: c[0], y: c[1], landed: 0 });
    h.units = h.units.map(q => q.id === u.id ? u : q); E.addOutpost(h, "usa", c[0], c[1]);
    const r1 = E.resolve(h, {}), s1 = r1.state, got = s1.heard.usa, ev = r1.events.find(e => e.k === "listen");
    const tgt = got && s1.units.find(q => q.id === got.id);
    ok(got && got.turn === 2 && tgt.side === "china" && tgt.x === got.x && !s1.heard.china && ev && !ev.target, "its holder hears one enemy unit the next morning");
    ok(E.view(s1, "usa").enemies.some(q => q.id === got.id) && !E.sightOf(Object.assign({}, s1, { heard: null }), "usa").units[got.id], "it was hidden, and the view shows it");
    ok(E.view(s1, "china").heard === null && !E.eventsFor(s1, r1.events, "china").some(e => e.k === "listen") && E.eventsFor(s1, r1.events, "usa").some(e => e.k === "listen"), "the other side is never told");
    ok(E.sightOf(E.stateFromView(E.view(s1, "usa")), "usa").units[got.id], "a seat's own screen knows it too");
    tgt.x += 1; ok(!E.sightOf(s1, "usa").units[got.id], "it is lost again once it moves off that cell");
    ok(JSON.stringify(E.resolve(h, {}).state.heard) === JSON.stringify({ usa: got }), "the same seed hears the same unit");
  }
}

// A4/A7 work (Captain Russell, 21 Dec 2026): SAM posture, munitions and airlifting a SAM
{
  const pin = (g) => { g.lastInject = 99; return g; };
  ok(E.SAM_MODE_KEYS.join() === "sensors,rapid" && /Enhanced Sensors/.test(E.SAM_MODES.sensors.name) && /Rapid Deployment/.test(E.SAM_MODES.rapid.name), "two SAM postures with his names");
  const g = pin(E.newGame({ seed: 31 })), pat = byLabel(g, "usa", "Patriot 1");
  ok(pat.mode === "sensors" && E.magOf(pat) === (E.UNITS.patriot.mag || 4), "a SAM starts in Enhanced Sensors with a full magazine");
  ok(E.samMode({ mode: "stealth" }) === "sensors" && E.samMode({ mode: "active" }) === "sensors", "an old Stealth SAM reads as Enhanced Sensors");
  ok(!E.validate(g, "usa", { units: { [pat.id]: { mode: "rapid" } } }).errors.length && E.validate(g, "usa", { units: { [byLabel(g, "usa", "F-22 1").id]: { mode: "rapid" } } }).errors.length, "only a SAM takes a posture");
  // a posture is locked in like the main effort: at once, and only once a day
  const g5 = pin(E.newGame({ seed: 35 })), p5 = byLabel(g5, "usa", "Patriot 2");
  ok(E.lockPosture(g5, "usa", p5.id, "rapid") && p5.mode === "rapid", "a locked-in posture works at once");
  ok(!E.lockPosture(g5, "usa", p5.id, "sensors") && p5.mode === "rapid", "a locked posture can't change the same day");
  ok(!E.validate(g5, "usa", { units: { [p5.id]: { mode: "sensors" } } }).orders.units[p5.id] || !E.validate(g5, "usa", { units: { [p5.id]: { mode: "sensors" } } }).orders.units[p5.id].mode, "an order can't undo a locked posture");
  ok(!E.lockPosture(g5, "china", p5.id, "rapid") && !E.lockPosture(g5, "usa", byLabel(g5, "usa", "F-22 1").id, "rapid"), "only your own SAMs lock a posture");
  const r5 = E.resolve(g5, { usa: { units: {} } }), q5 = r5.state.units.find(u => u.id === p5.id);
  ok(q5.mode === "rapid" && !E.postureLocked(r5.state, q5) && E.lockPosture(r5.state, "usa", q5.id, "sensors"), "the next day the posture can change again");
  // ammo: a SAM out of missiles can't fire; a reload fills it
  const g2 = pin(E.newGame({ seed: 32 })), p2 = byLabel(g2, "usa", "Patriot 1");
  p2.ammo = 0;
  ok(E.magOf(p2) === 0, "a SAM can run dry");
  ok(E.reloadsFor(g2, "usa") === 3, "two reloads a day, and one more for a Weapons Storage Area");
  const v2 = E.validate(g2, "usa", { units: {}, reload: [p2.id] });
  ok(!v2.errors.length && v2.orders.reload.length === 1, "the A4/A7 reloads an empty SAM");
  ok(E.validate(g2, "usa", { units: {}, reload: [byLabel(g2, "usa", "Patriot 2").id] }).errors.length, "a full SAM takes no reload");
  ok(E.validate(g2, "usa", { units: {}, reload: [p2.id, p2.id] }).errors.length, "one reload per unit a day");
  const r2 = E.resolve(g2, { usa: { units: {}, reload: [p2.id] } });
  ok(E.magOf(r2.state.units.find(u => u.id === p2.id)) === (E.UNITS.patriot.mag || 4), "the reload fills the SAM at day end");
  ok(E.SEATS.find(q => q.id === "A4/A7").team.indexOf("reload") >= 0, "reloads are the A4/A7's");
  // airlift a SAM to a held island
  const g3 = pin(E.newGame({ seed: 33 })), c17 = byLabel(g3, "usa", "C-17 1"), p3 = byLabel(g3, "usa", "Patriot 1");
  const spot = E.moveCells(g3, c17).find(([x, y]) => E.islandAt(x, y)), isl = spot && E.islandAt(spot[0], spot[1]);
  if (spot) {
    ok(E.validate(g3, "usa", { units: { [c17.id]: { to: spot, lift: p3.id } } }).errors.some(e => /load it first/.test(e)), "a SAM must be loaded and locked in first");
    ok(!E.validate(g3, "usa", { units: { [c17.id]: { to: spot, load: p3.id, lift: p3.id } } }).errors.length, "a SAM can go to an island nobody is on");
    { const g4 = structuredClone(g3); g4.islands[isl.id].holder = "china"; ok(E.validate(g4, "usa", { units: { [c17.id]: { to: spot, load: p3.id, lift: p3.id } } }).errors.some(e => /Land an infantry unit there first/.test(e)), "never to one the enemy holds"); }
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
      ok(E.validate(g5, "usa", { units: { [a5.id]: { to: spot, drop: true } } }).errors.some(e => /no infantry aboard/.test(e)), "with a SAM aboard there is no infantry to land");
      ok(E.validate(g5, "usa", { units: { [s5.id]: { mode: "rapid" } } }).errors.length, "a packed SAM takes no orders");
      const r5 = E.resolve(g5, { usa: { units: { [a5.id]: { to: spot } } } }), q5 = r5.state.units.find(u => u.id === s5.id);
      ok(q5.x === spot[0] && q5.y === spot[1] && q5.aboard === a5.id, "without a deliver order it stays aboard and rides along");
      ok(!E.visibility(r5.state, "china", null).units[s5.id], "a packed SAM can't be seen"); }
    ok(E.validate(r3.state, "usa", { units: { [c17.id]: { lift: byLabel(r3.state, "usa", "Patriot 2").id } } }).errors.length, "the airlifter must go home to load again");
  } else ok(false, "found an island cell for the airlift test");
  // Rapid Deployment: two missiles at each target
  const g4 = pin(E.newGame({ seed: 34 })), p4 = byLabel(g4, "usa", "Patriot 1"), j = byLabel(g4, "china", "J-20 1");
  const nb = E.hexNeighbors ? E.hexNeighbors(p4.x, p4.y) : [];
  const tgt = nb.find(([x, y]) => x >= 0 && y >= 0) || [p4.x, p4.y];
  j.x = tgt[0]; j.y = tgt[1]; j.parked = false;
  const r4 = E.resolve(g4, { usa: { units: { [p4.id]: { mode: "rapid" } } } });
  const q4 = r4.state.units.find(u => u.id === p4.id);
  const fired = r4.events.some(e => e.k === "sam" && e.side === "usa") || q4.shot != null;
  ok(q4.x === p4.x && q4.y === p4.y, "a Rapid Deployment SAM stays where it is");
  { const pair = (mode, ammo) => { const h = pin(E.newGame({ seed: 34 })), p = byLabel(h, "usa", "Patriot 1"), e = byLabel(h, "china", "J-20 1");
      h.units.forEach(u => { if (u.id !== p.id && u.id !== e.id && u.x != null) u.alive = false; }); e.x = tgt[0]; e.y = tgt[1]; e.parked = false; p.ammo = ammo;
      const r = E.resolve(h, { usa: { units: { [p.id]: { mode } } } }); return { ev: r.events.filter(q => q.k === "sam" && q.side === "usa"), left: E.magOf(r.state.units.find(u => u.id === p.id)) }; };
    const two = pair("rapid", 4), one = pair("sensors", 4), last = pair("rapid", 1);
    ok(two.ev.length && two.ev.every(q => q.roll2 > 0 && /two missiles/.test(q.text)) && two.left === 4 - 2 * two.ev.length, "Rapid Deployment fires two missiles at a target, each with its own roll: " + two.ev.length + " shots, " + two.left + " left");
    ok(two.ev.every(q => q.hit === (q.hit1 || q.hit2)), "either missile can hit");
    ok(one.ev.length && one.ev.every(q => !q.roll2) && one.left === 4 - one.ev.length, "Enhanced Sensors fires one at a time");
    ok(last.ev.length === 1 && !last.ev[0].roll2 && last.left === 0, "with one missile left it fires one"); }
  { const h = pin(E.newGame({ seed: 34 })), p = byLabel(h, "usa", "Patriot 1"), was = E.samRangeOf(h, p);
    E.lockPosture(h, "usa", p.id, "sensors"); ok(E.samRangeOf(h, p) === was + 1, "Enhanced Sensors shoots 1 cell farther the day it is locked in");
    const h2 = pin(E.newGame({ seed: 34 })), p2 = byLabel(h2, "usa", "Patriot 1"); E.lockPosture(h2, "usa", p2.id, "rapid"); ok(E.samRangeOf(h2, p2) === was, "Rapid Deployment keeps the usual reach");
    ok(E.samMode({ mode: "scoot" }) === "rapid", "an old Hit and Run SAM reads as Rapid Deployment"); }
  ok(!fired || E.magOf(q4) < (E.UNITS.patriot.mag || 4), "each shot uses a missile");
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
  const mk = (gg, side, at, id) => { const u = { id, side, type: "garrison", label: "Infantry 1", x: at[0], y: at[1], hp: 2, alive: true }; gg.units.push(u); return u; };
  mk(g, "usa", [8, 6], "gu"); mk(g, "china", [7, 7], "gc");
  r = E.resolve(g, {});
  const gf = r.events.filter(e => e.k === "ground");
  ok(gf.length === 2 && gf.every(e => e.pct === 55) && gf.every(e => e.both), "both infantry fight (55%), and both sides see it");
  ok(r.state.islands.center.holder === null, "a contested island has no holder");
  g = pin(E.newGame({ seed: 73 })); noSams(g);
  mk(g, "usa", [8, 6], "gu"); mk(g, "china", [7, 7], "gc");
  const b2 = place(g, "usa", "B-2 1", 9, 6);
  r = E.resolve(g, {});
  ok(r.events.find(e => e.k === "ground" && e.side === "usa").pct === 70 && r.events.find(e => e.k === "ground" && e.side === "china").pct === 55, "a strike aircraft next to the island adds close air support");
  // over a few days the fight ends with one holder
  g = pin(E.newGame({ seed: 74 })); noSams(g);
  mk(g, "usa", [8, 6], "gu"); mk(g, "china", [7, 7], "gc");
  for (let d = 0; d < 8 && g.units.filter(u => u.type === "garrison" && u.alive && E.islandAt(u.x, u.y) && E.islandAt(u.x, u.y).id === "center").length > 1; d++) g = pin(E.resolve(g, {}).state);
  ok(g.units.filter(u => u.type === "garrison" && u.alive && E.islandAt(u.x, u.y) && E.islandAt(u.x, u.y).id === "center").length <= 1, "a ground fight ends within a few days");
  // whoever holds the air: enemy fighters near the island stop a hold only while none of yours are there
  g = pin(E.newGame({ seed: 75 })); noSams(g);
  mk(g, "usa", [8, 6], "gu"); E.addOutpost(g, "usa", 8, 6);
  place(g, "china", "J-20 1", 6, 6);
  r = E.resolve(g, {});
  ok(r.state.islands.center.holder === null, "an enemy fighter next to the island stops the hold");
  ok(r.state.islands.center.contested === "usa", "the island says who it is contested for");
  ok(E.eventsFor(r.state, r.events, "usa").some(e => /is contested: enemy fighters/.test(e.text)), "its side is told why it gave nothing");
  ok(!E.eventsFor(r.state, r.events, "china").some(e => /is contested/.test(e.text || "")), "the other side isn't");
  g = pin(E.newGame({ seed: 75 })); noSams(g);
  mk(g, "usa", [8, 6], "gu"); E.addOutpost(g, "usa", 8, 6);
  place(g, "china", "J-20 1", 6, 6); place(g, "usa", "F-22 1", 9, 6); place(g, "usa", "F-22 2", 9, 7);
  r = E.resolve(g, {});
  const still = r.state.units.filter(u => u.side === "usa" && u.type === "f22" && u.alive && E.shootsAir(u)).some(u => [[7, 6],[8, 6],[7, 7],[8, 7]].some(c => E.dist(c[0], c[1], u.x, u.y) <= 1));
  ok(!still || r.state.islands.center.holder === "usa", "with your own fighters there too, the Outpost still holds it");
  ok(!still || !r.state.islands.center.contested, "and nothing is contested");
  ok(E.an("Outpost") === "an Outpost" && E.an("Radar site") === "a Radar site" && E.an("Air Defense Site") === "an Air Defense Site", "a or an before a building");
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
  let h = add(g, "china", "h6k", "H-6K 9", 7, 3);
  ok(E.dist(9, 5, 10, 2) > 2, "the bomber ends the day out of the SAM's reach");
  let r = E.resolve(g, { china: { units: { [h.id]: { to: [10, 2] } } } });
  let gs = r.events.filter(e => e.k === "sam" && e.gauntlet && e.unit === p.id);
  ok(gs.length === 1 && gs[0].target === h.id && E.dist(9, 5, gs[0].at[0], gs[0].at[1]) <= 2, "a SAM takes one shot at an aircraft that flies through its reach");
  ok(r.state.units.find(u => u.id === p.id).ammo === 3, "the shot uses a missile");
  g = pin(E.newGame({ seed: 81 })); noSams(g);
  p = add(g, "usa", "patriot", "Patriot 9", 9, 5, { ammo: 0 });
  h = add(g, "china", "h6k", "H-6K 9", 7, 3);
  r = E.resolve(g, { china: { units: { [h.id]: { to: [10, 2] } } } });
  ok(!r.events.some(e => e.k === "sam" && e.gauntlet), "an empty SAM can't shoot at it");
  // ending in reach: shot at once (the normal SAM shot), never again on the way in
  g = pin(E.newGame({ seed: 81 })); noSams(g);
  p = add(g, "usa", "patriot", "Patriot 9", 9, 5, { ammo: 4 });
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
  ok(E.tankerReach(g, "usa") === 3, "a tanker refuels aircraft within 3 cells");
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
  ok(sh.pct === E.odds(g, fa, byLabel(g, "china", "H-6K 1"), "aa", {}).pct, "Hunt past an enemy fighter hits as often as any other shot");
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
  place(g, "usa", "E-3G 1", 7, 5);   // tracking is the radar plane's (25 Dec 2026)
  r = E.resolve(g, { usa: { mark: [dh.id] } });
  sh = r.events.find(e => e.k === "shot" && e.unit === fa.id);
  ok(sh && sh.target === dh.id && sh.pct === Math.min(95, E.odds(g, fa, dh, "aa", {}).pct + 15), "a fighter goes for the tracked bomber first, past the enemy fighter, 15% better");
  r = E.resolve(g, { usa: { mark: [byLabel(g, "china", "J-20 1").id], units: { [fa.id]: { task: "hunt" } } } });
  sh = r.events.find(e => e.k === "shot" && e.unit === fa.id);
  ok(sh && sh.target === byLabel(g, "china", "J-20 1").id, "and for a tracked fighter on Hunt, past the bomber");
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
  let fx, hx;
  g = pin(E.newGame({ seed: 84 })); noSams(g);
  fx = place(g, "usa", "F-35A 1", 3, 5); hx = byLabel(g, "china", "HQ-9 1"); hx.ammo = 4;
  ok(E.baseAt(g, hx.x, hx.y) && E.baseAt(g, hx.x, hx.y).side === "china", "HQ-9 1 sits on China's Main Base");
  r = E.resolve(g, { usa: { units: { [fx.id]: { loadout: "sead" } } } });
  ok(r.events.some(e => e.k === "sead"), "SEAD can hit a SAM on a home base from day 1");
  // high rolls win (25 Dec 2026): a 10% shot needs 91 or better
  ok(E.rollFor(10) === 91 && E.rollFor(55) === 46 && E.rollFor(95) === 6, "the target to roll is 101 minus the chance");
  // D4 Track and Target (25 Dec 2026): one enemy unit the side sees
  ok(E.seatTeam("A2").indexOf("mark") >= 0, "the A2 picks the tracked unit");
  g = pin(E.newGame({ seed: 85 })); noSams(g);
  const far = place(g, "china", "H-6K 1", 1, 6);
  const seenU = place(g, "china", "J-35A 1", 9, 6); seenU.parked = true;
  const sk = place(g, "usa", "B-2 1", 10, 6); place(g, "usa", "RQ-4 1", 11, 6);
  ok(E.visNow(g, "usa").units[seenU.id] && !E.visNow(g, "usa").units[far.id], "one enemy is in sight, one is not");
  // it belongs to the radar plane: in sight of a scout drone isn't enough (Captain Russell, 25 Dec 2026)
  const radar = place(g, "usa", "E-3G 1", 15, 13); g.units.filter(u => u.type === "e3" && u !== radar).forEach(u => { u.alive = false; });
  v = E.validate(g, "usa", { mark: [seenU.id] });
  ok(!v.orders.mark.length && v.errors.some(e => /within 8 tiles of a radar plane/.test(e)) && !E.trackRadar(g, "usa", seenU), "no radar plane near it, no track");
  // it reaches 8 tiles, past the plane's own Vision (Captain Russell, 26 Dec 2026)
  radar.x = 15; radar.y = 11; ok(E.dist(15, 11, 9, 6) === 9 && !E.trackRadar(g, "usa", seenU), "nine tiles away is too far");
  radar.y = 9; ok(E.dist(15, 9, 9, 6) === 8 && E.trackRadar(g, "usa", seenU) === radar, "eight tiles away is in reach");
  v = E.validate(g, "usa", { mark: [seenU.id] });
  ok(v.orders.mark.join() === seenU.id && !v.errors.length, "a unit in sight can be tracked");
  for (const bad of [[far.id], [sk.id], ["nope"], [3, 4]]) {
    v = E.validate(g, "usa", { mark: bad });
    ok(!v.orders.mark.length && v.errors.some(e => /Track and Target/.test(e)), "can't be tracked: " + JSON.stringify(bad));
  }
  v = E.validate(g, "usa", { mark: [] });
  ok(!v.orders.mark.length && !v.errors.length, "tracking nobody is fine");
  const key = "mark:" + seenU.id;
  ok(E.actKeys({ mark: [seenU.id] })[0].key === key && !E.marksOk({ mark: [seenU.id], approve: {} }).length && E.marksOk({ mark: [seenU.id], approve: { [key]: true } }).join() === seenU.id, "it counts once the JFACC approves");
  ok(E.spendsOf(g, "usa", { mark: [seenU.id] }).some(q => q.key === key && q.by === "JFACC" && q.name === "Track and Target, J-35A"), "the JFACC's row names the unit, not its number");
  const hit = (mark, target) => E.resolve(g, { usa: { units: { [sk.id]: { strike: { x: 9, y: 6, target } } }, mark } }).events.find(e => e.k === "strike" && e.unit === sk.id);
  const s0 = hit([]), s1 = hit([seenU.id]);
  ok(s0 && s1.pct === Math.min(95, s0.pct + 15) && s1.pct > s0.pct, "a strike on it hits 15% better (" + s0.pct + "% to " + s1.pct + "%)");
  const other = place(g, "china", "KJ-500 1", 9, 6); other.parked = true;
  ok(hit([], other.id).target === other.id && hit([seenU.id], other.id).target === seenU.id, "it comes before another target named in the same cell");
  // the side being tracked is told, once approved, and until the unit moves off its cell; so is one photographed where it can see (25 Dec 2026)
  {
    const w = E.newGame({ seed: 87 }), tg = place(w, "china", "J-35A 1", 9, 6), eyes = place(w, "usa", "E-3G 1", 11, 6);
    const ap = { mark: [tg.id], approve: { ["mark:" + tg.id]: true } }, wn = (d, s = "china") => E.view(w, s, null, d).warn;
    ok(!wn({ mark: [tg.id], approve: {} }).track.length && !wn(null).track.length, "no warning before the JFACC approves the track");
    ok(wn(ap).track.length === 1 && wn(ap).track[0].id === tg.id && !wn(ap).track[0].old, "the tracked unit's side is told once it is approved");
    ok(!wn(ap, "usa").track.length, "the tracking side gets no warning of its own");
    w.track = { usa: { turn: w.turn, id: tg.id, x: 9, y: 6 } };
    ok(wn(null).track[0].old, "and told the next day while the unit sits on that cell"); tg.x = 8;
    ok(!wn(null).track.length, "moving off the cell ends it"); tg.x = 9;
    const at = E.view(w, "china").cells;
    ok(!wn(null).sat.length, "no photo, no warning");
    ok(E.satShot(w, "usa", [9, 6]) && wn(null).sat.length === 1 && wn(null).sat[0].every(c => at[c[0] + "," + c[1]]), "a photo over cells the side sees warns it, and shows only those cells");
    w.satNow = null; const dark = [];
    for (let y = 1; y < 13; y++) for (let x = 1; x < 15; x++) if (E.zoneCells([x, y, 1, "hex"]).every(c => !at[c[0] + "," + c[1]])) dark.push([x, y]);
    ok(dark.length && E.satShot(w, "usa", dark[0]) && !wn(null).sat.length, "a photo wholly in its fog tells it nothing");
  }
  // it flies off into the fog, and its side still sees where it went
  g = pin(E.newGame({ seed: 86 })); noSams(g);
  place(g, "usa", "F-22 1", 14, 12);
  const h6 = place(g, "china", "H-6K 1", 4, 2), eye = place(g, "usa", "E-3G 1", 6, 2);
  const run = mark => E.resolve(g, { usa: { mark, units: { [eye.id]: { to: [9, 2] } } }, china: { units: { [h6.id]: { to: [2, 3] } } } });
  const r0 = run([]), r1 = run([h6.id]);
  const sees = (r, side, id) => E.view(r.state, side).enemies.some(u => u.id === id), moves = r => E.eventsFor(r.state, r.events, "usa").some(e => e.k === "move" && e.unit === h6.id && !e.foe);
  ok(!sees(r0, "usa", h6.id) && !moves(r0), "untracked, it is lost in the fog");
  // an enemy that flies off is shown only as far as a sensor had it (Captain Russell, 25 Dec 2026)
  { const gl = E.eventsFor(r0.state, r0.events, "usa").find(e => e.k === "move" && e.unit === h6.id), full = r0.events.find(e => e.k === "move" && e.unit === h6.id), last = full.course[Math.max(...full.seen)], gh = E.view(r0.state, "usa").ghosts.find(q => q.id === h6.id);
    ok(gl && gl.foe && gl.way[0].join() === "4,2" && !/H-6K 1/.test(gl.text) && gl.course === undefined && gl.seen.every(i => i < gl.way.length), "a glimpse of an enemy move names no number and no route past the fog");
    ok(gh && [gh.x, gh.y].join() === last.join(), "its last known spot is where it went into the fog");
    const own = E.eventsFor(r0.state, r0.events, "china").find(e => e.k === "move" && e.unit === h6.id); ok(own && !own.foe && own.seen === undefined && own.course === undefined, "its own side is never told who saw it");
    const g2 = pin(E.newGame({ seed: 86 })); noSams(g2); place(g2, "usa", "F-22 1", 14, 12); const far = place(g2, "china", "H-6K 1", 2, 2), z = E.resolve(g2, { china: { units: { [far.id]: { to: [2, 4] } } } });
    ok(!E.eventsFor(z.state, z.events, "usa").some(e => e.k === "move" && e.unit === far.id), "a move nobody saw is never reported"); }
  ok(sees(r1, "usa", h6.id) && moves(r1), "tracked, it is in sight the next day and its flight shows");
  const e1 = r1.state.units.find(u => u.id === h6.id), v1 = E.view(r1.state, "usa");
  ok(v1.cells[e1.x + "," + e1.y] && E.stateFromView(v1).track.usa[0].id === h6.id && E.sightOf(E.stateFromView(v1), "usa").units[h6.id], "its cell is lit, on a seat's own screen too");
  ok(!E.view(r1.state, "china").track.length && !E.eventsFor(r1.state, r1.events, "china").some(e => /Track/.test(e.text || "")), "the enemy never learns of it");
  const eye1 = r1.state.units.find(u => u.id === eye.id), was1 = [eye1.x, eye1.y, eye1.alive];
  eye1.alive = true; eye1.x = 15; eye1.y = 12; ok(E.validate(r1.state, "usa", { mark: [h6.id] }).errors.length > 0, "tracking it again needs a radar plane near it");
  eye1.alive = true; eye1.x = e1.x; eye1.y = e1.y + 1;
  ok(!E.validate(r1.state, "usa", { mark: [h6.id] }).errors.length, "with a radar plane near it, it can be tracked again the next day");
  [eye1.x, eye1.y, eye1.alive] = was1;
  const r2 = E.resolve(r1.state, { china: { units: { [h6.id]: { to: [1, 5] } } } });
  ok(!sees(r2, "usa", h6.id), "not tracked again, it is lost once it moves off");
  // SEAD and a SAM at the tracked unit
  g = pin(E.newGame({ seed: 84 })); noSams(g);
  fx = place(g, "usa", "F-35A 1", 6, 4); hx = place(g, "china", "HQ-9 1", 4, 5); hx.ammo = 4; place(g, "usa", "E-3G 1", 6, 5);
  const sead = mark => E.resolve(g, { usa: { units: { [fx.id]: { loadout: "sead" } }, mark } }).events.find(e => e.k === "sead");
  ok(sead([hx.id]).pct === sead([]).pct + 15, "SEAD at the tracked SAM hits 15% better");
  ok(E.odds(g, hx, fx, "sam", { marked: true }).pct === E.odds(g, hx, fx, "sam", {}).pct + 15, "so does a SAM shot at the tracked aircraft");
  // a decoy keeps its cover
  g = pin(E.newGame({ seed: 87 }));
  const base = g.units.find(u => u.side === "china" && u.type === "h6k") || g.units.find(u => u.side === "china" && u.x != null);
  const dc = Object.assign(JSON.parse(JSON.stringify(base)), { id: "china-dcy", type: "decoy", label: "Decoy 1", looks: "hq9", fake: "HQ-9 9", x: 2, y: 5, parked: false, hp: 1, alive: true });
  g.units.push(dc);
  const dt = E.eventsFor(Object.assign({}, g, { track: { usa: { turn: g.turn, id: dc.id, x: 2, y: 5 } } }), [{ k: "move", side: "china", unit: dc.id, from: [1, 5], at: [2, 5], text: "China Decoy 1 moves to the coast." }], "usa");
  ok(dt.length === 1 && dt[0].text === "China HQ-9 moves to the coast.", "a tracked decoy moves under its cover name: " + (dt[0] || {}).text);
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
  const g4 = E.newGame({ seed: 80 }); ok(E.payFocus(g4, "usa", "research") && E.xpOf(g4, "usa") === 5 && E.xpFor(g4, "usa", "research").total === 3, "Research adds 5 XP at once, and only once");
  const g5 = E.newGame({ seed: 81 }), v0 = g5.vp.usa;
  ok(E.payFocus(g5, "usa", "show") && g5.vp.usa === v0 + 1 && !E.payFocus(g5, "usa", "show") && g5.vp.usa === v0 + 1, "Show of force adds 1 Victory Point at once, once a day");
  ok(E.resolve(g5, { usa: { units: {}, mainEffort: "show", meLock: true } }).state.vp.usa === E.resolve(E.newGame({ seed: 81 }), {}).state.vp.usa + 1, "paid at lock-in, not again at resolve");
  const r6 = E.resolve(E.newGame({ seed: 81 }), { usa: { units: {}, mainEffort: "show", meLock: true } }); ok(r6.state.vp.usa === E.resolve(E.newGame({ seed: 81 }), {}).state.vp.usa + 1 && r6.events.some(e => e.k === "vp" && /Show of force/.test(e.text)), "a computer staff's Show of force pays once in resolve");
}

// Infantry are bought units (Captain Russell, 21 Dec 2026: no troops from thin air)
{
  const g0 = real({ seed: 81 });
  const cat = E.catalog(g0, "usa").find(c => c.item === "unit:garrison");
  ok(cat && !cat.needs && cat.seat === "DIRMOBFOR" && cat.cost === 3, "an infantry unit is a DIRMOBFOR unit, 3 supply, made at the Main Base");
  ok(g0.units.some(u => u.side === "usa" && u.type === "garrison" && !E.islandAt(u.x, u.y)), "each side starts with one infantry unit waiting at its Main Base");
  const g = E.newGame({ seed: 82 }), main = Object.values(g.bases).find(b => b.side === "usa" && b.kind === "main");
  const v = E.validate(g, "usa", { buyMob: [{ id: "bg1", item: "unit:garrison", at: main.id }] });
  ok(!v.errors.length, "the DIRMOBFOR can buy an infantry unit: " + v.errors.join(" "));
  const r = E.resolve(g, { usa: { buyMob: [{ id: "bg1", item: "unit:garrison", at: main.id }] } });
  const ng = r.state.units.filter(u => u.side === "usa" && u.type === "garrison");
  ok(ng.length === 1 && ng[0].x === main.x && ng[0].y === main.y, "a bought infantry unit arrives at the base");
  const s2 = r.state, gq = ng[0];
  { const w = E.moveCells(s2, gq).filter(p => p[0] !== gq.x || p[1] !== gq.y); ok(w.length > 0 && w.every(p => E.homeCell("usa", p[0], p[1]) && E.dist(p[0], p[1], gq.x, gq.y) === 1), "an infantry unit walks 1 cell a day on its mainland, never over water");
    const r1 = E.resolve(s2, { usa: { units: { [gq.id]: { to: w[0] } } } }).state.units.find(q => q.id === gq.id); ok(r1.x === w[0][0] && r1.y === w[0][1], "and ends the day there"); }
  const c = byLabel(s2, "usa", "C-17 1"); c.x = main.x; c.y = main.y; c.parked = true;
  ok(E.lockCargo(s2, "usa", c.id, [gq.id]) && gq.aboard === c.id, "it is loaded onto the airlifter");
  const tav = E.moveCells(s2, c).find(q => E.islandAt(q[0], q[1]));
  const sup = s2.supply.usa, r2 = E.resolve(s2, { usa: { units: { [c.id]: { to: tav, drop: true } } } });
  const landed = r2.state.units.find(u => u.id === gq.id);
  ok(landed && !landed.aboard && landed.x === tav[0] && landed.y === tav[1] && E.cargoEmpty(r2.state, byLabel(r2.state, "usa", "C-17 1")), "the same infantry unit lands on the island and the airlifter is empty");
  ok(!r2.events.some(e => e.k === "drop" && /supply/.test(e.text)) && r2.state.units.filter(u => u.side === "usa" && u.type === "garrison").length === 1, "landing costs nothing more and makes no new troops");
  // Enhanced Sensors sees farther only on the day it is locked in (25 Dec 2026)
  { const g = E.newGame({ seed: 85 }), p = byLabel(g, "usa", "Patriot 1"), base = E.sensorOf(g, p, 0).see;
    ok(!E.sensing(g, p) && E.lockPosture(g, "usa", p.id, "sensors") && E.sensorOf(g, p, 0).see === base + 1, "locking in Enhanced Sensors adds 1 vision at once");
    const n = E.resolve(g, {}).state, q = byLabel(n, "usa", "Patriot 1");
    ok(!E.sensing(n, q) && E.sensorOf(n, q, 0).see === base, "and it ends with the day");
    const g2 = E.newGame({ seed: 85 }), p2 = byLabel(g2, "usa", "Patriot 1"); E.lockPosture(g2, "usa", p2.id, "rapid"); ok(E.sensorOf(g2, p2, 0).see === base, "Rapid Deployment adds none"); }
  // unloading (25 Dec 2026)
  { const g = E.newGame({ seed: 84 }), c = byLabel(g, "usa", "C-17 1"), t = E.addUnit(g, "usa", "redhorse", [c.x, c.y]), gr = E.addUnit(g, "usa", "garrison", [c.x, c.y]);
    ok(E.lockCargo(g, "usa", c.id, [t.id]) && E.unloadNow(g, "usa", c.id, t.id) && !t.aboard && E.cargoEmpty(g, c), "a loaded engineer team comes off again on the base");
    ok(!E.unloadNow(g, "usa", c.id, t.id) && !E.unloadNow(g, "china", c.id, t.id), "nothing to unload twice, and never by the other side");
    ok(E.lockCargo(g, "usa", c.id, [gr.id]) && E.unloadNow(g, "usa", c.id, gr.id) && E.lockCargo(g, "usa", c.id, [t.id]), "the infantry loads and unloads the same way");
    const cells = E.moveCells(g, c), home = cells.find(p => !E.baseAt(g, p[0], p[1]) && E.friendlyLand(g, "usa", p[0], p[1]) && E.dist(p[0], p[1], c.x, c.y) > 2);
    const sea = cells.find(p => !E.friendlyLand(g, "usa", p[0], p[1]) && !E.islandAt(p[0], p[1])), hold = cells.find(p => E.islandAt(p[0], p[1]));
    const v = to => E.validate(g, "usa", { units: { [c.id]: { to, lift: t.id } } }).errors.length;
    ok(home && !v(home) && v(sea) && !v(hold), "an engineer team can be flown to the home coast or an open island, not to sea");
    g.islands[E.islandAt(hold[0], hold[1]).id].holder = "china"; ok(v(hold), "nor to an island the enemy holds"); g.islands[E.islandAt(hold[0], hold[1]).id].holder = null;
    ok(E.setDownWhy(g, "usa", gr, home[0], home[1]) === "", "an infantry unit can be set down on the home coast too");
    { /* Captain Russell, 25 Dec 2026: no base needed to load, and any ground will do */
      const w = JSON.parse(JSON.stringify(g)), c5 = w.units.find(u => u.id === c.id), t5 = w.units.find(u => u.id === t.id), sam5 = byLabel(w, "usa", "Patriot 1");
      c5.x = home[0]; c5.y = home[1];
      ok(E.unloadNow(w, "usa", c5.id, t5.id) && E.loadable(w, c5).some(q => q.id === t5.id) && E.lockCargo(w, "usa", c5.id, [t5.id]) && t5.aboard === c5.id, "off a base it unloads and loads again");
      ok(E.loadWhy(w, "usa", c5, [sam5.id]) !== "", "but only what is in its own cell");
      const T = E.SCENARIO.tiles; void T;
      ok(E.setDownWhy(w, "usa", t5, T.hills.find(q => E.friendlyLand(w, "usa", q[0], q[1]))[0], T.hills.find(q => E.friendlyLand(w, "usa", q[0], q[1]))[1]) === "", "an engineer team sets down on its own high ground"); }
    const r = E.resolve(g, { usa: { units: { [c.id]: { to: home, lift: t.id } } } }), t2 = r.state.units.find(u => u.id === t.id);
    ok(!t2.aboard && t2.x === home[0] && t2.y === home[1], "it lands there at day end"); }
  // packed troops don't hold an island the airlifter flies over
  const s3 = E.newGame({ seed: 83 }), c3 = byLabel(s3, "usa", "C-17 1"), cen = E.SCENARIO.islands.find(i => i.id === "center").cells[0];
  c3.x = cen[0]; c3.y = cen[1]; pack(s3, c3);
  ok(E.islandOwner(s3, E.islandAt(cen[0], cen[1])) === null, "an infantry unit still aboard doesn't hold the island under it");
  const sam = byLabel(s3, "usa", "Patriot 1"), c4 = byLabel(s3, "usa", "C-17 1"); c4.cargo = null; s3.units.forEach(u => { if (u.aboard === c4.id) u.aboard = null; });
  c4.x = sam.x; c4.y = sam.y; const g4 = E.addUnit(s3, "usa", "garrison", [sam.x, sam.y]);
  // a SAM takes 2 of an airlifter's spaces (Captain Russell, 26 Dec 2026): with Strategic airlift an infantry unit or a team flies with it
  ok(E.spaceOf(sam) === 2 && E.loadWhy(s3, "usa", c4, sam.id) === "" && /takes 2/.test(E.loadWhy(s3, "usa", c4, [sam.id, g4.id])), "a SAM takes both spaces of a C-17");
  {
    s3.upgrades.usa.done.lift = 1; s3.units.forEach(u => { if (u.side === "china" || E.islandAt(u.x, u.y)) u.alive = false; }); const rh = E.addUnit(s3, "usa", "redhorse", [sam.x, sam.y]), sm2 = E.addUnit(s3, "usa", "patriot", [sam.x, sam.y]), mb = s3.bases["usa-main"], end = E.SCENARIO.islands.flatMap(i => i.cells).find(c => E.dist(c[0], c[1], mb.x, mb.y) <= 6), isl = E.islandAt(end[0], end[1]);
    ok(E.loadWhy(s3, "usa", c4, [sam.id, g4.id]) === "" && E.loadWhy(s3, "usa", c4, [sam.id, rh.id]) === "" && E.loadWhy(s3, "usa", c4, [sam.id, g4.id, rh.id]) && E.loadWhy(s3, "usa", c4, [sam.id, sm2.id]), "with 3 spaces a SAM flies with an infantry unit or a team, never with both or another SAM");
    for (const [mate, name] of [[g4, "garrison"], [rh, "RED HORSE team"]]) {
      const f = structuredClone(s3), a = E.unitById(f, c4.id); ok(E.lockCargo(f, "usa", a.id, sam.id) && E.cargoRoom(f, a) === 1 && E.lockCargo(f, "usa", a.id, mate.id) && E.cargoRoom(f, a) === 0, "the " + name + " joins a SAM already aboard");
      a.x = end[0]; a.y = end[1]; a.parked = false;
      const o = mate === g4 ? { drop: true, lift: sam.id } : { lift: [sam.id, mate.id] }, v = E.validate(f, "usa", { units: { [a.id]: o } });
      ok(!v.errors.length && E.loadList(v.orders.units[a.id].lift).length === (mate === g4 ? 1 : 2), "both may land the same day");
      const z = E.resolve(f, { usa: { units: { [a.id]: o } } }).state; ok([sam.id, mate.id].every(id => { const q = E.unitById(z, id); return !q.aboard && q.x === end[0] && q.y === end[1]; }) && E.cargoEmpty(z, E.unitById(z, a.id)), "and the SAM and the " + name + " are both ashore");
    }
    // an island the enemy is alone on: the SAM waits for the infantry beside it, and never lands without one
    const f = structuredClone(s3), a = E.unitById(f, c4.id); a.hp = 9; E.lockCargo(f, "usa", a.id, [sam.id, g4.id]); a.x = end[0]; a.y = end[1]; a.parked = false; E.addUnit(f, "china", "garrison", end); f.islands[isl.id].holder = "china";
    ok(E.validate(f, "usa", { units: { [a.id]: { lift: sam.id } } }).errors.some(e => /Land an infantry unit there first/.test(e)) && !E.validate(f, "usa", { units: { [a.id]: { drop: true, lift: sam.id } } }).errors.length, "against an enemy alone on the island a SAM lands only behind an infantry unit");
    const z = E.resolve(f, { usa: { units: { [a.id]: { drop: true, lift: sam.id } } } }), al = id => z.events.findIndex(e => e.k === "drop" && e.unit === id); ok(al(g4.id) >= 0 && al(sam.id) > al(g4.id), "the infantry first, then the SAM");
  }
}

// one aircraft a side to an open cell; bases are the exception (22 Dec 2026)
{
  const g = E.newGame({ seed: 91 }), f1 = byLabel(g, "usa", "F-22 1"), f2 = byLabel(g, "usa", "F-22 2"), base = [f1.x, f1.y];
  const open = E.moveCells(g, f1).find(c => !E.fieldAt(g, "usa", c[0], c[1])), O = { units: { [f1.id]: { to: open } } };
  const has = (u, o, c) => E.moveCells(g, u, o).some(q => q[0] === c[0] && q[1] === c[1]);
  ok(has(f2, {}, open) && !has(f2, O, open), "a second fighter can't end the day in an open cell the first one took");
  const V = E.validate(g, "usa", { units: { [f1.id]: { to: open }, [f2.id]: { to: open } } });
  ok(V.errors.length === 1 && /already ends the day in that tile/.test(V.errors[0]) && V.orders.units[f1.id].to && !(V.orders.units[f2.id] || {}).to, "two orders into one open cell: the first keeps it, the second is refused");
  f1.x = open[0]; f1.y = open[1]; f1.parked = false; f2.x = f1.x + 1; f2.y = f1.y; f2.parked = false;
  ok(!has(f2, {}, open), "an aircraft that stays put keeps its cell"); 
  ok(has(f1, {}, base) && has(f2, { units: { [f1.id]: { to: base } } }, base), "any number may land on a base");
  ok(has(f2, { units: { [f1.id]: { to: base } } }, open), "a cell is free once its aircraft is ordered away");
  const j = byLabel(g, "china", "J-20 1"); j.x = open[0] - 1; j.y = open[1]; j.parked = false;
  ok(has(j, {}, open), "the enemy's aircraft don't block a cell");
}

// full game review (23 Dec 2026): the fog, sea fog, Rapid Deployment, lost fields and what a log line tells the other side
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

// match length (Captain Russell, 25 Dec 2026): the White Cell sets 8 to 15 days before day 1
{
  const def = E.newGame({ seed: 205 });
  ok(def.turns === 12 && E.SCENARIO.turns === 12, "a match is 12 days unless the White Cell changes it");
  ok(E.newGame({ seed: 205, days: 3 }).turns === 8 && E.newGame({ seed: 205, days: 40 }).turns === 15, "never under 8 or over 15 days");
  for (const n of [8, 15]) {
    let g = E.newGame({ seed: 206 }); ok(E.setDays(g, n) && g.turns === n, n + " days set");
    ok(E.view(g, "usa").turns === n && E.SCENARIO.turns === n, "a seat's view carries the " + n + " days");
    let days = 0; while (!g.over && days < 20) { g = E.resolve(g, { usa: {}, china: {} }).state; days++; if (days === 1) ok(!E.setDays(g, 12) && g.turns === n, "the length is fixed once day 1 is played"); }
    ok(days === n && g.over && g.wonBy === "points", "the match ends after day " + n + ": " + days);
  }
  E.view(def, "usa"); ok(E.SCENARIO.turns === 12, "each match reads its own length");
}

// The A4/A7 reloads bombers it doesn't fly (25 Dec 2026)
{ const g = E.newGame({ seed: 207 }), m = Object.values(g.bases).find(q => q.side === "usa" && q.kind === "main"), u = E.addUnit(g, "usa", "b2", [m.x, m.y]); u.salvos = 0; m.stock = 0;
  ok(E.seatTeam("A4/A7").includes("reload") && !E.seatTeam("A3").includes("reload") && !E.seatOrders("A4/A7", u), "the reload belongs to the A4/A7, the bomber to the A3");
  const v = E.validate(g, "usa", { units: {}, reload: [u.id] }); ok(!v.errors.length && E.unitById(E.resolve(g, { usa: { units: {}, reload: [u.id] } }).state, u.id).salvos >= 1, "a parked bomber takes its reload"); }

// Ground units and boats go tile to tile, never across what they can't cross (Captain Russell, 25 Dec 2026)
{ let bent = 0, bad = 0, n = 0;
  for (const map of [undefined, ...["ew", "ns", "nesw", "nwse"].map(layout => ({ seed: "way" + layout, layout, n: 3 }))]) {
    const g = E.newGame({ seed: 208, map });
    const sea = [];
    for (let y = 0; y < E.SCENARIO.h; y++) for (let x = 0; x < E.SCENARIO.w; x++) if (E.tileAt(x, y) === "sea") sea.push([x, y]);
    const walk = (u, ok) => E.moveCells(g, u).forEach(c => { if (c[0] === u.x && c[1] === u.y) return; n++;
      const w = E.moveRoute(g, u, c), steps = w.length - 1;
      if (w[0].join() !== [u.x, u.y].join() || w[steps].join() !== c.join() || steps > E.moveAllowance(g, u) || w.some((q, i) => i && E.dist(q[0], q[1], w[i - 1][0], w[i - 1][1]) !== 1) || !w.every(ok)) bad++;
      if (steps > E.dist(u.x, u.y, c[0], c[1])) bent++; });
    const boat = E.addUnit(g, "china", "boat", sea[0]); sea.forEach(c => { boat.x = c[0]; boat.y = c[1]; walk(boat, q => E.tileAt(q[0], q[1]) === "sea"); });
    for (const [s, t] of [["usa", "patriot"], ["china", "hq9"], ["usa", "redhorse"], ["china", "decoy"]]) { const m = Object.values(g.bases).find(b => b.side === s), u = E.addUnit(g, s, t, [m.x, m.y]);
      walk(u, q => E.tileAt(q[0], q[1]) !== "sea"); E.moveCells(g, u).slice().forEach(c => { const p = { ...u, x: c[0], y: c[1] }; walk(p, q => E.tileAt(q[0], q[1]) !== "sea"); }); } }
  ok(n > 1000 && bad === 0 && bent > 0, `every ground and boat route is one cell at a time over cells it may use (${n} moves, ${bent} go around)`);
  const g = E.newGame({ seed: 209 }), f = g.units.find(u => u.type === "f35"), to = E.moveCells(g, f).find(c => E.dist(f.x, f.y, c[0], c[1]) === 4);
  ok(E.moveRoute(g, f, to).length === 5, "an aircraft still flies straight");
  const s = g.units.find(u => u.type === "patriot"), t2 = E.moveCells(g, s).find(c => E.dist(s.x, s.y, c[0], c[1]) === 2), r = E.resolve(g, { usa: { units: { [s.id]: { to: t2 }, [f.id]: { to } } } });
  const ev = id => r.events.find(e => e.k === "move" && e.unit === id);
  ok(ev(s.id).way.length >= 3 && !ev(f.id).way && globalThis.SFPlan.snap(r.state, r.events).way[s.id].length >= 3, "the day's log and the debrief carry the ground route"); }

// An enemy that runs out of fuel in plain sight goes down on the other side's map too (Captain Russell, 25 Dec 2026: a jet his
// fighter was shooting at had vanished); out of sight, nobody is told, unless the A2 tracks it
{ const lone = (x, y, mark) => { const g = E.newGame({ seed: 5, perks: "map" }); g.units = []; g.turn = 4; Object.keys(g.bases).forEach(k => { if (g.bases[k].kind !== "main") delete g.bases[k]; });
    E.addUnit(g, "usa", "e3", [11, 6]).parked = false; const j = E.addUnit(g, "china", "j35", [x, y]); j.parked = false;
    const u = { units: {}, mark: mark ? [j.id] : [], approve: mark ? { ["mark:" + j.id]: true } : {} };
    const r = E.resolve(g, { usa: u, china: { units: mark ? { [j.id]: { to: [7, 4] } } : {} } });
    return [r.events.some(e => e.k === "lost" && e.unit === j.id), E.eventsFor(r.state, r.events, "usa").some(e => e.k === "lost" && e.unit === j.id)]; };
  ok(String(lone(8, 8)) === "true,true" && String(lone(6, 10)) === "true,false" && String(lone(11, 4, true)) === "true,true", "an enemy out of fuel is seen going down only by a side that has it in sight or tracks it " + [lone(8, 8), lone(6, 10), lone(11, 4, true)].join(" ")); }

// Messages between the White Cell laptop and the seats (Captain Russell, 24 Dec 2026): PeerJS refuses a JSON message of
// 16,300 bytes or more, so net.js must split big ones, in both directions, and put them back together. The second time
// round both ends can zip (2 Jan 2027): a big one goes to the seat zipped, and nothing may overtake it on the way
{ const sent = [];
for (const zip of [false, true]) { let refused = 0, bytes = 0; const hosts = {};
  const emitter = () => { const f = {}; return { on: (k, fn) => { (f[k] = f[k] || []).push(fn); }, emit: (k, v) => (f[k] || []).forEach(fn => fn(v)) }; };
  class Peer { constructor(id) { Object.assign(this, emitter()); this.open = true; if (typeof id === "string") hosts[id] = this; }
    connect(id) { const a = emitter(), b = emitter(); a.open = b.open = true; a.close = b.close = () => {};
      const link = (to) => (m) => { const s = JSON.stringify(m); const n = new TextEncoder().encode(s).length; if (to === a) bytes += n; if (n >= 16300) refused++; else to.emit("data", JSON.parse(s)); };
      a.send = link(b); b.send = link(a); hosts[id].emit("connection", b); this.conn = a; return a; } }
  let last; const box = { Peer: class extends Peer { constructor(...x) { super(...x); last = this; } }, location: { search: "" }, document: { addEventListener() {}, visibilityState: "visible" },
    addEventListener() {}, setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, TextEncoder, console, ...(zip ? { CompressionStream, DecompressionStream, Response, btoa, atob } : {}) };
  box.window = box; vm.createContext(box); vm.runInContext(fs.readFileSync(new URL("../storm-front/net.js", import.meta.url), "utf8"), box);
  const atHost = [], atSeat = [], pause = (ms) => new Promise(r => setTimeout(r, ms)); await pause(zip ? 60 : 0);
  const H = box.SFNet.host("ABCD", { onMsg: (cid, m) => atHost.push(m) });
  const S = box.SFNet.join("ABCD", "c1", { onMsg: m => atSeat.push(m), onOpen() {}, onStatus() {} });
  last.emit("open"); last.conn.emit("open");
  const msgs = [{ t: "hi" }, { t: "state", s: "x".repeat(17000) }, { t: "state", s: '"\\'.repeat(30000) }, { t: "state", s: "\u4e2d".repeat(40000) }, { t: "state", s: "y".repeat(900000) }];
  msgs.forEach(m => S.send(m)); msgs.forEach(m => H.send("c1", m));
  const own = { t: "state", mine: ["usa:A3"] }, more = { view: "v".repeat(20000), draft: { n: 1 } }, want = msgs.concat([{ ...structuredClone(own), ...structuredClone(more) }, { t: "err", text: "after it" }]);
  H.send("c1", own, more); more.draft.n = 2; H.send("c1", { t: "err", text: "after it" });
  for (let i = 0; i < 200 && zip && atSeat.length < want.length; i++) await pause(10);
  sent.push(bytes);
  ok(refused === 0 && JSON.stringify(atHost) === JSON.stringify(msgs) && JSON.stringify(atSeat) === JSON.stringify(want), (zip ? "zipped, " : "") + "big messages arrive whole both ways, in order, under PeerJS's size limit"); }
  ok(sent[1] < sent[0] / 10, "zipping really happened: " + sent.join(" bytes, then ")); }

// Combat review (Captain Russell, 26 Dec 2026): Main Base 6, bombers move 4, and the talents and tankers that were weak
{
  const SF = require("../storm-front/data.js");
  ok(E.BASE_HP.main === 6 && E.BASE_HP.forward === 3 && Math.ceil(E.BASE_HP.main / 2) === 3, "a Main Base has 6 hit points: three full bomber hits");
  ok(SF.UNITS.b2.move === 4 && SF.UNITS.h6k.move === 4 && SF.UNITS.h6k.salvos === 1, "both bombers move 4, and an H-6K still carries one salvo");
  for (const [s, k, t] of [["usa", "mobility", "c17"], ["china", "delivery", "y20"]]) {
    const g = E.newGame({ seed: 7 }), n = () => g.units.filter(u => u.side === s && u.type === t && u.alive).length, z = n(), U3 = SF.UPGRADES[k];
    g.research[s] = 1; if (U3.req) { g.upgrades[s].done[U3.req] = 1; } ok(E.learn(g, s, k) && n() === z + 1, SF.UPGRADES[k].name + " brings one " + SF.UNITS[t].name + " at once"); }
  { const g = E.newGame({ seed: 7 }), can = () => E.unlocked(g, "china", "unit:df26"), n = g.units.length, at = E.siteCells(g, "china", "sqops"); g.research.china = 1;
    g.buildings = [];
    E.addBuilding(g, "china", "adsite", at[0][0], at[0][1], "cn-main", 0); ok(!can() && E.learn(g, "china", "tel") && g.units.length === n && !can() && E.missingOf(g, "china", "unit:df26") === "wsa", "the DF-26 talent hands no battery over, and an Air Defense Site alone can't make one");
    E.addBuilding(g, "china", "wsa", at[1][0], at[1][1], "cn-main", 0); ok(can() && E.itemSeat("unit:df26") === "A4/A7", "with a Weapons Storage Area too, the A4/A7 can ask for one"); }
  { const g = E.newGame({ seed: 8 }); ok(E.outpostCost(g, "usa") === 5 && E.outpostCost(g, "china") === 5, "an Outpost costs 5"); g.upgrades.usa.done.rapidbase = 1; ok(E.outpostCost(g, "usa") === 3 && E.outpostCost(g, "china") === 5, "Rapid base build makes it 3, for the USA only"); }
  // a tanker hit today still gives today's fuel; one already damaged gives none
  const setup = (seed, hp) => { const g = E.newGame({ seed }); g.units = g.units.filter(u => u.side === "usa" && ["f22", "kc46"].includes(u.type) || u.side === "china" && u.type === "hq9");
    const tk = g.units.find(u => u.type === "kc46"), f = g.units.find(u => u.type === "f22"), sams = g.units.filter(u => u.type === "hq9"); g.units = [tk, f, sams[0]];
    Object.assign(tk, { x: 6, y: 5, parked: false }); if (hp) tk.hp = hp; Object.assign(f, { x: 8, y: 3, parked: false }); Object.assign(sams[0], { x: 4, y: 5, mode: "rapid" }); for (const k of ["usa-north", "usa-south"]) delete g.bases[k]; return { g, tk, f }; };
  let hit = null;
  for (let sd = 1; sd < 200 && !hit; sd++) { const q = setup(sd), r = E.resolve(q.g, {}).state, u = id => r.units.find(w => w.id === id); if (u(q.tk.id).alive && u(q.tk.id).hp === 1) hit = u(q.f.id); }
  ok(hit && hit.alive, "a tanker damaged today still refuels its fighter that day");
  { const q = setup(3, 1), r = E.resolve(q.g, {}).state; ok(!r.units.find(w => w.id === q.f.id).alive, "a tanker that was already damaged refuels no one"); }
}

// Global Reach, Hardened shelters, Fuel farm and Radar site (Captain Russell, 26 Dec 2026)
{
  const SF = require("../storm-front/data.js"), reach = Object.keys(SF.UPGRADES).filter(k => SF.UPGRADES[k].branch === "reach");
  ok(reach.join() === "mobility,rapidbase,boom,lift" && reach.every((k, i) => SF.UPGRADES[k].req === reach[i - 1]) && !SF.UPGRADES.lift.unit && SF.UPGRADES.rapidbase.art === "b-ace", "Global Reach: the second C-17 first, then Rapid base build, Tanker boom and Strategic airlift");
  const g = E.newGame({ seed: 12 }), cat = E.catalog(g, "usa").concat(E.catalog(g, "china"));
  ok(!E.BUILDINGS.shelters && !cat.some(c => c.item === "bld:shelters") && cat.filter(c => c.item === "bld:radar").every(c => c.cost === 2), "no Hardened shelters on sale, and a Radar site costs 2");
  { const h = structuredClone(g); h.buildings.push({ id: "old", kind: "shelters", side: "usa", place: "usa-main", x: h.bases["usa-main"].x, y: h.bases["usa-main"].y, alive: true }); ok(!E.buildings(h, "usa").some(b => b.kind === "shelters") && !!E.resolve(h, {}).state, "an old save with a shelter still plays"); }
  for (const [s, t] of [["usa", "f22"], ["china", "j20"]]) {
    const h = E.newGame({ seed: 12 }), b = h.bases[s === "usa" ? "usa-main" : "cn-main"], u = h.units.find(q => q.side === s && q.type === t); Object.assign(u, { x: b.x, y: b.y, parked: true });
    const far = () => Math.max(...E.moveCells(h, u).map(c => E.dist(u.x, u.y, c[0], c[1]))), m = SF.UNITS[t].move, r = SF.UNITS[t].reach, at = E.moveCells(h, u).find(c => !E.fieldAt(h, s, c[0], c[1]));
    const m0 = E.moveAllowance(h, u), r0 = E.fuelCheck(h, u, at).reach; h.buildings.push({ id: "ff", kind: "fuelfarm", side: s, place: b.id, x: b.x, y: b.y, alive: true });
    ok(m0 === m && r0 === r && E.moveAllowance(h, u) === m + 2 && E.fuelCheck(h, u, at).reach === r + 2 && far() > m0, "Fuel farm: a " + t + " that launches from it moves 2 more and has 2 more fuel range");
    /* it flies out past its normal fuel range on the farm's fuel and lives; the next day, already in the air, the extra is gone */
    const nf = c => Math.min(...E.fieldCells(h, s).map(f => E.dist(c[0], c[1], f[0], f[1]))), out = E.moveCells(h, u).filter(c => nf(c) > r).sort((p, q) => nf(q) - nf(p))[0];
    ok(!!out, t + ": the farm puts cells past its normal fuel range in reach"); h.units = [u];
    const z = E.resolve(h, { [s]: { units: { [u.id]: { to: out } } } }).state, u2 = z.units[0];
    ok(u2.alive && u2.x === out[0] && u2.y === out[1], t + ": it holds " + nf(out) + " cells out the day it launches");
    ok(E.moveAllowance(z, u2) === m && !E.resolve(z, {}).state.units[0].alive, t + ": the day after it is back to normal and runs dry if it stays");
  }
}

// Radar site: 3 tiles, stealth aircraft included (Captain Russell, 27 Dec 2026)
for (const [s, foe, jets] of [["usa", "china", ["j20", "h6k"]], ["china", "usa", ["f22", "f35", "b2"]]]) {
  const g = E.newGame({ seed: 12 }), b = g.bases[s === "usa" ? "usa-main" : "cn-main"]; g.units = [];
  const put = (t, n) => { const c = []; for (let x = 0; x < 16; x++) for (let y = 0; y < 14; y++) if (E.dist(b.x, b.y, x, y) === n) c.push([x, y]); const u = E.addUnit(g, foe, t, c[0]); u.parked = false; return u; };
  for (const t of jets) {
    g.units = []; g.buildings = []; const near = put(t, 3), far = put(t, 4), seen = () => E.visibility(g, s).units;
    const before = seen(); g.buildings.push({ id: "rd", kind: "radar", side: s, place: b.id, x: b.x, y: b.y, alive: true }); const after = seen();
    ok(!before[near.id] && after[near.id] && !after[far.id], "a " + s + " Radar site sees a " + t + " 3 tiles away, and not at 4");
  }
}

// Full game review (Captain Russell, 1 Jan 2027): what about 200 matches of random orders turned up, and the odd cases
{
  // a ramp that finishes under an aircraft parks it (it stayed in the air over its own ramp, with no repair or reload)
  for (const [s, t] of [["usa", "f35"], ["china", "j35"]]) {
    const g = real({ seed: 21 }), b = g.bases[s === "usa" ? "usa-main" : "cn-main"], at = E.siteCells(g, s, "sqops")[0], u = g.units.find(q => q.side === s && q.type === t), crew = g.units.find(q => q.side === s && E.UNITS[q.type].eng);
    Object.assign(crew, { x: at[0], y: at[1] }); Object.assign(u, { x: at[0], y: at[1], parked: false });
    const r = E.resolve(g, { [s]: { units: { [crew.id]: { site: "sqops" } } } }).state, v = E.unitById(r, u.id);
    ok(E.buildings(r, s, "sqops").length === 1 && E.fieldAt(r, s, at[0], at[1]) === b.id && v.alive && v.parked, "a ramp that opens under a " + t + " parks it");
  }
  // one aircraft to an open tile, whatever chain of moves is asked for: a stays, b is sent to a's tile, c to b's
  { const g = E.newGame({ seed: 22 }), j = g.units.filter(u => u.side === "usa" && E.isAir(u)).slice(0, 4), spot = [[8, 5], [9, 5], [10, 5], [11, 5]]; j.forEach((u, i) => Object.assign(u, { x: spot[i][0], y: spot[i][1], parked: false }));
    for (const order of [[0, 1, 2, 3], [3, 2, 1, 0], [2, 0, 3, 1]]) {
      const units = {}; order.forEach(i => { if (i) units[j[i].id] = { to: spot[i - 1] }; });
      const v = E.validate(g, "usa", { units }); ok(!Object.values(v.orders.units).some(o => o.to) && v.errors.length === 3 && v.errors.every(e => /already ends the day in that tile/.test(e)), "a line of aircraft behind one that stays put all stay put " + v.errors.join(" | ")); }
    const go = E.validate(g, "usa", { units: { [j[3].id]: { to: spot[2] }, [j[2].id]: { to: spot[1] }, [j[1].id]: { to: spot[0] }, [j[0].id]: { to: [7, 5] } } });
    ok(!go.errors.length && j.every(u => go.orders.units[u.id].to), "and they all move up when the first one does"); }
  // an airlifter shot down takes its infantry along: both count
  { let shot = null;
    for (let sd = 1; sd < 60 && !shot; sd++) { const g = E.newGame({ seed: sd }), c = g.units.find(u => u.type === "c17"), q = pack(g, c), h = g.units.find(u => u.type === "hq9"); g.units = [c, q, h]; Object.assign(c, { x: 6, y: 5, parked: false, hp: 1 }); q.x = 6; q.y = 5; Object.assign(h, { x: 5, y: 5 });
      const vp = g.vp.china, r = E.resolve(g, {}); if (!E.unitById(r.state, c.id).alive && r.events.some(e => e.k === "kill" && e.unit === c.id)) shot = { gone: !E.unitById(r.state, q.id).alive, pts: r.events.filter(e => e.k === "kill").reduce((n, e) => n + (e.vp || 0), 0), n: r.events.filter(e => e.k === "kill").length }; }
    ok(shot && shot.gone && shot.n === 2 && shot.pts === Math.ceil(E.UNITS.c17.cost / 4) + Math.ceil(E.UNITS.garrison.cost / 4), "a C-17 shot down loses the infantry aboard, and both score " + JSON.stringify(shot)); }
  // the last day: an island the enemy contests pays neither its 2 points nor the 8 at the end
  { const last = foe => { const g = E.newGame({ seed: 23 }), isl = E.SCENARIO.islands.find(i => i.id === "center"), c = isl.cells[0]; g.turn = g.turns; g.units = []; E.addOutpost(g, "usa", c[0], c[1]); g.vp = { usa: 0, china: 0 };
      if (foe) { const j = E.addUnit(g, "china", "j20", [c[0] - 1, c[1]]); j.parked = false; } const r = E.resolve(g, {}).state; return r.over && r.vp.usa; };
    ok(last(false) === 10 && last(true) === 0, "a contested island pays nothing on the last day, its 8 points at the end included " + last(false) + " " + last(true)); }
}

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
