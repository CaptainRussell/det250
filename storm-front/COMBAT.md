# Storm Front: combat math (appendix)

This appendix covers how a Storm Front turn resolves: the rules the engine (`storm-front/engine.js`) runs, written so a cadet or a White Cell member can check any result by hand. The numbers come from `storm-front/data.js`. They are starting values, and playtests will tune them. Change the code and this file together.

Nothing a player writes or says changes an outcome. Only orders and the dice decide a result. A match uses one seed, so the same orders on the same seed always play out the same way. That makes the replay and the debrief exact.

## The map

- The map is a grid 16 cells wide and 12 tall. China holds the west edge and the USA holds the east edge.
- **Not mirrored** (Captain Russell, 13 Dec 2026). The bases, coasts and islands sit differently on each side, but the distances are kept fair:
  - At the scenario's default spots, China Outpost 1 is 3 cells from Banoka Island and USA Outpost 2 is 3 cells from Tavu Atoll. Each side has one island close to home, and they are not the same kind of island.
  - Port Selang sits east of the centre line, 5 cells from China Outpost 2 and 5 from USA Outpost 1 (default spots).
  - China's coast bulges out south of its Main Base (toward Port Selang); the USA's juts out at its north and centre.
- **The map is a hex grid** (Captain Russell, 13 Dec 2026: on squares a diagonal step went as far as a straight one, so diagonal moves were too strong). Pointy-top hexes; odd rows sit half a cell to the right.
- **Distance** is the number of hex steps between two cells. Every cell has 6 neighbours, all 1 step away, so a unit's move and fuel range reach about the same distance in every direction.
- **ISR drones** (RQ-4, WZ-7) move 5 a turn (Captain Russell, 14 Dec 2026). On screen a unit's `see` is called Vision.
- **Hex tuning** (13 Dec 2026): on hexes the far sides of an island are 1 step farther than on squares, so the C-17 and Y-20 move 5 (an island is 5 steps from each Main Base) and fighter fuel range went up by 1 (the J-20 went back to 5 with the tech tree, 16 Dec 2026). With that, computer-run matches came out USA 54%, China 43% (see BALANCE.md).
- **Areas:** the satellite photo is a hex patch, the cell clicked plus one ring (7 cells), or two rings (19 cells) with the Satellite constellation (Captain Russell, 14 Dec 2026: targeting effects have a radius around the target). Inject areas are hex patches too (radius 0 to 3), and the typhoon, ash cloud and GPS jamming move a little each day (no sectors since 19 Dec 2026, Captain Russell).
- **No sectors** (Captain Russell, 19 Dec 2026): the log names a place by its island, city, coast or the nearest island at sea (`placeOf`).
- **Bases:** each side has a Main Base and two outposts (Outpost 1 and Outpost 2; renamed from the north and south forward fields, Captain Russell, 19 Dec 2026). The staff places all three on step 2 of planning (Bases): any cell of its own home land (`homeCell`), not a city, at least 2 cells apart (`baseSpotOk`, `basesOk`). At day 1 `setBases` moves them, with the aircraft and buildings standing there. A staff that never locks its bases keeps the scenario's spots (`defaultBases`).
- **Enemy bases are hidden** (Captain Russell, 19 Dec 2026): a side's view lists an enemy base only once one of its sensors has seen that cell (`seenBases`, kept for the match).
- **Islands:** there are three: Banoka Island (north), Port Selang (center) and Tavu Atoll (south). Each game deals them their bonuses at random (next section); the guided turn keeps the old deal, Banoka radar, Port Selang port, Tavu fuel depot.

## Island bonuses (Captain Russell, 20 Dec 2026)

Every island held gives +1 supply a day and 1 VP a day (5 more at the end). On top of that each island has one bonus, dealt at random to the islands at the start of every game (`dealPerks` from the game's seed, kept in `st.perks`, island id to bonus; no two islands get the same one). The list is `ISLAND_PERKS` in `data.js`:

| Bonus | What the holder gets |
|---|---|
| Deep-water port | 2 more supply a day (3 in all). |
| Radar site | Sees everything within 3 cells of the island. |
| Fuel depot | An airstrip there also rearms bombers, 1 salvo a day. |
| Research station | 1 more research point a day. |
| Regional capital | 2 VP a day instead of 1. |
| Satellite ground station | The satellite photo covers one more ring of cells. |
| Cable landing station | The cyber team may do Cyber Attack and Cyber Protection on the same day, as with a Cyber Operations Center. |
| Supply stockpile | 6 supply, once, to the first side to hold the island (`looted`). |

On the game map each island shows its bonus as one icon under its name; a click on the island explains it. The White Cell's Map card lists the deal and can deal again in the lobby. The depot fire inject burns the fuel depot island if there is one, else a random island (no income, no refuel, no research station point there for 2 days).
- The above is the **Classic map**. Since 19 Dec 2026 the White Cell may deal a random map instead (next section).

## Random maps (Captain Russell, 19 Dec 2026)

Every match can play on a new map, for replay value. `storm-front/mapgen.js` (`SFMap.generate(spec)`) builds a whole scenario map from one seed spec `{seed, layout, n, flip}`; the same spec always gives the same map, so the host, every seat, the packet (`packet/?map=seed.layout.n.flip`) and a saved match file draw the same one. A game keeps its spec in `st.map` (null = Classic); `SFEngine.useMap(spec)` swaps the scenario's contents in place, and every engine call that gets a state or a view switches to that state's map first.

- **Layout** (`ew`, `ns`, `nesw`, `nwse`): the two sides east and west, north and south, or in opposite corners; which side gets which edge is random (`flip`).
- **Home land:** everything past a noisy line in from the side's edge, kept in one piece. Each side's coast is drawn on its own, never mirrored. North / south home lands are thinner (1 to 2 rows; Captain Russell, 19 Dec 2026), so the sea between the sides stays about as wide as on a landscape east / west map.
- **Bases:** the Main Base near the middle of the side's front, set back from the water when it can be; Outpost 1 and 2 on the coast toward each end, at least 3 apart. Ids and names are the Classic ones, so staffs still move them in planning.
- **Islands:** 2 to 4, one in each slice across the gap, at least 3 steps from either coast. One island has 3 or 4 cells and a town, the rest 2 or 3. The bonuses are dealt by the game, not the map (Island bonuses above). Names come from a large made-up pool (Island, Atoll, Isle or Key; no "Port X", since any island may get any bonus).
- **Ground:** 1 or 2 coastal cities on each side and a town on the port island, 2 or 3 high ground cells inland on each side, jungle on the bigger islands (always leaving a landable cell), a river on a bigger home land.
- **Fairness check (loose on purpose):** a map is dealt again if any island is under 3 or over 12 steps from either Main Base, if the two sides' total steps to the islands differ by more than the island count plus 1, if every island is 2 or more steps closer to the same side, or if one home land is over 1.43 times the other. A small edge is allowed (Captain Russell: "you got to adapt to the map").
- Planning, the packet, the mission text and the fuel depot rule read the islands from the map (`islandByBonus`); aircraft tokens face the enemy Main Base. The guided turn and practice mode stay on the Classic map.

## Ground (week 5)

Captain Russell, 13 Dec 2026: more than land and sea. Tap any empty cell to see its ground and rule.

| Ground | Where | Rule |
|---|---|---|
| Open sea | Water away from land | No effect. |
| Shallows | Every sea cell next to land (coasts and islands) | An airborne aircraft there is seen by enemy sensors from 1 cell closer (low in the coastal clutter). Stacks with stealth. |
| Coast | Each side's home land | SAMs, decoys and US ACE strips go here. |
| High ground | 3 cells on each coast | A ground unit there sees 1 cell farther; a SAM there reaches 1 cell farther. |
| City | Lianshan (China), Port Halden (USA), Selang town (Port Selang) | A strike or missile aimed at the cell costs the side that fires it 2 points, hit or miss (collateral damage). An intercepted missile never arrives, so it costs nothing. |
| Beach | Island cells that are not jungle or town | Airlift can land a garrison or an ACE strip. |
| Jungle | One cell each on Banoka Island and Port Selang | Airlift can't land. A ground unit there (SAM, garrison, decoy) is seen only from the next cell; a satellite photo still sees it and an active SAM still gives itself away. |
| Air base | The six bases | As before. |

Airlift can't land a garrison or an ACE strip on jungle or high ground.

## The odds table

Every attack is one roll of 1 to 100. The roll hits if it is at or under the chance. The chance comes from the attack's **net step**:

| Net step | 0 or less | 1 | 2 | 3 | 4 | 5 | 6 or more |
|---|---|---|---|---|---|---|---|
| Chance to hit | 10% | 25% | 40% | 55% | 70% | 85% | 95% |

The net step is the attacker's step, plus or minus the modifiers below. Each order screen shows the chance and every part of the net step before the cadet commits.

| Attack | Attacker's step | Modifiers |
|---|---|---|
| Air-to-air | The shooter's air-to-air | Minus the target's evade (F-22 2; J-20, F-35A and J-35A 1; everything else 0). |
| SAM at an aircraft | 3 | Minus the target's evade |
| Strike by an aircraft | The aircraft's strike | -1 against aircraft parked at a dispersed base |
| Cruise missile hits its target | 4 | The same as a strike |
| SAM intercepts a cruise missile | 3 | Patriot +1 against missiles. -1 against the stealthy JASSM-ER |

Worked examples:

| Example | Net step | Chance |
|---|---|---|
| F-22 shooting at a J-20 | 5 - 1 = 4 | 70% |
| J-20 shooting back at the F-22 | 4 - 2 = 2 | 40% |
| HQ-9 intercepting a JASSM-ER | 3 - 1 = 2 | 40% |
| Patriot intercepting a CJ-20 | 3 + 1 = 4 | 70% |

## Seeing (fog of war)

Each side sees enemy units only through its own sensors. What any unit of a side sees is shared with that whole side.

| Sensor | Sees ordinary units | Sees stealth units |
|---|---|---|
| Most units (fighters, bombers, tankers, airlift, SAMs, garrisons) | Within its Sees range (1 or 2) | Within 1 (next to it) |
| F-35A | 2 | 2 |
| E-3G Sentry | 3 | 2 |
| KJ-500 | 3 | 3 |
| A base | 2 | 1 |
| Banoka Island radar (while held) | 3 | 1 |
| Satellite photo | Everything in its 7 cells (19 with the constellation). A decoy shows as the unit it imitates | Not airborne stealth aircraft |

- **The F-22 is very low observable.** Every sensor sees it 1 cell closer than other stealth units, so most units spot it only in the same cell. The F-35A and the E-3G see it from 1 cell away, and the KJ-500 from 2.
- **Aircraft parked on a base** count as ordinary units, because a jet on the ramp can be seen.
- **An Active SAM gives itself away.** It radiates, so the enemy sees it from 2 cells beyond its sensors' normal range. A Silent SAM counts as stealthy and doesn't fire.
- **JFACC approval for space and cyber** (Captain Russell, 19 Dec 2026): the A6 picks a satellite or cyber target and it goes to the JFACC at once (since 20 Dec 2026 there is no Lock in target step); the A6 may change it until the JFACC approves, and nothing happens until then. An approved photo is taken at once; an approved Cyber Attack or Cyber Protection works that day; one never approved by the end of the day doesn't happen, and a denied one is cleared.
- **Satellites** are overhead every turn (Captain Russell, 13 Dec 2026). A6 picks a cell and, once the JFACC approves, the photo covers that cell and the ring around it (7 cells; 19 with the Satellite constellation upgrade). At the map's edge the cells off the map are simply missing. A decoy in the photo still looks like the unit it imitates: only an enemy unit next to it gives it away (Captain Russell, 14 Dec 2026).
- **The photo is immediate intel** (Captain Russell, 13 Dec 2026): it is taken the moment A6 clicks (`satShot`; in a match the White Cell laptop takes it when the aim arrives), and the side sees the enemy in that square where they are right now for the rest of the day. It never shows where they move: when the day resolves, the photo is not taken again after the move. One photo a day; it can't be moved once taken. An aim nobody took is taken at the start of the resolve, before anything moves.
- **Last seen:** each side keeps a marker where it last saw each enemy unit, tagged with the turn.

## Resolving a turn

Both sides' orders resolve together, in this order:

0. **Purchases.** Everything on the buy list is paid now, upgrades in research points and the rest in supply. A US upgrade works this turn; a Chinese one is ready next turn; units, buildings, decoys and munitions resupply arrive at the end of the turn (step 9).
1. **Postures and cyber.**
   - Base posture, SAM radar mode and fighter loadouts take effect.
   - **Cyber teams** (Captain Russell, 14 Dec 2026: two options; one task a day, both with the Second cyber team upgrade):
     - **Cyber Protection:** pick one of your aircraft. Enemy fire (air-to-air, SAMs, strikes, missiles) can't destroy it this turn: a hit that would kill it leaves it at 1 hit point. With Hardened networks it covers every one of your aircraft that ends the turn in the protected aircraft's cell.
     - **Cyber Attack:** pick one cell. It goes off after the fuel check (step 7b).
2. **Movement.**
   - Every unit moves at the same time to its ordered cell. Units do not fight along the way.
   - Aircraft can't launch from a cratered runway.
   - Launching from a dispersed base costs 1 cell of move, and from an underground hangar 1 more. A fuel farm adds 1.
   - A surge sortie doubles the aircraft's move this turn; next turn it sits out (no move, no shots).
   - A typhoon's 3 x 3 area is closed to aircraft: none may end its move there.
   - A tanker inside a volcanic ash cloud (inject) refuels no one.
   - **CCA wingman (USA):** there is no escort order (Captain Russell, 14 Dec 2026). A CCA that ends its move airborne in the same cell as a US air superiority fighter flies as its wingman this turn: the fighter gets +1 on its air-to-air and strike odds, and the first hit meant for the fighter (air-to-air or SAM) hits the CCA instead.
   - SAMs move 1 cell, onto their own coast, their own bases or an island their side holds.
3. **Sensors.** Each side's picture is worked out after the move, from its aircraft, drones, radar planes, SAMs and islands (the satellite photo was taken before the move).
4. **Air combat.**
   - Every fighter armed for air-to-air fires once, all at the same moment, so a jet that is shot down still fires this turn.
   - A fighter can only fire at an enemy aircraft its side can see, within its range: 1 cell for most fighters, 2 for the J-20, 1 more with Long-range air-to-air missiles. A surging fighter fires twice.
   - **Fighters screen:** if any armed enemy fighter is in range, the shooter must fire at one of those first. It picks the most damaged one.
   - Otherwise it fires at the most valuable target in range, in this order: bomber, early warning, tanker, multirole jet, airlift, fighter, drone.
   - A strike-loaded F-35A or J-35A doesn't fire in air combat.
   - Each hit does 1 damage.
5. **SAMs.**
   - Each Active SAM fires up to 2 shots at enemy aircraft within 2 cells (3 with Extended-range interceptors).
   - **Integrated air defense (China):** a Chinese SAM fires at any aircraft its side sees, and reaches 1 cell farther while it stands on a Chinese base. A US SAM fires only at aircraft its own radar sees (2 cells, stealth jets only next to it).
   - Its order of targets: bomber, multirole jet, early warning, tanker, airlift, fighter, drone.
6. **Strikes, then cruise missiles.**
   - **Strikes:**
     - A strike aircraft must end its move on the target cell or next to it.
     - It hits the unit or building the player picked, if its side can see it. Otherwise it hits the most expensive enemy ground unit, parked aircraft or building its side can see in that cell. One strike hits one thing, so aircraft spread over ACE strips are hit one at a time.
     - Aircraft in an underground hangar can't be struck. Aircraft in hardened shelters take half damage, rounded down.
     - A building is destroyed by one hit. A decoy is destroyed by one hit and gives no points.
     - Targeting pods add +1. GPS jamming (inject) takes 1 off. A no-strike area (ROE inject) can't be targeted.
     - On an enemy base with nothing seen, it craters the runway. Strikes on enemy bases are allowed only after an ROE inject.
     - Each hit does 1 damage, or 2 from a bomber.
   - **Cruise missiles:**
     - Each salvo flies to a cell within the bomber's salvo range: 4 for the JASSM-ER, 5 for the CJ-20 (6 until the tech tree tuning, 16 Dec 2026).
     - Every enemy Active SAM within 2 cells of the target gets one try to intercept it, until one succeeds. A SAM has 2 intercepts a turn.
     - A salvo that gets through rolls to hit and does 2 damage.
   - **DF-26 (China):** the battery stands on a Chinese base and fires at any cell within 8, then reloads for 2 turns. It flies and is intercepted like a salvo (Patriot gets +1 against it), rolls at step 4 and does 2 damage. Enemy home bases need the ROE inject, as for strikes.
   - **Shipping lane:** a strike or salvo into a cell of a shipping lane inject costs the striking side 5 VP.
7. **Logistics.**
   - **Fuel:**
     - Each airborne aircraft must end within its fuel range of a friendly field: a base, an island airstrip or ACE strip on an island its garrison holds, a coast ACE strip, or (with Forward refueling points) any island it holds.
     - If it doesn't, a friendly tanker within 2 cells must refuel it. Each tanker refuels 2 aircraft a turn (4 with the tanker boom upgrade, 1 fewer in a fuel shortage).
     - If neither happens, the aircraft is lost. A fuel loss gives no points to the other side.
     - Fuel range (`reach` in `data.js`) is 5 for the F-22, F-35A, J-35A and CCA, and 6 for the J-20 (each 1 more since the hex grid, 13 Dec 2026, so fighters still reach Port Selang). It is 6 for the H-6K, airlift and early warning, 8 for the B-2 and tankers, and 10 for drones.
   - **Landing and reloading:** an aircraft that ends on its own field parks there. A bomber parked on a base reloads salvos from the base's spare stock (munitions storage adds 1 every 2 turns; Deep magazines refill it on any field; an airstrip on Tavu Atoll adds 1 a turn). A maintenance hangar repairs 1 hit point a turn on parked aircraft.
   - **Garrisons:**
     - An airlift ordered to land a garrison on an island lands one there for 2 supply, unless enemy troops are already there.
     - If both sides land on the same island in the same turn, both get ashore and nobody holds it.
     - A garrison on an island can move 1 cell a turn, only to cells of that same island (Captain Russell, 20 Dec 2026).
   - **ACE strips (USA):** no longer offered on the airlifter's card (Captain Russell, 20 Dec 2026: removed for the C-17); the engine still reads one. A US airlift that ends on its own coast or an island its garrison holds can set up an ACE strip there for 3 supply, with the JFACC's approval. With Strategic airlift it can land a garrison and set up a strip in one turn.
   - **Runway repair:** costs 2 supply, and the runway opens at the end of the next turn (1 supply and the same turn with Rapid runway repair).
7b. **Cyber Attack.** Every aircraft that ends the turn airborne on the attacked cell, enemy or friendly, loses its instruments and crashes (Captain Russell, 14 Dec 2026). An enemy crash counts as a kill, so the attacker scores it; your own crash scores for no one. Parked aircraft, ground units and an aircraft under Cyber Protection are safe.
8. **Points and income.**

| Points | How |
|---|---|
| +1 a turn | For each island you hold: your garrison is on it, no enemy garrison is, and no armed enemy fighter is within 1 cell of it |
| Half the unit's listed cost, rounded up | For each enemy unit you destroy, using the cost before China's discount, so a kill is worth the same whoever bought the unit |
| +2 a turn | While the enemy's Main Base runway is cratered |
| +5 | For each island you hold at the end of turn 10 |

**Start:** each side has 20 supply on day 1 (Captain Russell, 16 Dec 2026, with the tech tree; it was 10), so it can build before the first income.

**Income each turn:**
- 6 from the Main Base.
- 2 from each outpost with an open runway.
- 1 from each island held. Port Selang adds 2 more.
- 2 from each supply depot, and 2 with Agile logistics.
- 4 with the Logistics main effort that day.

**Research points each turn** (Captain Russell, 20 Dec 2026: tied to the bases, not given for existing): 1 from the Main Base, 1 from each outpost with an open runway, and 2 more with the Research main effort that day (`researchFor`). Every screen shows the projected supply and research for the end of the day under its balances (`projected`).

9. **Arrivals.** Bought units appear on the base named in the buy list (aircraft parked), buildings appear at their place (refunded if the place was lost this turn), decoys appear on their cell.
10. **Next turn.** A Chinese upgrade bought last turn is ready. Then the inject roll: two turns after the last inject there is a 65% chance of a new one, and three turns after there always is.

The game ends after turn 10. Most points wins, and a tie is a draw. The White Cell may end it early; it is then scored as if that turn were the last (islands held get their +5).

## The economy (week 3)

- Who buys what (Captain Russell, 16 Dec 2026, tech tree): the A4/A7 buys buildings, SAMs and munitions resupply; every other directorate buys its own units (the A3 fighters, bombers, the CCA and the DF-26; the A2 drones and early warning jets; the DIRMOBFOR tankers and airlift) and its own upgrades (and the A3 the surge sortie). Before the tech tree the A4/A7 bought every unit. Each seat has its own buy list in the orders (`buy`, `buyA2`, `buyA3`, `buyMob`, `buyA6`; `SFEngine.BUY_FIELD`), and an entry on the wrong seat's list is refused. Seats without a buy list for an item can request it from the A4/A7, who adds it or dismisses it.
- On screen a turn is a day: 10 turns = 10 days (Captain Russell, 13 Dec 2026). This appendix keeps the word turn.
- Every use of supply needs the JFACC's approval (Captain Russell, 13 Dec 2026; it was only over 6 supply): buys and upgrades by their buy list id, and garrisons, ACE strips, runway repairs and decoys by a key (`spendKey`: `drop:<unit>`, `ace:<unit>`, `repair:<base>`, `decoy:<x>,<y>,<looks>`); `spendsOf` lists them for the JFACC's card. A screen that holds the JFACC approves what it adds itself.
- **Approve or deny** (Captain Russell, 14 Dec 2026): the JFACC picks Approve or Deny for each spend, then presses Confirm. An approved spend is locked in for the day (the seat can't take it off and the host keeps it); a denied one is dropped from the orders with no error and taken off the seat's list.
- **Research points** (Captain Russell, 14 Dec 2026): upgrades cost research points (RP), not supply. Each upgrade costs 1 or 2 RP; each side starts with 5 RP and earns them from its bases (see Research points each turn). Supply buys units, buildings, munitions, decoys, garrisons, ACE strips and runway repairs. Upgrades still need the JFACC's approval, because they spend a resource.
- China's units cost 1 less (2 at least). The USA's upgrades work the turn they are bought; China's are ready the next turn.
- No limit per directorate: a seat may buy as many upgrades in one turn as research points allow, each only once (Captain Russell, 13 Dec 2026). Costs and effects are in `storm-front/data.js` (`BUILDINGS`, `UPGRADES`, `ITEMS`).
- Decoys are placed by A2 (2 supply, up to 3 a turn, on its own land). They look like the unit they imitate until an enemy unit is next to them or the enemy has Pattern analysis.
- **Mission command (USA):** if the clock runs out before the US JFACC commits, the US seats' orders still go through.

## The tech tree (16 Dec 2026)

Captain Russell, 16 Dec 2026: like Command & Conquer, units and upgrades unlock through buildings. Each side starts with a small force (below) and builds up.

| Building | Seat it serves | Cost | Needs | Unlocks |
|---|---|---|---|---|
| Squadron Operations | A3 | 6 | | Fighters (F-22, F-35A, J-20, J-35A), the CCA, Long-range air-to-air missiles, the surge sortie |
| ISR Operations Center | A2 | 5 | | ISR drones, the early warning jet, the A2 upgrades |
| Air Mobility Hangar | DIRMOBFOR | 5 | | Tankers, airlift, ACE strips, the DIRMOBFOR upgrades |
| Cyber Operations Center | A6 | 5 | | The cyber team's tasks (Cyber Attack and Cyber Protection), the A6 upgrades |
| Civil Engineer Squadron | A4/A7 | 4 | | SAM batteries, shelters, maintenance hangar, fuel farm, radar site, expeditionary airstrip, underground hangar, the A4/A7 upgrades |
| Weapons Storage Area | A3 | 7 | Squadron Operations | Bombers, munitions storage, munitions resupply, Targeting pods, Deep magazines, the DF-26 battery |
| Supply depot | A4/A7 | 6 | | +2 supply a day (open from the start) |

- The A4/A7 buys every building; the JFACC approves it like any spend. A building is ready the next day.
- A production building goes on one of your bases, one of each kind per base. A unit it unlocks arrives at a base where that building stands (`arrivalsFor`), so building at a forward field puts new units closer to the fight.
- An item is unlocked while its building stands anywhere on your side (`needsOf`, `unlocked`). A building that is destroyed (strikes and missiles can hit buildings in the cell) or whose base is lost locks its items again until another stands. Enemy buildings show only in cells your side sees, so scouting shows the enemy's plan. Home bases stay off limits until the ROE inject.
- Garrisons, decoys and runway repairs need no building. The satellite works from day 1.
- **Tuning** (16 Dec 2026): with the small opening the J-20's fuel range of 6 and the CJ-20's 6-cell salvos swung computer matches to China 84%. The J-20's fuel range is now 5 (it keeps its move of 5 and air-to-air range of 2) and the CJ-20 flies 5 cells: USA 44%, China 53% (BALANCE.md).

## Injects

A seeded deck of 15 cards (`INJECTS` in `data.js`, reworked 20 Dec 2026, Captain Russell: fun, on the map, and never aimed at one side), drawn at random about every other turn from turn 2. The White Cell may release the next card early but never chooses it. Every card is told to both sides and lands on a place; whoever is there feels it. Moving cards carry a `path`, one hex patch per day (`effectArea`). The map draws each one, the typhoon's next day dashed, and the day's playback flashes where a card lands.

| Card | Effect |
|---|---|
| Typhoon | Forms at the north or south edge and tracks 2 cells a day for 3 days, radius 2, then 1, then the eye. No aircraft may end a day in it, and nothing launches from under it |
| Earthquake | Every open runway within 2 cells of a random spot is cratered until repaired, and island airstrips there are wrecked, either side's |
| Volcanic ash | A radius 1 cloud drifting 1 cell a day for 2 days: tankers inside refuel no one, aircraft ending the day inside have 1 less fuel range |
| GPS jamming | Strikes and missiles within 2 cells of a spot are at -1 for 2 days; the spot drifts 1 cell a day |
| Solar storm | For one day both satellite photos are a single cell and both sides' cyber tasks fail |
| Fishing fleet | Every unit within 2 cells of a sea spot is visible to both sides today |
| Sea fog | Within 3 cells of a spot, units are seen only from their own cell and sensors inside see nothing beyond it, today |
| ROE change: home bases | Strikes on enemy home bases are allowed for the rest of the game |
| Civilian evacuation | No strikes or missiles within 2 cells of a city (or a random spot), today and next |
| Shipping lane | A lane at sea along an island's row for 3 days: each island within a row of it gives its holder +1 supply a day; a strike or missile in the lane costs 5 VP |
| Supply cache | On a random island: the first side with a garrison alone there at day end gets 5 supply |
| Space debris | Neither side has a satellite photo today |
| Fuel depot fire | The fuel depot island (a random island on random maps) gives no income and is no field (no refuel or rearm) for 2 days |
| Monsoon | No airlift can land a garrison on one island for 2 days |
| Rogue wave | Garrisons on the beach cells of one island (one with garrisons if any) lose 1 hit point |

The old one-sided cards (runway cratered, tanker grounded, comms, intel windfall, defector, reinforcements, fuel shortage) are out of the deck; their rules stay in the engine so an old saved match still loads.

## Starting forces (each side)

Since the tech tree (16 Dec 2026): scouts and defenders only, 10 units.

- 2 air superiority fighters (F-22 / J-20) and 1 airlift (C-17 / Y-20) at the Main Base.
- 2 ISR drones, also at the Main Base: every aircraft starts there (Captain Russell, 19 Dec 2026).
- 1 SAM at each base.
- 1 recon satellite and 1 cyber team (idle until a Cyber Operations Center stands).
- No buildings. The COA adds one more unit at the Main Base.

Before the tech tree each side also started with 2 stealth multirole jets, 1 bomber with 2 salvos, 2 tankers and 1 early warning jet. The engine tests still play that opening (with every production building standing) for the rules they check.

The test mode's White Cell view has a switch that allows strikes on home bases and a button that releases the next inject, for testing.

## Checking the engine

`node tools/storm-front-test.mjs` checks the rules in this appendix. It then plays 300 random games to the end, with random purchases and decoys, and prints how many each side won.

## Planning, COA development and the debrief (reworked 18 Dec 2026)

Captain Russell, 18 Dec 2026: COA development is its own phase, led by a seventh seat, the A5/A9 (Plans and Assessment). A team plays with 4 to 7 cadets; one cadet can hold several seats ("dual hatted"; with 4: JFACC + A5/A9, A2 + A6, A3, DIRMOBFOR + A4/A7). Reworked the same day (Captain Russell): no war-game; the six COAs are the main choice, then a pre-filled scheme of maneuver. The plan never scores; it changes play only through the COA's extra unit and building.

- **Planning room** (`plan.js`, in the lobby and the White Cell's planning time), three tabs:
  - Planning steps (Captain Russell, 19 Dec 2026, a JFACC sandwich): 1 Mission analysis (JFACC), 2 Bases, 3 Build COAs and 4 Enemy COAs (the A5/A9, who writes the most likely and most dangerous enemy course of action), 5 Decision (JFACC). The JFACC can do any step.
  - Build COAs (A5/A9): the side's six COAs as picture cards; the A5/A9 picks up to three (the same COA can't be picked twice). Each picked COA gets a scheme of maneuver from a pre-filled list, one option for that scheme and a risk line. The island order, the main effort for each phase (days 1 to 3, 4 to 7, 8 to 10), the build order and the arrows on the map all follow from the scheme and its option (`SCH`, `expand`).
  - Decision: one comparison matrix (extra unit, building, scheme, islands, main effort by phase, risk), the A5/A9's recommendation, then the JFACC picks the COA and locks it in. Mission analysis and Decision show the map too (Decision one per COA), and every arrow starts at the Main Base, where all the air assets start (Captain Russell, 19 Dec 2026).
- **The six COAs** (`COAS` in `engine.js`, the same keys for both sides): each puts one extra unit and one building at the side's Main Base on day 1 (`setCoa`). No stat edge.

| COA | USA | China | Building |
|---|---|---|---|
| Air | Air Dominance: F-22 Raptor | Fighter Sweep: J-20 Mighty Dragon | Squadron Operations |
| Seize | Island Hop: C-17 Globemaster III | Island Grab: Y-20 Kunpeng | Air Mobility Hangar |
| Strike | Long-Range Strike: B-2 Spirit | Missile Barrage: DF-26 battery | Weapons Storage Area |
| ISR | Eyes Forward: E-3G Sentry | Eyes Forward: KJ-500 | ISR Operations Center |
| Defend | Fortress Bases: Patriot battery | Home Fortress: HQ-9 battery | Civil Engineer Squadron |
| Sustain | Sustain the Fight: KC-46A Pegasus | Sustain the Fight: YY-20A | Supply depot |

- **Schemes of maneuver** (`SCHEMES` in `engine.js`, options in `SCH` in `plan.js`):

| Scheme | Options | Main effort by phase |
|---|---|---|
| Island hop: take the islands one at a time | Nearest, Port Selang or farthest first | Air, Logistics, Air |
| Sweep, then seize: win the air, then land | Clear the sky over Port Selang, the nearest or the farthest island | Air, Air, Logistics |
| Strike their base: garrisons now, bases once the ROE allows | Hit their garrisons, SAMs or Main Base first | Strike, Strike, Air |
| Turtle defense: hold close to home | Home bases only, or home and the nearest island | Force protection, Force protection, Air |
| Feint and land: show force at one island, land on another | Land on the farthest, Port Selang or the nearest island | Intelligence, Air, Logistics |

- **No planned branch** since 19 Dec 2026 (Captain Russell: too complex for this scenario). The engine still knows `switchBranch` and the `branch` order, but no screen offers it.
- **Measures of effectiveness** (`moeOf`, `st.moe`): after each day the engine records each side's VP, islands held, aircraft airborne and lost, kills and supply. During play the A5/A9 tracks them and sets the main effort each day (since 18 Dec 2026; before that it was only a call to the JFACC).
- Computer staffs follow the scheme in effect (`opts.plan` in `bot.js` gets `planNow`: island order, phase main efforts, build order first). A test player A5/A9 proposes three COAs, the first its style's COA and scheme (`pickCoa`, `pickScheme`), and recommends it; a test player JFACC locks it in.
- The plan locks when the COA is locked in. The enemy never sees your COA.
- **Debrief** (after action review) at the end of the match shows the result as the game decided it, points over time, each side's scheme of maneuver over the paths its units really took, a day-by-day replay of what each side saw next to the truth, the injects, and the A9 assessment led by the A5/A9: the COA and scheme, what happened, the measures of effectiveness by day, and the plan's main effort and the A5/A9's pick for each day. The team adds its own went well and didn't go well notes. Seats see their own side; the White Cell sees both and prints it or saves it as a PDF.

## Balance runs (week 6)

- `storm-front/bot.js` (`SFBot.orders(game, side, {seed, style})`) is a computer staff. It plays only from `SFEngine.view` of its side (the tests check that moving an enemy it can't see never changes its orders) and every order it writes passes `validate`. Styles: balanced, aggressive, defensive. It is also the practice opponent.
- `node tools/storm-front-balance.mjs [games per pairing] [--md file] [--set PATH=value]` plays every pairing of styles to the end and reports wins by side, where the points came from, who held each island, losses and purchases. `--set` tries a number change for one run only, for example `--set UNITS.f35.cost=5`.
- The latest report is `storm-front/BALANCE.md`. No numbers were changed in week 6: the gap (China about 53% to 43%) is left for the cadet playtest, with the measured levers listed there.

## Playtest wave 7 rules (Captain Russell, 19 Dec 2026)
- **No ACE strips** and **no base posture**.
- **Airlift:** an airlifter carries 1 garrison (2 with Strategic airlift). After landing its last one it must end a day on one of its own bases to load again (`u.lifted`).
- **Decoys** cost 2 supply, belong to the A2 and last the whole match; nothing exposes them except taking a hit.
- **Cyber:** the cyber team does one task a day (Cyber Attack or Cyber Protection) from day 1; with a Cyber Operations Center it can do both. The Second cyber team upgrade is gone.
- **Research:** each side starts with 5 research points.
- **Buildings** are bought by the seat they serve (`itemSeat`).
- **Main effort:** the A5/A9 picks one a day and locks it in (`meLock`); after that the host ignores changes that day.
- **Unit numbers:** an enemy unit is never shown with its number (`noCount`, `hideCounts`).
- **Planning steps:** Mission analysis, Bases, Build COAs, Enemy COAs, Decision, in order; each step locks once finished (`plan.step`, `SFPlan.applyPatch`).
- **Map pins:** any seat can drop a pin in its seat color; the White Cell laptop passes it to the rest of that side at once. Drawing only, never stored.

## Main effort

Captain Russell, 13 Dec 2026: one focus area each turn instead of a map sector. It lasts that turn only. Since 18 Dec 2026 (Captain Russell) the A5/A9 sets it, its one job during execution. Since 19 Dec 2026 (Captain Russell: a bonus to attacks is boring) no main effort changes the odds of any shot. On 20 Dec 2026 (Captain Russell) combat air patrol and the Strike building wreck were replaced by Afterburners and Research.

| Focus | Effect this turn |
|---|---|
| Afterburners | Every one of your aircraft moves 1 cell farther and its fuel range is 1 longer |
| Research | +2 research points at the end of the turn |
| Intelligence | Everything that spots for you sees 2 cells farther: every aircraft, drone, SAM and garrison, and your three bases |
| Logistics | +4 supply at the end of the turn |
| Force protection | Camouflage and dispersal: at the end of the day the enemy forgets where your units were (only what they see live stays), and their satellite photo the next day shows none of your units (`st.camo`) |

A cyber attack on comms cuts China's main effort for the turn; the US keeps it (mission command).
