// Storm Front rules engine tests: node tools/storm-front-test.mjs
// Checks the rules in storm-front/COMBAT.md, then plays 300 random games to the end.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
require("../storm-front/data.js");
const E = require("../storm-front/engine.js");

let pass = 0, fail = 0;
function ok(cond, msg) { if (cond) pass++; else { fail++; console.log("FAIL:", msg); } }
const byLabel = (g, side, label) => g.units.find(u => u.side === side && u.label === label);
function place(g, side, label, x, y) { const u = byLabel(g, side, label); u.x = x; u.y = y; u.parked = false; return u; }

// 1. A new game
{
  const g = E.newGame({ seed: 1 });
  ok(g.units.filter(u => u.side === "usa").length === 16 && g.units.filter(u => u.side === "china").length === 16, "16 units a side");
  ok(E.view(g, "usa").enemies.length === 0 && E.view(g, "china").enemies.length === 0, "nobody sees the other side at the start");
  const r = E.resolve(g, {});
  ok(r.state.supply.usa === 10 && r.state.supply.china === 10, "income 10 each on turn 1, got " + JSON.stringify(r.state.supply));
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
  ok(!E.visibility(e, "china", null).units[byLabel(e, "usa", "F-22 1").id], "KJ-500 3 cells away does not see the F-22");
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
  ok(E.odds(g, f, j, "aa", { mainEffort: E.sectorOf(8, 4) }).pct === 85, "main effort adds a step");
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

// 8. ROE: no strikes on enemy bases until an inject allows them
{
  const g = E.newGame({ seed: 8 });
  const b = place(g, "usa", "B-2 1", 6, 5);
  const v = E.validate(g, "usa", { units: { [b.id]: { salvo: { x: 2, y: 2 } } } });
  ok(v.errors.length === 1 && /off limits/.test(v.errors[0]), "home-base salvo refused");
  g.roe.homeStrikes = true;
  ok(E.validate(g, "usa", { units: { [b.id]: { salvo: { x: 2, y: 2 } } } }).errors.length === 0, "allowed after the ROE change");
}

// 9. Garrisons, holding an island, income and points
{
  const g = E.newGame({ seed: 9 });
  const c = place(g, "usa", "C-17 1", 9, 5);
  g.supply.usa = 4;
  const r = E.resolve(g, { usa: { units: { [c.id]: { to: [8, 5], drop: true } } } });
  const s = r.state;
  ok(s.units.some(u => u.type === "garrison" && u.side === "usa"), "garrison landed");
  ok(s.islands.center.holder === "usa", "USA holds the center island");
  ok(s.vp.usa === 1, "+1 VP for holding, got " + s.vp.usa);
  ok(s.supply.usa === 4 - 2 + 10 + 1 + 2, "income adds the island and the port, got " + s.supply.usa);
  // an enemy fighter next to the island stops the hold
  const j = s.units.find(u => u.label === "J-20 1"); j.x = 7; j.y = 4; j.parked = false;
  const r2 = E.resolve(s, {});
  ok(r2.state.islands.center.holder === null, "enemy fighter within 1 cell contests the island");
}

// 9b. Both sides land on one island in the same turn: both get ashore, nobody holds it
{
  const g = E.newGame({ seed: 91 });
  const c = place(g, "usa", "C-17 1", 9, 5), y = place(g, "china", "Y-20 1", 6, 5);
  g.supply.usa = 4; g.supply.china = 4;
  const r = E.resolve(g, { usa: { units: { [c.id]: { to: [8, 5], drop: true } } }, china: { units: { [y.id]: { to: [7, 5], drop: true } } } });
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
  g.units.push({ id: "gx", type: "garrison", side: "china", label: "Garrison 1", hp: 2, x: 8, y: 5, parked: false, alive: true });
  place(g, "usa", "RQ-4 1", 9, 5);
  const r = E.resolve(g, { usa: { units: { [b.id]: { salvo: { x: 8, y: 5, n: 2 } } } } });
  ok(r.events.filter(e => e.k === "launch").length === 2 && byLabel(r.state, "usa", "B-2 1").salvos === 0, "two salvos fired");
}

// 11. Satellite: only on its own turns, reveals a 4 x 4 area
{
  const g = E.newGame({ seed: 11 });
  ok(E.validate(g, "usa", { sat: [0, 4] }).errors.length === 0, "USA satellite overhead on turn 1");
  ok(E.validate(g, "china", { sat: [12, 4] }).errors.length === 1, "China satellite not overhead on turn 1");
  const r = E.resolve(g, { usa: { sat: [0, 4] } });
  ok(Object.keys(r.state.known.usa).length > 0, "the photo shows parked Chinese units");
}


// Week 2: seats, what each side hears, and a seat's stand-in state
{
  const g = E.newGame({ seed: 7 });
  ok(E.SEATS.map(s => s.id).join() === "JFACC,A2,A3,DIRMOBFOR,A4/A7,A6", "six seats, same titles on both sides");
  const own = (seat) => g.units.filter(u => u.side === "usa" && E.seatOrders(seat, u)).map(u => u.type);
  ok(own("JFACC").length === 0, "the JFACC orders no units itself");
  ok(own("A3").includes("f22") && own("A3").includes("b2") && !own("A3").includes("rq4"), "A3 orders fighters and bombers, not drones");
  ok(own("A2").includes("rq4") && own("A2").includes("e3"), "A2 orders the drones and the E-3G");
  ok(own("DIRMOBFOR").includes("kc46") && own("DIRMOBFOR").includes("c17"), "DIRMOBFOR orders tankers and airlift");
  ok(own("A4/A7").includes("patriot"), "A4/A7 orders the SAMs");
  ok(own("A6").length === 0 && E.seatTeam("A6").includes("sat") && E.seatTeam("A6").includes("cyber"), "A6 gives satellite and cyber team orders");
  ok(E.seatTeam("JFACC").join() === "mainEffort" && E.seatTeam("A4/A7").includes("posture"), "team orders split by seat");
  // every unit with a move belongs to exactly one seat
  ok(g.units.filter(u => E.UNITS[u.type].move && E.UNITS[u.type].kind !== "space" && E.UNITS[u.type].kind !== "cyber" && u.type !== "garrison")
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
  ok(usaHeard.every(e => r.events.includes(e)), "eventsFor only filters");
}

// 12. Random games to the end: no crashes, scores stay sane
{
  let games = 0, draws = 0, wins = { usa: 0, china: 0 };
  for (let s = 0; s < 300; s++) {
    let g = E.newGame({ seed: "rand" + s }), rnd = mul(s + 1);
    while (!g.over) {
      const orders = {};
      for (const side of E.SIDES) {
        const o = { units: {} };
        for (const u of g.units.filter(u => u.alive && u.side === side)) {
          const cells = E.moveCells(g, u); if (!cells.length) continue;
          const to = cells[Math.floor(rnd() * cells.length)], c = { to };
          if (E.UNITS[u.type].carry && E.islandAt(to[0], to[1])) c.drop = true;
          if (E.UNITS[u.type].sam) c.mode = rnd() < .8 ? "active" : "silent";
          o.units[u.id] = c;
        }
        o.cyber = rnd() < .5 ? { mode: "jam", sector: E.sectors()[Math.floor(rnd() * 12)] } : { mode: "shield" };
        if (E.satTurn(g, side)) o.sat = [Math.floor(rnd() * 13), Math.floor(rnd() * 9)];
        const v = E.validate(g, side, o);
        if (v.errors.length) { ok(false, "random orders rejected: " + v.errors[0]); }
        orders[side] = o;
      }
      g = E.resolve(g, orders).state;
    }
    games++;
    if (g.winner === "draw") draws++; else wins[g.winner]++;
    ok(g.units.every(u => !u.alive || u.hp > 0), "no living unit at 0 hp");
    ok(g.history.length === 10, "10 turns played");
  }
  console.log(`random games: ${games}, USA ${wins.usa}, China ${wins.china}, draws ${draws}`);
}
function mul(a) { return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

console.log(`${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
