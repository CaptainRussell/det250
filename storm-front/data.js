/* Storm Front (Storm HQ, Det 250): units and the first scenario.
   Plain data, read by engine.js in the browser and in Node (tools/storm-front-test.mjs).
   Every number is a starting value, to be tuned in playtests (Captain Russell, 12 Dec 2026).
   The combat math that uses these numbers is written up in storm-front/COMBAT.md.

   Unit fields
   name, side ("usa" | "china"), role, seat (A2, A3, DIRMOBFOR, A4/A7, A6), cost (supply; China's
   economy trait takes 1 off when it buys, 2 at least), hp (hit points), kind ("air" | "ground" |
   "space" | "cyber"), move (cells a turn, 8 directions), reach (an airborne aircraft must end its
   turn within this many cells of a friendly base, or next to a tanker that refuels it), see (cells it
   sees ordinary units), seeStealth (cells it sees stealth units), stealth (0 none, 1 stealthy,
   2 very low observable: every sensor sees it 1 cell closer than other stealth units),
   aa (air-to-air step 0 to 5), aaRange (cells it shoots from), evade (taken off an attacker's step),
   strike (strike step), dmg (damage a strike does), salvos (cruise missile salvos it carries),
   salvoRange, salvoStealth (SAMs shoot at it at -1), refuel (aircraft it refuels a turn),
   carry (loads it flies a turn), sam (SAM step), samRange, samShots (shots at aircraft a turn),
   intercepts (shots at missiles a turn), vsMissile (added to its step against missiles),
   multirole (picks an air-to-air or strike loadout each turn), later (built in a later week). */
(function (root) {
"use strict";

var UNITS = {
  /* ---- A3 Combat Ops: air superiority ---- */
  f22:  {name:"F-22 Raptor", short:"F-22", side:"usa", role:"Air superiority", seat:"A3", cost:7, hp:2, kind:"air",
         move:4, reach:4, see:2, seeStealth:1, stealth:2, aa:5, aaRange:1, evade:2, strike:1, dmg:1},
  j20:  {name:"J-20 Mighty Dragon", short:"J-20", side:"china", role:"Air superiority", seat:"A3", cost:6, hp:2, kind:"air",
         move:5, reach:5, see:2, seeStealth:1, stealth:1, aa:4, aaRange:2, evade:1, strike:2, dmg:1},
  /* ---- A3: stealth multirole ---- */
  f35:  {name:"F-35A Lightning II", short:"F-35A", side:"usa", role:"Stealth multirole", seat:"A3", cost:6, hp:2, kind:"air",
         move:4, reach:4, see:2, seeStealth:2, stealth:1, aa:4, aaRange:1, evade:1, strike:4, dmg:1, multirole:true},
  j35:  {name:"J-35A", short:"J-35A", side:"china", role:"Stealth multirole", seat:"A3", cost:5, hp:2, kind:"air",
         move:4, reach:4, see:1, seeStealth:1, stealth:1, aa:3, aaRange:1, evade:1, strike:4, dmg:1, multirole:true},
  /* ---- A3: bombers ---- */
  b2:   {name:"B-2 Spirit", short:"B-2", side:"usa", role:"Bomber", seat:"A3", cost:9, hp:3, kind:"air",
         move:3, reach:8, see:1, seeStealth:1, stealth:1, aa:0, evade:0, strike:3, dmg:2, salvos:2, salvoRange:4, salvoStealth:true},
  h6k:  {name:"H-6K", short:"H-6K", side:"china", role:"Bomber", seat:"A3", cost:5, hp:3, kind:"air",
         move:3, reach:6, see:1, seeStealth:1, stealth:0, aa:0, evade:0, strike:2, dmg:2, salvos:1, salvoRange:6, salvoStealth:false},
  /* ---- DIRMOBFOR: tankers and airlift ---- */
  kc46: {name:"KC-46A Pegasus", short:"KC-46", side:"usa", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:3, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  yy20: {name:"YY-20A", short:"YY-20", side:"china", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:3, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  c17:  {name:"C-17 Globemaster III", short:"C-17", side:"usa", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:4, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:1},
  y20:  {name:"Y-20 Kunpeng", short:"Y-20", side:"china", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:4, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:1},
  /* ---- A2 ISR ---- */
  e3:   {name:"E-3G Sentry", short:"E-3G", side:"usa", role:"Early warning", seat:"A2", cost:5, hp:2, kind:"air",
         move:3, reach:6, see:3, seeStealth:2, stealth:0, evade:0},
  kj500:{name:"KJ-500", short:"KJ-500", side:"china", role:"Early warning", seat:"A2", cost:5, hp:2, kind:"air",
         move:3, reach:6, see:3, seeStealth:3, stealth:0, evade:0},
  rq4:  {name:"RQ-4 Global Hawk", short:"RQ-4", side:"usa", role:"ISR drone", seat:"A2", cost:3, hp:1, kind:"air",
         move:4, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  wz7:  {name:"WZ-7 Soaring Dragon", short:"WZ-7", side:"china", role:"ISR drone", seat:"A2", cost:3, hp:1, kind:"air",
         move:4, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  /* ---- A4/A7: surface-to-air missiles ---- */
  patriot:{name:"Patriot battery", short:"Patriot", side:"usa", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:1, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, vsMissile:1},
  hq9:  {name:"HQ-9 battery", short:"HQ-9", side:"china", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:1, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, vsMissile:0},
  /* ---- DIRMOBFOR delivers, A4/A7 pays: island garrison ---- */
  garrison:{name:"Island garrison", short:"GAR", side:"both", role:"Garrison", seat:"DIRMOBFOR", cost:2, hp:2, kind:"ground",
         move:0, see:1, seeStealth:1, stealth:0, evade:0},
  /* ---- A6 Cyber and Space ---- */
  kh11: {name:"KH-11", short:"KH-11", side:"usa", role:"Recon satellite", seat:"A6", cost:6, hp:1, kind:"space"},
  yaogan:{name:"Yaogan", short:"Yaogan", side:"china", role:"Recon satellite", seat:"A6", cost:6, hp:1, kind:"space"},
  cmt:  {name:"Cyber Mission Team", short:"CMT", side:"usa", role:"Cyber team", seat:"A6", cost:4, hp:1, kind:"cyber"},
  csf:  {name:"Cyberspace Force team", short:"CSF", side:"china", role:"Cyber team", seat:"A6", cost:4, hp:1, kind:"cyber"},
  /* ---- side-only units, built in week 3 ---- */
  cca:  {name:"CCA wingman", short:"CCA", side:"usa", role:"Drone wingman", seat:"A3", cost:3, hp:1, kind:"air", later:true,
         move:4, reach:4, see:1, seeStealth:1, stealth:1, aa:2, aaRange:1, evade:0},
  df26: {name:"DF-26 battery", short:"DF-26", side:"china", role:"Missile battery", seat:"A3", cost:6, hp:2, kind:"ground", later:true,
         move:0, see:1, seeStealth:1, stealth:0, evade:0}
};

/* Which unit fills each role on each side, in the order the seat screens list them. */
var ROLES = [
  ["Air superiority", "f22", "j20"], ["Stealth multirole", "f35", "j35"], ["Bomber", "b2", "h6k"],
  ["Tanker", "kc46", "yy20"], ["Airlift", "c17", "y20"], ["Early warning", "e3", "kj500"],
  ["ISR drone", "rq4", "wz7"], ["Surface-to-air missiles", "patriot", "hq9"],
  ["Recon satellite", "kh11", "yaogan"], ["Cyber team", "cmt", "csf"]
];

/* Scenario 1. The map is 16 x 12; x runs west (0) to east (15), y north (0) to south (11).
   China holds the west edge, the USA the east edge, mirrored (x becomes 15 - x).
   Sectors are 4 x 4 blocks named by column (A to D, west to east) and row (1 to 3, north to south). */
var SCENARIO = {
  id: "island-chain-1",
  name: "Island Chain",
  w: 16, h: 12, turns: 10,
  income: {main: 6, forward: 2, island: 1},
  satPass: {usa: 1, china: 0},          /* pass on turns where turn % 2 equals this */
  bases: [
    {id:"usa-main",  side:"usa",   kind:"main",    name:"USA Main Base",   x:14, y:5},
    {id:"usa-north", side:"usa",   kind:"forward", name:"USA North Field", x:13, y:2},
    {id:"usa-south", side:"usa",   kind:"forward", name:"USA South Field", x:13, y:9},
    {id:"cn-main",   side:"china", kind:"main",    name:"China Main Base",   x:1, y:5},
    {id:"cn-north",  side:"china", kind:"forward", name:"China North Field", x:2, y:2},
    {id:"cn-south",  side:"china", kind:"forward", name:"China South Field", x:2, y:9}
  ],
  /* Coast cells (land) beside each side's bases; SAMs may stand on land only. */
  coast: {usa: [[15,0,15,11],[14,1,14,10]], china: [[0,0,0,11],[1,1,1,10]]},
  islands: [
    {id:"north",  name:"Banoka Island", short:"Banoka", bonus:"radar", cells:[[7,2],[8,2]],
     note:"Radar site: the holder sees everything within 3 cells of it."},
    {id:"center", name:"Port Selang", short:"Selang", bonus:"port",  cells:[[7,5],[8,5],[7,6],[8,6]], income:2,
     note:"Deep-water port: +2 supply a turn to the holder."},
    {id:"south",  name:"Tavu Atoll", short:"Tavu", bonus:"fuel",  cells:[[7,9],[8,9]],
     note:"Fuel depot: once an airstrip is built (week 3), aircraft refuel and rearm there."}
  ],
  /* Starting force for each side (16 units plus the bomber's 2 salvos): unit type, base. */
  start: {
    usa: [["f22","usa-main"],["f22","usa-main"],["f35","usa-main"],["f35","usa-main"],["b2","usa-main"],
          ["kc46","usa-main"],["kc46","usa-main"],["c17","usa-main"],["e3","usa-main"],
          ["rq4","usa-north"],["rq4","usa-south"],
          ["patriot","usa-main"],["patriot","usa-north"],["patriot","usa-south"],["kh11",null],["cmt",null]],
    china: [["j20","cn-main"],["j20","cn-main"],["j35","cn-main"],["j35","cn-main"],["h6k","cn-main"],
          ["yy20","cn-main"],["yy20","cn-main"],["y20","cn-main"],["kj500","cn-main"],
          ["wz7","cn-north"],["wz7","cn-south"],
          ["hq9","cn-main"],["hq9","cn-north"],["hq9","cn-south"],["yaogan",null],["csf",null]]
  },
  /* Spare salvos waiting at a base, so every bomber starts the war with 2. */
  salvoStock: {"cn-main": 1},
  startSupply: {usa: 0, china: 0}
};

var SF = {UNITS: UNITS, ROLES: ROLES, SCENARIO: SCENARIO};
root.SF_DATA = SF;
if (typeof module !== "undefined" && module.exports) module.exports = SF;
})(typeof window !== "undefined" ? window : globalThis);
