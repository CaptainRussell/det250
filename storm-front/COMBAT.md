# Storm Front: combat math (appendix)

This appendix covers how a Storm Front turn resolves: the rules the engine (`storm-front/engine.js`) runs, written so a cadet or a White Cell member can check any result by hand. The numbers come from `storm-front/data.js`. They are starting values, and playtests will tune them. Change the code and this file together.

Nothing a player writes or says changes an outcome. Only orders and the dice decide a result. A match uses one seed, so the same orders on the same seed always play out the same way. That makes the replay and the debrief exact.

## The map

- The map is a grid 16 tiles wide and 14 tall (it was 12 tall until 22 Dec 2026, Captain Russell: the board now fills a normal screen's height; the two new rows are in the south, so every distance between bases and islands stayed the same). China holds the west edge and the USA holds the east edge.
- **Not mirrored** (Captain Russell, 13 Dec 2026). The bases, coasts and islands sit differently on each side, but the distances are kept fair:
  - Steps from each default Main Base to the islands (nearest tile): Banoka Island 5 from China and 10 from the USA, Port Selang 6 and 6 (moved one column west on 24 Dec 2026; it was 7 and 5), Tavu Atoll 11 and 5.
  - Good Outpost sites (`SCENARIO.spots`, which the computer staff uses) close the gaps: China's are 3 tiles from Banoka Island and 4 from Port Selang, the USA's 3 from Tavu Atoll and 7 from Port Selang.
  - China's coast bulges out south of its Main Base (toward Port Selang); the USA's juts out at its north and centre.
- **The map is a hex grid** (Captain Russell, 13 Dec 2026: on squares a diagonal step went as far as a straight one, so diagonal moves were too strong). Pointy-top hexes; odd rows sit half a tile to the right.
- **Distance** is the number of hex steps between two tiles. Every tile has 6 neighbours, all 1 step away, so a unit's move and fuel range reach about the same distance in every direction.
- **ISR drones** (RQ-4, WZ-7) move 5 a turn (Captain Russell, 14 Dec 2026). On screen a unit's `see` is called Vision.
- **Tankers** (KC-46A, YY-20A) move 5 a turn (Captain Russell, 25 Dec 2026; it was 3).
- **Hex tuning** (13 Dec 2026): on hexes the far sides of an island are 1 step farther than on squares, so the C-17 and Y-20 move 5 (an island is 5 steps from each Main Base) and fighter fuel range went up by 1 (the J-20 went back to 5 with the tech tree, 16 Dec 2026). With that, computer-run matches came out USA 54%, China 43% (see BALANCE.md).
- **Areas:** the satellite photo is a hex patch, the tile picked plus one ring (7 tiles), or two rings (19 tiles) with the Satellite constellation (Captain Russell, 14 Dec 2026: targeting effects have a radius around the target). The typhoon is a hex patch too, one for each day (no sectors since 19 Dec 2026, Captain Russell).
- **No sectors** (Captain Russell, 19 Dec 2026): the log names a place by its island, city, coast or the nearest island at sea (`placeOf`).
- **Bases** (Captain Russell, 22 Dec 2026): each side starts with a Main Base only and builds Outposts during the match (see Bases and Outposts). The staff places its Main Base in planning (the Main Base step): any tile of its own home land (`homeCell`) that isn't a city (`baseSpotOk`, `basesOk`). At day 1 `setBases` moves it, with the units standing there. A staff that never locks it keeps the scenario's spot (`defaultBases`).
- **Enemy bases are hidden** (Captain Russell, 19 Dec 2026): a side's view lists an enemy base only once one of its sensors has seen that tile (`seenBases`, kept for the match).
- **Islands:** the Classic map has three: Banoka Island (north, 4 tiles), Port Selang (center, 6 tiles) and Tavu Atoll (south, 4 tiles). Each game deals them their bonuses at random (next section); with no deal (the engine tests) they are Banoka radar, Port Selang port, Tavu fuel depot.

## Island bonuses (Captain Russell, 20 Dec 2026)

Every island claimed (your Outpost stands on it) gives +1 supply a day and 2 VP a day (8 more at the end). On top of that each island has one bonus, dealt at random to the islands at the start of every game (`dealPerks` from the game's seed, kept in `st.perks`, island id to bonus; no two islands get the same one). The list is `ISLAND_PERKS` in `data.js`:

| Bonus | What the holder gets |
|---|---|
| Deep-water port | 2 more supply a day (3 in all). |
| Radar site | Sees every unit within 3 tiles of the island, stealth aircraft included, even an F-22 at the full 3 (Captain Russell, 25 Dec 2026). |
| Listening post | Each morning, one random enemy unit its holder can't see is shown where it stands (`listenPosts`, seeded, kept in `st.heard`). It stays on the map until it moves off that tile, so it can be aimed at like a unit in a satellite photo. A decoy can be the one it finds. Satellites and units packed aboard an airlifter never are. (Captain Russell, 25 Dec 2026) |
| Fuel depot | A bomber parked at a field there reloads 1 salvo a day. |
| Research station | 5 more XP a day. |
| Regional capital | 3 VP a day instead of 2. |
| Satellite ground station | The satellite photo covers one more ring of tiles. |
| Supply stockpile | 6 supply, once, to the first side to claim the island (`looted`). |

On the game map each island shows its bonus as one icon beside its name; a click on the island explains it. The White Cell's Map card lists the deal and can deal again in the lobby.
- The above is the **Classic map**. Since 19 Dec 2026 the White Cell may deal a random map instead (next section).

## Random maps (Captain Russell, 19 Dec 2026)

Every match can play on a new map, for replay value. `storm-front/mapgen.js` (`SFMap.generate(spec)`) builds a whole scenario map from one seed spec `{seed, layout, n, flip}`; the same spec always gives the same map, so the host, every seat, the packet (`packet/?map=seed.layout.n.flip`) and a saved match file draw the same one. A game keeps its spec in `st.map` (null = Classic); `SFEngine.useMap(spec)` swaps the scenario's contents in place, and every engine call that gets a state or a view switches to that state's map first.

- **Layout** (`ew`, `ns`, `nesw`, `nwse`): the two sides east and west, north and south, or in opposite corners; which side gets which edge is random (`flip`).
- **Home land:** everything past a noisy line in from the side's edge, kept in one piece. Each side's coast is drawn on its own, never mirrored. North / south home lands are thinner (about 2 rows; Captain Russell, 19 Dec 2026), so the sea between the sides stays about as wide as on a landscape east / west map.
- **Bases:** the Main Base near the middle of the side's front, set back from the water when it can be, and two good Outpost sites (`spots`) on the coast toward each end, at least 3 apart. Each side still starts with its Main Base only.
- **Islands:** 2 to 4, one in each slice across the gap, at least 3 steps from either coast. Each has 3 to 6 tiles (Captain Russell, 27 Dec 2026; it was 2 to 4), and one has a town. The bonuses are dealt by the game, not the map (Island bonuses above). Names come from a large made-up pool (Island, Atoll, Isle or Key; no "Port X", since any island may get any bonus).
- **Ground:** 1 or 2 coastal cities on each side and a town on the port island, 2 or 3 high ground tiles inland on each side, jungle on the bigger islands, a river on a bigger home land.
- **Fairness check (loose on purpose):** a map is dealt again if any island is under 3 or over 12 steps from either Main Base, if the two sides' total steps to the islands differ by more than the island count plus 1, if every island is 2 or more steps closer to the same side, or if one home land is over 1.43 times the other. A small edge is allowed (Captain Russell: "you got to adapt to the map").
- Planning, the packet, the mission text and the fuel depot rule read the islands from the map (`islandByBonus`); aircraft tokens face the enemy Main Base. Practice mode stays on the Classic map.

## Bases and Outposts (Captain Russell, 22 Dec 2026)

| | Main Base | Outpost |
|---|---|---|
| At the start | 1 a side | None |
| Cost | | 5 supply, approved by the A4/A7 |
| Supply a day | 8 | None (it was 2 until 27 Dec 2026; an island still pays its holder 1) |
| XP a day | None: 3 XP come every day whatever stands | None |
| Hit points (`BASE_HP`) | 6 (it was 8 until the balance review of 26 Dec 2026) | 3 |
| When they are gone | Destroyed: the match ends on the spot and the side that destroyed it wins (see Winning) | Destroyed, with every building around it: 8 VP to the enemy |

- **An Outpost claims an island** (Captain Russell, 26 Dec 2026; an infantry unit alone did until then): the island belongs to the side whose Outpost stands on it (`islandOwner`), from the day it opens. An infantry unit protects the engineers and the Outpost, and fights any enemy ashore (step 7b). An Outpost with no infantry still counts, but one enemy infantry unit ashore stops its points that day and can overrun it.
- **Where an Outpost goes** (`outpostWhy`): the side's own home land, or any island the enemy isn't alone on. Not in a city, and at least 2 tiles from the side's other bases. A side has at most 3 Outposts at a time, standing or in work (`OUTPOST_MAX`; Captain Russell, 1 Jan 2027): on home land or islands in any mix. A second Outpost on an island earns nothing more. When one falls, its place opens up again.
- **Who builds it** (Captain Russell, 24 Dec 2026: an Outpost takes people and time, it doesn't appear the day it is bought): an engineer team, the RED HORSE team (USA) or Airfield engineers (China), two of them from the start, both ordered by the A4/A7 (Captain Russell, 27 Dec 2026). Another costs 3 supply and is made at the Main Base. 1 hit point (2 until 27 Dec 2026, infantry too), moves 2 tiles a day over its own land like a SAM, sees 1. To reach an island it flies on the airlifter, with an infantry unit beside it (an airlifter carries 2), and both can land on the same day. It lands on any island the enemy isn't alone on; with an infantry unit landing at the same time, enemy troops ashore don't stop it from trying, but it stays aboard if they are still alone there.
- **Building:** the team ends the day where it stands and starts the Outpost there (order `op`, no move that day). The A4/A7 approves it like a building and the supply is paid when the work starts (step 7). The Outpost opens at the end of the next day (step 7c), and claims its island and scores that same day. The team can't move or be loaded while it works (`work`). If it is destroyed first, the Outpost and the supply are lost. On an island the work waits while enemy troops are there and none of yours are. When both sides' teams finish on the same island the same day, the side with an infantry unit ashore opens first, else a seeded roll decides, and the other team's work waits. Then the team is free for the next site.
- **What it is:** a small base for refueling, parking and repairs, and what claims an island. Its radar sees 2 tiles and buildings can go up next to it. It makes nothing and pays nothing by itself.
- **Hitting a base:** a strike or missile hits the base itself when the player names the base, or when nothing else can be seen in the tile. A hit takes the attacker's damage (1 from a fighter, 2 from a bomber, salvo or DF-26) off its hit points and craters the runway. Only engineers bring a base back (Repairs, next).
- **Repairs** (Captain Russell, 24 Dec 2026: the engineers do them): an engineer team on one of its side's bases can repair it (order `fix`; one team to a base; the JFACC approves). It may move there and start the same day (Captain Russell, 27 Dec 2026). Every repair costs 1 supply when the work starts (a base cost 2 until then), and at the end of the next day the runway opens and the base gets back up to 2 hit points (`FIX_HP`). A new hit during the work sets it back a day at no extra cost; if the team is destroyed, the work and the supply are lost. Nothing repairs itself: a side with no team needs to buy one. A damaged building is back to full at the end of the same day; a destroyed one is built again.
- **Bases can be struck from day 1** (Captain Russell, 23 Dec 2026; home land was off limits until day 6 before). The side still has to find a base first.
- **Overrun:** an enemy infantry unit ashore takes an Outpost with a hit in the ground fight once no infantry, engineer team or SAM is left there to protect it (step 7b), for the same 8 VP.
- The Expeditionary airstrip is off sale (an Outpost does its job). The ACE strip left the game on 25 Dec 2026 (the RED HORSE team does the building).

## Ground (week 5)

Captain Russell, 13 Dec 2026: more than land and sea. Tap any empty tile to see its ground and rule.

| Ground | Where | Rule |
|---|---|---|
| Open sea | Every water tile | No effect (the shallows rule was removed 22 Dec 2026). |
| Coast | Each side's home land | Its own ground units can move here. |
| High ground | 3 tiles on each coast | A ground unit there sees 1 tile farther; a SAM there reaches 1 tile farther. |
| City | Lianshan (China), Port Halden (USA), Selang town (Port Selang) | A strike or missile aimed at the tile costs the side that fires it 2 points, hit or miss (collateral damage). An intercepted missile never arrives, so it costs nothing. |
| Beach | Island tiles that are not jungle or town | No effect. |
| Jungle | One tile each on Banoka Island and Port Selang | A ground unit there (SAM, infantry, decoy) is seen only from the next tile; a satellite photo still sees it and a SAM in Enhanced Sensors still gives itself away. |
| Air base | Main Bases and Outposts | Runway, ramp and the base's own radar (2 tiles). |

Airlift lands on any ground, jungle and high ground too (Captain Russell, 25 Dec 2026).

## The odds table

Every attack is one roll of 1 to 100. High rolls hit (Captain Russell, 25 Dec 2026): the target is 101 minus the chance (`rollFor`), so a 10% shot needs 91 or better and a 55% shot 46 or better. The chance comes from the attack's **net step**:

| Net step | 0 or less | 1 | 2 | 3 | 4 | 5 | 6 or more |
|---|---|---|---|---|---|---|---|
| Chance to hit | 10% | 25% | 40% | 55% | 70% | 85% | 95% |

So one step is worth 15% between 10% and 85%, and 10% from 85% to 95%. **Cadets never see steps** (Captain Russell, 22 Dec 2026: a flat +1 means little without a reference point). Every screen shows percent: `odds()` also returns `steps`, a list of `[label, points]` whose first entry is the chance to start from and each later one the points it adds or takes away; they add up to the final chance (`stepsOf`). The tables here give the engine's steps with the percent beside them.

The net step is the attacker's step, plus or minus the modifiers below. Each order screen shows the chance and every part of the net step before the cadet commits.

| Attack | Starts at | Modifiers |
|---|---|---|
| Air-to-air | The shooter's air-to-air: F-22 step 5 (85%); J-20 and F-35A 4 (70%); J-35A 3 (55%) | Minus the target's evade: F-22 2 steps (-30%); J-20, F-35A, J-35A 1 (-15); everything else 0. China's Swarm: +1 (+15) with another Chinese fighter in the next tile. Track and Target +1 (+15) |
| SAM at an aircraft | Step 3 (55%) | Minus the target's evade. Track and Target +1 (+15) |
| Strike by an aircraft | The aircraft's strike: B-2, F-35A, J-35A step 4 (70%); H-6K, J-20 2 (40%); F-22 1 (25%) | Targeting pods +1 (+15), Track and Target +1 (+15) |
| Cruise missile or DF-26 hits its target | Step 4 (70%) | Targeting pods +1 (+15, USA), Missile Targeting +1 (+15, China: the DF-26 and cruise missiles; it was Satellite targeting, only inside the satellite image, until 27 Dec 2026), Track and Target +1 (+15) |
| SEAD: anti-radiation missile at a SAM | Step 3 (55%) | The SAM's radar is on (Enhanced Sensors, the default posture) +1 (+15), Track and Target +1 (+15) |
| SAM intercepts a missile | Step 3 (55%) | The stealthy JASSM-ER -1 (-15) |
| Ground fight (an infantry unit's attack) | Step 3 (55%; `ground` in `data.js`, 40% until 26 Dec 2026) | Close air support: +1 (+15) for each of its side's strike aircraft next to the island, up to +2 (+30) |

Worked examples:

| Example | Steps | In percent |
|---|---|---|
| F-22 shooting at a J-20 | 5 - 1 = 4 | 85 - 15 = 70% |
| The same F-22 with the J-20 tracked | 5 - 1 + 1 = 5 | 85 - 15 + 15 = 85% |
| J-20 shooting back at the F-22 | 4 - 2 = 2 | 70 - 30 = 40% |
| HQ-9 intercepting a JASSM-ER | 3 - 1 = 2 | 55 - 15 = 40% |
| Patriot intercepting a CJ-20 | 3 | 55% |
| F-35A on SEAD at an HQ-9 with its radar on | 3 + 1 = 4 | 55 + 15 = 70% |
| B-2 striking the tracked unit | 4 + 1 = 5 | 70 + 15 = 85% |

## Seeing (fog of war)

Each side sees enemy units only through its own sensors. What any unit of a side sees is shared with that whole side.

| Sensor | Sees ordinary units | Sees stealth units |
|---|---|---|
| Most units (fighters, bombers, tankers, airlift, SAMs, infantry) | Within its Sees range (1 or 2) | Within 1 (next to it) |
| F-35A | 2 | 2 |
| E-3G Sentry | 4 | 4 |
| KJ-500 | 4 | 4 |
| A base | 2 | 1 |
| The radar site island (while claimed) | 3 | 3 (an F-22 too) |
| A Radar site building | 3 | 3 (an F-22 too) |
| Satellite photo | Everything in its 7 tiles (19 with the constellation). A decoy shows as the unit it imitates | Not airborne stealth aircraft |

- **The F-22 is very low observable.** Every sensor sees it 1 tile closer than other stealth units, so most units spot it only in the same tile. The J-20, J-35A and HQ-9 see it only in the same tile, and the KJ-500 from 3.
- **Aircraft parked on a base** count as ordinary units, because a jet on the ramp can be seen.
- **SAM posture (A4/A7, Captain Russell, 21 Dec 2026).** Each SAM has one posture a day (`SAM_MODES` in `engine.js`; every posture fires):
  - **Enhanced Sensors:** it sees and shoots 1 tile farther (reach 3, up from 2) for the day it is locked in (`sensing`, 25 Dec 2026): the extra vision opens on the map at lock in and ends when that day's playback ends. It radiates, so the enemy sees it from 2 tiles beyond its sensors' normal range. A SAM starts here.
  - **Rapid Deployment** (Captain Russell, 25 Dec 2026; it replaced Hit and Run): it fires two missiles at each target, aircraft or incoming missile, each with its own roll, so a 55% shot hits at least once about 80% of the time (`samFire`). Both leave at once and count as one shot, both missiles are used either way, and two hits do 2 damage. With one missile left it fires one. Its radar stays off, so the enemy sees it only within its sensors' normal range. It works only on the day it is locked in (`rapidFire`).
  - The Stealth posture left the game on 25 Dec 2026 (Captain Russell); an old save's reads as Enhanced Sensors.
- **Missiles.** A SAM carries 4 missiles (`mag` in `data.js`). Each shot at an aircraft and each intercept uses one; an empty SAM can't fire.
- **Satellite approval** (Captain Russell, 19 Dec 2026): the A2 aims the photo and it goes to the JFACC at once; the A2 may change it until the JFACC approves. An approved photo is taken at once, one never approved by the end of the day isn't taken, and a denied one is cleared.
- **No cyber and six seats** (Captain Russell, 24 Dec 2026): Cyber Attack, Cyber Protection, the cyber team, the Cyber Operations Center, the A6 seat, the cable landing station and the Hardened networks and Pattern analysis upgrades are gone. The A2 runs the satellite (it read A2/A6 until 25 Dec 2026, Captain Russell: plain A2 again); Satellite constellation is its upgrade, in Pattern analysis's place.
- **Satellites** are overhead every turn (Captain Russell, 13 Dec 2026) and need a Data-link standing (27 Dec 2026). The A2 picks a tile and, once the JFACC approves, the photo covers that tile and the ring around it (7 tiles; 19 with the Satellite constellation research). At the map's edge the tiles off the map are simply missing. A decoy in the photo still looks like the unit it imitates: only a hit gives it away.
- **The photo is immediate intel** (Captain Russell, 13 Dec 2026): it is taken the moment the JFACC approves it (`satShot`; in a match the White Cell laptop takes it when the aim arrives), and the side sees the enemy in that square where they are right now for the rest of the day. It never shows where they move: when the day resolves, the photo is not taken again after the move. One photo a day (`satCap`; the second aim, `sat2`, is unused since the Second look perk left on 28 Dec 2026), taken when the JFACC approves it (`satLeft`); a photo can't be moved once taken. An aim nobody took is taken at the start of the resolve, before anything moves.
- **Last seen:** each side keeps a marker where it last saw each enemy unit, tagged with the turn.

## Resolving a turn

Both sides' orders resolve together, in this order:

0. **Purchases.** Everything on the buy list is paid now, in supply. Research isn't bought here: the A5/A9 picks it during the day (see Modernization). Units and buildings arrive at the end of the turn (step 9).
1. **Postures, loadouts and marks.**
   - SAM posture, fighter loadouts and fighter tasks take effect.
   - **Deeper options** (Captain Russell, 21 Dec 2026, gameplay review; each is one simple choice, or none, because cadets get one 2 hour block to learn the rules and the AS 300 JFACC knows them deeper):
     - **Fighter task (A3):** each air superiority fighter, and each multirole jet on air-to-air, is on Sweep (the default) or Hunt (`task`, it stays set until changed). See step 4.
     - **SEAD loadout (A3):** the F-35A and J-35A pick Air-to-air, Strike or SEAD each day. See step 4b.
     - **Track and Target (A2, 25 Dec 2026, Captain Russell: one ability that is useful before the shooting starts too; it replaced the 7 tile designated area):** each radar plane (E-3G or KJ-500) tracks one enemy unit a day, two with the Air battle managers talent (`trackEach`). The A2 picks units that its side sees right now, with any sensor, within 8 tiles of the plane (`TRACK_R`, measured from where the plane starts the day; Captain Russell, 26 Dec 2026; it was the plane's own Vision). With no radar plane there is no track (team field `mark`, a list of unit ids; `trackPlan` works out which plane follows which unit). The JFACC approves it like the satellite photo (key `mark:<unit id>`); until then it gives nothing, and once approved it is locked in for the day. Each unit is approved on its own and stays in sight as the day plays out, whatever hides it, and its side's playback shows what it does (`TRACKED` in `eventsFor`). The tile it ends the day on is in sight all the next day, with everything on it, until the unit moves off (`st.track`, `trackOf`); tracking it again takes a radar plane near it. Every attack on it that day gets 1 step (15%, for example 70% becomes 85%): air-to-air, SAMs, infantry fire, strikes, cruise missiles, DF-26 and SEAD. It comes first for every attack that can reach it: ahead of Sweep, Hunt and the SAMs' order of targets, and ahead of another target named in the same tile. A SAM with it in range can fire at it even when it is stealthy. Once approved, the enemy is told which of its units is tracked, and told again the next day until that unit moves off its tile (`warnOf`; Captain Russell, 25 Dec 2026; it used to be secret). An enemy satellite photo is announced the same way, but only the part over tiles the side can see itself. A tracked decoy goes by the name it imitates.
2. **Movement.** One aircraft a side to an open tile (Captain Russell, 22 Dec 2026): two of your aircraft can't end the day in the same tile unless it holds one of your bases or ramps, where any number park. Ground units and enemy aircraft don't count, and a damaged aircraft flying itself home is exempt. If two orders ask for one tile, the unit listed first keeps it and the other holds.
   - Every unit moves at the same time to its ordered tile. Units do not fight along the way.
   - Aircraft can't launch from a cratered runway.
   - **Damaged aircraft** (Captain Russell, 21 Dec 2026, gameplay review: one token is a squadron, and a squadron that takes a hit goes home): an aircraft below its full hit points is damaged. It can't shoot, strike, fire salvos, refuel others, land an infantry unit or carry a SAM. Airborne, it flies home by itself to the nearest friendly field it can reach (`rtbCell`); its orders are dropped. Parked, it stays on the ramp until it is repaired (step 7). A second hit destroys it as before.
   - A fuel farm adds 2 for an aircraft that launches from its base (`farmBoost`; Captain Russell, 26 Dec 2026; it was 1). The Afterburners main effort adds 1.
   - An infantry unit moves 1 tile a day, on the island it stands on or its side's mainland (`onFoot`; the DIRMOBFOR orders it; the mainland since 27 Dec 2026, Captain Russell). Only an airlifter takes it over water.
   - A typhoon's area isn't closed: an aircraft may end its move there, and is lost if it does (Injects). The screens warn about it.
   - SAMs move up to 2 tiles a day, decoys up to 3 (Captain Russell, 23 Dec 2026) and the DF-26 1 (25 Dec 2026), only over land: every tile on the way must be their own coast, their own base or an island the enemy isn't alone on (`friendlyLand`), so they never cross the sea (`roadCells`). Ground units and boats travel tile to tile (`moveRoute`; Captain Russell, 25 Dec 2026: only aircraft travel as the crow flies): the fewest steps over tiles they may use and, among those, the way nearest a straight line. The order arrow, the ghost, the playback, the moving fog and the debrief all follow that route (`way` on the move event).
3. **Sensors.** Each side's picture is worked out after the move, from its aircraft, drones, radar planes, SAMs and islands (the satellite photo was taken before the move).
4. **Air combat.**
   - Every fighter armed for air-to-air fires once, and a jet that is shot down still fires this turn.
   - **Focus fire** (Captain Russell, 24 Dec 2026: kill one aircraft, don't wound several): a side's fighters work as one. They pick the enemy aircraft they have the best chance to shoot down with every fighter that has it in range (that chance times its listed cost; hits it already took count), and fire at it one after another until it is down. Fighters with the fewest other targets fire first, and whoever still has a shot goes for the next aircraft picked the same way. With no chance to shoot anything down, they go for the one with the fewest hits left, then the one the most fighters can reach. A fighter with nothing left to shoot at holds its fire. The tracked aircraft comes before Sweep and Hunt.
   - A fighter can only fire at an enemy aircraft its side can see, within its range: 1 tile for most fighters, 2 for the J-20, and 2 for US fighters with First look, first shot.
   - **Sweep (the default): fighters screen.** If any armed enemy fighter is in range, the shooter fires at one of those first. Otherwise it fires at the other aircraft in range. A tie goes to the more valuable one, in this order: bomber, early warning, tanker, multirole jet, airlift, fighter, drone.
   - **Hunt** (21 Dec 2026): the shooter fires first at the aircraft in range that aren't armed fighters (bomber, early warning, tanker, a multirole jet on strike or SEAD, airlift, drone), at its normal chance (Captain Russell, 25 Dec 2026: the 15% penalty past enemy fighters is gone). With none of those in range it fights the fighters as on Sweep.
   - A multirole jet fires in air combat only on its air-to-air loadout, and a damaged aircraft doesn't fire at all.
   - Each hit does 1 damage.
4b. **SEAD** (Captain Russell, 21 Dec 2026, gameplay review). Each airborne multirole jet on its SEAD loadout, not damaged, fires one anti-radiation missile at an enemy SAM its side sees within 2 tiles (`SEAD_RANGE`) of where it ends the day: the tracked SAM first, then one not already offline, then the nearest. A hit silences the SAM for the day: it fires at no aircraft in step 5 and intercepts no missiles in step 6. Nothing is destroyed. A decoy that looks like a SAM is destroyed by a hit and gives no points. The strike rules hold: none in a city. Enhanced Sensors keeps the radar on, so SEAD hits that SAM 70% of the time, not 55%. On SEAD the jet does no air-to-air and no strike.
5. **SAMs.**
   - Each SAM with missiles left that is not silenced by SEAD fires up to 2 shots at enemy aircraft within 2 tiles (3 for an HQ-9 on a Chinese base with Home defense). A SAM with Enhanced Sensors locked in reaches 1 tile farther (Captain Russell, 25 Dec 2026). With Rapid Deployment locked in, each shot is two missiles.
   - A SAM fires only at aircraft its own radar sees (stealth jets only next to it). China's Integrated Air Defense talents change that: Home defense (an HQ-9 on a Chinese base reaches 3) and Layered defense (3 aircraft a day, and full missiles every morning on a base).
   - Its order of targets: the tracked aircraft first, then bomber, multirole jet, early warning, tanker, airlift, fighter, drone.
   - **Run the gauntlet** (Captain Russell, 21 Dec 2026, gameplay review: aircraft used to fly through SAM reach for free if they ended outside it). After those shots, the SAM takes one more shot at each enemy aircraft its own radar saw fly through its reach today: any tile of the flight after the start, checked with the aircraft's stealth at that tile. Each uses a missile, so it stops when the SAM is empty. An aircraft already fired at in this step isn't shot again on the way.
   - **Infantry and Point defense** (Captain Russell, 27 Dec 2026; it was China's Island missiles talent): after the SAMs, each infantry unit ashore, on either side and on an island or its own mainland, fires once at an enemy airborne aircraft it sees within 1 tile of it at the end of the flight, in the same order of targets. It starts at 55%, less for a hard target, and a hit does 1 damage. It has no radar for SEAD to silence, needs no reloads and takes no fly-by shot. With China's Point defense talent each Air Defense Site that stands fires once too, the same way, at an aircraft any Chinese unit sees within 2 tiles, and Longer-range infantry gives Chinese infantry 1 more tile of reach and vision.
6. **Strikes, then cruise missiles.**
   - **Strikes:**
     - A strike aircraft must end its move on the target tile or next to it.
     - It hits the unit or building the player picked, if its side can see it (or a building or base it has seen before). Otherwise it hits the most expensive enemy ground unit, parked aircraft or building its side can see in that tile. One strike hits one thing.
     - A building has 2 hit points and is worth 1 VP. A decoy is destroyed by one hit and gives no points.
     - Targeting pods add 1 step (70% becomes 85%).
     - With nothing else seen in an enemy base's tile, or when the base itself is the target, the strike hits the base (Bases and Outposts above).
     - Each hit does 1 damage, or 2 from a bomber.
   - **Cruise missiles:**
     - Each salvo flies to a tile within the bomber's salvo range: 4 for the JASSM-ER, 5 for the CJ-20 (6 until the tech tree tuning, 16 Dec 2026).
     - Every enemy SAM with missiles left, not silenced by SEAD, within its SAM reach of the target gets one try to intercept it, until one succeeds. A SAM has 2 intercepts a turn.
     - A salvo that gets through rolls to hit and does 2 damage.
   - **DF-26 (China):** the battery moves 1 tile a day over land like a SAM (Captain Russell, 25 Dec 2026), and fires at any tile within 8 of where it ends the day, then fires again two days later (every other day: day 1, day 3, day 5; every day with Rapid relaunch). An Air Defense Site makes it once the DF-26 talent is learned and a Weapons Storage Area stands, and it appears on that site's tile (27 Dec 2026). It flies and is intercepted like a salvo (a Patriot stops it 55% of the time), rolls at step 4 (70%) and does 2 damage.
7. **Logistics.**
   - **Reloads (A4/A7, 21 Dec 2026):** the side gets 2 reloads a day and 1 more for each Weapons Storage Area (`reloadsFor`). A reload fills a SAM's 4 missiles, or puts 1 salvo on a bomber parked on a base or Outpost. Free, no approval.
   - **Cargo (DIRMOBFOR, 21 Dec 2026):** an airlifter starts empty. Anywhere, on a base or off one (Captain Russell, 25 Dec 2026), the DIRMOBFOR picks its cargo from what waits in that tile: infantry and engineer teams at 1 space each and SAM batteries at 2 (`spaceOf`; Captain Russell, 26 Dec 2026), up to its 2 spaces (3 with Strategic airlift, so a SAM flies with an infantry unit or a team), and locks it in: it loads at once; a part-loaded airlifter keeps offering what fits in its open spaces (`cargoRoom`), and what is aboard stays; to change it, unload first (free, at once, `unloadNow`: anything, on any land its side holds, home coast included, 25 Dec 2026) An engineer team or SAM battery the A4/A7 already told to move, build, repair or fire today can't be loaded until that order is cleared (`busyToday`; Captain Russell, 27 Dec 2026), unless nobody plays the A4/A7; the A4/A7 sees a note when one of its units is loaded (`lockCargo`, `u.cargo`; an order's `load` does the same at the start of resolve for computer staffs). Infantry are units bought in Force Development (Captain Russell, 21 Dec 2026: no troops from thin air): 3 supply (2 until 27 Dec 2026), DIRMOBFOR row, made at the Main Base; each side starts with one infantry unit waiting at its Main Base. On its own mainland an infantry unit walks 1 tile a day; only an airlifter takes it over water. A packed unit (`aboard`) rides with the airlifter, can't fire, intercept, move, hold an island or be seen, and is lost if the airlifter is shot down. The Land <SAM> order sets it up on its own land or an island the enemy isn't alone on; with an infantry unit landing beside it, it follows the troops ashore. Everything aboard can land the same day (order `lift` is one unit id or a list), and a right click on an island lands what fits there. Free, no approval. `u.cargo` is the list of unit ids aboard.
   - **Fuel:**
     - Each airborne aircraft must end within its fuel range of a friendly field: a base (Main Base or Outpost). An aircraft that launched off a base with a fuel farm has 2 more fuel range that day.
     - If it doesn't, a friendly tanker within 3 tiles (`tankerReach`) must refuel it. Each tanker refuels 2 aircraft a turn. A US tanker with the talent Tanker boom has no fuel limit itself (`endlessFuel`; Captain Russell, 28 Dec 2026, in place of a third aircraft and a reach of 4). A tanker hit today still gives that day's fuel before it goes home (`hurtBefore`, 26 Dec 2026: one roll used to cost the tanker and every aircraft it was carrying); a tanker that was already damaged when the day began, or is destroyed, gives none.
     - **Refuel plan (21 Dec 2026, Captain Russell):** the DIRMOBFOR may name the aircraft a tanker means to refuel today (order `tank`, up to its capacity; an aircraft can be on one tanker's plan). Planned aircraft are checked first and get their own tanker if it is within reach and has fuel to give. Everyone else, and a plan that can't be met, falls back to the nearest tanker with fuel left, as before.
     - If neither happens, the aircraft is lost. A fuel loss gives no points to the other side.
     - Fuel range (`reach` in `data.js`) is 5 for the F-22, J-20, F-35A and J-35A (the J-20 was 6 until the tech tree balance run). It is 6 for the H-6K, airlift and early warning, 8 for the B-2 and tankers, and 10 for drones.
   - **Landing and reloading:** an aircraft that ends on its own field parks there. If its field is gone (the Outpost destroyed) it is in the air again and needs fuel like any other. A ramp that opens under an aircraft parks it (1 Jan 2027). A bomber parked on a base reloads salvos from the base's spare stock (any field on the fuel depot island adds 1 a turn). A damaged aircraft parked on its own field is fully repaired if it started the day parked there (a full day on the ramp), or the same day it lands at a field with a Maintenance hangar.
   - **Infantry:**
     - An airlift ordered to land an infantry unit on an island lands it there at the end of the day (already paid for, no approval), with or without enemy troops ashore. One infantry unit a side to an island.
     - Engineer teams aboard land after every infantry unit is ashore, unless the enemy is alone on the island: then the team stays aboard.
     - If both sides land on the same island on the same day, both get ashore and fight for it the same day.
     - An infantry unit on an island can move 1 tile a turn, only to tiles of that same island (Captain Russell, 20 Dec 2026).
   - **Base repairs:** engineer teams that started a repair yesterday finish it, then today's repairs are paid and start (Repairs, in Bases and Outposts).
7b. **Ground fight** (Captain Russell, 26 Dec 2026: an infantry unit fights by default and protects the engineers who build and look after the Outpost). Each infantry unit ashore on an island rolls once a day at an enemy there (`groundFoe`): step 3 (55%), 1 step (15%) more for each of its side's strike aircraft (strike 2 or more, a multirole jet on its strike loadout, not damaged) that ends the day airborne within 1 tile of the island, up to 2 steps (close air support). It goes for the enemy infantry unit first (1 damage), then an engineer team, then a SAM or another ground unit (a hit destroys it), and then the Outpost (a hit overruns it). All attacks count together, and both sides see the fight. On the mainland too (Captain Russell, 28 Dec 2026: infantry may attack everything, the enemy Main Base included): an airlifter can land every infantry unit aboard on the enemy's coast (`raidCell`; only infantry, and it needs fuel to get there), they walk 1 tile a day there, and each attacks one thing within 1 tile a day (`attackerFoe`), in the same order, then a base, then a building. A hit takes 1 of the Main Base's hit points, with its runway left open, or 1 of a building's; an Outpost with nobody left to protect it falls to one hit. A Main Base that falls this way ends the match like any other.
7c. **Outposts open:** the teams that started on an earlier day (or today, with Rapid base build) open theirs now, so an Outpost claims its island, and scores, the same day it opens.
8. **Points and income.**

| Points | How |
|---|---|
| +2 a turn (+3 for the regional capital) | For each island your Outpost stands on, from the day it opens. Not on a day enemy troops are ashore with none of yours, or an armed enemy fighter is within 1 tile of it with none of yours (whoever holds the air) |
| A quarter of the unit's listed cost, rounded up | For each enemy unit you destroy, using the cost before China's discount, so a kill is worth the same whoever bought the unit |
| +1 | For each enemy building destroyed (27 Dec 2026) |
| +8 | For each enemy Outpost destroyed or overrun |
| +1 | The moment the A5/A9 locks in the Show of force main effort |
| +8 | For each island your Outpost stands on at the end of the last day. A contested island gives nothing that day, these 8 points included (see the first row) |

**Winning** (Captain Russell, 24 Dec 2026): two ways.

- **Points:** the most VP after the last day (day 12 unless the White Cell changed it).
- **Main Base:** destroy the enemy Main Base and the match ends right there, whatever the score. The engine checks after the aircraft strikes and again after the missiles (step 6, `baseLost`): nothing later that day is played, no island is scored and nothing arrives. If both Main Bases fall in the same exchange, the points decide. The state's `wonBy` is `"base"` or `"points"`. Before this a Main Base was knocked out once for 15 VP and the match went on.

Scoring was reworked on 21 Dec 2026 (Captain Russell's gameplay review: score the mission, not the body count). Islands were +1 a turn and +5 at the end, and kills half the cost; kills were about 60% of all points. On 22 Dec 2026 the 2 VP a day for a cratered Main Base runway was replaced by the points for bases. The numbers are `SCORE` in `engine.js`.

**Start:** each side has 10 supply on day 1 (Captain Russell, 25 Dec 2026; it was 20).

**Income each turn:**
- 8 from the Main Base.
- 2 from each Supply depot: one at the Main Base and one at each Outpost on home land, or two at each with China's War reserves (Captain Russell, 27 Dec 2026; the talent paid 2 supply a day by itself until then).
- 1 from each island claimed. The deep-water port island adds 2 more.
- 4 with the Logistics main effort, paid when it is locked in, not at day end (21 Dec 2026).

**XP each turn** (Captain Russell, 25 Dec 2026, his pick on a decision card): 3 every day (5 until 27 Dec 2026; matches got longer and talents came too fast), 2 for each island held, 5 more from the research station island, and 1 for each enemy unit or building destroyed that day (`xpFor`, `gainXp`, `SCENARIO.xp`). A full bar of 10 XP turns into 1 research point and what is left over stays on the bar. The Research main effort pays 5 XP the moment it is locked in (`payFocus`). Each side starts with 1 research point and an empty bar. Every screen shows the supply and XP coming at the end of the day (`projected`; kills aren't in it).

9. **Arrivals.** Bought units appear on the base their building serves (aircraft parked; at the Main Base if that Outpost fell today), and the buildings the engineers finish today stand.
10. **Next turn.** The inject roll, from turn 4 on: two turns after the last inject there is a 65% chance of a new one, and three turns after there always is.

The game ends after its last turn, 12 by default. Most points wins, and a tie is a draw. The White Cell may end it early; it is then scored as if that turn were the last (islands claimed get their +8).

**No Decentralized execution** (it left the game on 25 Dec 2026, Captain Russell). When a strike or salvo from either side comes up and nothing its side can see is left in the target tile, it finds nothing, and the missile is spent.

## The economy (week 3)

- Who asks for what (Captain Russell, 20 Dec 2026): each seat asks for the items on its own Force Development row (the A3 fighters and bombers; the A2 drones, early warning jets and decoys; the DIRMOBFOR tankers and airlift; the A4/A7 SAMs and the DF-26; buildings are not bought: engineers put them up). The JFACC and the A5/A9 have no row: the JFACC approves, and the A5/A9 has Modernization. Each seat's asks go on its own list in the orders (`buy`, `buyA2`, `buyA3`, `buyMob`; `SFEngine.BUY_FIELD`).
- On screen a turn is a day (Captain Russell, 13 Dec 2026). A match runs 12 days (10 until 27 Dec 2026) unless the White Cell sets 8 to 15 in the lobby (Captain Russell, 25 Dec 2026; `DAYS`, `setDays`, kept in the state's `turns`). Nothing else changes with the length: income, XP and the inject pace stay the same per day. This appendix keeps the word turn.
- Approvals (`approverOf`): buildings by the A4/A7, and units, infantry, base repairs and the A2's photos by the JFACC. Spends other than buys use a key (`spendKey`, `buildKey`: `site:...`, `op:<team>:<x>,<y>`, `fix:<team>:<x>,<y>`, `sat:<x>,<y>`); `spendsOf` lists them for each approver's card. An approval can't pass the supply left (`budgetLeft`).
- **Approve or deny** (Captain Russell, 14 Dec 2026): each approver picks Approve or Deny for each spend, then presses Confirm. An approved spend is locked in for the day (the seat can't take it off and the host keeps it); a denied one is dropped from the orders with no error and taken off the seat's list.
- **Modernization** (Captain Russell, 25 Dec 2026; it replaced the shared research tree and every starting trait): each side has its own talent tree, on its own card under Force Development. The A5/A9 picks alone, with no request, no approval and no building; every seat may look (`learn`, `learnWhy`; order field `learn` for a computer staff). Every talent costs 1 research point and works at once, for both sides. A branch is worked down from the top, and a talent opens once the one above it is picked (`req` in `UPGRADES`, `BRANCHES`). RULE (Captain Russell, 25 Dec 2026): every talent is a single point; none has ranks.

  | USA | Air Dominance | Global Reach | Information Advantage |
  |---|---|---|---|
  | 1 | Supercruise: the F-22 and F-35A move 5, up from 4, with a fuel range of 6, up from 5 (`cruises`; the fuel range since 26 Dec 2026) | Rapid global mobility: the first C-17 at the Main Base at once (`mobility`; Captain Russell, 27 Dec 2026: neither side starts with an airlifter; Captain Russell, 26 Dec 2026: the C-17 came off Strategic airlift, and Island bases left the game) | Airborne early warning: the first E-3G at the Main Base at once (`awacs`; 27 Dec 2026, in place of Persistent surveillance, since each side now starts with a scout drone) |
  | 2 | Targeting pods: aircraft strikes and cruise missiles +15% | Rapid base build: a RED HORSE team opens an Outpost at the end of the same day, and it costs 3 supply, down from 5 (`outpostCost`) | Air battle managers: each radar plane tracks 2 enemy units a day, up from 1 (`abm`; Captain Russell, 26 Dec 2026, in place of Sensor fusion) |
  | 3 | Swing role: an F-35A fights other jets and still strikes or hits a SAM the same day | Tanker boom: tankers have no fuel limit and never run out | Signals intelligence: every Chinese SAM and DF-26 shows, all the time |
  | 4 | First look, first shot: fighters shoot from 2 tiles, up from 1 | Strategic airlift: each C-17 has 3 cargo spaces, up from 2, so a SAM battery flies with an infantry unit or a team | Satellite constellation: the photo covers 19 tiles, up from 7 |

  | China | Rocket Force | Integrated Air Defense | Mass |
  |---|---|---|---|
  | 1 | DF-26: the Air Defense Site can make the battery while a Weapons Storage Area stands (the A4/A7's since 27 Dec 2026; it brought one at once until 27 Dec 2026) | Home defense: an HQ-9 on a Chinese base reaches 3, up from 2 | Strategic delivery: the first Y-20 at the Main Base at once (`delivery`; Captain Russell, 27 Dec 2026, in place of Decoy force) |
  | 2 | Missile Targeting: DF-26s and cruise missiles +15% | Point defense: each Air Defense Site fires at one US aircraft within 2 tiles every day | War reserves: a second Supply depot at each base on home land |
  | 3 | Heavier loads: an H-6K carries 2 salvos, up from 1 | Longer-range infantry: infantry fire at aircraft 2 tiles away and see 2 tiles, both up from 1 | Swarm: fighters hit 15% more often with another Chinese fighter in the next tile |
  | 4 | Rapid relaunch: the DF-26 fires every day | Layered defense: an HQ-9 shoots at 3 aircraft a day, up from 2, and refills every night on a base | Mass production: every unit costs 1 less, down to a minimum of 1 |

  That is 12 talents a side, and a side usually earns about 7 points in a 12 day match, so it can't have everything. The first point is spent in planning (step 2). The enemy sees your tree but never what you picked, nor your XP.
- Costs and effects are in `storm-front/data.js` (`BUILDINGS`, `UPGRADES`, `ITEMS`).
- A decoy is an A2 unit (1 supply since 25 Dec 2026, made at an ISR Operations Center; Captain Russell, 23 Dec 2026). It moves 3 tiles a day over land and sees 2 tiles. A new one is a plain decoy, packed up: it can't move and the enemy never sees it (`plainDecoy`). The A2 picks what it looks like on the unit card and locks it in (`looks`, `looksLock`, `lockLooks`; Captain Russell, 25 Dec 2026): that takes effect at once and holds for the rest of the match, unless it is hit. A look picked but not locked in is locked when the day resolves, before the move.
- Every spend waits for its approver on both sides (the USA's 4 supply allowance was dropped on 22 Dec 2026).

## Base building (Captain Russell, 27 Dec 2026)

Like an RTS game: engineers put up the buildings, and the buildings make the units. A side starts with its Main Base, two engineer teams (both the A4/A7's), a small force and 10 supply.

| Building | Seat it serves | Cost | Days | Needs | What it does |
|---|---|---|---|---|---|
| Main Base | | | | | Makes infantry and engineer teams, 8 supply a day |
| Air Mobility Hangar | DIRMOBFOR | 3 | 1 | | Airlifters and tankers |
| Fuel farm | DIRMOBFOR | 3 | 1 | Air Mobility Hangar | Aircraft that launch from its base move 2 more and have 2 more fuel range that day |
| ISR Operations Center | A2 | 3 | 1 | | Radar planes, scout drones, decoys |
| Data-link | A2 | 3 | 1 | | The satellite works: a photo every day. Until it stands the satellite isn't on the A2's screen |
| Radar site | A2 | 2 | 1 | | Sees 3 tiles around it, stealth aircraft too, an F-22 at the full 3 (Captain Russell, 27 Dec 2026) |
| Squadron Operations | A3 | 4 | 1 | | Fighters |
| Weapons Storage Area | A3 | 5 | 2 | Squadron Operations | Bombers, 1 more reload a day; has to stand for the DF-26 |
| Air Defense Site | A4/A7 | 3 | 1 | | SAM batteries, the DF-26 battery (with its talent and a Weapons Storage Area) |
| Supply depot | A4/A7 | 4 | 1 | | Unique: one at the Main Base and one at each Outpost on home land. 2 supply a day |
| Maintenance hangar | A4/A7 | 4 | 1 | Supply depot | A damaged squadron that lands at its base is repaired the same day |
| Outpost | A4/A7 | 5 | 2 | | See Bases and Outposts |

- **Putting one up** (order `site`, key `site:<team>:<building>:<x>,<y>`): an engineer team drives up to 2 tiles, ends the day on the tile and starts. The A4/A7 approves it and the supply is paid when the work starts. The team stays put until it is done. A 1 day building stands at the end of the same day, a 2 day one at the end of the next. Two teams on one tile finish a 2 day job in 1 day for one price, whether the second starts with the first (`joinsSite`) or joins later.
- **Where** (`siteWhy`, `siteCells`): a tile of its own, on your own land and not in a city, within 2 tiles of the Main Base, next to an Outpost, or next to a building that already stands. A building belongs to the base it grew from (`siteBase`), as many of each kind as you like except the Supply depot, which is unique: one to a base, two with War reserves (`one`, `perBase`), marked Unique on its tiles and cards, and an Outpost that falls takes its buildings along.
- **What a building makes** (`makes`, `makeLeft`): up to 2 units a day from each building, arriving on the building's own tile at the end of the day (`makerOf`; at the base it serves if the building was lost that day). A tile that makes aircraft is a ramp (`RAMP`, `fieldAt`): its side's aircraft park, refuel and repair there, and the one aircraft to a tile rule doesn't count there. A cratered runway grounds the ramps of its base too. An airlifter loads any cargo waiting on its base or on one of that base's buildings (`padAt`). The seat asks and the JFACC approves. A unit is unlocked while its building stands.
- **Hits:** a building has 2 hit points (`BLD_HP`). A strike takes its damage off, and destroying one gives 1 Victory Point. A team can drive to it and repair it the same day for 1 supply. A building under work can be hit too; if it goes, the supply is lost.
- **What the enemy sees:** a building shows once a sensor has seen its tile and stays on that side's map as last seen, so it can be struck from memory. A strike on a tile that is empty by then finds nothing.
- **In planning:** the Main Base step lights up the ground the engineers can build on around the base, blue for the USA and red for China (Captain Russell, 27 Dec 2026; the pick of the first three buildings is out).
- **Build cards:** a green check for what stands and an hourglass for what is asked for, approved or going up.
- **A slower opening:** a match is 12 days by default, no inject comes before day 4, the clock gives 2 minutes for days 1 to 3 (a White Cell switch) and 3 after, and XP comes at 3 a day, down from 5, which gives a side about 7 talents in 12 days.

## Injects

A seeded deck of ten cards (`INJECTS` in `data.js`, reworked 25 Dec 2026, Captain Russell: fewer, each one bigger and different), drawn at random about every other turn from turn 4 (27 Dec 2026: the first days are for building). The White Cell may release the next card early but never chooses it. Every card is told to both sides and works the same for both.

| Card | Lasts | Effect |
|---|---|---|
| Typhoon | 3 days | A 19-tile storm crosses the map between the two home lands: in at one edge, over the middle on day 2, out at the other (`stormPath`). The whole path shows from the first day. Every aircraft that ends a day in it is lost, parked ones too, before refueling (step 7), for no points. Aircraft inside can still fly out; a damaged one's way home goes around it when it can |
| Earthquake | At once | 2 damage to every Main Base and Outpost, no crater, no points. An Outpost with 2 hit points or fewer left falls with everything on it. A Main Base with 2 or fewer left is destroyed and the match ends; if both fall, the points decide. Each side hears only about its own bases |
| Solar storm | 1 day | A satellite photo is a single tile |
| Sea fog | 1 day | Over water nothing is seen from farther than the next tile, a SAM's own radar included, and a sensor out there sees no farther itself. Satellite photos, Track and Target, Signals intelligence and the Listening post still work |
| Fishing season | 1 day | Every unit over water is visible to both sides, stealth aircraft included, and all the water is clear of fog of war |
| Tailwinds | 1 day | Every aircraft moves 2 tiles farther and has 2 more fuel range (`windMove`, `windFuel`) |
| Fuel shortage | 2 days | Every aircraft has 2 less fuel range. Tankers refuel as usual |
| Emergency funding | At once | +5 supply and +1 research point for both sides |
| Allied reinforcements | At once | Three random roles from `ALLIES`, the same three for both sides, each side with its own system. The JFACC picks one and it stands at the Main Base right away, at no cost and with no building needed (`allyPick`). The other side isn't told. A side that hasn't picked by the end of the day gets the first one |
| World spotlight | To the end | Everything the island nearest the middle of the map gives counts double (`spotOf`): Victory Points, supply and XP each day, radar sight of 6 tiles, two enemy units found by a Listening post, two salvos rearmed at a fuel depot, two more rings on a satellite photo from a ground station, and a stockpile of 12 (6 more if it was already taken). The points for holding it when the match ends stay the same |

## Starting forces (each side)

Seven units at the Main Base, 10 supply, 1 research point and no buildings (Captain Russell, 27 Dec 2026):

- 2 engineer teams (RED HORSE / Airfield engineers), both the A4/A7's.
- 1 stealth multirole fighter (F-35A / J-35A).
- 1 scout drone (RQ-4 / WZ-7). The radar plane now comes from an ISR Operations Center.
- 1 infantry, waiting for an airlifter: the first one comes from the first talent of Global Reach or Mass, or an Air Mobility Hangar.
- 1 SAM (Patriot / HQ-9).
- The satellite, which needs a Data-link before it can take a photo.

Before the tech tree each side also started with 2 stealth multirole jets, 1 bomber with 2 salvos, 2 tankers and 1 early warning jet. The engine tests still play that opening (with every production building standing) for the rules they check.

The test mode's White Cell view has a button that releases the next inject, for testing.

## Checking the engine

`node tools/storm-front-test.mjs` checks the rules in this appendix. It then plays 300 random games to the end, with random purchases and decoys, and prints how many each side won.

## Planning, COA development and the debrief (reworked 18 Dec 2026)

The A5/A9 (Plans and Assessment) leads planning. A team plays with 4 to 6 cadets; one cadet can hold several seats ("dual hatted"; with 4: JFACC + A5/A9, DIRMOBFOR + A4/A7, A2, A3). On 23 Dec 2026 (Captain Russell) the old schemes of maneuver became the COAs, so our COAs and the enemy's most likely and most dangerous come from the same list, and the six old COA abilities became perks. The plan never scores; it changes play only through the perk.

- **Planning room** (`plan.js`, in the lobby and the White Cell's planning time), seven steps: 1 Mission analysis, 2 Modernization (both sides' trees; the A5/A9 locks in the first talent, `pick.first`), 3 Perk, 4 Main Base, 5 Build COAs, 6 Enemy COAs, 7 Decision. The A5/A9 works every step but the Perk and the Decision, which are the JFACC's (the Perk since 28 Dec 2026). Only a step's own seat can work it.
  - Build COAs: the A5/A9 picks three of the five COAs, gives each a target and recommends one. The island order, the build order and the arrows on the map all follow from the COA and its target (`SCH`, `expand` in `plan.js`).
  - Perk: the JFACC picks one perk and locks it in, right after Modernization (Captain Russell, 25 Dec 2026). It holds whichever COA the JFACC picks.
  - Decision: one card for each COA (target, map, risk) with the A5/A9's recommendation; the JFACC locks in one COA. Planning is then done.
- **The five COAs** (`COAS` in `engine.js`, the same for both sides):

| COA | Target |
|---|---|
| Island hop: build Outposts on the islands one at a time | Which island first (every island is an option) |
| Sweep, then seize: win the air, then land | Which island to clear the sky over |
| Strike their base: their Outposts, SAMs and Main Base | Hit their Outposts, SAMs or Main Base first |
| Turtle defense: hold close to home | The home coast only, or home and the nearest island |
| Feint and land: show force at one island, land on another | Which island to land on |

- **The perks** (`PERKS` in `engine.js`, `perksFor`, `hasPerk`): one ability for the whole match. Each side has its own list (Captain Russell, 25 Dec 2026). One a side is settled; the other two slots on the Perk step read TBD until he picks them.

| Side | Perk | What it does |
|---|---|---|
| USA | Offensive Cyber Team (`cyber`) | Once a match, on any day, the JFACC takes every Chinese SAM offline for 2 days: the day it is used and the next. It works at once (`useCyber`, `samsDown`), with no approval, and both sides are told right away. A SAM that is down can't see, fire or intercept, and neither can an Air Defense Site with Point defense; it can still move and be airlifted. Infantry still fire at aircraft, and fighters and the DF-26 are not affected (Captain Russell, 28 Dec 2026; it replaced Second look) |
| China | Fishing Fleet | A free fishing boat from day 1 |

- **The fishing boat** (`UNITS.boat`, kind `sea`): the JFACC orders it. It moves 3 tiles a day through open sea only (`seaCells`) and sees 2 tiles, stealth aircraft at 1. It starts on the open water nearest China's Main Base (`launchCell`) and can't be bought. The USA sees it only when it comes into view, and nothing can be fired at it (`pickGround`, `groundTarget`). It holds no island and scores nothing.

- Computer staffs follow the locked-in COA (`opts.plan` in `bot.js` gets `planNow`: island order and build order). A test player A5/A9 proposes three COAs, recommends its style's COA (`pickCoa`); a test player JFACC picks its side's perk (`pickPerk`) and locks in the recommendation.
- The COA and the perk lock once picked. The enemy never sees either. Both sides can read each other's list of perks, on the Perk step and under Enemy in Modernization.
- **Debrief** (after action review) at the end of the match shows the result as the game decided it, points over time, each side's COA over the paths its units really took, a day-by-day replay of what each side saw next to the truth, the injects, and the A9 assessment led by the A5/A9: the COA and perk, what happened, the measures of effectiveness by day, and the A5/A9's main effort for each day. The team adds its own went well and didn't go well notes. Seats see their own side; the White Cell sees both and prints it or saves it as a PDF.

## Balance runs (week 6)

- **Easy and Normal** (Captain Russell, 25 Dec 2026): an Easy computer staff plays by the same rules and odds and uses every ability a Normal one does, just slower. It starts its airlift on day 2, leaves about a third of its parked aircraft idle each day, builds one building and buys one unit a day, sends its engineers out from day 3 and picks a talent every other day.
- `storm-front/bot.js` (`SFBot.orders(game, side, {seed, style})`) is a computer staff. It plays only from `SFEngine.view` of its side (the tests check that moving an enemy it can't see never changes its orders) and every order it writes passes `validate`. Styles: balanced, aggressive, defensive. It is also the practice opponent.
- `node tools/storm-front-balance.mjs [games per pairing] [--md file] [--set PATH=value]` plays every pairing of styles to the end and reports wins by side, where the points came from, who held each island, losses and purchases. `--set` tries a number change for one run only, for example `--set UNITS.f35.cost=5`.
- The latest report is `storm-front/BALANCE.md`. No numbers were changed in week 6: the gap (China about 53% to 43%) is left for the cadet playtest, with the measured levers listed there.

## Playtest wave 7 rules (Captain Russell, 19 Dec 2026)
- **No base posture**.
- **Airlift:** an airlifter carries 2 infantry or engineer teams in any mix, or one SAM, bought units in its tile. It loads wherever they are, by locking in the cargo (see Cargo above).
- **Decoys** are A2 units: 1 supply, unlocked by the ISR Operations Center, 3 tiles a day over land, vision 2. They stay packed up until the A2 locks in what they look like, once, for the whole match; nothing exposes them except taking a hit.
- **Buildings** go up through the engineer teams and the A4/A7 approves them (since 27 Dec 2026); each unit is asked for by its own seat (`itemSeat`).
- **Main effort:** the A5/A9 picks one a day and locks it in (`meLock`); after that the host ignores changes that day.
- **Unit numbers:** an enemy unit is never shown with its number (`noCount`, `hideCounts`).
- **Planning steps** go in order; each step locks once finished (`plan.step`, `SFPlan.applyPatch`).
- **Map pins:** any seat can drop a pin in its seat color; the White Cell laptop passes it to the rest of that side at once. Drawing only, never stored.

## Main effort

Captain Russell, 13 Dec 2026: one focus area each turn instead of a map sector. It lasts that turn only. Since 18 Dec 2026 (Captain Russell) the A5/A9 sets it, its one job during execution. Since 19 Dec 2026 (Captain Russell: a bonus to attacks is boring) no main effort changes the odds of any shot. On 20 Dec 2026 (Captain Russell) combat air patrol and the Strike building wreck were replaced by Afterburners and Research. Force protection was taken out on 25 Dec 2026 (Captain Russell), so five are left.

| Focus | Effect this turn |
|---|---|
| Afterburners | Every one of your aircraft moves 1 tile farther and its fuel range is 1 longer |
| Research | +5 XP, half a bar, the moment the A5/A9 locks it in |
| Intelligence | Everything that spots for you sees 2 tiles farther: every aircraft, drone, SAM, infantry and base |
| Logistics | +4 supply the moment the A5/A9 locks it in (21 Dec 2026), so it can be spent today; a computer staff gets it at the start of resolve (`payFocus`) |
| Show of force | +1 VP the moment the A5/A9 locks it in (24 Dec 2026, `payFocus`); a computer staff gets it at the start of resolve |
