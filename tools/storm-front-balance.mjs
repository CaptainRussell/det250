// Storm Front balance runs (week 6): computer staffs play each other to the end, many times over.
//   node tools/storm-front-balance.mjs [games per pairing, default 40] [--md report.md] [--set UNITS.h6k.salvoRange=5 ...]
// --set tries a number change for this run only (nothing is saved), so a tuning idea can be measured first.
// Each side is played by SFBot (storm-front/bot.js) from its own fogged view, in every pairing of the
// three styles (balanced, aggressive, defensive), on fresh seeds. The report shows the win rate by side,
// where the points came from, who held each island, what died and what got bought.
// --easy usa (or china) puts that side's computer staff on Easy.
// --random plays every match on its own random map (storm-front/mapgen.js, seeded by the match) and adds win rates by
// layout and island count; islands are then reported by their bonus, since every map names them differently.
// It is a yardstick, not proof: the bots are simple. Cadet playtests have the last word on balance.
import { createRequire } from "module";
import { writeFileSync } from "fs";
const require = createRequire(import.meta.url);
const SF = require("../storm-front/data.js");
const E = require("../storm-front/engine.js");
globalThis.SFEngine = E;
const Bot = require("../storm-front/bot.js");

const args = process.argv.slice(2);
const N = parseInt(args.find(a => /^\d+$/.test(a)) || "40", 10);
const mdAt = args.indexOf("--md") >= 0 ? args[args.indexOf("--md") + 1] : null;
const STY = Bot.STYLES;
const EASY = args.includes("--easy") ? args[args.indexOf("--easy") + 1] : null;
const RAID = args.includes("--raid") ? args[args.indexOf("--raid") + 1] : null;   // this side sends all its infantry at the enemy Main Base
const RANDOM = args.includes("--random");
const lay = {};                                // random maps: win rate by layout and by island count
const sets = [];
args.forEach((a, i) => { if (a === "--set") sets.push(args[i + 1]); });
for (const st of sets) {          // e.g. UNITS.h6k.salvoRange=5 or SCENARIO.bases.5.x=3
  const [path, val] = st.split("="), keys = path.split("."), last = keys.pop();
  const obj = keys.reduce((o, k) => o[k], SF); obj[last] = JSON.parse(val);
}

const tot = { games: 0, usa: 0, china: 0, draw: 0, vp: { usa: 0, china: 0 }, margin: [], rejected: 0 };
const byBase = { usa: 0, china: 0 }, baseDays = [];   // matches won by destroying a Main Base, and on which day
const src = { usa: {}, china: {} };            // VP by source
const held = { usa: {}, china: {}, none: {} }; // island held at the end
const lost = { usa: {}, china: {} };           // units lost by type
const fuel = { usa: 0, china: 0 };
const buys = { usa: {}, china: {} };
const pair = {};                               // win rate by style pairing
const claims = { first: { usa: [], china: [] }, n: { usa: 0, china: 0 }, lost: { usa: 0, china: 0 }, never: 0 };   // Outposts opened on islands
const fights = { rolls: 0, days: 0 };
const ops = { cyber: [], raids: { usa: 0, china: 0 }, hits: { usa: 0, china: 0 }, byTroops: { usa: 0, china: 0 } };   // the Offensive Cyber Team and infantry on the enemy's coast (28 Dec 2026)
const add = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };

for (const us of STY) for (const cn of STY) {
  const key = us + " vs " + cn; pair[key] = { usa: 0, china: 0, draw: 0 };
  for (let s = 0; s < N; s++) {
    let g = E.newGame({ seed: "bal-" + key + "-" + s, map: RANDOM ? { seed: "map-" + key + "-" + s } : null });
    E.setCoa(g, "usa", Bot.pickCoa(us)); E.setCoa(g, "china", Bot.pickCoa(cn)); E.setPerk(g, "usa", Bot.pickPerk("usa")); E.setPerk(g, "china", Bot.pickPerk("china"));
    /* each staff has its first talent as the match starts, as in a real one */
    E.learn(g, "usa", Bot.pickTalent(us, "usa")); E.learn(g, "china", Bot.pickTalent(cn, "china"));
    while (!g.over) {
      const orders = {};
      for (const side of E.SIDES) {
        const o = Bot.orders(g, side, { seed: s + 1, style: side === "usa" ? us : cn, level: side === EASY ? "easy" : "normal", raid: side === RAID });
        if (E.validate(g, side, o).errors.length) tot.rejected++;
        orders[side] = o;
      }
      g = E.resolve(g, orders).state;
    }
    tot.games++; tot[g.winner]++; if (g.wonBy === "base") { byBase[g.winner]++; baseDays.push(g.turn); } pair[key][g.winner]++;
    tot.vp.usa += g.vp.usa; tot.vp.china += g.vp.china; tot.margin.push(g.vp.usa - g.vp.china);
    const byId = Object.fromEntries(g.units.map(u => [u.id, u]));
    E.useMap(g.map, g.perks);
    const got = {};
    if (g.cyber) ops.cyber.push(g.cyber.turn);
    if (g.wonBy === "base" && g.history[g.history.length - 1].events.some(e => e.k === "ground" && e.hit && /Main Base/.test(e.text))) ops.byTroops[g.winner]++;
    for (const h of g.history) {
      for (const e of h.events) {
        if (e.k === "drop" && / coast\.$/.test(e.text)) ops.raids[e.side]++;
        if (e.k === "ground" && e.hit && /Main Base/.test(e.text)) ops.hits[e.side]++;
      }
      const gd = h.events.filter(e => e.k === "ground"); fights.rolls += gd.length; if (gd.length) fights.days++;
      for (const e of h.events) {
        if (e.k === "build" && e.what === "outpost" && E.islandAt(e.at[0], e.at[1])) { claims.n[e.side]++; if (!got[e.side]) { got[e.side] = 1; claims.first[e.side].push(h.turn); } }
        if (e.k === "basefall" && !e.main && e.at && E.islandAt(e.at[0], e.at[1])) claims.lost[e.side === "usa" ? "china" : "usa"]++;
      }
      for (const sd of E.SIDES) for (const b of (h.orders[sd] || {}).buy || []) add(buys[sd], b.item);
      for (const e of h.events) {
        if (e.k === "kill" && e.vp) add(src[e.side], "kills", e.vp);
        if (e.k === "kill" && e.unit && byId[e.unit] && byId[e.unit].type !== "decoy") add(lost[byId[e.unit].side], byId[e.unit].type);
        if (e.k === "lost" && e.unit && byId[e.unit]) { fuel[byId[e.unit].side]++; add(lost[byId[e.unit].side], byId[e.unit].type); }
        if (e.k === "basefall" && !e.main) add(src[e.side], "Outposts destroyed", e.vp);
        if (e.k === "vp" && /Show of force/.test(e.text)) { add(src[e.side], "Show of force", e.vp); continue; }
        if (e.k === "vp") {
          const why = /at the end/.test(e.text) ? "island at the end" : / claims /.test(e.text) ? "island each turn" : "penalties";
          add(src[e.side], why, e.vp);
        }
      }
    }
    if (!got.usa && !got.china) claims.never++;
    for (const i of E.SCENARIO.islands) add(held[g.islands[i.id].holder || "none"], RANDOM ? "island with " + (i.bonus || "no bonus") : i.name);
    if (RANDOM) for (const k of [E.SCENARIO.layoutName, E.SCENARIO.islands.length + " islands"]) { lay[k] = lay[k] || { usa: 0, china: 0, draw: 0 }; lay[k][g.winner]++; }
  }
}

const pct = n => Math.round(100 * n / tot.games) + "%";
const avg = n => (n / tot.games).toFixed(1);
const sorted = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
const name = k => (E.UNITS[k] && E.UNITS[k].name) || k;
const L = [];
L.push(`# Storm Front balance run`, ``, `${tot.games} computer-run matches (${N} per pairing of the ${STY.length} bot styles), full matches` + (RANDOM ? ", each on its own random map." : ".") + (sets.length ? ` Trying: ${sets.join(", ")}.` : ""), ``);
L.push(`## Who wins`, ``, `| | USA | China | Draw |`, `|---|---|---|---|`, `| All games | ${pct(tot.usa)} | ${pct(tot.china)} | ${pct(tot.draw)} |`);
for (const [k, p] of Object.entries(pair)) { const n = p.usa + p.china + p.draw; L.push(`| ${k} | ${Math.round(100 * p.usa / n)}% | ${Math.round(100 * p.china / n)}% | ${Math.round(100 * p.draw / n)}% |`); }
if (RANDOM) { L.push(`| **Random maps** | | | |`); for (const [k, p] of Object.entries(lay).sort()) { const n = p.usa + p.china + p.draw; L.push(`| ${k} (${n}) | ${Math.round(100 * p.usa / n)}% | ${Math.round(100 * p.china / n)}% | ${Math.round(100 * p.draw / n)}% |`); } }
const m = tot.margin.slice().sort((a, b) => a - b);
L.push(``, `Average score USA ${avg(tot.vp.usa)}, China ${avg(tot.vp.china)}. Median margin (USA minus China) ${m[m.length >> 1]}. Orders the engine rejected: ${tot.rejected}.`, ``);
L.push(`Won by destroying the Main Base: USA ${pct(byBase.usa)}, China ${pct(byBase.china)}` + (baseDays.length ? `, day ${Math.min(...baseDays)} at the earliest, day ${baseDays.sort((a, b) => a - b)[baseDays.length >> 1]} in the middle` : "") + ".", ``);
L.push(`Offensive Cyber Team used in ${pct(ops.cyber.length)}, on day ${ops.cyber.slice().sort((a, b) => a - b)[ops.cyber.length >> 1] || "none"} in the middle. Infantry landings on the enemy coast: USA ${ops.raids.usa}, China ${ops.raids.china}; hits on a Main Base: USA ${ops.hits.usa}, China ${ops.hits.china}; matches infantry finished: USA ${ops.byTroops.usa}, China ${ops.byTroops.china}.`, ``);
L.push(`## Where the points come from (average per game)`, ``, `| Source | USA | China |`, `|---|---|---|`);
for (const k of ["island each turn", "island at the end", "kills", "Outposts destroyed", "Show of force", "penalties"]) L.push(`| ${k} | ${avg(src.usa[k] || 0)} | ${avg(src.china[k] || 0)} |`);
L.push(``, `## Who holds each island at the end`, ``, `| Island | USA | China | Nobody |`, `|---|---|---|---|`);
for (const nm of (RANDOM ? Object.keys(Object.assign({}, held.usa, held.china, held.none)).sort() : E.SCENARIO.islands.map(i => i.name))) L.push(`| ${nm} | ${pct(held.usa[nm] || 0)} | ${pct(held.china[nm] || 0)} | ${pct(held.none[nm] || 0)} |`);
const mid = a => a.length ? a.slice().sort((x, y) => x - y)[a.length >> 1] : "none", day1 = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : "none";
L.push(``, `## Outposts on islands`, ``, `| | USA | China |`, `|---|---|---|`,
  `| Matches where it claimed one | ${pct(claims.first.usa.length)} | ${pct(claims.first.china.length)} |`, `| First claim, average day (middle) | ${day1(claims.first.usa)} (${mid(claims.first.usa)}) | ${day1(claims.first.china)} (${mid(claims.first.china)}) |`,
  `| Opened a match | ${avg(claims.n.usa)} | ${avg(claims.n.china)} |`, `| Lost a match | ${avg(claims.lost.usa)} | ${avg(claims.lost.china)} |`, ``, `Days with a ground fight: ${avg(fights.days)} a match, ${avg(fights.rolls)} attacks. Matches where nobody claimed an island: ${pct(claims.never)}.`);
L.push(``, `## Losses (average per game)`, ``, `| Side | Units lost | Out of fuel | Most lost |`, `|---|---|---|---|`);
for (const sd of E.SIDES) { const t = Object.values(lost[sd]).reduce((a, b) => a + b, 0); L.push(`| ${E.SIDE_NAME[sd]} | ${avg(t)} | ${avg(fuel[sd])} | ${sorted(lost[sd]).slice(0, 4).map(([k, n]) => name(k) + " " + avg(n)).join(", ")} |`); }
L.push(``, `## What the computer staffs bought (per game)`, ``);
for (const sd of E.SIDES) L.push(`- ${E.SIDE_NAME[sd]}: ` + sorted(buys[sd]).slice(0, 8).map(([k, n]) => k.replace(/^\w+:/, "") + " " + avg(n)).join(", "));
const out = L.join("\n") + "\n";
console.log(out);
if (mdAt) writeFileSync(mdAt, out);
