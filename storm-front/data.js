/* Storm Front (Storm HQ, Det 250): units and the first scenario.
   Plain data, read by engine.js in the browser and in Node (tools/storm-front-test.mjs).
   Every number is a starting value, to be tuned in playtests (Captain Russell, 12 Dec 2026).
   The combat math that uses these numbers is written up in storm-front/COMBAT.md.

   Unit fields
   name, side ("usa" | "china"), role, seat (A2, A3, DIRMOBFOR, A4/A7), cost (supply), hp (hit points), kind ("air" | "ground" | "sea" |
   "space"), move (cells a day on the hex grid, 6 directions), reach (shown as Fuel range: an airborne aircraft must end its
   turn within this many cells of a friendly field, or within 3 cells of a tanker that refuels it), see (cells it
   sees ordinary units), seeStealth (cells it sees stealth units), stealth (0 none, 1 stealthy,
   2 very low observable: every sensor sees it 1 cell closer than other stealth units),
   aa (air-to-air step 0 to 5), aaRange (cells it shoots from), evade (taken off an attacker's step),
   strike (strike step), dmg (damage a strike does), salvos (cruise missile salvos it carries),
   salvoRange, salvoStealth (SAMs shoot at it at -1), refuel (aircraft it refuels a day),
   carry (loads it flies a day), sam (SAM step), samRange, samShots (shots at aircraft a day),
   intercepts (shots at missiles a day),
   multirole (picks an air-to-air, strike or SEAD loadout), missile (DF-26: range,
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
         move:5, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  yy20: {name:"YY-20A", short:"YY-20", needs:"amh", side:"china", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  c17:  {name:"C-17 Globemaster III", short:"C-17", needs:"amh", side:"usa", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:1},
  y20:  {name:"Y-20 Kunpeng", short:"Y-20", needs:"amh", side:"china", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:1},
  /* ---- A2 ISR ---- */
  e3:   {name:"E-3G Sentry", short:"E-3G", needs:"isr", side:"usa", role:"Early warning", seat:"A2", cost:5, hp:2, kind:"air",
         move:3, reach:6, see:4, seeStealth:4, stealth:0, evade:0},
  kj500:{name:"KJ-500", short:"KJ-500", needs:"isr", side:"china", role:"Early warning", seat:"A2", cost:5, hp:2, kind:"air",
         move:3, reach:6, see:4, seeStealth:4, stealth:0, evade:0},
  rq4:  {name:"RQ-4 Global Hawk", short:"RQ-4", needs:"isr", side:"usa", role:"ISR drone", seat:"A2", cost:3, hp:1, kind:"air",
         move:5, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  wz7:  {name:"WZ-7 Soaring Dragon", short:"WZ-7", needs:"isr", side:"china", role:"ISR drone", seat:"A2", cost:3, hp:1, kind:"air",
         move:5, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  /* ---- A4/A7: surface-to-air missiles ---- */
  patriot:{name:"Patriot battery", short:"Patriot", needs:"ces", tag:"PAC-3", side:"usa", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:2, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, mag:4},
  hq9:  {name:"HQ-9 battery", short:"HQ-9", needs:"ces", side:"china", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:2, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, mag:4},
  /* ---- DIRMOBFOR buys, airlifts and moves it, the JFACC approves: island garrison. Bought in Force Development, it
     waits on a base until an airlifter loads it (Captain Russell, 21 Dec 2026: no troops from thin air) ---- */
  garrison:{name:"Island garrison", short:"GAR", needs:"amh", side:"both", role:"Garrison", seat:"DIRMOBFOR", cost:2, hp:2, kind:"ground",
         move:1, islandOnly:true, see:1, seeStealth:1, stealth:0, evade:0},
  /* ---- A4/A7: the engineer team that builds Outposts (Captain Russell, 24 Dec 2026: an Outpost takes people and time).
     It drives over its own land or rides an airlifter to an island a garrison holds, then stays put while it builds ---- */
  redhorse:{name:"RED HORSE team", short:"RED HORSE", needs:"ces", side:"usa", role:"Engineer team", seat:"A4/A7", cost:3, hp:2, kind:"ground", eng:true,
         move:2, see:1, seeStealth:1, stealth:0, evade:0},
  cneng:{name:"Airfield engineers", short:"Engineers", needs:"ces", side:"china", role:"Engineer team", seat:"A4/A7", cost:3, hp:2, kind:"ground", eng:true,
         move:2, see:1, seeStealth:1, stealth:0, evade:0},
  /* ---- China's Fishing Fleet perk brings it (Captain Russell, 25 Dec 2026): never bought. It moves over open sea only, and
     the USA may see it but can't fire on it ---- */
  boat: {name:"Fishing boat", short:"Fishing boat", tag:"BOAT", side:"china", role:"Fishing boat", seat:"A2", cost:0, hp:1, kind:"sea", free:true,
         move:3, see:2, seeStealth:1, stealth:0, evade:0},
  /* ---- A2/A6 aims it: the recon satellite ---- */
  kh11: {name:"KH-11", short:"KH-11", side:"usa", role:"Recon satellite", seat:"A2", cost:6, hp:1, kind:"space"},
  yaogan:{name:"Yaogan", short:"Yaogan", side:"china", role:"Recon satellite", seat:"A2", cost:6, hp:1, kind:"space"},
  /* ---- side-only units (week 3) ---- */
  /* Arrives at a Chinese base, drives 1 cell a day over China's own land and fires from where it ends the day at a base, a
     parked aircraft or a building up to 8 cells away, once every 2 turns (Captain Russell, 25 Dec 2026: it moves). */
  df26: {name:"DF-26 battery", short:"DF-26", needs:"wsa", talent:"tel", side:"china", role:"Missile battery", seat:"A3", cost:6, hp:2, kind:"ground",
         move:1, see:1, seeStealth:1, stealth:0, evade:0, missile:{range:8, every:2, dmg:2}},
  /* ---- A2: a decoy looks like a real unit on the enemy's map until it is hit.
     A unit since 23 Dec 2026 (Captain Russell): bought once the ISR Operations Center stands, it arrives at that base and drives over land ---- */
  decoy: {name:"Decoy", short:"Decoy", needs:"isr", side:"both", role:"Decoy", seat:"A2", cost:1, hp:1, kind:"decoy",
         move:3, see:2, seeStealth:1}
};

/* ---------- week 3: the economy ----------
   Each seat asks for the items on its own Force Development row (units once their building stands, its buildings,
   its own). Buildings are approved by the A4/A7, and units,
   garrisons, repairs and the A2/A6's satellite photos by the JFACC (approverOf in the engine). Bought units and buildings arrive at the end of the turn, so they are ready the next day.
   Each side's edges are talents in its own Modernization tree (UPGRADES). */
/* Ground types (Captain Russell, 13 Dec 2026: shoreline and other tiles change the game). Every rule is a fixed number. */
var TILES = {
  sea:     {name:"Open sea", text:"No effect."},
  coast:   {name:"Coast", text:"Home land. SAMs and decoys can move here."},
  hills:   {name:"High ground", text:"A ground unit here sees 1 cell farther, and a SAM here reaches 1 cell farther."},
  city:    {name:"City", text:"People live here. A strike or missile aimed at this cell costs the side that fires it 2 points, whatever it hits."},
  beach:   {name:"Beach", text:"Open island ground. Airlift can land a garrison here."},
  jungle:  {name:"Jungle", text:"A ground unit here is hidden: enemy sensors see it only from the next cell (a satellite photo still sees it, and a SAM on Enhanced Sensors still gives itself away)."},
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
  isr:      {name:"ISR Operations Center", short:"ISR", cost:3, where:"base", prod:"A2", text:"Runs your intelligence, surveillance and reconnaissance. Drones, early warning jets and decoys you buy arrive at this base."},
  amh:      {name:"Air Mobility Hangar", short:"AMH", cost:3, where:"base", prod:"DIRMOBFOR", text:"Home of your tankers, airlifters and island garrisons. Those you buy arrive at this base."},
  ces:      {name:"Civil Engineer Squadron", short:"CES", cost:3, where:"base", prod:"A4/A7", text:"Builds and defends your bases. SAM batteries you buy arrive at this base."},
  wsa:      {name:"Weapons Storage Area", short:"WSA", cost:5, where:"base", prod:"A3", needs:"sqops", text:"Stores bombs and cruise missiles. Bombers you buy arrive at this base (and China's DF-26 battery, once it is researched)."},
  /* An Outpost is a small base (Captain Russell, 22 Dec 2026): it becomes an entry in the match's bases when it opens */
  outpost:  {name:"Outpost", short:"OP", cost:5, where:"team", text:"A small base an engineer team builds on your coast or an island you hold. +2 supply a day, a runway to refuel and park, and radar out to 2 cells. Up to 3 at a time."},
  depot:    {name:"Supply depot", short:"DEP", cost:6, where:"base", text:"Off sale (kept for old saves). +2 supply a day."},
  shelters: {name:"Hardened shelters", short:"SHL", cost:4, where:"place", needs:"ces", text:"Aircraft parked here take half damage from strikes and missiles (rounded down)."},
  maint:    {name:"Maintenance hangar", short:"MX", cost:4, where:"place", needs:"ces", text:"A damaged squadron that lands here is repaired the same day (elsewhere it needs a full day parked)."},
  fuelfarm: {name:"Fuel farm", short:"FUEL", cost:3, where:"place", needs:"ces", text:"Aircraft that launch from here move 1 more."},
  munitions:{name:"Munitions storage", short:"MUN", cost:3, where:"base", needs:"wsa", text:"Adds 1 spare salvo here every 2 days."},
  radar:    {name:"Radar site", short:"RAD", cost:3, where:"place", needs:"ces", text:"Sees 4 cells around it (a base alone sees 2)."},
  airstrip: {name:"Expeditionary airstrip", short:"STRIP", cost:6, where:"island", needs:"ces", text:"Off sale (an Outpost does its job; kept for old saves). Aircraft refuel and park on this island while your garrison holds it."}
};
/* Modernization (Captain Russell, 25 Dec 2026): each side has its own talent tree, worked by the A5/A9 alone. What used to
   be a side's starting traits are talents in it now, so the two trees share nothing. No building, request or approval:
   every rank costs one research point, a side earns a point each time its XP bar fills (SCENARIO.xp), and a pick works at
   once. Three branches a side, four tiers each; req is the talent above, whose every rank comes first. RULE: a tier has the
   same number of ranks in every branch of both sides (tier 2 has two). rk says what each rank does when there are two.
   art is a name under art/. */
var BRANCHES = [
  {k:"air", side:"usa", name:"Air Dominance", seat:"A3"}, {k:"reach", side:"usa", name:"Global Reach", seat:"DIRMOBFOR"},
  {k:"info", side:"usa", name:"Information Advantage", seat:"A2"},
  {k:"rocket", side:"china", name:"Rocket Force", seat:"A3"}, {k:"iads", side:"china", name:"Integrated Air Defense", seat:"A4/A7"},
  {k:"mass", side:"china", name:"Mass", seat:"A5"}
];
var UPGRADES = {
  /* ---- USA: quality and reach ---- */
  cruise:   {side:"usa", branch:"air", ranks:1, art:"tal-cruise", name:"Supercruise", text:"The F-22 and F-35A move 5 cells a day, up from 4."},
  pods:     {side:"usa", branch:"air", ranks:2, req:"cruise", art:"u-pods", name:"Targeting pods", text:"Strikes hit 15% more often.", rk:["Aircraft strikes hit 15% more often. The F-35A goes from 70% to 85%.", "Cruise missiles hit 15% more often too."]},
  swing:    {side:"usa", branch:"air", ranks:1, req:"pods", art:"tal-swing", name:"Swing role", text:"An F-35A can fight other jets and still strike or hit a SAM the same day."},
  firstlook:{side:"usa", branch:"air", ranks:1, req:"swing", art:"tal-firstlook", name:"First look, first shot", text:"US fighters shoot from 2 cells away, up from 1."},
  rapidbase:{side:"usa", branch:"reach", ranks:1, art:"u-rrr", name:"Rapid base build", text:"A RED HORSE team opens an Outpost the same day it starts, not at the end of the next day."},
  boom:     {side:"usa", branch:"reach", ranks:2, req:"rapidbase", art:"u-boom", name:"Tanker boom", text:"Tankers refuel more aircraft, then reach farther.", rk:["Each tanker refuels 3 aircraft a day, up from 2.", "Tankers refuel aircraft 4 cells away, up from 3."]},
  lift:     {side:"usa", branch:"reach", ranks:1, req:"boom", art:"u-lift", name:"Strategic airlift", text:"A C-17 carries any 2 garrisons or RED HORSE teams, up from 1. A SAM battery still flies alone."},
  islbase:  {side:"usa", branch:"reach", ranks:1, req:"lift", art:"b-ace", name:"Island bases", text:"US aircraft land, refuel and park on any island you hold. No Outpost needed."},
  mdef:     {side:"usa", branch:"info", ranks:1, art:"u-erint", name:"Missile defense", text:"Patriots stop missiles 15% more often."},
  sensor:   {side:"usa", branch:"info", ranks:2, req:"mdef", art:"u-sensor", name:"Sensor fusion", text:"Drones, then radar planes, see 1 cell farther.", rk:["Drones see 3 cells, up from 2.", "Radar planes see 5 cells, up from 4."]},
  constellation:{side:"usa", branch:"info", ranks:1, req:"sensor", art:"u-constellation", name:"Satellite constellation", text:"Your satellite image covers 19 cells, up from 7."},
  sigint:   {side:"usa", branch:"info", ranks:1, req:"constellation", art:"u-sigint", name:"Signals intelligence", text:"Every Chinese SAM shows on your map, all the time."},
  /* ---- China: mass and home field ---- */
  tel:      {side:"china", branch:"rocket", ranks:1, art:"tal-tel", name:"DF-26", text:"Unlocks the DF-26 battery in Force Development. It fires at any cell within 8, every other day."},
  sattgt:   {side:"china", branch:"rocket", ranks:2, req:"tel", art:"tal-sattgt", name:"Satellite targeting", text:"Missiles hit 15% more often inside today's satellite image.", rk:["The DF-26 hits 15% more often inside today's satellite image.", "Cruise missiles hit 15% more often inside it too."]},
  heavy:    {side:"china", branch:"rocket", ranks:1, req:"sattgt", art:"tal-heavy", name:"Heavier loads", text:"An H-6K carries 2 cruise missile salvos, up from 1."},
  relaunch: {side:"china", branch:"rocket", ranks:1, req:"heavy", art:"tal-relaunch", name:"Rapid relaunch", text:"The DF-26 fires every day, not every other day."},
  home:     {side:"china", branch:"iads", ranks:1, art:"u-erint-china", name:"Home defense", text:"An HQ-9 on a Chinese base reaches 3 cells, up from 2."},
  netradar: {side:"china", branch:"iads", ranks:2, req:"home", art:"t-iads", name:"Shared radar", text:"HQ-9s fire at aircraft other units see, inside their own reach.", rk:["An HQ-9 can fire at aircraft your drones see, inside its own reach.", "An HQ-9 can fire at aircraft any Chinese unit sees, inside its own reach."]},
  islmsl:   {side:"china", branch:"iads", ranks:1, req:"netradar", art:"garrison-china", name:"Island missiles", text:"Each garrison on an island fires at one US aircraft within 1 cell every day."},
  layered:  {side:"china", branch:"iads", ranks:1, req:"islmsl", art:"tal-layered", name:"Layered defense", text:"An HQ-9 shoots at 3 aircraft a day, up from 2, and refills every night on a base."},
  reserve:  {side:"china", branch:"mass", ranks:1, unit:"j35", art:"tal-reserve", name:"Reserve force", text:"1 extra J-35A joins your Main Base at once."},
  warres:   {side:"china", branch:"mass", ranks:2, req:"reserve", art:"tal-warres", name:"War reserves", text:"More supply every day.", rk:["+1 supply a day.", "+2 supply a day."]},
  massprod: {side:"china", branch:"mass", ranks:1, req:"warres", art:"tal-massprod", name:"Mass production", text:"Every unit costs 1 less supply."},
  swarm:    {side:"china", branch:"mass", ranks:1, req:"massprod", art:"tal-swarm", name:"Swarm", text:"A fighter hits 15% more often with another Chinese fighter in the next cell. The J-20 goes from 70% to 85%."}
};
var ITEMS = {
  /* resupply and surge are off sale (catalog in the engine); kept for old saves */
  resupply: {needs:"wsa", name:"Munitions resupply", cost:3, text:"Refills every bomber's salvos at the end of the day."},
  surge:    {needs:"sqops", name:"Surge sortie", cost:3, text:"One aircraft moves twice as far and fires twice today, then sits out the next."}
};
/* What a decoy may look like (the side's own types); a new one starts as the first. */
var DECOY_LOOKS = {usa: ["patriot", "f22", "f35", "b2"], china: ["hq9", "j20", "j35", "h6k"]};

/* ---------- week 3: the inject deck ----------
   The game draws one about every other turn at random (seeded), and the White Cell may release the next
   one early. It never picks which: the deck decides. Each takes effect on the turn it is drawn for. */
var INJECTS = [
  /* Side-neutral and map-based (Captain Russell, 20 Dec 2026): each card lands on a place, and whoever is there feels it. */
  {k:"typhoon",   name:"Typhoon", text:"A storm forms at the map edge and tracks 2 cells a day for 3 days. Aircraft can't end a day in it or launch from under it."},
  {k:"quake",     name:"Earthquake", text:"Every runway within 2 cells of a random spot closes until engineers repair it, either side's."},
  {k:"ash",       name:"Volcanic ash", text:"A drifting ash cloud for 2 days: tankers inside can't refuel, aircraft inside lose 1 fuel range."},
  {k:"gps",       name:"GPS jamming", text:"Strikes and missiles within 2 cells of a drifting spot hit 15% less often for 2 days."},
  {k:"solar",     name:"Solar storm", text:"For one day both satellite photos are a single cell."},
  {k:"fishing",   name:"Fishing fleet", text:"Every unit in a sea area is visible to both sides today."},
  {k:"seafog",    name:"Sea fog", text:"In a large area units are seen only from their own cell, and sensors inside are blind, today."},
  {k:"evac",      name:"Civilian evacuation", text:"No strikes or missiles within 2 cells of a city, today and next."},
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
  ["Recon satellite", "kh11", "yaogan"]
];

/* Scenario 1. The map is 16 x 14 (two rows added in the south on 22 Dec 2026, Captain Russell:
   the board fills a normal screen's height); x runs west (0) to east (15), y north (0) to south (13).
   China holds the west edge, the USA the east edge. Not mirrored (Captain Russell, 13 Dec 2026): the bases,
   coasts and islands sit differently on each side. Each side has one island near it (Banoka Island near
   China, Tavu Atoll near the USA) and Port Selang in the middle, 6 steps from each default Main Base
   (moved one column west on 24 Dec 2026, Captain Russell: it sat closer to the USA). No sectors since 19 Dec 2026: the log names places by
   island, coast or sea (placeOf in the engine). */
var SCENARIO = {
  id: "island-chain-1",
  name: "Island Chain",
  w: 16, h: 14, turns: 10,             /* days in a match; the White Cell sets 8 to 15 (DAYS in engine.js) */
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
     note:"Radar site: the holder sees every unit within 3 cells of it, stealth aircraft included."},
    {id:"center", name:"Port Selang", short:"Selang", bonus:"port",  cells:[[7,6],[8,6],[7,7],[8,7]], income:2,
     note:"Deep-water port: 2 extra supply a day on top of the 1 every island gives."},
    {id:"south",  name:"Tavu Atoll", short:"Tavu", bonus:"fuel",  cells:[[10,10],[11,10]],
     note:"Fuel depot: an Outpost here also rearms bombers, 1 salvo a day."}
  ],
  /* Ground that changes play (Captain Russell, 13 Dec 2026: more than land and sea). The rules are in TILES below
     and COMBAT.md. Any other island cell is beach. */
  tiles: {
    hills:  [[1,3],[0,7],[2,9],[1,12],[14,2],[13,5],[15,9],[15,12]],
    city:   [[2,6,"Lianshan"],[14,7,"Port Halden"],[7,7,"Selang town"]],
    jungle: [[6,2],[8,6]]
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
      {id:"center", isle:true, pts:[[6.75,6.2],[7.20,5.75],[8.00,5.75],[8.70,5.88],[9.25,6.3],[9.20,6.85],[8.80,6.95],[8.80,7.12],[9.30,7.3],
        [9.10,7.9],[8.40,8.3],[7.60,8.25],[7.00,7.95],[6.65,7.3]]},
      {id:"south", isle:true, atoll:true, pts:[[9.85,10.6],[10.05,10.1],[10.6,9.9],[11.3,9.85],[12.0,10.05],[12.25,10.45],[12.05,10.95],[11.4,11.15],[10.6,11.12],[10.05,10.95]],
        lagoon:[[10.75,10.35],[11.1,10.25],[11.35,10.45],[11.2,10.7],[10.85,10.7]]}
    ],
    rivers: [[[-0.5,7.9],[0.4,7.35],[0.9,6.7],[1.6,6.85],[2.85,6.45]], [[16.6,7.9],[15.7,7.4],[15.2,7.75],[14.5,7.45],[13.95,7.5]]],
    roads: [[[2.5,2.5],[1.3,3.8],[1.5,5.5],[2.4,6.6],[3.3,7.8],[4.5,8.5]], [[13.5,2.5],[14.4,3.6],[13.6,5.0],[14.5,6.5],[14.6,8.0],[14.5,9.5]]],
    shoals: [[4.3,4.6,.7,.3,-20],[11.0,8.6,.8,.32,25],[10.6,1.2,.55,.25,10],[6.0,10.6,.7,.28,-8],[6.4,8.9,.45,.22,40],[11.0,3.4,.4,.2,-30],[8.3,12.6,.65,.27,15]],
    labels: [["Halvara Sea",9.6,0.75],["Selang Strait",5.4,5.9],["Marau Gulf",7.0,13.2]]
  },
  /* Starting force for each side (Captain Russell, 22 Dec 2026: 7 units, 6 since cyber left on 24 Dec, so the opening days are about what to build):
     unit type, base. */
  start: {
    usa: [["f22","usa-main"],["c17","usa-main"],["garrison","usa-main"],["rq4","usa-main"],["patriot","usa-main"],["redhorse","usa-main"],["kh11",null]],
    china: [["j20","cn-main"],["y20","cn-main"],["garrison","cn-main"],["wz7","cn-main"],["hq9","cn-main"],["cneng","cn-main"],["yaogan",null]]
  },
  salvoStock: {},
  startSupply: {usa: 10, china: 10},
  /* the XP bar (Captain Russell, 25 Dec 2026): every full bar is one research point. day: earned every day, island: for each
     island held at day end, kill: for each enemy unit, building or Outpost destroyed, lab: the research station, effort: the
     Research main effort. Each side starts with one point to spend. */
  xp: {bar: 10, day: 5, island: 2, kill: 1, lab: 5, effort: 5}, startResearch: {usa: 1, china: 1}
};

/* Pictures in storm-front/art/ (supplied by Captain Russell, 12 Dec 2026; made from his originals by
   tools/storm-front-art.py). A unit's picture is art/<unit key>.webp unless listed in unitArt; "contain" ones are emblems. */
var ART = {
  unitArt: {decoy: {usa: "it-decoy", china: "it-decoy-china"}, garrison: {usa: "garrison-usa", china: "garrison-china"}, redhorse: "redhorse", cneng: "cneng"},
  emblem: {},
  buildings: {outpost: "b-airstrip", depot: "b-depot", shelters: "b-shelters", maint: "b-maint", fuelfarm: "b-fuelfarm", munitions: "b-munitions",
    radar: "b-radar", airstrip: "b-airstrip",
    sqops: {usa: "b-sqops", china: "b-sqops-china"}, isr: {usa: "b-isr", china: "b-isr-china"},
    amh: {usa: "b-amh", china: "b-amh-china"}, ces: {usa: "b-ces", china: "b-ces-china"}, wsa: "b-wsa"},
  injects: {typhoon: "i-typhoon", crater: "i-crater", tanker: "i-tanker", gps: "i-gps", comms: "i-comms",
    windfall: {usa: "i-windfall-usa", china: "i-windfall-china"}, defector: "i-defector", "roe-sector": "i-roe",
    shipping: "i-shipping", reinforce: "i-reinforce", satout: "i-satout", fuel: "i-fuel",
    quake: "i-quake", ash: "i-ash", solar: "i-solar", fishing: "i-fishing", seafog: "i-seafog", monsoon: "i-monsoon", wave: "i-wave",
    evac: "i-evac", debris: "i-debris", depotfire: "i-depotfire",
    cache: "i-cache"},
  /* Seats are drawn icons (SVG, made by tools/storm-front-icons.py; Captain Russell,
     13 Dec 2026: no career field badges, each one its own picture that fits the role). */
  items: {resupply: "it-resupply", surge: "it-surge"},
  seats: {JFACC: "seat-jfacc.svg", A2: "seat-a2.svg", A3: "seat-a3.svg", DIRMOBFOR: "seat-mob.svg", "A4/A7": "seat-a4.svg", A5: "seat-a5.svg"},
  salvo: {usa: "jassm", china: "cj20"}
};

/* Island bonuses (Captain Russell, 20 Dec 2026: a wide variety, dealt at random to the islands each game).
   Every island also gives +1 supply a day; label is the short line for the ground card, note the full rule.
   The engine deals them in newGame (st.perks) and writes bonus, note and income onto SCENARIO.islands. */
/* card: the effect the daily row (Victory Points, supply, research) doesn't already show; empty when that row says it all */
var ISLAND_PERKS = {
  port:      {name:"Deep-water port", label:"Port: +3 supply a day", card:"", income:2, note:"Deep-water port: 2 extra supply a day on top of the 1 every island gives."},
  radar:     {name:"Radar site", label:"Radar: sees 3 cells around it, stealth too", card:"See 3 cells around the island, stealth included", note:"Radar site: the holder sees every unit within 3 cells of it, stealth aircraft included."},
  listen:    {name:"Listening post", label:"Listening post: finds a hidden enemy unit each day", card:"Finds one hidden enemy unit each morning", note:"Listening post: each morning the holder learns where one random enemy unit hidden in the fog is."},
  fuel:      {name:"Fuel depot", label:"Fuel depot: an Outpost here rearms bombers", card:"Rearm bombers at an Outpost here", note:"Fuel depot: an Outpost here also rearms bombers, 1 salvo a day."},
  lab:       {name:"Research station", label:"Research station: +5 XP a day", card:"", note:"Research station: 5 extra XP a day for the holder, half a research point."},
  capital:   {name:"Regional capital", label:"Regional capital: the highest daily score", card:"", note:"Regional capital: worth 3 VP a day to the holder instead of 2."},
  ground:    {name:"Satellite ground station", label:"Ground station: bigger satellite photo", card:"Bigger satellite photo", note:"Satellite ground station: the holder's satellite photo covers one more ring of cells."},
  stockpile: {name:"Supply stockpile", label:"Stockpile: +6 supply, first holder only", card:"+6 supply, first holder only", note:"Abandoned supply stockpile: 6 supply, once, to the first side to hold the island."}
};
var SF = {ISLAND_PERKS: ISLAND_PERKS, TILES: TILES, ART: ART, UNITS: UNITS, ROLES: ROLES, SCENARIO: SCENARIO, APPROVE: APPROVE, BUILDINGS: BUILDINGS, UPGRADES: UPGRADES, BRANCHES: BRANCHES, ITEMS: ITEMS, DECOY_LOOKS: DECOY_LOOKS, INJECTS: INJECTS};
root.SF_DATA = SF;
if (typeof module !== "undefined" && module.exports) module.exports = SF;
})(typeof window !== "undefined" ? window : globalThis);
