# Storm Front: combat math (appendix)

This appendix covers how a Storm Front turn resolves: the rules the engine (`storm-front/engine.js`) runs, written so a cadet or a White Cell member can check any result by hand. The numbers come from `storm-front/data.js`. They are starting values, and playtests will tune them. Change the code and this file together.

Nothing a player writes or says changes an outcome. Only orders and the dice decide a result. A match uses one seed, so the same orders on the same seed always play out the same way. That makes the replay and the debrief exact.

## The map

- The map is a grid 16 cells wide and 14 tall (it was 12 tall until 22 Dec 2026, Captain Russell: the board now fills a normal screen's height; the two new rows are in the south, so every distance between bases and islands stayed the same). China holds the west edge and the USA holds the east edge.
- **Not mirrored** (Captain Russell, 13 Dec 2026). The bases, coasts and islands sit differently on each side, but the distances are kept fair:
  - Steps from each default Main Base to the islands (nearest cell): Banoka Island 5 from China and 10 from the USA, Port Selang 6 and 6 (moved one column west on 24 Dec 2026; it was 7 and 5), Tavu Atoll 11 and 5.
  - Good Outpost sites (`SCENARIO.spots`, which the computer staff uses) close the gaps: China's are 3 cells from Banoka Island and 4 from Port Selang, the USA's 3 from Tavu Atoll and 7 from Port Selang.
  - China's coast bulges out south of its Main Base (toward Port Selang); the USA's juts out at its north and centre.
- **The map is a hex grid** (Captain Russell, 13 Dec 2026: on squares a diagonal step went as far as a straight one, so diagonal moves were too strong). Pointy-top hexes; odd rows sit half a cell to the right.
- **Distance** is the number of hex steps between two cells. Every cell has 6 neighbours, all 1 step away, so a unit's move and fuel range reach about the same distance in every direction.
- **ISR drones** (RQ-4, WZ-7) move 5 a turn (Captain Russell, 14 Dec 2026). On screen a unit's `see` is called Vision.
- **Hex tuning** (13 Dec 2026): on hexes the far sides of an island are 1 step farther than on squares, so the C-17 and Y-20 move 5 (an island is 5 steps from each Main Base) and fighter fuel range went up by 1 (the J-20 went back to 5 with the tech tree, 16 Dec 2026). With that, computer-run matches came out USA 54%, China 43% (see BALANCE.md).
- **Areas:** the satellite photo is a hex patch, the cell picked plus one ring (7 cells), or two rings (19 cells) with the Satellite constellation (Captain Russell, 14 Dec 2026: targeting effects have a radius around the target). Inject areas are hex patches too (radius 0 to 3), and the typhoon, ash cloud and GPS jamming move a little each day (no sectors since 19 Dec 2026, Captain Russell).
- **No sectors** (Captain Russell, 19 Dec 2026): the log names a place by its island, city, coast or the nearest island at sea (`placeOf`).
- **Bases** (Captain Russell, 22 Dec 2026): each side starts with a Main Base only and builds Outposts during the match (see Bases and Outposts). The staff places its Main Base in planning (the Main Base step): any cell of its own home land (`homeCell`) that isn't a city (`baseSpotOk`, `basesOk`). At day 1 `setBases` moves it, with the units standing there. A staff that never locks it keeps the scenario's spot (`defaultBases`).
- **Enemy bases are hidden** (Captain Russell, 19 Dec 2026): a side's view lists an enemy base only once one of its sensors has seen that cell (`seenBases`, kept for the match).
- **Islands:** the Classic map has three: Banoka Island (north), Port Selang (center) and Tavu Atoll (south). Each game deals them their bonuses at random (next section); with no deal (the engine tests) they are Banoka radar, Port Selang port, Tavu fuel depot.

## Island bonuses (Captain Russell, 20 Dec 2026)

Every island held gives +1 supply a day and 2 VP a day (8 more at the end). On top of that each island has one bonus, dealt at random to the islands at the start of every game (`dealPerks` from the game's seed, kept in `st.perks`, island id to bonus; no two islands get the same one). The list is `ISLAND_PERKS` in `data.js`:

| Bonus | What the holder gets |
|---|---|
| Deep-water port | 2 more supply a day (3 in all). |
| Radar site | Sees everything within 3 cells of the island. |
| Fuel depot | A bomber parked at a field there (an Outpost or ACE strip) reloads 1 salvo a day. |
| Research station | 1 more research point a day. |
| Regional capital | 3 VP a day instead of 2. |
| Satellite ground station | The satellite photo covers one more ring of cells. |
| Supply stockpile | 6 supply, once, to the first side to hold the island (`looted`). |

On the game map each island shows its bonus as one icon under its name; a click on the island explains it. The White Cell's Map card lists the deal and can deal again in the lobby. The depot fire inject burns the fuel depot island if there is one, else a random island (no income, no refuel, no research station point there for 2 days).
- The above is the **Classic map**. Since 19 Dec 2026 the White Cell may deal a random map instead (next section).

## Random maps (Captain Russell, 19 Dec 2026)

Every match can play on a new map, for replay value. `storm-front/mapgen.js` (`SFMap.generate(spec)`) builds a whole scenario map from one seed spec `{seed, layout, n, flip}`; the same spec always gives the same map, so the host, every seat, the packet (`packet/?map=seed.layout.n.flip`) and a saved match file draw the same one. A game keeps its spec in `st.map` (null = Classic); `SFEngine.useMap(spec)` swaps the scenario's contents in place, and every engine call that gets a state or a view switches to that state's map first.

- **Layout** (`ew`, `ns`, `nesw`, `nwse`): the two sides east and west, north and south, or in opposite corners; which side gets which edge is random (`flip`).
- **Home land:** everything past a noisy line in from the side's edge, kept in one piece. Each side's coast is drawn on its own, never mirrored. North / south home lands are thinner (about 2 rows; Captain Russell, 19 Dec 2026), so the sea between the sides stays about as wide as on a landscape east / west map.
- **Bases:** the Main Base near the middle of the side's front, set back from the water when it can be, and two good Outpost sites (`spots`) on the coast toward each end, at least 3 apart. Each side still starts with its Main Base only.
- **Islands:** 2 to 4, one in each slice across the gap, at least 3 steps from either coast. One island has 3 or 4 cells and a town, the rest 2 or 3. The bonuses are dealt by the game, not the map (Island bonuses above). Names come from a large made-up pool (Island, Atoll, Isle or Key; no "Port X", since any island may get any bonus).
- **Ground:** 1 or 2 coastal cities on each side and a town on the port island, 2 or 3 high ground cells inland on each side, jungle on the bigger islands (always leaving a landable cell), a river on a bigger home land.
- **Fairness check (loose on purpose):** a map is dealt again if any island is under 3 or over 12 steps from either Main Base, if the two sides' total steps to the islands differ by more than the island count plus 1, if every island is 2 or more steps closer to the same side, or if one home land is over 1.43 times the other. A small edge is allowed (Captain Russell: "you got to adapt to the map").
- Planning, the packet, the mission text and the fuel depot rule read the islands from the map (`islandByBonus`); aircraft tokens face the enemy Main Base. Practice mode stays on the Classic map.

## Bases and Outposts (Captain Russell, 22 Dec 2026)

| | Main Base | Outpost |
|---|---|---|
| At the start | 1 a side | None |
| Cost | | 5 supply (3 with the Fast builders perk), approved by the A4/A7 |
| Supply a day | 8 | 2 while its runway is open |
| Research points a day | 2 | None |
| Hit points (`BASE_HP`) | 8 | 3 |
| When they are gone | Destroyed: the match ends on the spot and the side that destroyed it wins (see Winning) | Destroyed, with every building on it: 8 VP to the enemy |

- **Where an Outpost goes** (`outpostWhy`): the side's own home land, or an island its garrison holds. Not in a city, at least 2 cells from the side's other bases, and up to 3 standing or in work at once (`OUTPOST_MAX`).
- **Who builds it** (Captain Russell, 24 Dec 2026: an Outpost takes people and time, it doesn't appear the day it is bought): an engineer team, the RED HORSE team (USA) or Airfield engineers (China), an A4/A7 unit. Each side starts with one at its Main Base; another costs 3 supply from the Civil Engineer Squadron. 2 hit points, moves 2 cells a day over its own land like a SAM, sees 1. To reach an island it flies on the airlifter alone, like a SAM, and lands where a garrison already holds.
- **Building:** the team ends the day where it stands and starts the Outpost there (order `op`, no move that day). The A4/A7 approves it like a building and the supply is paid when the work starts (step 7). The Outpost opens at the end of the next day (step 9) and pays from the day after. The team can't move or be loaded while it works (`work`). If it is destroyed first, the Outpost and the supply are lost. On an island, the work waits while no garrison of that side holds it. Then the team is free for the next site.
- **What it is:** a full base. Aircraft refuel and park there, its radar sees 2 cells, and any building that goes on a base can stand there. It needs no building first.
- **Hitting a base:** a strike or missile hits the base itself when the player names the base, or when nothing else can be seen in the cell. A hit takes the attacker's damage (1 from a fighter, 2 from a bomber, salvo or DF-26) off its hit points and craters the runway. Only engineers bring a base back (Repairs, next).
- **Repairs** (Captain Russell, 24 Dec 2026: the engineers do them): an engineer team standing on one of its side's bases can repair it (order `fix`, no move that day; one team to a base; the JFACC approves). It costs 2 supply when the work starts, and at the end of the next day the runway opens and the base gets back up to 2 hit points (`FIX_HP`). With Rapid runway repair it costs 1 and is done the same day. A new hit during the work sets it back a day at no extra cost; if the team is destroyed, the work and the supply are lost. Nothing repairs itself: a side with no team needs to buy one. A destroyed building isn't repaired, it is built again.
- **Bases can be struck from day 1** (Captain Russell, 23 Dec 2026; home land was off limits until day 6 before). The side still has to find a base first.
- **Overrun:** an enemy Outpost on an island you now hold falls at once, for the same 8 VP.
- The Expeditionary airstrip is off sale (an Outpost does its job). The ACE strip stays as the USA's cheaper version (step 7).

## Ground (week 5)

Captain Russell, 13 Dec 2026: more than land and sea. Tap any empty cell to see its ground and rule.

| Ground | Where | Rule |
|---|---|---|
| Open sea | Every water cell | No effect (the shallows rule was removed 22 Dec 2026). |
| Coast | Each side's home land | SAMs and decoys can move here. |
| High ground | 3 cells on each coast | A ground unit there sees 1 cell farther; a SAM there reaches 1 cell farther. |
| City | Lianshan (China), Port Halden (USA), Selang town (Port Selang) | A strike or missile aimed at the cell costs the side that fires it 2 points, hit or miss (collateral damage). An intercepted missile never arrives, so it costs nothing. |
| Beach | Island cells that are not jungle or town | Airlift can land a garrison. |
| Jungle | One cell each on Banoka Island and Port Selang | Airlift can't land. A ground unit there (SAM, garrison, decoy) is seen only from the next cell; a satellite photo still sees it and a SAM in Enhanced Sensors still gives itself away. |
| Air base | Main Bases and Outposts | Runway, ramp and the base's own radar (2 cells). |

Airlift can't land a garrison on jungle or high ground.

## The odds table

Every attack is one roll of 1 to 100. The roll hits if it is at or under the chance. The chance comes from the attack's **net step**:

| Net step | 0 or less | 1 | 2 | 3 | 4 | 5 | 6 or more |
|---|---|---|---|---|---|---|---|
| Chance to hit | 10% | 25% | 40% | 55% | 70% | 85% | 95% |

So one step is worth 15% between 10% and 85%, and 10% from 85% to 95%. **Cadets never see steps** (Captain Russell, 22 Dec 2026: a flat +1 means little without a reference point). Every screen shows percent: `odds()` also returns `steps`, a list of `[label, points]` whose first entry is the chance to start from and each later one the points it adds or takes away; they add up to the final chance (`stepsOf`). The tables here give the engine's steps with the percent beside them.

The net step is the attacker's step, plus or minus the modifiers below. Each order screen shows the chance and every part of the net step before the cadet commits.

| Attack | Starts at | Modifiers |
|---|---|---|
| Air-to-air | The shooter's air-to-air: F-22 step 5 (85%); J-20 and F-35A 4 (70%); J-35A 3 (55%); CCA 2 (40%) | Minus the target's evade: F-22 2 steps (-30%); J-20, F-35A, J-35A 1 (-15); everything else 0. Hunt past enemy fighters in range: -1 (-15). Ace: +1 (+15). CCA wingman: +1 (+15) |
| SAM at an aircraft | Step 3 (55%) | Minus the target's evade |
| Strike by an aircraft | The aircraft's strike: B-2, F-35A, J-35A step 4 (70%); H-6K, J-20 2 (40%); F-22 1 (25%) | Targeting pods +1 (+15), A2 designated target +1 (+15), CCA wingman +1 (+15), GPS jamming -1 (-15) |
| Cruise missile or DF-26 hits its target | Step 4 (70%) | A2 designated target +1 (+15), GPS jamming -1 (-15) |
| SEAD: anti-radiation missile at a SAM | Step 3 (55%) | The SAM's radar is on (Enhanced Sensors, the default posture) +1 (+15), A2 designated target +1 (+15) |
| SAM intercepts a missile | Step 3 (55%) | Patriot +1 (+15). The stealthy JASSM-ER -1 (-15) |
| Ground fight (garrison at garrison) | Step 2 (40%) | Close air support: +1 (+15) for each of its side's strike aircraft next to the island, up to +2 (+30) |

Worked examples:

| Example | Steps | In percent |
|---|---|---|
| F-22 shooting at a J-20 | 5 - 1 = 4 | 85 - 15 = 70% |
| The same F-22 as an ace | 5 - 1 + 1 = 5 | 85 - 15 + 15 = 85% |
| J-20 shooting back at the F-22 | 4 - 2 = 2 | 70 - 30 = 40% |
| HQ-9 intercepting a JASSM-ER | 3 - 1 = 2 | 55 - 15 = 40% |
| Patriot intercepting a CJ-20 | 3 + 1 = 4 | 55 + 15 = 70% |
| F-35A on SEAD at an HQ-9 with its radar on | 3 + 1 = 4 | 55 + 15 = 70% |
| B-2 striking a designated target | 4 + 1 = 5 | 70 + 15 = 85% |

## Seeing (fog of war)

Each side sees enemy units only through its own sensors. What any unit of a side sees is shared with that whole side.

| Sensor | Sees ordinary units | Sees stealth units |
|---|---|---|
| Most units (fighters, bombers, tankers, airlift, SAMs, garrisons) | Within its Sees range (1 or 2) | Within 1 (next to it) |
| F-35A | 2 | 2 |
| E-3G Sentry | 4 | 4 |
| KJ-500 | 4 | 4 |
| A base | 2 | 1 |
| The radar site island (while held) | 3 | 1 |
| Satellite photo | Everything in its 7 cells (19 with the constellation). A decoy shows as the unit it imitates | Not airborne stealth aircraft |

- **The F-22 is very low observable.** Every sensor sees it 1 cell closer than other stealth units, so most units spot it only in the same cell. The J-20, J-35A and HQ-9 see it only in the same cell, and the KJ-500 from 3.
- **Aircraft parked on a base** count as ordinary units, because a jet on the ramp can be seen.
- **SAM posture (A4/A7, Captain Russell, 21 Dec 2026).** Each SAM has one posture a day (`SAM_MODES` in `engine.js`; every posture fires):
  - **Enhanced Sensors:** it sees 1 cell farther. It radiates, so the enemy sees it from 2 cells beyond its sensors' normal range. A SAM starts here.
  - **Stealth (Hidden from all enemy sensors until it shoots):** no sensor, satellite photo, signals intelligence or inject reveals it. Once it fires (at an aircraft or a missile) the enemy sees it at the end of that day and through the next day (`samHidden`).
  - **Hit and Run (after it fires, it moves to an adjacent tile for free):** its radar stays off until then, so the enemy sees it only within its sensors' normal range and Signals intelligence misses it. Right after the SAM step, and again after intercepts, a SAM that fired moves to a random next cell of its own land, so a strike on the cell it fired from finds nothing.
  - Old saves: Active reads as Enhanced Sensors and Silent as Stealth.
- **Missiles.** A SAM carries 4 missiles and, since 24 Dec 2026 (Captain Russell, six-seat rework), a fighter 2 (3 with the Full racks advantage) (`mag` in `data.js`, `magMax`, `magOf`). Each shot at an aircraft and each intercept uses one; an empty SAM or fighter can't fire. A CCA has none of its own to track.
- **Satellite approval** (Captain Russell, 19 Dec 2026): the A2/A6 aims the photo and it goes to the JFACC at once; the A2/A6 may change it until the JFACC approves. An approved photo is taken at once, one never approved by the end of the day isn't taken, and a denied one is cleared.
- **No cyber and six seats** (Captain Russell, 24 Dec 2026): Cyber Attack, Cyber Protection, the cyber team, the Cyber Operations Center, the A6 seat, the cable landing station and the Hardened networks and Pattern analysis upgrades are gone. The A2 became the A2/A6 and runs the satellite; Satellite constellation is its upgrade, in Pattern analysis's place.
- **Satellites** are overhead every turn (Captain Russell, 13 Dec 2026). The A2/A6 picks a cell and, once the JFACC approves, the photo covers that cell and the ring around it (7 cells; 19 with the Satellite constellation upgrade). At the map's edge the cells off the map are simply missing. A decoy in the photo still looks like the unit it imitates: only a hit gives it away.
- **The photo is immediate intel** (Captain Russell, 13 Dec 2026): it is taken the moment the JFACC approves it (`satShot`; in a match the White Cell laptop takes it when the aim arrives), and the side sees the enemy in that square where they are right now for the rest of the day. It never shows where they move: when the day resolves, the photo is not taken again after the move. One photo a day, two with the Second look perk, aimed together (orders `sat` and `sat2`, `satAims`, `satTake`) and each taken when the JFACC approves it (`satCap`, `satLeft`); a photo can't be moved once taken. An aim nobody took is taken at the start of the resolve, before anything moves.
- **Last seen:** each side keeps a marker where it last saw each enemy unit, tagged with the turn.

## Resolving a turn

Both sides' orders resolve together, in this order:

0. **Purchases.** Everything on the buy list is paid now, upgrades in research points and the rest in supply. A US upgrade works this turn; a Chinese one is ready next turn; units and buildings arrive at the end of the turn (step 9).
1. **Postures, loadouts and marks.**
   - SAM posture, fighter loadouts and fighter tasks take effect.
   - **Deeper options** (Captain Russell, 21 Dec 2026, gameplay review; each is one simple choice, or none, because cadets get one 2 hour block to learn the rules and the AS 300 JFACC knows them deeper):
     - **Fighter task (A3):** each air superiority fighter, and each multirole jet on air-to-air, is on Sweep (the default) or Hunt (`task`, it stays set until changed). See step 4.
     - **SEAD loadout (A3):** the F-35A and J-35A pick Air-to-air, Strike or SEAD each day. See step 4b.
     - **Target designation (A2):** the A2 marks up to 2 enemy units or buildings its side sees at the start of the day (team field `mark`, `MARKS`). Strikes, cruise missiles, DF-26 missiles and SEAD on a marked target get 1 step (15%, for example 70% becomes 85%), and a strike or missile at a cell with no target named goes for the marked one there. Fighters and SAMs shoot at a marked aircraft in their range before any other, Sweep or Hunt (Captain Russell, 24 Dec 2026), with no better odds. Marks last the day.
2. **Movement.** One aircraft a side to an open cell (Captain Russell, 22 Dec 2026): two of your aircraft can't end the day in the same cell unless it holds one of your bases or strips, where any number park. A CCA may share its fighter's cell, ground units and enemy aircraft don't count, and a damaged aircraft flying itself home is exempt. If two orders ask for one cell, the unit listed first keeps it and the other holds.
   - Every unit moves at the same time to its ordered cell. Units do not fight along the way.
   - Aircraft can't launch from a cratered runway.
   - **Damaged aircraft** (Captain Russell, 21 Dec 2026, gameplay review: one token is a squadron, and a squadron that takes a hit goes home): an aircraft below its full hit points is damaged. It can't shoot, strike, fire salvos, refuel others, land a garrison or carry a SAM. Airborne, it flies home by itself to the nearest friendly field it can reach (`rtbCell`); its orders are dropped. Parked, it stays on the ramp until it is repaired (step 7). A second hit destroys it as before.
   - A fuel farm adds 1. The Afterburners main effort adds 1.
   - A garrison moves 1 cell a day on its own island (the DIRMOBFOR orders it).
   - A typhoon's area is closed to aircraft: none may end its move there.
   - A tanker inside a volcanic ash cloud (inject) refuels no one.
   - **CCA wingman (USA):** there is no escort order (Captain Russell, 14 Dec 2026). A CCA that ends its move airborne in the same cell as a US fighter (F-22 or F-35A) flies as its wingman this turn: the fighter gets 1 step on its air-to-air and strike odds (for example 55% becomes 70%), and the first hit meant for the fighter (air-to-air or SAM) hits the CCA instead.
   - SAMs move up to 2 cells a day and decoys up to 3 (Captain Russell, 23 Dec 2026), only over land: every cell on the way must be their own coast, their own base or an island their side holds, so they never cross the sea (`roadCells`).
3. **Sensors.** Each side's picture is worked out after the move, from its aircraft, drones, radar planes, SAMs and islands (the satellite photo was taken before the move).
4. **Air combat.**
   - Every fighter armed for air-to-air fires once, and a jet that is shot down still fires this turn.
   - **Focus fire** (Captain Russell, 24 Dec 2026: kill one aircraft, don't wound several): a side's fighters work as one. They pick the enemy aircraft they have the best chance to shoot down with every fighter that has it in range (that chance times its listed cost; hits it already took and a CCA wingman count), and fire at it one after another until it is down. Fighters with the fewest other targets fire first, and whoever still has a shot goes for the next aircraft picked the same way. With no chance to shoot anything down, they go for the one with the fewest hits left, then the one the most fighters can reach. A fighter with nothing left to shoot at holds its fire. An aircraft the A2 designated comes before Sweep and Hunt; slipping past armed enemy fighters to reach one that isn't a fighter costs the same 1 step (15%) as on Hunt.
   - A fighter can only fire at an enemy aircraft its side can see, within its range: 1 cell for most fighters, 2 for the J-20, 1 more with Long-range air-to-air missiles.
   - **Sweep (the default): fighters screen.** If any armed enemy fighter is in range, the shooter fires at one of those first. Otherwise it fires at the other aircraft in range. A tie goes to the more valuable one, in this order: bomber, early warning, tanker, multirole jet, airlift, fighter, drone.
   - **Hunt** (21 Dec 2026): the shooter fires first at the aircraft in range that aren't armed fighters (bomber, early warning, tanker, a multirole jet on strike or SEAD, airlift, drone), 1 step lower (15%) if armed enemy fighters are also in its range. With none of those in range it fights the fighters as on Sweep, with no penalty.
   - A multirole jet fires in air combat only on its air-to-air loadout, and a damaged aircraft doesn't fire at all.
   - Each hit does 1 damage.
   - **Scramble** (a perk, 22 Dec 2026): a fighter parked at one of its side's bases also shoots, at an enemy aircraft its side sees within 2 cells (farther if its own range is). The base's runway must be open and not under a ground stop, the fighter undamaged, and a multirole jet on its air-to-air loadout. A CCA doesn't scramble. Without this perk a parked fighter never shoots.
   - **Aces** (a perk, 22 Dec 2026): a fighter whose hit helps shoot down an enemy aircraft is an ace from then on (`u.ace`): 1 step on its air-to-air odds (55% becomes 70%) for the rest of the match. A unit is an ace once; it doesn't add up.
4b. **SEAD** (Captain Russell, 21 Dec 2026, gameplay review). Each airborne multirole jet on its SEAD loadout, not damaged, fires one anti-radiation missile at an enemy SAM its side sees within 2 cells (`SEAD_RANGE`) of where it ends the day: an A2 designated SAM first, then one not already offline, then the nearest. A hit silences the SAM for the day: it fires at no aircraft in step 5 and intercepts no missiles in step 6. Nothing is destroyed. A decoy that looks like a SAM is destroyed by a hit and gives no points. The strike rules hold: none in a no-strike area, a city or a shipping lane. A SAM on Stealth that hasn't fired is hidden, so it can't be targeted; Enhanced Sensors keeps the radar on, so SEAD hits it 70% of the time, not 55%. On SEAD the jet does no air-to-air and no strike.
5. **SAMs.**
   - Each SAM with missiles left that is not silenced by SEAD fires up to 2 shots at enemy aircraft within 3 cells (2 until 24 Dec 2026). Extended-range interceptors stop missiles 2 cells farther out (5 cells) and don't change the reach against aircraft.
   - **Integrated air defense (China):** a Chinese SAM fires at any aircraft its side sees, and reaches 1 cell farther while it stands on a Chinese base. A US SAM fires only at aircraft its own radar sees (3 cells, stealth jets only next to it).
   - Its order of targets: an A2 designated aircraft first, then bomber, multirole jet, early warning, tanker, airlift, fighter, drone.
   - **Run the gauntlet** (Captain Russell, 21 Dec 2026, gameplay review: aircraft used to fly through SAM reach for free if they ended outside it). After those shots, the SAM takes one more shot at each enemy aircraft its own radar saw fly through its reach today: any cell of the flight after the start, checked with the aircraft's stealth at that cell. Each uses a missile, so it stops when the SAM is empty. An aircraft already fired at in this step isn't shot again on the way.
6. **Strikes, then cruise missiles.**
   - **Strikes:**
     - A strike aircraft must end its move on the target cell or next to it.
     - It hits the unit or building the player picked, if its side can see it. Otherwise it hits the most expensive enemy ground unit, parked aircraft or building its side can see in that cell. One strike hits one thing.
     - Aircraft in hardened shelters take half damage, rounded down.
     - A building is destroyed by one hit. A decoy is destroyed by one hit and gives no points.
     - Targeting pods add 1 step (70% becomes 85%). GPS jamming (inject) takes 1 off. A no-strike area (the civilian evacuation inject) can't be targeted.
     - With nothing else seen in an enemy base's cell, or when the base itself is the target, the strike hits the base (Bases and Outposts above).
     - **Burn their stockpile** (a perk, 22 Dec 2026): every hit by a strike, salvo or DF-26 in an enemy base's cell also destroys 2 of the enemy's supply, whatever it hit.
     - Each hit does 1 damage, or 2 from a bomber.
   - **Cruise missiles:**
     - Each salvo flies to a cell within the bomber's salvo range: 4 for the JASSM-ER, 5 for the CJ-20 (6 until the tech tree tuning, 16 Dec 2026).
     - Every enemy SAM with missiles left, not silenced by SEAD, within its SAM reach of the target gets one try to intercept it, until one succeeds. A SAM has 2 intercepts a turn.
     - A salvo that gets through rolls to hit and does 2 damage.
   - **DF-26 (China):** the battery stands on a Chinese base and fires at any cell within 8, then fires again two days later (every other day: day 1, day 3, day 5). It flies and is intercepted like a salvo (a Patriot stops it 70% of the time), rolls at step 4 (70%) and does 2 damage.
   - **Shipping lane:** a strike or salvo into a cell of a shipping lane inject costs the striking side 5 VP.
7. **Logistics.**
   - **Reloads (A4/A7, 21 Dec 2026):** the side gets 2 reloads a day and 1 more for each Munitions Storage on its own ground (`reloadsFor`). A reload fills a SAM's or a fighter's missiles, or puts 1 salvo on a bomber; aircraft must be parked at a base or strip. It loads before anything moves. Free, no approval.
   - **ACE strip (USA, 21 Dec 2026):** a US garrison ordered to build one, that stays put and is still alive on an island the USA still holds at this step, builds an ACE strip there for 3 supply (JFACC approves, key `ace:<garrison>`). It is a field for US aircraft (refuel and park) while the island is held. One strip an island.
   - **Cargo (DIRMOBFOR, 21 Dec 2026):** an airlifter starts empty. On one of its own bases the DIRMOBFOR picks its cargo, up to its slots of garrisons, one SAM battery or one engineer team waiting in that cell, and locks it in: it loads at once and can't change until it lands (`lockCargo`, `u.cargo`; an order's `load` does the same at the start of resolve for computer staffs). Garrisons are units bought in Force Development (Captain Russell, 21 Dec 2026: no troops from thin air): 2 supply, DIRMOBFOR row, needs an Air Mobility Hangar and arrives at a base that has one; each side starts with one garrison waiting at its Main Base. A garrison on a base can't move until an airlifter loads it. A packed unit (`aboard`) rides with the airlifter, can't fire, intercept, move, hold an island or be seen, and is lost if the airlifter is shot down. The Land <SAM> order sets it up on an island its side holds, on a cell airlift can land on. Free, no approval. `u.cargo` is the list of unit ids aboard.
   - **Fuel:**
     - Each airborne aircraft must end within its fuel range of a friendly field: a base (Main Base or Outpost), an ACE strip on an island its garrison holds, or (with Forward refueling points) any island it holds.
     - If it doesn't, a friendly tanker within 3 cells (`TANKER_REACH`; 2 until 21 Dec 2026) must refuel it. Each tanker refuels 2 aircraft a turn (4 with the tanker boom upgrade).
     - **Refuel plan (21 Dec 2026, Captain Russell):** the DIRMOBFOR may name the aircraft a tanker means to refuel today (order `tank`, up to its capacity; an aircraft can be on one tanker's plan). Planned aircraft are checked first and get their own tanker if it is within 3 cells and has fuel to give. Everyone else, and a plan that can't be met, falls back to the nearest tanker with fuel left, as before.
     - If neither happens, the aircraft is lost. A fuel loss gives no points to the other side.
     - Fuel range (`reach` in `data.js`) is 5 for the F-22, J-20, F-35A, J-35A and CCA (the J-20 was 6 until the tech tree balance run). It is 6 for the H-6K, airlift and early warning, 8 for the B-2 and tankers, and 10 for drones.
   - **Landing and reloading:** an aircraft that ends on its own field parks there. If its field is gone (the strip destroyed, or the garrison holding the island lost) it is in the air again and needs fuel like any other; a burning fuel depot only stops the refueling. A bomber parked on a base reloads salvos from the base's spare stock (munitions storage adds 1 every 2 turns; Deep magazines refill it on any field; any field on the fuel depot island adds 1 a turn). A damaged aircraft parked on its own field is fully repaired if it started the day parked there (a full day on the ramp), or the same day it lands at a field with a Maintenance hangar.
   - **Garrisons:**
     - An airlift ordered to land a garrison on an island lands the first garrison aboard there (already paid for, no approval), unless enemy troops are already there.
     - If both sides land on the same island in the same turn, both get ashore and nobody holds it.
     - A garrison on an island can move 1 cell a turn, only to cells of that same island (Captain Russell, 20 Dec 2026).
   - **Base repairs:** engineer teams that started a repair yesterday finish it, then today's repairs are paid and start (Repairs, in Bases and Outposts).
7b. **Ground fight** (Captain Russell, 21 Dec 2026, gameplay review: two garrisons used to share an island forever). On an island where both sides have a garrison, each side's weakest garrison fires once at the other side's weakest: step 2 (40%), 1 step (15%) more for each of its side's strike aircraft (strike 2 or more, a multirole jet on its strike loadout, not damaged) that ends the day airborne within 1 cell of the island, up to 2 steps (close air support). A hit does 1 damage; both shots land together. Both sides see the fight.
8. **Points and income.**

| Points | How |
|---|---|
| +2 a turn (+3 for the regional capital) | For each island you hold: your garrison is on it, no enemy garrison is, and no armed enemy fighter is within 1 cell of it unless one of yours is too (whoever holds the air). A garrison counts from the day after it lands; on the Seize COA (Hold on landing) it counts the same day |
| A quarter of the unit's listed cost, rounded up | For each enemy unit you destroy, using the cost before China's discount, so a kill is worth the same whoever bought the unit |
| +8 | For each enemy Outpost destroyed or overrun |
| +1 | The moment the JFACC locks in the Show of force main effort |
| +8 | For each island you hold at the end of turn 10 |

**Winning** (Captain Russell, 24 Dec 2026): two ways.

- **Points:** the most VP after day 10.
- **Main Base:** destroy the enemy Main Base and the match ends right there, whatever the score. The engine checks after the aircraft strikes and again after the missiles (step 6, `baseLost`): nothing later that day is played, no island is scored and nothing arrives. If both Main Bases fall in the same exchange, the points decide. The state's `wonBy` is `"base"` or `"points"`. Before this a Main Base was knocked out once for 15 VP and the match went on.

Scoring was reworked on 21 Dec 2026 (Captain Russell's gameplay review: score the mission, not the body count). Islands were +1 a turn and +5 at the end, and kills half the cost; kills were about 60% of all points. On 22 Dec 2026 the 2 VP a day for a cratered Main Base runway was replaced by the points for bases. The numbers are `SCORE` in `engine.js`.

**Start:** each side has 20 supply on day 1 (Captain Russell, 16 Dec 2026, with the tech tree; it was 10), so it can build before the first income.

**Income each turn:**
- 8 from the Main Base.
- 2 from each Outpost with an open runway.
- 1 from each island held. The deep-water port island adds 2 more.
- 2 with Agile logistics (supply depots are off sale).
- 4 with the Logistics main effort, paid when it is locked in, not at day end (21 Dec 2026).

**Research points each turn** (Captain Russell, 22 Dec 2026): 2 from the Main Base, none from Outposts, 1 from the research station island, and 2 more with the Research main effort, paid when it is locked in (`payFocus`). Each side starts with 3. Every screen shows the projected supply and research for the end of the day under its balances (`projected`).

9. **Arrivals.** Bought units appear on the base named in the buy list (aircraft parked; at the Main Base if that Outpost fell today), Outposts whose engineer team started them on an earlier day open under the team, buildings appear at their place (refunded if the place was lost this turn).
10. **Next turn.** A Chinese upgrade bought last turn is ready. Then the inject roll: two turns after the last inject there is a 65% chance of a new one, and three turns after there always is.

The game ends after turn 10. Most points wins, and a tie is a draw. The White Cell may end it early; it is then scored as if that turn were the last (islands held get their +8).

**Decentralized execution (USA trait, Captain Russell, 22 Dec 2026).** When a US strike or salvo comes up in the resolve and nothing its side can see is left in the target cell (it moved, or an earlier shot destroyed it), the crew picks another target by itself: within 1 cell of a striking aircraft, or within salvo range of the bomber. An A2 designated target comes first, then the most costly, then the nearest to the old one. The strike rules still hold (no no-strike area), and it never picks a cell in a city or a shipping lane. A bomber firing 2 salvos checks before each one, and with nothing else in range it keeps the salvo for another day. An order at an enemy base stays there and hits the base; it never picks a base as the new target. A Chinese aircraft, salvo or DF-26 follows its order: it finds nothing, and the missile is spent (`adapt` in `engine.js`).

## The economy (week 3)

- Who asks for what (Captain Russell, 20 Dec 2026): each seat asks for the items on its own Force Development row (the A3 fighters, bombers, the CCA and the DF-26; the A2/A6 drones, early warning jets and decoys; the DIRMOBFOR tankers and airlift; the A4/A7 SAMs; each row's buildings and upgrades). The JFACC and the A5/A9 have no row: they approve. Each seat's asks go on its own list in the orders (`buy`, `buyA2`, `buyA3`, `buyMob`; `SFEngine.BUY_FIELD`).
- On screen a turn is a day: 10 turns = 10 days (Captain Russell, 13 Dec 2026). This appendix keeps the word turn.
- Approvals (`approverOf`): buildings by the A4/A7, upgrades (research points) by the A5/A9, and units, garrisons, base repairs and the A2/A6's photos by the JFACC. Spends other than buys use a key (`spendKey`: `fix:<engineer team>`, `sat:<x>,<y>`); `spendsOf` lists them for each approver's card. An approval can't pass the supply or research points left (`budgetLeft`).
- **Approve or deny** (Captain Russell, 14 Dec 2026): each approver picks Approve or Deny for each spend, then presses Confirm. An approved spend is locked in for the day (the seat can't take it off and the host keeps it); a denied one is dropped from the orders with no error and taken off the seat's list.
- **Research points** (Captain Russell, 14 Dec 2026): upgrades cost research points (RP), not supply. Each upgrade costs 2 or 4 RP; each side starts with 3 RP and earns 2 a day from its Main Base (see Research points each turn). Supply buys units, buildings, decoys, garrisons, Outposts and base repairs. Upgrades are approved by the A5/A9.
- China's units cost 1 less (2 at least). The USA's upgrades work the turn they are bought; China's are ready the next turn.
- No limit per directorate: a seat may buy as many upgrades in one turn as research points allow, each only once (Captain Russell, 13 Dec 2026). Costs and effects are in `storm-front/data.js` (`BUILDINGS`, `UPGRADES`, `ITEMS`).
- A decoy is an A2 unit (2 supply, needs an ISR Operations Center and arrives at that base; Captain Russell, 23 Dec 2026). It moves 3 cells a day over land and sees 2 cells. The A2 picks what it looks like on the unit card (`looks`; a new one looks like a SAM), and a change shows from that day on. Decoys look like the unit they imitate all match, unless hit.
- Every spend waits for its approver on both sides (the USA's 4 supply allowance was dropped on 22 Dec 2026).

## The tech tree (16 Dec 2026)

Captain Russell, 16 Dec 2026: like Command & Conquer, units and upgrades unlock through buildings. Each side starts with a small force (below) and builds up.

| Building | Seat it serves | Cost | Needs | Unlocks |
|---|---|---|---|---|
| Squadron Operations | A3 | 4 | | Fighters (F-22, F-35A, J-20, J-35A), the CCA, Long-range air-to-air missiles |
| ISR Operations Center | A2/A6 | 3 | | ISR drones, the early warning jet, decoys, the A2/A6 upgrades |
| Air Mobility Hangar | DIRMOBFOR | 3 | | Tankers, airlift, garrisons, the DIRMOBFOR upgrades |
| Civil Engineer Squadron | A4/A7 | 3 | | SAM batteries, engineer teams, shelters, maintenance hangar, fuel farm, radar site, the A4/A7 upgrades |
| Weapons Storage Area | A3 | 5 | Squadron Operations | Bombers, munitions storage, Targeting pods, Deep magazines, the DF-26 battery |
| Outpost | A4/A7 | 5 | | Not in Force Development: an engineer team builds it (Bases and Outposts above) |

Buildings that need the Civil Engineer Squadron: Hardened shelters 4, Maintenance hangar 4, Fuel farm 3, Radar site 3. Munitions storage 3 needs the Weapons Storage Area. The Supply depot and Expeditionary airstrip are off sale (old saves only). The production buildings got cheaper and Outposts were added on 22 Dec 2026.

- Each seat asks for its own row's buildings and the A4/A7 approves them. A building is ready the next day.
- A production building goes on one of your bases, one of each kind per base. A unit it unlocks arrives at a base where that building stands (`arrivalsFor`), so building at an Outpost puts new units closer to the fight.
- An item is unlocked while its building stands anywhere on your side (`needsOf`, `unlocked`). A building that is destroyed (strikes and missiles can hit buildings in the cell) or whose base is lost locks its items again until another stands. Enemy buildings show only in cells your side sees, so scouting shows the enemy's plan.
- Outposts (the starting engineer team builds them) and base repairs (the same team does them) need no building. The satellite works from day 1.
- **Tuning** (16 Dec 2026): with the small opening the J-20's fuel range of 6 and the CJ-20's 6-cell salvos swung computer matches to China 84%. The J-20's fuel range is now 5 (it keeps its move of 5 and air-to-air range of 2) and the CJ-20 flies 5 cells: USA 44%, China 53% (BALANCE.md).

## Injects

A seeded deck of 14 cards (`INJECTS` in `data.js`, reworked 20 Dec 2026, Captain Russell: fun, on the map, and never aimed at one side), drawn at random about every other turn from turn 2. The White Cell may release the next card early but never chooses it. Every card is told to both sides and lands on a place; whoever is there feels it. Moving cards carry a `path`, one hex patch per day (`effectArea`). The map draws each one, the typhoon's next day dashed, and the day's playback flashes where a card lands.

| Card | Effect |
|---|---|
| Typhoon | Forms at the north or south edge and tracks 2 cells a day for 3 days, radius 2, then 1, then the eye. No aircraft may end a day in it, and nothing launches from under it |
| Earthquake | Every open runway within 2 cells of a random spot is cratered until engineers repair it, and island strips there are wrecked, either side's |
| Volcanic ash | A radius 1 cloud drifting 1 cell a day for 2 days: tankers inside refuel no one, aircraft ending the day inside have 1 less fuel range |
| GPS jamming | Strikes and missiles within 2 cells of a spot are 1 step lower (15% less likely to hit) for 2 days; the spot drifts 1 cell a day |
| Solar storm | For one day both satellite photos are a single cell |
| Fishing fleet | Every unit within 2 cells of a sea spot is visible to both sides today |
| Sea fog | Within 3 cells of a spot, units are seen only from their own cell and sensors inside, a SAM's own radar included, see nothing beyond it, today |
| Civilian evacuation | No strikes or missiles within 2 cells of a city (or a random spot), today and next |
| Shipping lane | A lane at sea along an island's row for 3 days: each island within a row of it gives its holder +1 supply a day; a strike or missile in the lane costs 5 VP |
| Supply cache | On a random island: the first side with a garrison alone there at day end gets 5 supply |
| Space debris | Neither side has a satellite photo today |
| Fuel depot fire | The fuel depot island (a random island on random maps) gives no income and is no field (no refuel or rearm) for 2 days |
| Monsoon | No airlift can land a garrison on one island for 2 days |
| Rogue wave | Garrisons on the beach cells of one island (one with garrisons if any) lose 1 hit point |

The old one-sided cards (runway cratered, tanker grounded, comms, intel windfall, defector, reinforcements, fuel shortage) are out of the deck; their rules stay in the engine so an old saved match still loads.

## Starting forces (each side)

Since 22 Dec 2026 (Captain Russell: the opening days are about what to build): 8 units (the engineer team and a second fighter were added on 24 Dec 2026), all at the Main Base, 20 supply, 3 research points and no buildings.

- 1 air superiority fighter (F-22 / J-20) and 1 airlift (C-17 / Y-20).
- 1 garrison, waiting for the airlifter.
- 1 engineer team (RED HORSE / Airfield engineers), which builds the Outposts.
- 1 ISR drone (RQ-4 / WZ-7).
- 1 SAM (Patriot / HQ-9).
- 1 recon satellite.

Before the tech tree each side also started with 2 stealth multirole jets, 1 bomber with 2 salvos, 2 tankers and 1 early warning jet. The engine tests still play that opening (with every production building standing) for the rules they check.

The test mode's White Cell view has a button that releases the next inject, for testing.

## Checking the engine

`node tools/storm-front-test.mjs` checks the rules in this appendix. It then plays 300 random games to the end, with random purchases and decoys, and prints how many each side won.

## Planning, COA development and the debrief (reworked 18 Dec 2026)

The A5/A9 (Plans and Assessment) leads planning. A team plays with 4 to 6 cadets; one cadet can hold several seats ("dual hatted"; with 4: JFACC + A5/A9, DIRMOBFOR + A4/A7, A3, A2/A6). On 23 Dec 2026 (Captain Russell) the old schemes of maneuver became the COAs, so our COAs and the enemy's most likely and most dangerous come from the same list, and the six old COA abilities became perks. The plan never scores; it changes play only through the perk.

- **Planning room** (`plan.js`, in the lobby and the White Cell's planning time), seven steps: 1 Mission analysis, 2 Traits, 3 Main Base, 4 Build COAs, 5 Enemy COAs, 6 Perk, 7 Decision. The A5/A9 works every step but the Decision, which is the JFACC's. Only a step's own seat can work it.
  - Build COAs: the A5/A9 picks three of the five COAs, gives each a target and recommends one. The island order, the build order and the arrows on the map all follow from the COA and its target (`SCH`, `expand` in `plan.js`).
  - Perk: the A5/A9 picks one of six perks and locks it in, before the Decision (Captain Russell, 23 Dec 2026). It holds whichever COA the JFACC picks.
  - Decision: one comparison matrix (target, map, risk) with the A5/A9's recommendation and the perk; the JFACC locks in one COA. Planning is then done.
- **The five COAs** (`COAS` in `engine.js`, the same for both sides):

| COA | Target |
|---|---|
| Island hop: take the islands one at a time | Which island first (every island is an option) |
| Sweep, then seize: win the air, then land | Which island to clear the sky over |
| Strike their base: their garrisons, SAMs and Main Base | Hit their garrisons, SAMs or Main Base first |
| Turtle defense: hold close to home | The home coast only, or home and the nearest island |
| Feint and land: show force at one island, land on another | Which island to land on |

- **The six perks** (`PERKS` in `engine.js`, `hasPerk`, the same for both sides): one ability for the whole match.

| Perk | What it does |
|---|---|
| Aces | A fighter that shoots down an enemy aircraft hits 15% more often from then on, for example 70%, not 55% |
| Hold on landing | A garrison holds an island, and scores it, the day it lands, not the next day |
| Burn their stockpile | Every hit on an enemy base also destroys 2 of the enemy's supply |
| Second look | 2 satellite photos a day, not 1 |
| Scramble | Fighters parked at a base shoot at enemy aircraft that end the day within 2 cells |
| Fast builders | An Outpost costs 3 supply, not 5 |

- COAs carry no main effort: the JFACC picks and locks in the main effort each day. There is no planned branch.
- **Measures of effectiveness** (`moeOf`, `st.moe`): after each day the engine records each side's VP, islands held, aircraft airborne and lost, kills and supply. During play the A5/A9 tracks them.
- Computer staffs follow the locked-in COA (`opts.plan` in `bot.js` gets `planNow`: island order and build order). A test player A5/A9 proposes three COAs, recommends its style's COA (`pickCoa`) and picks its style's perk (`pickPerk`); a test player JFACC locks in the recommendation.
- The COA and the perk lock once picked. The enemy never sees either.
- **Debrief** (after action review) at the end of the match shows the result as the game decided it, points over time, each side's COA over the paths its units really took, a day-by-day replay of what each side saw next to the truth, the injects, and the A9 assessment led by the A5/A9: the COA and perk, what happened, the measures of effectiveness by day, and the A5/A9's main effort for each day. The team adds its own went well and didn't go well notes. Seats see their own side; the White Cell sees both and prints it or saves it as a PDF.

## Balance runs (week 6)

- `storm-front/bot.js` (`SFBot.orders(game, side, {seed, style})`) is a computer staff. It plays only from `SFEngine.view` of its side (the tests check that moving an enemy it can't see never changes its orders) and every order it writes passes `validate`. Styles: balanced, aggressive, defensive. It is also the practice opponent.
- `node tools/storm-front-balance.mjs [games per pairing] [--md file] [--set PATH=value]` plays every pairing of styles to the end and reports wins by side, where the points came from, who held each island, losses and purchases. `--set` tries a number change for one run only, for example `--set UNITS.f35.cost=5`.
- The latest report is `storm-front/BALANCE.md`. No numbers were changed in week 6: the gap (China about 53% to 43%) is left for the cadet playtest, with the measured levers listed there.

## Playtest wave 7 rules (Captain Russell, 19 Dec 2026)
- **No base posture**.
- **Airlift:** an airlifter carries 1 garrison (2 with Strategic airlift) or one SAM or engineer team, bought units waiting on the base. It loads only on one of its own bases, by locking in the cargo (see Cargo above); once empty it must go back to a base.
- **Decoys** are A2 units: 2 supply, unlocked by the ISR Operations Center, 3 cells a day over land, vision 2. They last the whole match; nothing exposes them except taking a hit.
- **Buildings** are bought by the seat they serve (`itemSeat`).
- **Main effort:** the JFACC picks one a day and locks it in (`meLock`); after that the host ignores changes that day.
- **Unit numbers:** an enemy unit is never shown with its number (`noCount`, `hideCounts`).
- **Planning steps** go in order; each step locks once finished (`plan.step`, `SFPlan.applyPatch`).
- **Map pins:** any seat can drop a pin in its seat color; the White Cell laptop passes it to the rest of that side at once. Drawing only, never stored.

## Main effort

Captain Russell, 13 Dec 2026: one focus area each turn instead of a map sector. It lasts that turn only. The JFACC sets it (since 24 Dec 2026, Captain Russell; the A5/A9 did from 18 Dec 2026). Since 19 Dec 2026 (Captain Russell: a bonus to attacks is boring) no main effort changes the odds of any shot. On 20 Dec 2026 (Captain Russell) combat air patrol and the Strike building wreck were replaced by Afterburners and Research. Force protection was taken out on 25 Dec 2026 (Captain Russell), so five are left.

| Focus | Effect this turn |
|---|---|
| Afterburners | Every one of your aircraft moves 1 cell farther and its fuel range is 1 longer |
| Research | +2 research points the moment the JFACC locks it in (21 Dec 2026), so they can be spent today |
| Intelligence | Everything that spots for you sees 2 cells farther: every aircraft, drone, SAM, garrison and base |
| Logistics | +4 supply the moment the JFACC locks it in (21 Dec 2026), so it can be spent today; a computer staff gets it at the start of resolve (`payFocus`) |
| Show of force | +1 VP the moment the JFACC locks it in (24 Dec 2026, `payFocus`); a computer staff gets it at the start of resolve |

(Old comms card, out of the deck since 20 Dec 2026; kept for old saves.)

## The six-seat rework

Captain Russell, 24 Dec 2026: every seat should have about the same number of choices, work with the other seats, feel real and be fun. What each seat gained:

- **JFACC: the main effort**, taken over from the A5/A9 (Main effort, above).
- **DIRMOBFOR: tankers extend range.** An aircraft on a tanker's refuel plan can move 2 cells farther that day (`TANK_MOVE`) as long as it ends within 3 cells of where the tanker ends (`moveCells`, `tankerFor`). The refueling event says it flew farther.
- **DIRMOBFOR: supply runs.** An empty airlifter on the Main Base can load supplies instead of units (cargo `supply`, alone). Delivered (order `deliver`) at the end of the day on an island its side holds they pay 4 supply, on an open Outpost 2 (`SUPPLY_RUN`), and 1 more with the Known routes advantage. Supplies are lost with the airlifter.
- **A3: two fighters at the start, and group orders** (a screen feature: several aircraft take one right click; every move is still its own order).
- **A2/A6: the datalink** (team field `link`, {s: sensor, f: fighter}). For one day that fighter also shoots at aircraft 1 cell past its own range (`LINK_REACH`), if the sensor sees them from where it ends the day. The sensor must be a drone or a radar plane that is not damaged. Nothing else about the shot changes.
- **A4/A7: missiles for the fighters** (Missiles, above), and SAMs that reach 3 cells.
- **A5/A9: decisive points and advantages** (Captain Russell, 25 Dec 2026; one job that replaced tomorrow's objective and the lessons learned). The A5/A9 picks a decisive point, a sub-objective on the way to holding the islands or destroying the enemy Main Base (team field `dp`, {k, id}; `POINTS`, `dpWhy`, `dpPlan`). It counts from the day it is picked, and the whole staff sees it with its progress.
  - Each day's list has three minor and up to three major points, dealt from the match's seed (`dpBoard`); Take an island is always on it while there is one to take, for any island the side doesn't hold. Only one point is worked at a time. Switching starts the new one from zero.
  - Progress is counted at the end of each day (step 9b, `dpDay`, `dpClose`). Decoys never count as hits. Points that need days in a row start over when a day misses. A point not reached by its last day closes with nothing.
  - Reaching one offers three advantages of its size, and the A5/A9 picks one (`adv`, `takeAdv`). It works at once. Minor ones last the rest of the match and come up once, except the ones that pay "now". A point reached on day 10 brings no advantage.
  - The other side never sees your point, your progress or your advantages.

| Point | Size | What it takes | Days open |
|---|---|---|---|
| Contest the sky | minor | Hit 2 enemy aircraft. | 3 |
| Bring everyone home | minor | Two days in a row, fly 3 or more aircraft and lose no units. | 4 |
| Keep the bridge open | minor | Airlift 2 loads: garrisons, SAMs, engineers or supplies. | 4 |
| Extend our reach | minor | Refuel 2 aircraft in the air. | 3 |
| Find and finish | minor | Hit a target the A2/A6 designated that day. | 3 |
| Find the enemy | minor | Have 5 enemy units in sight at the end of a day. | 3 |
| Build up the base | minor | Finish 2 buildings. | 3 |
| Open an Outpost | minor | Open one with an engineer team. | 4 |
| Take an island | major | Hold it for 2 days in a row. | 5 |
| Hold two islands | major | Hold both at the end of the same day. | 5 |
| Win air superiority | major | Shoot down 2 enemy aircraft. | 4 |
| Open a corridor | major | Hit or silence an enemy SAM. | 4 |
| Hit their bases | major | Hit an enemy base or Outpost twice. | 5 |

| Advantage | Size | Effect |
|---|---|---|
| Map their radars | minor | Your aircraft spot enemy SAMs from 1 cell farther |
| Break the lock | minor | Enemy SAMs hit your aircraft 15% less often |
| Study their tactics | minor | Enemy fighters hit your aircraft 15% less often |
| Full racks | minor | Fighters carry 3 missiles, not 2 |
| Fast turnaround | minor | Damaged aircraft are repaired the day they land |
| Known routes | minor | Every supply run brings 1 more supply |
| Learn the ground | minor | Your garrisons win ground fights 15% more often |
| Wider patrols | minor | Drones and radar planes move 1 cell farther |
| Faster loading | minor | 1 more reload every day |
| Damage assessment | minor | Your strikes and missiles hit 15% more often |
| Ready convoys | minor | Engineer teams move 1 cell farther |
| Share the picture | minor | The A2/A6 designates 3 targets a day, not 2 |
| Fuel planning | minor | Every aircraft has 1 more fuel range |
| Extra supplies | minor | +4 supply now |
| Research notes | minor | +2 research points now |
| Reinforcements | major | A free stealth multirole fighter lands at your Main Base now |
| Full recovery | major | Every fighter, SAM and bomber is reloaded and every damaged aircraft is repaired now |
| Major resupply | major | +9 supply now |
| Breakthrough | major | +4 research points now |
| World opinion | major | +4 VP now |
