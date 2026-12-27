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
  b2:   {name:"B-2 Spirit", short:"B-2", needs:"wsa", side:"usa", role:"Bomber", seat:"A3", cost:9, hp:2, kind:"air",
         move:4, reach:8, see:1, seeStealth:1, stealth:1, aa:0, evade:0, strike:4, dmg:2, salvos:2, salvoRange:4, salvoStealth:true},
  h6k:  {name:"H-6K", short:"H-6K", needs:"wsa", side:"china", role:"Bomber", seat:"A3", cost:5, hp:2, kind:"air",
         move:4, reach:6, see:1, seeStealth:1, stealth:0, aa:0, evade:0, strike:2, dmg:2, salvos:1, salvoRange:5, salvoStealth:false},
  /* ---- DIRMOBFOR: tankers and airlift ---- */
  kc46: {name:"KC-46A Pegasus", short:"KC-46", needs:"amh", side:"usa", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  yy20: {name:"YY-20A", short:"YY-20", needs:"amh", side:"china", role:"Tanker", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:8, see:1, seeStealth:1, stealth:0, evade:0, refuel:2},
  c17:  {name:"C-17 Globemaster III", short:"C-17", needs:"amh", side:"usa", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:2},
  y20:  {name:"Y-20 Kunpeng", short:"Y-20", needs:"amh", side:"china", role:"Airlift", seat:"DIRMOBFOR", cost:4, hp:2, kind:"air",
         move:5, reach:6, see:1, seeStealth:1, stealth:0, evade:0, carry:2},
  /* ---- A2 ISR ---- */
  e3:   {name:"E-3G Sentry", short:"E-3G", needs:"isr", side:"usa", role:"Early warning", seat:"A2", cost:4, hp:2, kind:"air",
         move:3, reach:6, see:4, seeStealth:4, stealth:0, evade:0},
  kj500:{name:"KJ-500", short:"KJ-500", needs:"isr", side:"china", role:"Early warning", seat:"A2", cost:4, hp:2, kind:"air",
         move:3, reach:6, see:4, seeStealth:4, stealth:0, evade:0},
  rq4:  {name:"RQ-4 Global Hawk", short:"RQ-4", needs:"isr", side:"usa", role:"ISR drone", seat:"A2", cost:2, hp:1, kind:"air",
         move:5, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  wz7:  {name:"WZ-7 Soaring Dragon", short:"WZ-7", needs:"isr", side:"china", role:"ISR drone", seat:"A2", cost:2, hp:1, kind:"air",
         move:5, reach:10, see:2, seeStealth:1, stealth:0, evade:0},
  /* ---- A4/A7: surface-to-air missiles ---- */
  patriot:{name:"Patriot battery", short:"Patriot", needs:"adsite", tag:"PAC-3", side:"usa", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:2, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, mag:4},
  hq9:  {name:"HQ-9 battery", short:"HQ-9", needs:"adsite", side:"china", role:"Surface-to-air missiles", seat:"A4/A7", cost:4, hp:2, kind:"ground",
         move:2, see:2, seeStealth:1, stealth:0, evade:0, sam:3, samRange:2, samShots:2, intercepts:2, mag:4},
  /* ---- DIRMOBFOR buys, airlifts and moves it, the JFACC approves: island garrison. Bought in Force Development, it
     waits on a base until an airlifter loads it (Captain Russell, 21 Dec 2026: no troops from thin air) ---- */
  garrison:{name:"Island garrison", short:"GAR", needs:"main", side:"both", role:"Garrison", seat:"DIRMOBFOR", cost:3, hp:1, kind:"ground",
         move:1, islandOnly:true, see:1, seeStealth:1, stealth:0, evade:0, ground:3,
         flak:{power:3, range:1}}   /* one shot a day at an aircraft, both sides (Captain Russell, 27 Dec 2026; it was China's Island missiles talent) */,
  /* ---- A4/A7: the engineer team that builds Outposts (Captain Russell, 24 Dec 2026: an Outpost takes people and time).
     It drives over its own land or rides an airlifter to an island, then stays put while it builds ---- */
  redhorse:{name:"RED HORSE team", short:"RED HORSE", needs:"main", side:"usa", role:"Engineer team", seat:"A4/A7", cost:3, hp:1, kind:"ground", eng:true,
         move:2, see:1, seeStealth:1, stealth:0, evade:0},
  cneng:{name:"Airfield engineers", short:"Engineers", needs:"main", side:"china", role:"Engineer team", seat:"A4/A7", cost:3, hp:1, kind:"ground", eng:true,
         move:2, see:1, seeStealth:1, stealth:0, evade:0},
  /* ---- China's Fishing Fleet perk brings it (Captain Russell, 25 Dec 2026): never bought. It moves over open sea only, and
     the USA may see it but can't fire on it ---- */
  boat: {name:"Fishing boat", short:"Fishing boat", tag:"BOAT", side:"china", role:"Fishing boat", seat:"A2", cost:0, hp:1, kind:"sea", free:true,
         move:3, see:2, seeStealth:1, stealth:0, evade:0},
  /* ---- A2 aims it: the recon satellite ---- */
  kh11: {name:"KH-11", short:"KH-11", side:"usa", role:"Recon satellite", seat:"A2", cost:6, hp:1, kind:"space"},
  yaogan:{name:"Yaogan", short:"Yaogan", side:"china", role:"Recon satellite", seat:"A2", cost:6, hp:1, kind:"space"},
  /* ---- side-only units (week 3) ---- */
  /* Arrives at its Weapons Storage Area, drives 1 cell a day over China's own land and fires from where it ends the day at a base, a
     parked aircraft or a building up to 8 cells away, once every 2 turns (Captain Russell, 25 Dec 2026: it moves). */
  df26: {name:"DF-26 battery", short:"DF-26", needs:"adsite", also:"wsa", talent:"tel", side:"china", role:"Missile battery", seat:"A4/A7", cost:6, hp:2, kind:"ground",
         move:1, see:1, seeStealth:1, stealth:0, evade:0, missile:{range:8, every:2, dmg:2}},
  /* ---- A2: a decoy looks like a real unit on the enemy's map until it is hit.
     A unit since 23 Dec 2026 (Captain Russell): bought once the ISR Operations Center stands, it arrives on that building's tile and drives over land ---- */
  decoy: {name:"Decoy", short:"Decoy", needs:"isr", side:"both", role:"Decoy", seat:"A2", cost:1, hp:1, kind:"decoy",
         move:3, see:2, seeStealth:1}
};

/* ---------- week 3: the economy ----------
   Each seat asks for the items on its own Force Development row (units once their building stands, its buildings,
   its own). Buildings are approved by the A4/A7, and units,
   garrisons, repairs and the A2's satellite photos by the JFACC (approverOf in the engine). Bought units and buildings arrive at the end of the turn, so they are ready the next day.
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
/* Base building (Captain Russell, 27 Dec 2026: like Command & Conquer). Engineer teams put every building up on its own tile;
   the A4/A7 approves it. days: how many days of work one team needs (two teams on one site halve it); needs: the building that
   must already stand; row: the directorate whose work it does (Force Development's rows). Which units a building makes is
   each unit's own needs in UNITS ("main" = the Main Base; also = a second building that has to stand, for the DF-26). An Outpost is a small base (22 Dec 2026): it becomes an entry in
   the match's bases when it opens. */
var BUILDINGS = {
  sqops:    {name:"Squadron Operations", short:"SQOPS", cost:4, days:1, prod:"A3", text:"Makes your fighters."},
  wsa:      {name:"Weapons Storage Area", short:"WSA", cost:5, days:2, prod:"A3", needs:"sqops", text:"Makes your bombers. China's DF-26 battery needs one standing too. The A4/A7 gets 1 more reload a day."},
  isr:      {name:"ISR Operations Center", short:"ISR", cost:3, days:1, prod:"A2", text:"Makes your radar planes, drones and decoys."},
  datalink: {name:"Data-link", short:"LINK", cost:3, days:1, prod:"A2", text:"Links your staff to the satellite: the A2 takes a photo every day."},
  amh:      {name:"Air Mobility Hangar", short:"AMH", cost:3, days:1, prod:"DIRMOBFOR", text:"Makes your airlifters and tankers."},
  fuelfarm: {name:"Fuel farm", short:"FUEL", cost:3, days:1, prod:"DIRMOBFOR", needs:"amh", text:"Aircraft that launch from the base it serves move 2 more and have 2 more fuel range that day."},
  adsite:   {name:"Air Defense Site", short:"ADS", cost:3, days:1, prod:"A4/A7", text:"Makes your SAM batteries (and China's DF-26 battery, once it is researched)."},
  radar:    {name:"Radar site", short:"RAD", cost:2, days:1, prod:"A2", text:"Sees 4 cells around it (a base alone sees 2)."},
  depot:    {name:"Supply depot", short:"DEP", cost:4, days:1, prod:"A4/A7", home:true, one:true, text:"+2 supply a day. One for each base on your home land."},
  maint:    {name:"Maintenance hangar", short:"MX", cost:4, days:1, prod:"A4/A7", needs:"depot", text:"A damaged squadron that lands at the base it serves is repaired the same day (elsewhere it needs a full day parked)."},
  outpost:  {name:"Outpost", short:"OP", cost:5, days:2, prod:"A4/A7", team:true, text:"A small base. On an island it claims the island. Aircraft refuel, park and get repaired there, it sees 2 cells, and buildings can go up around it."}
};
/* Modernization (Captain Russell, 25 Dec 2026): each side has its own talent tree, worked by the A5/A9 alone. What used to
   be a side's starting traits are talents in it now, so the two trees share nothing. No building, request or approval:
   every talent costs one research point, a side earns a point each time its XP bar fills (SCENARIO.xp), and a pick works
   at once. Three branches a side, four tiers each; req is the talent above, which comes first. RULE (Captain Russell,
   25 Dec 2026): a talent is a single point; none has ranks.
   art is a name under art/. */
var BRANCHES = [
  {k:"air", side:"usa", name:"Air Dominance", seat:"A3"}, {k:"reach", side:"usa", name:"Global Reach", seat:"DIRMOBFOR"},
  {k:"info", side:"usa", name:"Information Advantage", seat:"A2"},
  {k:"rocket", side:"china", name:"Rocket Force", seat:"A3"}, {k:"iads", side:"china", name:"Integrated Air Defense", seat:"A4/A7"},
  {k:"mass", side:"china", name:"Mass", seat:"A5"}
];
var UPGRADES = {
  /* ---- USA: quality and reach ---- */
  cruise:   {side:"usa", branch:"air", art:"tal-cruise", name:"Supercruise", text:"The F-22 and F-35A move 5 cells a day, up from 4, with a fuel range of 6, up from 5."},
  pods:     {side:"usa", branch:"air", req:"cruise", art:"u-pods", name:"Targeting pods", text:"Aircraft strikes and cruise missiles hit 15% more often."},
  swing:    {side:"usa", branch:"air", req:"pods", art:"tal-swing", name:"Swing role", text:"An F-35A can fight other jets and still strike or hit a SAM the same day."},
  firstlook:{side:"usa", branch:"air", req:"swing", art:"tal-firstlook", name:"First look, first shot", text:"US fighters shoot from 2 cells away, up from 1."},
  /* The first C-17 (27 Dec 2026: neither side starts with an airlifter) is its own first tier, Island bases is out and the rest moved down one (Captain Russell, 26 Dec 2026) */
  mobility: {side:"usa", branch:"reach", unit:"c17", count:1, art:"c17", name:"Rapid global mobility", text:"Your first C-17 joins your Main Base at once."},
  rapidbase:{side:"usa", branch:"reach", req:"mobility", art:"b-ace", name:"Rapid base build", text:"A RED HORSE team opens an Outpost the same day it starts, and an Outpost costs 3 supply."},
  boom:     {side:"usa", branch:"reach", req:"rapidbase", art:"u-boom", name:"Tanker boom", text:"Each tanker refuels 3 aircraft a day, up from 2, and reaches 4 cells, up from 3."},
  lift:     {side:"usa", branch:"reach", req:"boom", art:"u-lift", name:"Strategic airlift", text:"Each C-17 has 3 cargo spaces, up from 2."},
  /* the first E-3G took Persistent surveillance's place once each side started with a scout drone (Captain Russell, 27 Dec 2026) */
  awacs:    {side:"usa", branch:"info", unit:"e3", count:1, art:"e3", name:"Airborne early warning", text:"Your first E-3G joins your Main Base at once."},
  abm:      {side:"usa", branch:"info", req:"awacs", art:"u-abm", name:"Air battle managers", text:"Each E-3G can track and target 2 enemy units a day, up from 1."},
  sigint:   {side:"usa", branch:"info", req:"abm", art:"u-sigint", name:"Signals intelligence", text:"Every Chinese SAM and DF-26 missile battery shows on your map, all the time."},
  constellation:{side:"usa", branch:"info", req:"sigint", art:"u-constellation", name:"Satellite constellation", text:"Your satellite image covers 19 cells, up from 7."},
  /* ---- China: mass and home field ---- */
  tel:      {side:"china", branch:"rocket", opens:"df26", art:"df26", name:"DF-26", text:"Your Air Defense Site can make DF-26 batteries while a Weapons Storage Area stands. One fires at any cell within 8, every other day."},
  sattgt:   {side:"china", branch:"rocket", req:"tel", art:"tal-sattgt", name:"Missile Targeting", text:"The DF-26 and cruise missiles hit 15% more often."},
  heavy:    {side:"china", branch:"rocket", req:"sattgt", art:"tal-heavy", name:"Heavier loads", text:"An H-6K carries 2 cruise missile salvos, up from 1."},
  relaunch: {side:"china", branch:"rocket", req:"heavy", art:"tal-relaunch", name:"Rapid relaunch", text:"The DF-26 fires every day, not every other day."},
  home:     {side:"china", branch:"iads", art:"u-erint-china", name:"Home defense", text:"An HQ-9 on a Chinese base reaches 3 cells, up from 2."},
  /* Point defense and Longer-range garrisons took the place of Shared radar and Island missiles; every garrison now
     fires at aircraft (Captain Russell, 27 Dec 2026) */
  pointdef: {side:"china", branch:"iads", req:"home", art:"tal-pointdef", name:"Point defense", text:"Each Air Defense Site fires at one US aircraft within 2 cells every day."},
  garrange: {side:"china", branch:"iads", req:"pointdef", art:"tal-garrange", name:"Longer-range garrisons", text:"Garrisons fire at aircraft 2 cells away and see 2 cells, both up from 1."},
  layered:  {side:"china", branch:"iads", req:"garrange", art:"tal-layered", name:"Layered defense", text:"An HQ-9 shoots at 3 aircraft a day, up from 2, and refills every night on a base."},
  /* no fighter here (Captain Russell, 25 Dec 2026): one more jet on day 1 can't be answered until day 3. The first Y-20
     took Decoy force's place (27 Dec 2026), the match for the USA's first C-17 */
  delivery: {side:"china", branch:"mass", unit:"y20", count:1, art:"y20", name:"Strategic delivery", text:"Your first Y-20 joins your Main Base at once."},
  warres:   {side:"china", branch:"mass", req:"delivery", art:"tal-warres", name:"War reserves", text:"+2 supply a day."},
  swarm:    {side:"china", branch:"mass", req:"warres", art:"tal-swarm", name:"Swarm", text:"Fighters hit 15% more often with another Chinese fighter in the next cell."},
  massprod: {side:"china", branch:"mass", req:"swarm", art:"tal-massprod", name:"Mass production", text:"Every unit costs 1 less supply, down to a minimum of 1."}
};
var ITEMS = {
  /* resupply and surge are off sale (catalog in the engine); kept for old saves */
  resupply: {needs:"wsa", name:"Munitions resupply", cost:3, text:"Refills every bomber's salvos at the end of the day."},
  surge:    {needs:"sqops", name:"Surge sortie", cost:3, text:"One aircraft moves twice as far and fires twice today, then sits out the next."}
};
/* What a decoy may look like (the side's own types); the A2 locks one in. */
var DECOY_LOOKS = {usa: ["patriot", "f22", "f35", "b2"], china: ["hq9", "j20", "j35", "h6k"]};

/* ---------- week 3: the inject deck ----------
   The game draws one about every other turn at random (seeded), and the White Cell may release the next
   one early. It never picks which: the deck decides. Each takes effect on the turn it is drawn for. */
var INJECTS = [
  /* Ten cards, each felt by both sides alike (Captain Russell, 25 Dec 2026). days: how long it lasts (1 if left out). */
  {k:"typhoon",   name:"Typhoon", days:3, text:"A typhoon crosses the middle of the map over the next 3 days. Every aircraft that ends a day inside it is lost."},
  {k:"quake",     name:"Earthquake", text:"Every Main Base and Outpost on the map takes 2 damage. One with 2 hit points or fewer left is destroyed."},
  {k:"solar",     name:"Solar storm", text:"Today both satellite photos show a single cell."},
  {k:"seafog",    name:"Sea fog", text:"Fog covers all the water today. Over water, nothing is seen from farther than the next cell. Satellite photos still work."},
  {k:"fishing",   name:"Fishing season", text:"Fishing boats fill the sea today and report everything. Every unit over water shows to both sides, stealth aircraft included."},
  {k:"tailwind",  name:"Tailwinds", text:"Today every aircraft moves 2 cells farther and has 2 more fuel range."},
  {k:"shortage",  name:"Fuel shortage", days:2, text:"Every aircraft has 2 less fuel range, today and tomorrow. Tankers refuel as usual."},
  {k:"funding",   name:"Emergency funding", text:"Both sides get 5 supply and 1 research point right now."},
  {k:"allies",    name:"Allied reinforcements", text:"Each JFACC picks one of three units. It is at the Main Base right away."},
  {k:"spotlight", name:"World spotlight", text:"Everything the island nearest the middle of the map gives its holder counts double for the rest of the match."}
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
  w: 16, h: 14, turns: 12,             /* days in a match; the White Cell sets 8 to 15 (DAYS in engine.js) */
  income: {main: 8, forward: 0, island: 1, depot: 2},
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
  /* islands have 3 to 6 cells (Captain Russell, 27 Dec 2026; they had 2 to 4). The cells added then change none of the
     steps from the bases, so the shares stay as they were */
  islands: [
    {id:"north",  name:"Banoka Island", short:"Banoka", bonus:"radar", cells:[[5,2],[6,2],[5,1],[5,3]],
     note:"Radar site: the holder sees every unit within 3 cells of it, stealth aircraft included."},
    {id:"center", name:"Port Selang", short:"Selang", bonus:"port",  cells:[[7,6],[8,6],[7,7],[8,7],[7,5],[8,8]], income:2,
     note:"Deep-water port: 2 extra supply a day on top of the 1 every island gives."},
    {id:"south",  name:"Tavu Atoll", short:"Tavu", bonus:"fuel",  cells:[[10,10],[11,10],[10,9],[10,11]],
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
      {id:"north", isle:true, pts:[[5.1,3.04],[4.89,2.94],[4.9,2.67],[4.91,2.31],[4.93,2.04],[5.06,1.83],[5.05,1.57],[5.2,1.28],[5.5,1.03],[5.82,0.87],[5.96,0.96],[5.95,1.24],
        [5.94,1.57],[6.17,1.89],[6.42,2.1],[6.68,2.25],[6.89,2.46],[6.82,2.72],[6.52,2.97],[6.14,3.22],[5.98,3.45],[6.1,3.68],[6.05,3.94],[5.83,4.15],
        [5.54,4.08],[5.24,3.78],[5.07,3.48],[5.2,3.2]]},
      {id:"center", isle:true, pts:[[6.91,7.13],[6.91,6.84],[7.01,6.54],[6.95,6.24],[6.99,5.99],[7.09,5.78],[7.05,5.51],[7.21,5.22],[7.5,4.96],[7.85,4.78],[8.07,4.8],[8.15,4.98],
        [8.14,5.27],[8.17,5.6],[8.42,5.85],[8.66,6.07],[8.88,6.42],[8.79,6.82],[8.9,7.04],[9.13,7.16],[9.05,7.43],[9.04,7.79],[9.01,8.01],[8.94,8.15],
        [8.97,8.43],[8.78,8.78],[8.52,9],[8.28,9.09],[8.1,9],[7.98,8.78],[7.98,8.57],[7.9,8.37],[7.63,8.19],[7.29,7.99],[7.03,7.73],[6.9,7.42]]},
      {id:"south", isle:true, atoll:true, pts:[[10.04,11.14],[9.94,10.86],[10,10.54],[9.9,10.21],[9.9,9.95],[9.98,9.74],[9.96,9.53],[10.1,9.31],[10.42,9.04],[10.82,8.82],[11.06,8.91],[11.15,9.22],
        [11.11,9.52],[11.25,9.79],[11.49,10],[11.79,10.19],[12.05,10.49],[11.87,10.85],[11.62,11.08],[11.34,11.23],[11.14,11.47],[11.21,11.75],[11.07,11.92],[10.76,11.98],
        [10.49,11.93],[10.25,11.79],[10.1,11.6],[10.08,11.38]],
        lagoon:[[10.75,10.35],[11.1,10.25],[11.35,10.45],[11.2,10.7],[10.85,10.7]]}
    ],
    rivers: [[[-0.5,7.9],[0.4,7.35],[0.9,6.7],[1.6,6.85],[2.85,6.45]], [[16.6,7.9],[15.7,7.4],[15.2,7.75],[14.5,7.45],[13.95,7.5]]],
    roads: [[[2.5,2.5],[1.3,3.8],[1.5,5.5],[2.4,6.6],[3.3,7.8],[4.5,8.5]], [[13.5,2.5],[14.4,3.6],[13.6,5.0],[14.5,6.5],[14.6,8.0],[14.5,9.5]]],
    shoals: [[4.3,4.6,.7,.3,-20],[11.0,8.6,.8,.32,25],[10.6,1.2,.55,.25,10],[6.0,10.6,.7,.28,-8],[6.4,8.9,.45,.22,40],[11.0,3.4,.4,.2,-30],[8.3,12.6,.65,.27,15]],
    labels: [["Halvara Sea",9.6,0.75],["Selang Strait",5.4,5.9],["Marau Gulf",7.0,13.2]]
  },
  /* Starting force for each side (Captain Russell, 22 Dec 2026: a small force, so the opening days are about what to build;
     25 Dec: a second fighter; 27 Dec: no airlifter, since each side's first one comes from its first airlift talent
     or is bought, so 7 units):
     unit type, base. */
  start: {
    usa: [["f35","usa-main"],["rq4","usa-main"],["garrison","usa-main"],["patriot","usa-main"],["redhorse","usa-main"],["redhorse","usa-main"],["kh11",null]],
    china: [["j35","cn-main"],["wz7","cn-main"],["garrison","cn-main"],["hq9","cn-main"],["cneng","cn-main"],["cneng","cn-main"],["yaogan",null]]
  },
  salvoStock: {},
  startSupply: {usa: 10, china: 10},
  /* the XP bar (Captain Russell, 25 Dec 2026): every full bar is one research point. day: earned every day, island: for each
     island held at day end, kill: for each enemy unit, building or Outpost destroyed, lab: the research station, effort: the
     Research main effort. Each side starts with one point to spend. */
  xp: {bar: 10, day: 3, island: 2, kill: 1, lab: 5, effort: 5}, startResearch: {usa: 1, china: 1}
};

/* Pictures in storm-front/art/ (supplied by Captain Russell, 12 Dec 2026; made from his originals by
   tools/storm-front-art.py). A unit's picture is art/<unit key>.webp unless listed in unitArt; "contain" ones are emblems. */
var ART = {
  unitArt: {decoy: {usa: "it-decoy", china: "it-decoy-china"}, garrison: {usa: "garrison-usa", china: "garrison-china"}, redhorse: "redhorse", cneng: "cneng"},
  emblem: {},
  buildings: {outpost: "b-airstrip", depot: {usa: "b-depot", china: "b-depot-china"}, maint: "b-maint", fuelfarm: "b-fuelfarm", radar: "b-radar",
    sqops: {usa: "b-sqops", china: "b-sqops-china"}, isr: {usa: "b-isr", china: "b-isr-china"},
    amh: {usa: "b-amh", china: "b-amh-china"}, wsa: "b-wsa",
    /* stand-ins until Captain Russell sends his photos (27 Dec 2026) */
    adsite: {usa: "b-adsite", china: "b-adsite-china"}, datalink: {usa: "b-datalink", china: "b-datalink-china"}},
  injects: {typhoon: "i-typhoon", quake: "i-quake", solar: "i-solar", seafog: "i-seafog", fishing: "i-fishing", tailwind: "i-tailwind", spotlight: "i-spotlight",
    shortage: {usa: "i-shortage", china: "i-shortage-china"}, funding: {usa: "i-funding", china: "i-funding-china"}, allies: {usa: "i-allies", china: "i-allies-china"}},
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
  port:      {name:"Deep-water port", label:"Port: +3 supply a day", label2:"Port: +6 supply a day", card:"", card2:"", income:2, note:"Deep-water port: 2 extra supply a day on top of the 1 every island gives."},
  radar:     {name:"Radar site", label:"Radar: sees 3 cells around it, stealth too", label2:"Radar: sees 6 cells around it, stealth too", card:"See 3 cells around the island, stealth included", card2:"See 6 cells around the island, stealth included", note:"Radar site: the holder sees every unit within 3 cells of it, stealth aircraft included."},
  listen:    {name:"Listening post", label:"Listening post: finds a hidden enemy unit each day", label2:"Listening post: finds two hidden enemy units each day", card:"Finds one hidden enemy unit each morning", card2:"Finds two hidden enemy units each morning", note:"Listening post: each morning the holder learns where one random enemy unit hidden in the fog is."},
  fuel:      {name:"Fuel depot", label:"Fuel depot: an Outpost here rearms bombers", label2:"Fuel depot: an Outpost here rearms bombers twice as fast", card:"Rearm bombers at an Outpost here", card2:"Rearm bombers at an Outpost here, twice as fast", note:"Fuel depot: an Outpost here also rearms bombers, 1 salvo a day."},
  lab:       {name:"Research station", label:"Research station: +5 XP a day", label2:"Research station: +10 XP a day", card:"", card2:"", note:"Research station: 5 extra XP a day for the holder, half a research point."},
  capital:   {name:"Regional capital", label:"Regional capital: the highest daily score", label2:"Regional capital: the highest daily score", card:"", card2:"", note:"Regional capital: worth 3 VP a day to the holder instead of 2."},
  ground:    {name:"Satellite ground station", label:"Ground station: bigger satellite photo", label2:"Ground station: a much bigger satellite photo", card:"Bigger satellite photo", card2:"Much bigger satellite photo", note:"Satellite ground station: the holder's satellite photo covers one more ring of cells."},
  stockpile: {name:"Supply stockpile", label:"Stockpile: +6 supply, first claim only", label2:"Stockpile: +12 supply, first claim only", card:"+6 supply, first claim only", card2:"+12 supply, first claim only", note:"Abandoned supply stockpile: 6 supply, once, to the first side to claim the island."}
};
var SF = {ISLAND_PERKS: ISLAND_PERKS, TILES: TILES, ART: ART, UNITS: UNITS, ROLES: ROLES, SCENARIO: SCENARIO, APPROVE: APPROVE, BUILDINGS: BUILDINGS, UPGRADES: UPGRADES, BRANCHES: BRANCHES, ITEMS: ITEMS, DECOY_LOOKS: DECOY_LOOKS, INJECTS: INJECTS};
root.SF_DATA = SF;
if (typeof module !== "undefined" && module.exports) module.exports = SF;
})(typeof window !== "undefined" ? window : globalThis);
