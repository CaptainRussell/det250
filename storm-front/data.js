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
   multirole (picks an air-to-air or strike loadout each turn), wingman (CCA), missile (DF-26: range,
   every (turns between shots), dmg). */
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
  patriot:{name:"Patriot battery", short:"Patriot", tag:"PAC-3", side:"usa", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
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
  /* ---- side-only units (week 3) ---- */
  /* Flies with a fighter (Escort it and end in its cell): +1 to the fighter's odds, and it takes the first hit meant for it. */
  cca:  {name:"CCA wingman", short:"CCA", side:"usa", role:"Drone wingman", seat:"A3", cost:3, hp:1, kind:"air", wingman:true,
         move:4, reach:4, see:1, seeStealth:1, stealth:1, aa:2, aaRange:1, evade:0},
  /* Stands on a Chinese base and fires at a base, a parked aircraft or a building up to 8 cells away, once every 2 turns. */
  df26: {name:"DF-26 battery", short:"DF-26", side:"china", role:"Missile battery", seat:"A3", cost:6, hp:2, kind:"ground",
         move:0, see:1, seeStealth:1, stealth:0, evade:0, missile:{range:8, every:2, dmg:2}},
  /* ---- A6: a decoy looks like a real unit on the enemy's map until it is exposed ---- */
  decoy: {name:"Decoy", short:"Decoy", side:"both", role:"Decoy", seat:"A6", cost:2, hp:1, kind:"decoy"}
};

/* ---------- week 3: the economy ----------
   A4/A7 spends supply on units, buildings, upgrades and one-time items (the buy list); the JFACC approves
   anything over APPROVE supply. Bought units, buildings and decoys arrive at the end of the turn, so they
   are ready the next turn. China's units cost 1 less (2 at least); the USA's upgrades cost 2 less. */
var APPROVE = 6;
/* where: "base" one of your bases; "place" a base or an island your garrison holds; "island" a held island only. */
var BUILDINGS = {
  depot:    {name:"Supply depot", short:"DEP", cost:6, where:"base", text:"+2 supply a turn."},
  shelters: {name:"Hardened shelters", short:"SHL", cost:5, where:"place", text:"Aircraft parked here take half damage from strikes and missiles (rounded down)."},
  maint:    {name:"Maintenance hangar", short:"MX", cost:5, where:"place", text:"Repairs 1 hit point a turn on each aircraft parked here."},
  fuelfarm: {name:"Fuel farm", short:"FUEL", cost:4, where:"place", text:"Aircraft that launch from here move 1 more."},
  munitions:{name:"Munitions storage", short:"MUN", cost:4, where:"base", text:"Adds 1 spare salvo here every 2 turns."},
  radar:    {name:"Radar site", short:"RAD", cost:4, where:"place", text:"Sees 4 cells around it (a base alone sees 2)."},
  airstrip: {name:"Expeditionary airstrip", short:"STRIP", cost:6, where:"island", text:"Aircraft refuel and park on this island while your garrison holds it."},
  hangar:   {name:"Underground hangar", short:"UGH", cost:6, where:"base", side:"china", text:"Aircraft parked here can't be struck, but move 1 less the turn they launch."},
  ace:      {name:"ACE strip", short:"ACE", cost:3, where:"airlift", side:"usa", text:"Set up by DIRMOBFOR's airlift on a held island or your own coast: aircraft refuel and park there. A strike hits one aircraft at a time."}
};
/* Three upgrades per seat (not the JFACC). Ready 2 turns after purchase, one in progress at a time. */
var UPGRADES = {
  sensor:   {seat:"A2", name:"Sensor fusion", cost:8, text:"Drones and early warning jets see 1 cell farther."},
  sigint:   {seat:"A2", name:"Signals intelligence", cost:6, text:"Every enemy SAM set to Active shows on your map."},
  pattern:  {seat:"A2", name:"Pattern analysis", cost:6, text:"Shows which spotted contacts are decoys."},
  lraam:    {seat:"A3", name:"Long-range air-to-air missiles", cost:10, text:"Fighters shoot from 1 cell farther."},
  pods:     {seat:"A3", name:"Advanced targeting pods", cost:8, text:"+1 step on aircraft strikes."},
  mags:     {seat:"A3", name:"Deep magazines", cost:8, text:"Bombers parked at a base or strip reload every salvo each turn."},
  boom:     {seat:"DIRMOBFOR", name:"Tanker boom upgrade", cost:6, text:"Each tanker refuels 2 more aircraft."},
  lift:     {seat:"DIRMOBFOR", name:"Strategic airlift", cost:6, text:"Each airlift carries 2 loads a turn (a garrison and an ACE strip)."},
  farp:     {seat:"DIRMOBFOR", name:"Forward refueling points", cost:8, text:"Aircraft refuel and park on any island you hold."},
  agile:    {seat:"A4/A7", name:"Agile logistics", cost:8, text:"+2 supply a turn."},
  rrr:      {seat:"A4/A7", name:"Rapid runway repair", cost:6, text:"Runway repairs cost 1 and open at the end of the same turn."},
  erint:    {seat:"A4/A7", name:"Extended-range interceptors", cost:8, text:"SAMs reach 3 cells."},
  constellation:{seat:"A6", name:"Satellite constellation", cost:10, text:"Your satellite is overhead every turn."},
  hardnet:  {seat:"A6", name:"Hardened networks", cost:6, text:"Enemy jamming has no effect on you."},
  cybertool:{seat:"A6", name:"Offensive cyber toolkit", cost:6, text:"Blinding the enemy satellite works 70% of the time instead of 40%."}
};
var ITEMS = {
  resupply: {name:"Munitions resupply", cost:3, text:"Refills every bomber's salvos at the end of the turn."},
  surge:    {name:"Surge sortie", cost:3, text:"One aircraft moves twice as far and fires twice this turn, then sits out the next."},
  decoy:    {name:"Decoy", cost:2, text:"A6 places it on your own land; it looks like a real unit to the enemy until an enemy unit is next to it or Pattern analysis exposes it."}
};
/* What a decoy may look like (the side's own types). */
var DECOY_LOOKS = {usa: ["f22", "f35", "b2", "patriot"], china: ["j20", "j35", "h6k", "hq9"]};

/* ---------- week 3: the inject deck ----------
   The game draws one about every other turn at random (seeded), and the White Cell may release the next
   one early. It never picks which: the deck decides. Each takes effect on the turn it is drawn for. */
var INJECTS = [
  {k:"typhoon",   name:"Typhoon", text:"A 3 x 3 area is closed to aircraft this turn."},
  {k:"crater",    name:"Runway cratered", text:"One forward base can't launch until A4/A7 repairs it."},
  {k:"tanker",    name:"Tanker grounded", text:"One tanker is down for maintenance this turn."},
  {k:"gps",       name:"GPS jamming", text:"Strikes and missiles in one sector are at -1 this turn."},
  {k:"comms",     name:"Cyber attack on comms", text:"One team's chat is down this turn; only its JFACC can post."},
  {k:"windfall",  name:"Intel windfall", text:"One team sees every enemy unit in a 4 x 4 area this turn."},
  {k:"defector",  name:"Defector", text:"One team learns an enemy seat's orders from last turn."},
  {k:"roe-home",  name:"ROE change: home bases", text:"Strikes on enemy home bases are now allowed, for the rest of the game."},
  {k:"roe-sector",name:"ROE change: no-strike sector", text:"No strikes or missiles into one sector this turn and next."},
  {k:"shipping",  name:"Civilian shipping", text:"A shipping lane is marked for 3 turns; a strike there costs 5 points."},
  {k:"reinforce", name:"Reinforcements", text:"One team gets 5 supply or a free ISR drone."},
  {k:"satout",    name:"Satellite outage", text:"One team loses its satellite pass for two turns."},
  {k:"fuel",      name:"Fuel shortage", text:"Each tanker refuels one fewer aircraft this turn."}
];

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
     note:"Fuel depot: an airstrip here also rearms bombers, 1 salvo a turn."}
  ],
  /* The drawn map (Captain Russell, 13 Dec 2026: a real looking map over the same grid). Points are in cell units
     (x right, y down; a cell's centre is x+0.5). Drawing only: the engine's land and sea cells above stay the rule,
     and every outline keeps each land cell's centre on land and each sea cell's centre in the sea. The two coasts
     are drawn on purpose unlike each other, so the sides do not look mirrored. */
  terrain: {
    land: [
      {id:"china", pts:[[1.3,-0.6],[1.15,0.35],[1.35,0.85],[1.85,1.15],[2.05,1.6],[2.7,1.8],[3.2,2.2],[3.25,2.7],[2.9,3.1],[2.3,3.15],
        [1.95,3.5],[1.8,4.1],[2.05,4.6],[2.3,5.3],[1.95,5.9],[2.25,6.5],[2.05,7.2],[1.7,7.7],[1.85,8.2],[2.3,8.7],[3.0,8.85],[3.3,9.3],
        [3.1,9.95],[2.6,10.1],[2.0,10.3],[1.8,10.75],[1.2,11.3],[1.05,12.6],[-1,12.6],[-1,-0.6]]},
      {id:"usa", pts:[[14.8,-0.6],[14.75,0.4],[14.4,1.05],[14.05,1.6],[13.6,1.85],[12.85,2.05],[12.7,2.45],[13.0,2.85],[13.7,3.05],
        [14.05,3.4],[13.85,4.0],[14.2,4.6],[13.75,5.2],[13.8,5.8],[14.35,6.3],[14.4,6.9],[13.95,7.4],[13.65,7.9],[13.9,8.4],[13.6,8.75],
        [12.9,8.9],[12.65,9.4],[12.9,9.95],[13.55,10.2],[14.1,10.4],[14.3,10.8],[14.7,11.3],[14.85,12.6],[17,12.6],[17,-0.6]]},
      {id:"north", isle:true, pts:[[6.8,2.7],[7.1,2.15],[7.7,1.95],[8.4,1.85],[9.15,1.95],[9.3,2.3],[8.9,2.8],[8.2,3.0],[7.5,3.2],[7.0,3.15]]},
      {id:"center", isle:true, pts:[[6.75,5.2],[7.2,4.75],[8.0,4.65],[8.7,4.8],[9.25,5.3],[9.2,5.85],[8.8,5.95],[8.8,6.12],[9.3,6.3],
        [9.1,6.9],[8.4,7.3],[7.6,7.25],[7.0,6.95],[6.65,6.3]]},
      {id:"south", isle:true, atoll:true, pts:[[6.85,9.6],[7.05,9.1],[7.6,8.9],[8.3,8.85],[9.0,9.05],[9.25,9.45],[9.05,9.95],[8.4,10.15],[7.6,10.12],[7.05,9.95]],
        lagoon:[[7.75,9.35],[8.1,9.25],[8.35,9.45],[8.2,9.7],[7.85,9.7]]}
    ],
    rivers: [[[-0.5,7.6],[0.4,7.25],[0.9,6.6],[1.55,6.8],[2.2,6.55]], [[16.6,3.4],[15.7,4.15],[15.2,3.75],[14.5,3.95],[14.0,3.75]]],
    roads: [[[2.5,2.5],[1.3,3.8],[1.5,5.5],[1.0,7.5],[2.5,9.5]], [[13.5,2.5],[15.0,3.6],[14.5,5.5],[15.2,7.6],[13.5,9.5]]],
    hills: [[0.45,2.6],[0.7,4.3],[0.35,9.0],[0.8,10.6],[15.45,1.7],[15.6,7.3],[15.25,9.9],[15.55,5.0]],
    shoals: [[5.2,3.7,.7,.3,-20],[10.7,8.3,.8,.32,25],[11.3,1.0,.55,.25,10],[4.2,10.7,.7,.28,-8],[5.6,7.7,.45,.22,40],[10.3,4.4,.4,.2,-30]],
    labels: [["Halvara Sea",5.6,0.75],["Selang Strait",4.9,6.1],["Marau Gulf",10.6,11.55]]
  },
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

/* Pictures in storm-front/art/ (supplied by Captain Russell, 12 Dec 2026; made from his originals by
   tools/storm-front-art.py). A unit's picture is art/<unit key>.webp unless listed in unitArt; "contain" ones are emblems. */
var ART = {
  unitArt: {garrison: {usa: "garrison-usa", china: "garrison-china"}},
  emblem: {cmt: 1, csf: 1},
  buildings: {depot: "b-depot", shelters: "b-shelters", maint: "b-maint", fuelfarm: "b-fuelfarm", munitions: "b-munitions",
    radar: "b-radar", airstrip: "b-airstrip", hangar: "b-hangar", ace: "b-ace"},
  injects: {typhoon: "i-typhoon", crater: "i-crater", tanker: "i-tanker", gps: "i-gps", comms: "i-comms",
    windfall: {usa: "i-windfall-usa", china: "i-windfall-china"}, defector: "i-defector", "roe-home": "i-roe", "roe-sector": "i-roe",
    shipping: "i-shipping", reinforce: "i-reinforce", satout: "i-satout", fuel: "i-fuel"},
  items: {resupply: {usa: "jassm", china: "cj20"}},
  seats: {JFACC: "aoc", A2: "s-a2", A3: "s-a3", DIRMOBFOR: "s-dirmobfor", "A4/A7": "s-a4", A6: "s-a6"},
  salvo: {usa: "jassm", china: "cj20"}
};

var SF = {ART: ART, UNITS: UNITS, ROLES: ROLES, SCENARIO: SCENARIO, APPROVE: APPROVE, BUILDINGS: BUILDINGS, UPGRADES: UPGRADES, ITEMS: ITEMS, DECOY_LOOKS: DECOY_LOOKS, INJECTS: INJECTS};
root.SF_DATA = SF;
if (typeof module !== "undefined" && module.exports) module.exports = SF;
})(typeof window !== "undefined" ? window : globalThis);
