/* Storm Front (Storm HQ, Det 250): units and the first scenario.
   Plain data, read by engine.js in the browser and in Node (tools/storm-front-test.mjs).
   Every number is a starting value, to be tuned in playtests (Captain Russell, 12 Dec 2026).
   The combat math that uses these numbers is written up in storm-front/COMBAT.md.

   Unit fields
   name, side ("usa" | "china"), role, seat (A2, A3, DIRMOBFOR, A4/A7, A6), cost (supply; China's
   economy trait takes 1 off when it buys, 2 at least), hp (hit points), kind ("air" | "ground" |
   "space" | "cyber"), move (cells a day on the hex grid, 6 directions), reach (shown as Fuel range: an airborne aircraft must end its
   turn within this many cells of a friendly field, or within 3 cells of a tanker that refuels it), see (cells it
   sees ordinary units), seeStealth (cells it sees stealth units), stealth (0 none, 1 stealthy,
   2 very low observable: every sensor sees it 1 cell closer than other stealth units),
   aa (air-to-air step 0 to 5), aaRange (cells it shoots from), evade (taken off an attacker's step),
   strike (strike step), dmg (damage a strike does), salvos (cruise missile salvos it carries),
   salvoRange, salvoStealth (SAMs shoot at it at -1), refuel (aircraft it refuels a day),
   carry (loads it flies a day), sam (SAM step), samRange, samShots (shots at aircraft a day),
   intercepts (shots at missiles a day), vsMissile (added to its step against missiles),
   multirole (picks an air-to-air, strike or SEAD loadout), wingman (CCA), missile (DF-26: range,
   every (turns between shots), dmg). */
(function (root) {
"use strict";

var UNITS = {
  /* ---- A3 Combat Ops: air superiority ---- */
  f22:  {name:"F-22 Raptor", short:"F-22", needs:"sqops", side:"usa", role:"Air superiority", seat:"A3", cost:7, hp:2, kind:"air",
         move:4, reach:5, see:2, seeStealth:1, stealth:2, aa:5, aaRange:1, evade:2, strike:1, dmg:1},
  j20:  {name:"J-20 Mighty Dragon", short:"J-20", needs:"sqops", side:"china", role:"Air superiority", seat:"A3", cost:6, hp:2, kind:"air",
         move:5, reach:5, see:2, seeStealth:1, stealth:1, aa:4, aaRange:2, evade:1, strike:2, dmg:1},
  /* ---- A3: stealth multirole ---- */
  f35:  {name:"F-35A Lightning II", short:"F-35A", needs:"sqops", side:"usa", role:"Stealth multirole", seat:"A3", cost:6, hp:2, kind:"air",
         move:4, reach:5, see:2, seeStealth:2, stealth:1, aa:4, aaRange:1, evade:1, strike:4, dmg:1, multirole:true},
  j35:  {name:"J-35A", short:"J-35A", needs:"sqops", side:"china", role:"Stealth multirole", seat:"A3", cost:5, hp:2, kind:"air",
         move:4, reach:5, see:1, seeStealth:1, stealth:1, aa:3, aaRange:1, evade:1, strike:4, dmg:1, multirole:true},
  /* ---- A3: bombers ---- */
  b2:   {name:"B-2 Spirit", short:"B-2", needs:"wsa", side:"usa", role:"Bomber", seat:"A3", cost:9, hp:3, kind:"air",
         move:3, reach:8, see:1, seeStealth:1, stealth:1, aa:0, evade:0, strike:4, dmg:2, salvos:2, salvoRange:4, salvoStealth:true},
  h6k:  {name:"H-6K", short:"H-6K", needs:"wsa", side:"china", role:"Bomber", seat:"A3", cost:5, hp:3, kind:"air",
         move:3, reach:6, see:1, seeStealth:1, stealth:0, aa:0, evade:0, strike:2, dmg:2, salvos:1, salvoRange:5, salvoStealth:false},
  /* ---- DIRMOBFOR: tankers and airlift ---- */
  kc46: {name:"KC-46A Pegasus", short:"KC-46", needs:"amh", side:"usa", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:3, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  yy20: {name:"YY-20A", short:"YY-20", needs:"amh", side:"china", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:3, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  c17:  {name:"C-17 Globemaster III", short:"C-17", needs:"amh", side:"usa", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:1},
  y20:  {name:"Y-20 Kunpeng", short:"Y-20", needs:"amh", side:"china", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:1},
  /* ---- A2 ISR ---- */
  e3:   {name:"E-3G Sentry", short:"E-3G", needs:"isr", side:"usa", role:"Early warning", seat:"A2", cost:5, hp:2, kind:"air",
         move:3, reach:6, see:3, seeStealth:2, stealth:0, evade:0},
  kj500:{name:"KJ-500", short:"KJ-500", needs:"isr", side:"china", role:"Early warning", seat:"A2", cost:5, hp:2, kind:"air",
         move:3, reach:6, see:3, seeStealth:3, stealth:0, evade:0},
  rq4:  {name:"RQ-4 Global Hawk", short:"RQ-4", needs:"isr", side:"usa", role:"ISR drone", seat:"A2", cost:3, hp:1, kind:"air",
         move:5, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  wz7:  {name:"WZ-7 Soaring Dragon", short:"WZ-7", needs:"isr", side:"china", role:"ISR drone", seat:"A2", cost:3, hp:1, kind:"air",
         move:5, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  /* ---- A4/A7: surface-to-air missiles ---- */
  patriot:{name:"Patriot battery", short:"Patriot", needs:"ces", tag:"PAC-3", side:"usa", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:1, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, vsMissile:1, mag:4},
  hq9:  {name:"HQ-9 battery", short:"HQ-9", needs:"ces", side:"china", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:1, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, vsMissile:0, mag:4},
  /* ---- DIRMOBFOR buys, airlifts and moves it, the JFACC approves: island garrison. Bought in Force Development, it
     waits on a base until an airlifter loads it (Captain Russell, 21 Dec 2026: no troops from thin air) ---- */
  garrison:{name:"Island garrison", short:"GAR", needs:"amh", side:"both", role:"Garrison", seat:"DIRMOBFOR", cost:2, hp:2, kind:"ground",
         move:1, islandOnly:true, see:1, seeStealth:1, stealth:0, evade:0},
  /* ---- A6 Communication and Cyber ---- */
  kh11: {name:"KH-11", short:"KH-11", side:"usa", role:"Recon satellite", seat:"A6", cost:6, hp:1, kind:"space"},
  yaogan:{name:"Yaogan", short:"Yaogan", side:"china", role:"Recon satellite", seat:"A6", cost:6, hp:1, kind:"space"},
  cmt:  {name:"Cyber Mission Team", short:"CMT", side:"usa", role:"Cyber team", seat:"A6", cost:4, hp:1, kind:"cyber"},
  csf:  {name:"Cyberspace Force team", short:"CSF", side:"china", role:"Cyber team", seat:"A6", cost:4, hp:1, kind:"cyber"},
  /* ---- side-only units (week 3) ---- */
  /* Flies with a fighter (end the day in its cell, no order needed): +1 to the fighter's odds, and it takes the first hit meant for it. */
  cca:  {name:"CCA wingman", short:"CCA", needs:"sqops", side:"usa", role:"Drone wingman", seat:"A3", cost:3, hp:1, kind:"air", wingman:true,
         move:4, reach:5, see:1, seeStealth:1, stealth:1, aa:2, aaRange:1, evade:0},
  /* Stands on a Chinese base and fires at a base, a parked aircraft or a building up to 8 cells away, once every 2 turns. */
  df26: {name:"DF-26 battery", short:"DF-26", needs:"wsa", side:"china", role:"Missile battery", seat:"A3", cost:6, hp:2, kind:"ground",
         move:0, see:1, seeStealth:1, stealth:0, evade:0, missile:{range:8, every:2, dmg:2}},
  /* ---- A2: a decoy looks like a real unit on the enemy's map until it is hit or the enemy has Pattern analysis ---- */
  decoy: {name:"Decoy", short:"Decoy", side:"both", role:"Decoy", seat:"A2", cost:2, hp:1, kind:"decoy"}
};

/* ---------- week 3: the economy ----------
   Each seat asks for the items on its own Force Development row (units once their building stands, its buildings,
   and its upgrades with research points). Buildings are approved by the A4/A7, upgrades by the A5/A9, and units,
   garrisons, repairs, decoys and the A6's tasks by the JFACC (approverOf in the engine). Bought units, buildings and decoys arrive at the end of the turn, so they are ready the next day.
   China's units cost 1 less (2 at least); the USA's upgrades work the day they are bought (China's the next day). */
/* Ground types (Captain Russell, 13 Dec 2026: shoreline and other tiles change the game). Every rule is a fixed number. */
var TILES = {
  sea:     {name:"Open sea", text:"No effect."},
  coast:   {name:"Coast", text:"Home land. SAMs and decoys can go here."},
  hills:   {name:"High ground", text:"A ground unit here sees 1 cell farther, and a SAM here reaches 1 cell farther."},
  city:    {name:"City", text:"People live here. A strike or missile aimed at this cell costs the side that fires it 2 points, whatever it hits."},
  beach:   {name:"Beach", text:"Open island ground. Airlift can land a garrison here."},
  jungle:  {name:"Jungle", text:"Airlift can't land here. A ground unit here is hidden: enemy sensors see it only from the next cell (a satellite photo still sees it, and a SAM on Enhanced Sensors still gives itself away)."},
  base:    {name:"Air base", text:"Runway, ramp and the base's own radar (sees 2 cells)."}
};
var APPROVE = 0;   /* the JFACC approves every use of supply (Captain Russell, 13 Dec 2026; it was over 6) */
/* where: "base" one of your bases; "place" a base or an island your garrison holds; "island" a held island only. */
/* The tech tree (Captain Russell, 16 Dec 2026: like Command & Conquer, units and upgrades unlock through buildings).
   prod: a production building, one per base; the units it unlocks arrive at the base where it stands. needs: the
   building that must already stand (anywhere on your side) before this one can be bought. Each seat asks for
   its own row's buildings and the A4/A7 approves them. */
var BUILDINGS = {
  sqops:    {name:"Squadron Operations", short:"SQOPS", cost:4, where:"base", prod:"A3", text:"Builds and bases your fighters. Fighters you buy arrive at this base."},
  isr:      {name:"ISR Operations Center", short:"ISR", cost:3, where:"base", prod:"A2", text:"Runs your intelligence, surveillance and reconnaissance. Drones and early warning jets you buy arrive at this base."},
  amh:      {name:"Air Mobility Hangar", short:"AMH", cost:3, where:"base", prod:"DIRMOBFOR", text:"Home of your tankers, airlifters and island garrisons. Those you buy arrive at this base."},
  cyops:    {name:"Cyber Operations Center", short:"CYOC", cost:3, where:"base", prod:"A6", text:"Lets your cyber team do both tasks each day: a Cyber Attack and a Cyber Protection."},
  ces:      {name:"Civil Engineer Squadron", short:"CES", cost:3, where:"base", prod:"A4/A7", text:"Builds and defends your bases. SAM batteries you buy arrive at this base."},
  wsa:      {name:"Weapons Storage Area", short:"WSA", cost:5, where:"base", prod:"A3", needs:"sqops", text:"Stores bombs and cruise missiles. Bombers you buy arrive at this base (and China's DF-26 battery)."},
  /* An Outpost is a small base (Captain Russell, 22 Dec 2026): it becomes an entry in the match's bases when it opens */
  outpost:  {name:"Outpost", short:"OP", cost:5, where:"site", text:"A small base on your coast or an island you hold. +2 supply a day, a runway to refuel and park, and radar out to 2 cells. Up to 3 at a time."},
  depot:    {name:"Supply depot", short:"DEP", cost:6, where:"base", text:"Off sale (kept for old saves). +2 supply a day."},
  shelters: {name:"Hardened shelters", short:"SHL", cost:4, where:"place", needs:"ces", text:"Aircraft parked here take half damage from strikes and missiles (rounded down)."},
  maint:    {name:"Maintenance hangar", short:"MX", cost:4, where:"place", needs:"ces", text:"A damaged squadron that lands here is repaired the same day (elsewhere it needs a full day parked)."},
  fuelfarm: {name:"Fuel farm", short:"FUEL", cost:3, where:"place", needs:"ces", text:"Aircraft that launch from here move 1 more."},
  munitions:{name:"Munitions storage", short:"MUN", cost:3, where:"base", needs:"wsa", text:"Adds 1 spare salvo here every 2 days."},
  radar:    {name:"Radar site", short:"RAD", cost:3, where:"place", needs:"ces", text:"Sees 4 cells around it (a base alone sees 2)."},
  airstrip: {name:"Expeditionary airstrip", short:"STRIP", cost:6, where:"island", needs:"ces", text:"Off sale (an Outpost does its job; kept for old saves). Aircraft refuel and park on this island while your garrison holds it."},
  /* ACE strip (Captain Russell, 21 Dec 2026): the USA's unique building, built by a US garrison on its own island
     (an order on the garrison, 3 supply, JFACC approves), never bought in Force Development */
  ace:      {name:"ACE strip", short:"ACE", cost:3, where:"airlift", side:"usa", text:"Agile Combat Employment: a US garrison builds it on its island. US aircraft refuel and park there while the island is held."},
  hangar:   {name:"Underground hangar", short:"UGH", cost:5, where:"base", needs:"ces", side:"china", text:"Aircraft parked here can't be struck, but move 1 less the day they launch."}
};
/* Upgrades by seat, each asked for by its own seat and approved by the A5/A9 with research points (cost = RP, 2 or 4;
   Captain Russell, 14 Dec 2026). Ready the day after purchase (the USA's the same day); a seat may buy several a day. */
var UPGRADES = {
  sensor:   {seat:"A2", needs:"isr", name:"Sensor fusion", cost:4, text:"Drones and early warning jets see 1 cell farther."},
  sigint:   {seat:"A2", needs:"isr", name:"Signals intelligence", cost:2, text:"Every enemy SAM on Enhanced Sensors shows on your map."},
  pattern:  {seat:"A2", needs:"isr", name:"Pattern analysis", cost:2, text:"Shows which spotted contacts are decoys."},
  lraam:    {seat:"A3", needs:"sqops", name:"Long-range air-to-air missiles", cost:4, text:"Fighters shoot from 1 cell farther."},
  pods:     {seat:"A3", needs:"wsa", name:"Advanced targeting pods", cost:4, text:"Aircraft strikes hit 15 points more often, for example 70% becomes 85%."},
  mags:     {seat:"A3", needs:"wsa", name:"Deep magazines", cost:2, text:"Bombers parked at a base or strip reload every salvo each day."},
  boom:     {seat:"DIRMOBFOR", needs:"amh", name:"Tanker boom upgrade", cost:2, text:"Each tanker refuels 2 more aircraft."},
  lift:     {seat:"DIRMOBFOR", needs:"amh", name:"Strategic airlift", cost:2, text:"Each airlifter carries 2 garrisons, so it can take two islands before it flies back to a base to load more."},
  farp:     {seat:"DIRMOBFOR", needs:"amh", name:"Forward refueling points", cost:4, text:"Aircraft refuel and park on any island you hold."},
  agile:    {seat:"A4/A7", needs:"ces", name:"Agile logistics", cost:4, text:"+2 supply a day."},
  rrr:      {seat:"A4/A7", needs:"ces", name:"Rapid runway repair", cost:2, text:"Runway repairs cost 1 and open at the end of the same day."},
  erint:    {seat:"A4/A7", needs:"ces", name:"Extended-range interceptors", cost:4, text:"SAMs reach 3 cells."},
  constellation:{seat:"A6", needs:"cyops", name:"Satellite constellation", cost:4, text:"Your satellite photo covers two rings around the cell you pick (19 cells) instead of one (7 cells)."},
  hardnet:  {seat:"A6", needs:"cyops", name:"Hardened networks", cost:2, text:"Cyber Protection guards two rings of cells around the cell you pick, not one."}
};
var ITEMS = {
  /* resupply and surge are off sale (catalog in the engine); kept for old saves */
  resupply: {needs:"wsa", name:"Munitions resupply", cost:3, text:"Refills every bomber's salvos at the end of the day."},
  surge:    {needs:"sqops", name:"Surge sortie", cost:3, text:"One aircraft moves twice as far and fires twice today, then sits out the next."},
  decoy:    {name:"Decoy", cost:2, text:"The A2 places it on your own land. It looks like a real unit to the enemy for the whole match, unless it is hit or the enemy has Pattern analysis."}
};
/* What a decoy may look like (the side's own types). */
var DECOY_LOOKS = {usa: ["f22", "f35", "b2", "patriot"], china: ["j20", "j35", "h6k", "hq9"]};

/* ---------- week 3: the inject deck ----------
   The game draws one about every other turn at random (seeded), and the White Cell may release the next
   one early. It never picks which: the deck decides. Each takes effect on the turn it is drawn for. */
var INJECTS = [
  /* Side-neutral and map-based (Captain Russell, 20 Dec 2026): each card lands on a place, and whoever is there feels it. */
  {k:"typhoon",   name:"Typhoon", text:"A storm forms at the map edge and tracks 2 cells a day for 3 days. Aircraft can't end a day in it or launch from under it."},
  {k:"quake",     name:"Earthquake", text:"Every runway within 2 cells of a random spot closes until repaired, either side's."},
  {k:"ash",       name:"Volcanic ash", text:"A drifting ash cloud for 2 days: tankers inside can't refuel, aircraft inside lose 1 fuel range."},
  {k:"gps",       name:"GPS jamming", text:"Strikes and missiles within 2 cells of a drifting spot hit 15 points less often for 2 days."},
  {k:"solar",     name:"Solar storm", text:"For one day both satellite photos are a single cell and both sides' cyber tasks fail."},
  {k:"fishing",   name:"Fishing fleet", text:"Every unit in a sea area is visible to both sides today."},
  {k:"seafog",    name:"Sea fog", text:"In a large area units are seen only from their own cell, and sensors inside are blind, today."},
  {k:"evac",      name:"Civilian evacuation", text:"No strikes or missiles within 2 cells of a city or port, today and next."},
  {k:"shipping",  name:"Shipping lane", text:"A lane opens for 3 days: each island it passes gives its holder +1 supply a day; a strike in the lane costs 5 VP."},
  {k:"cache",     name:"Supply cache", text:"The first side with a garrison alone on a random island gets 5 supply."},
  {k:"debris",    name:"Space debris", text:"Both satellites are out for one day."},
  {k:"depotfire", name:"Depot fire", text:"A fire on one island (the fuel depot, if there is one): no income and no refuel there for 2 days."},
  {k:"monsoon",   name:"Monsoon", text:"No airlift landings on one island for 2 days."},
  {k:"wave",      name:"Rogue wave", text:"Garrisons on one island's beaches lose 1 hit point."}
];

/* Which unit fills each role on each side, in the order the seat screens list them. */
var ROLES = [
  ["Air superiority", "f22", "j20"], ["Stealth multirole", "f35", "j35"], ["Bomber", "b2", "h6k"],
  ["Tanker", "kc46", "yy20"], ["Airlift", "c17", "y20"], ["Early warning", "e3", "kj500"],
  ["ISR drone", "rq4", "wz7"], ["Surface-to-air missiles", "patriot", "hq9"],
  ["Recon satellite", "kh11", "yaogan"], ["Cyber team", "cmt", "csf"]
];

/* Scenario 1. The map is 16 x 14 (two rows added in the south on 22 Dec 2026, Captain Russell:
   the board fills a normal screen's height); x runs west (0) to east (15), y north (0) to south (13).
   China holds the west edge, the USA the east edge. Not mirrored (Captain Russell, 13 Dec 2026): the bases,
   coasts and islands sit differently on each side. Each side has one island near it (Banoka Island near
   China, Tavu Atoll near the USA) and Port Selang, east of centre, sits about as far from each side's
   nearest Outpost. No sectors since 19 Dec 2026: the log names places by
   island, coast or sea (placeOf in the engine). */
var SCENARIO = {
  id: "island-chain-1",
  name: "Island Chain",
  w: 16, h: 14, turns: 10,
  income: {main: 8, forward: 2, island: 1},
  satPass: {usa: 1, china: 0},          /* pass on turns where turn % 2 equals this */
  bases: [
    {id:"usa-main",  side:"usa",   kind:"main",    name:"USA Main Base",   x:14, y:6},
    {id:"cn-main",   side:"china", kind:"main",    name:"China Main Base",   x:1, y:5}
  ],
  /* Each side starts with its Main Base and builds its Outposts (Captain Russell, 22 Dec 2026). These are good sites for
     them, used by the computer staff. */
  spots: {usa: [[14,10],[13,2]], china: [[4,8],[2,2]]},
  /* Each side's home land (x1, y1, x2, y2 boxes) beside its bases; SAMs and decoys may stand on land only.
     China's coast bulges out south of its main base; the USA's juts out at its north and centre. */
  coast: {usa: [[15,0,15,13],[14,0,14,13],[13,3,13,6],[12,4,12,5],[13,2,13,2]], china: [[0,0,0,13],[1,0,1,13],[2,5,2,12],[3,7,3,10],[2,2,2,2],[4,8,4,8]]},
  islands: [
    {id:"north",  name:"Banoka Island", short:"Banoka", bonus:"radar", cells:[[5,2],[6,2]],
     note:"Radar site: the holder sees units within 3 cells of it (stealth units only next to it)."},
    {id:"center", name:"Port Selang", short:"Selang", bonus:"port",  cells:[[8,6],[9,6],[8,7],[9,7]], income:2,
     note:"Deep-water port: 2 extra supply a day on top of the 1 every island gives."},
    {id:"south",  name:"Tavu Atoll", short:"Tavu", bonus:"fuel",  cells:[[10,10],[11,10]],
     note:"Fuel depot: an Outpost or ACE strip here also rearms bombers, 1 salvo a day."}
  ],
  /* Ground that changes play (Captain Russell, 13 Dec 2026: more than land and sea). The rules are in TILES below
     and COMBAT.md. Any other island cell is beach. */
  tiles: {
    hills:  [[1,3],[0,7],[2,9],[1,12],[14,2],[13,5],[15,9],[15,12]],
    city:   [[2,6,"Lianshan"],[14,7,"Port Halden"],[8,7,"Selang town"]],
    jungle: [[6,2],[9,6]]
  },
  /* The drawn map (Captain Russell, 13 Dec 2026: a real looking map over the same grid). Points are in cell units
     (x right, y down; a cell's centre is x+0.5). Drawing only: the engine's land and sea cells above stay the rule,
     and every outline keeps each land cell's centre on land and each sea cell's centre in the sea. */
  terrain: {
    land: [
      {id:"china", pts:[[1.6,-0.6],[1.85,0.4],[1.75,1.2],[2.3,1.6],[2.95,1.85],[3.0,2.5],[2.6,3.0],[1.9,3.2],[1.8,4.0],[2.05,4.5],
        [2.6,4.9],[2.95,5.6],[2.9,6.3],[3.3,6.75],[3.95,7.1],[4.0,7.6],[4.95,7.8],[5.0,8.6],[4.4,9.05],[3.95,9.4],[4.0,10.2],[3.85,10.9],
        [3.15,11.35],[2.95,12.1],[2.85,12.75],[2.25,13.1],[1.85,13.5],[2.0,14.6],[-1,14.6],[-1,-0.6]]},
      {id:"usa", pts:[[13.7,-0.6],[13.75,0.5],[13.9,1.45],[13.25,1.85],[12.85,2.3],[12.9,2.9],[12.95,3.3],[12.3,3.7],[11.95,4.05],[11.9,4.9],
        [12.05,5.75],[12.6,6.05],[12.95,6.4],[13.1,6.9],[13.8,7.15],[13.95,7.6],[13.95,8.3],[13.85,9.3],[13.9,10.2],[13.75,11.0],[13.85,11.8],[13.6,12.4],[13.7,13.1],[13.95,13.7],[13.85,14.6],[17,14.6],[17,-0.6]]},
      {id:"north", isle:true, pts:[[4.75,2.6],[5.0,2.05],[5.6,1.85],[6.3,1.8],[7.0,2.0],[7.25,2.4],[6.9,2.9],[6.2,3.05],[5.5,3.15],[4.95,3.0]]},
      {id:"center", isle:true, pts:[[7.75,6.2],[8.2,5.75],[9.0,5.75],[9.7,5.88],[10.25,6.3],[10.2,6.85],[9.8,6.95],[9.8,7.12],[10.3,7.3],
        [10.1,7.9],[9.4,8.3],[8.6,8.25],[8.0,7.95],[7.65,7.3]]},
      {id:"south", isle:true, atoll:true, pts:[[9.85,10.6],[10.05,10.1],[10.6,9.9],[11.3,9.85],[12.0,10.05],[12.25,10.45],[12.05,10.95],[11.4,11.15],[10.6,11.12],[10.05,10.95]],
        lagoon:[[10.75,10.35],[11.1,10.25],[11.35,10.45],[11.2,10.7],[10.85,10.7]]}
    ],
    rivers: [[[-0.5,7.9],[0.4,7.35],[0.9,6.7],[1.6,6.85],[2.85,6.45]], [[16.6,7.9],[15.7,7.4],[15.2,7.75],[14.5,7.45],[13.95,7.5]]],
    roads: [[[2.5,2.5],[1.3,3.8],[1.5,5.5],[2.4,6.6],[3.3,7.8],[4.5,8.5]], [[13.5,2.5],[14.4,3.6],[13.6,5.0],[14.5,6.5],[14.6,8.0],[14.5,9.5]]],
    shoals: [[4.3,4.6,.7,.3,-20],[11.0,8.6,.8,.32,25],[10.6,1.2,.55,.25,10],[6.0,10.6,.7,.28,-8],[6.4,8.9,.45,.22,40],[11.0,3.4,.4,.2,-30],[8.3,12.6,.65,.27,15]],
    labels: [["Halvara Sea",9.6,0.75],["Selang Strait",5.4,5.9],["Marau Gulf",7.0,13.2]]
  },
  /* Starting force for each side (Captain Russell, 22 Dec 2026: 7 units, so the opening days are about what to build):
     unit type, base. */
  start: {
    usa: [["f22","usa-main"],["c17","usa-main"],["garrison","usa-main"],["rq4","usa-main"],["patriot","usa-main"],["kh11",null],["cmt",null]],
    china: [["j20","cn-main"],["y20","cn-main"],["garrison","cn-main"],["wz7","cn-main"],["hq9","cn-main"],["yaogan",null],["csf",null]]
  },
  salvoStock: {},
  startSupply: {usa: 20, china: 20},
  /* research points for upgrades (Captain Russell, 14 Dec 2026): each side gains this many a day, from day 1 */
  researchFrom: {main: 2, forward: 0}, startResearch: {usa: 3, china: 3}
};

/* Pictures in storm-front/art/ (supplied by Captain Russell, 12 Dec 2026; made from his originals by
   tools/storm-front-art.py). A unit's picture is art/<unit key>.webp unless listed in unitArt; "contain" ones are emblems. */
var ART = {
  unitArt: {garrison: {usa: "garrison-usa", china: "garrison-china"}},
  emblem: {cmt: 1, csf: 1},
  buildings: {outpost: "b-airstrip", depot: "b-depot", shelters: "b-shelters", maint: "b-maint", fuelfarm: "b-fuelfarm", munitions: "b-munitions",
    radar: "b-radar", airstrip: "b-airstrip", hangar: "b-hangar", ace: "b-ace",
    sqops: "b-sqops", isr: "b-isr", amh: "b-amh", cyops: "b-cyops", ces: "b-ces", wsa: "b-wsa"},
  injects: {typhoon: "i-typhoon", crater: "i-crater", tanker: "i-tanker", gps: "i-gps", comms: "i-comms",
    windfall: {usa: "i-windfall-usa", china: "i-windfall-china"}, defector: "i-defector", "roe-home": "i-roe", "roe-sector": "i-roe",
    shipping: "i-shipping", reinforce: "i-reinforce", satout: "i-satout", fuel: "i-fuel",
    quake: "i-quake", ash: "i-ash", solar: "i-solar", fishing: "i-fishing", seafog: "i-seafog", monsoon: "i-monsoon", wave: "i-wave",
    evac: "i-evac", debris: "i-debris", depotfire: "i-depotfire",
    cache: "i-cache"},
  /* Seats, upgrades and one-time items are drawn icons (SVG, made by tools/storm-front-icons.py; Captain Russell,
     13 Dec 2026: no career field badges, each one its own picture that fits the role). */
  items: {resupply: "it-resupply", surge: "it-surge", decoy: "it-decoy"},
  upgrades: {sensor: "u-sensor", sigint: "u-sigint", pattern: "u-pattern", lraam: "u-lraam", pods: "u-pods", mags: "u-mags",
    boom: "u-boom", lift: "u-lift", farp: "u-farp", agile: "u-agile", rrr: "u-rrr", erint: "u-erint",
    constellation: "u-constellation", hardnet: "u-hardnet"},
  seats: {JFACC: "seat-jfacc.svg", A2: "seat-a2.svg", A3: "seat-a3.svg", DIRMOBFOR: "seat-mob.svg", "A4/A7": "seat-a4.svg", A6: "seat-a6.svg", A5: "seat-a5.svg"},
  salvo: {usa: "jassm", china: "cj20"}
};

/* Island bonuses (Captain Russell, 20 Dec 2026: a wide variety, dealt at random to the islands each game).
   Every island also gives +1 supply a day; label is the short line for the ground card, note the full rule.
   The engine deals them in newGame (st.perks) and writes bonus, note and income onto SCENARIO.islands. */
var ISLAND_PERKS = {
  port:      {name:"Deep-water port", label:"Port: +3 supply a day", card:"Port", income:2, note:"Deep-water port: 2 extra supply a day on top of the 1 every island gives."},
  radar:     {name:"Radar site", label:"Radar: sees 3 cells around it", card:"Radar: sees 3 cells around it", note:"Radar site: the holder sees units within 3 cells of it (stealth units only next to it)."},
  fuel:      {name:"Fuel depot", label:"Fuel depot: an Outpost here rearms bombers", card:"An Outpost here rearms bombers", note:"Fuel depot: an Outpost or ACE strip here also rearms bombers, 1 salvo a day."},
  lab:       {name:"Research station", label:"Research station: +1 research a day", card:"Research station", note:"Research station: 1 extra research point a day for the holder."},
  capital:   {name:"Regional capital", label:"Regional capital: the highest daily score", card:"Regional capital", note:"Regional capital: worth 3 VP a day to the holder instead of 2."},
  ground:    {name:"Satellite ground station", label:"Ground station: bigger satellite photo", card:"Bigger satellite photo", note:"Satellite ground station: the holder's satellite photo covers one more ring of cells."},
  cable:     {name:"Cable landing station", label:"Cable station: both cyber tasks each day", card:"Both cyber tasks each day", note:"Undersea cable landing station: the holder's cyber team may do Cyber Attack and Cyber Protection on the same day."},
  stockpile: {name:"Supply stockpile", label:"Stockpile: +6 supply, first holder only", card:"+6 supply, first holder only", note:"Abandoned supply stockpile: 6 supply, once, to the first side to hold the island."}
};
/* Each side's traits and unique pieces, for the Traits tab (Captain Russell, 21 Dec 2026: show the gameplay effects a
   player could not know existed). art: a name under art/ (a trait's own picture, t-<key>; drawn stand-ins until his
   pictures come). Change the engine and SIDES.md with these. */
var TRAITS = {
  usa: [
    {k:"decentral", kind:"Trait", name:"Decentralized execution", art:"t-decentral", text:"A US strike or salvo whose target is gone picks another in reach, or keeps its missile. China's is wasted."},
    {k:"fastres", kind:"Trait", name:"Rapid fielding", art:"t-fastres", text:"A US upgrade works the day it is bought. China's is ready the next day."},
    {k:"patriot", kind:"Trait", name:"Missile defense", art:"patriot", text:"The Patriot stops a cruise missile or DF-26 70% of the time. China's HQ-9 stops 55%."},
    {k:"cca", kind:"Unique unit", name:"CCA wingman", art:"cca", text:"Ends its move with a US fighter: the fighter hits 15 points more often, for example 55% becomes 70%, and the CCA takes the first hit."},
    {k:"ace", kind:"Unique building", name:"ACE strip", art:"b-ace", text:"A US garrison on a held island builds it for 3 supply. US aircraft refuel and park there."}
  ],
  china: [
    {k:"mass", kind:"Trait", name:"Mass production", art:"t-mass.svg", text:"Every Chinese unit costs 1 less supply (2 at least)."},
    {k:"iads", kind:"Trait", name:"Integrated air defense", art:"t-iads", text:"A Chinese SAM fires at any aircraft China sees, and reaches 1 cell farther on a Chinese base."},
    {k:"df26", kind:"Unique unit", name:"DF-26 battery", art:"df26", text:"Fires from a Chinese base at any cell within 8, then fires again every other day."},
    {k:"hangar", kind:"Unique building", name:"Underground hangar", art:"b-hangar", text:"Aircraft parked there can't be struck, but move 1 less the day they launch."}
  ]
};
var SF = {ISLAND_PERKS: ISLAND_PERKS, TRAITS: TRAITS, TILES: TILES, ART: ART, UNITS: UNITS, ROLES: ROLES, SCENARIO: SCENARIO, APPROVE: APPROVE, BUILDINGS: BUILDINGS, UPGRADES: UPGRADES, ITEMS: ITEMS, DECOY_LOOKS: DECOY_LOOKS, INJECTS: INJECTS};
root.SF_DATA = SF;
if (typeof module !== "undefined" && module.exports) module.exports = SF;
})(typeof window !== "undefined" ? window : globalThis);
