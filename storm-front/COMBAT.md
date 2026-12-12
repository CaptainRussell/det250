# Storm Front: combat math (appendix)

This appendix covers how a Storm Front turn resolves: the rules the engine (`storm-front/engine.js`) runs, written so a cadet or a White Cell member can check any result by hand. The numbers come from `storm-front/data.js`. They are starting values, and playtests will tune them. Change the code and this file together.

Nothing a player writes or says changes an outcome. Only orders and the dice decide a result. A match uses one seed, so the same orders on the same seed always play out the same way. That makes the replay and the debrief exact.

## The map

- The map is a grid 16 cells wide and 12 tall. China holds the west edge and the USA holds the east edge, mirrored.
- **Distance** is counted in steps in any of 8 directions, so diagonals count as 1.
- **Sectors** are 4 x 4 blocks:
  - Columns are A to D, west to east.
  - Rows are 1 to 3, north to south.
  - Main effort and jamming each pick a sector.
- **Bases:** each side has a Main Base and two forward fields.
- **Islands:** there are three.
  - **Banoka Island (north):** radar.
  - **Port Selang (center):** port, worth +2 supply.
  - **Tavu Atoll (south):** fuel depot. It starts working in week 3, once an airstrip is built there.

## The odds table

Every attack is one roll of 1 to 100. The roll hits if it is at or under the chance. The chance comes from the attack's **net step**:

| Net step | 0 or less | 1 | 2 | 3 | 4 | 5 | 6 or more |
|---|---|---|---|---|---|---|---|
| Chance to hit | 10% | 25% | 40% | 55% | 70% | 85% | 95% |

The net step is the attacker's step, plus or minus the modifiers below. Each order screen shows the chance and every part of the net step before the cadet commits.

| Attack | Attacker's step | Modifiers |
|---|---|---|
| Air-to-air | The shooter's air-to-air | Minus the target's evade (F-22 2; J-20, F-35A and J-35A 1; everything else 0). +1 if the shooter is in its side's main effort sector |
| SAM at an aircraft | 3 | Minus the target's evade. +1 for the main effort |
| Strike by an aircraft | The aircraft's strike | -1 if the enemy jams the target's sector. -1 against aircraft parked at a dispersed base. +1 for the main effort |
| Cruise missile hits its target | 4 | The same as a strike. The main effort counts where the bomber launched |
| SAM intercepts a cruise missile | 3 | Patriot +1 against missiles. -1 against the stealthy JASSM-ER. +1 for the main effort |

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
| Satellite photo | Everything in its 4 x 4 area | Not airborne stealth aircraft |

- **The F-22 is very low observable.** Every sensor sees it 1 cell closer than other stealth units, so most units spot it only in the same cell. The F-35A and the E-3G see it from 1 cell away, and the KJ-500 from 2.
- **Aircraft parked on a base** count as ordinary units, because a jet on the ramp can be seen.
- **An Active SAM gives itself away.** It radiates, so the enemy sees it from 2 cells beyond its sensors' normal range. A Silent SAM counts as stealthy and doesn't fire.
- **Satellites** are overhead every other turn: the USA on odd turns, China on even turns. On those turns A6 picks the 4 x 4 area to photograph.
- **Last seen:** each side keeps a marker where it last saw each enemy unit, tagged with the turn.

## Resolving a turn

Both sides' orders resolve together, in this order:

1. **Postures and cyber.**
   - Base posture, SAM radar mode and fighter loadouts take effect.
   - **Cyber teams:**
     - **Jam a sector:** enemy strikes and cruise missiles aimed there get -1 this turn.
     - **Shield:** blocks the enemy's jamming and satellite blinding.
     - **Blind:** tries to stop the enemy's satellite pass this turn, with a 40% chance.
2. **Movement.**
   - Every unit moves at the same time to its ordered cell. Units do not fight along the way.
   - An escort ends in the cell of the aircraft it escorts, or as close as it can get.
   - Aircraft can't launch from a cratered runway.
   - Launching from a dispersed base costs 1 cell of move.
   - SAMs move 1 cell, onto their own coast, their own bases or an island their side holds.
3. **Sensors.** Each side's picture is worked out after the move, with that side's satellite photo if it took one.
4. **Air combat.**
   - Every fighter armed for air-to-air fires once, all at the same moment, so a jet that is shot down still fires this turn.
   - A fighter can only fire at an enemy aircraft its side can see, within its range: 1 cell for most fighters, 2 for the J-20.
   - **Escorts screen:** if any armed enemy fighter is in range, the shooter must fire at one of those first. It picks the most damaged one.
   - Otherwise it fires at the most valuable target in range, in this order: bomber, early warning, tanker, multirole jet, airlift, fighter, drone.
   - A strike-loaded F-35A or J-35A doesn't fire in air combat.
   - Each hit does 1 damage.
5. **SAMs.**
   - Each Active SAM fires up to 2 shots at enemy aircraft its side can see within 2 cells.
   - Its order of targets: bomber, multirole jet, early warning, tanker, airlift, fighter, drone.
6. **Strikes, then cruise missiles.**
   - **Strikes:**
     - A strike aircraft must end its move on the target cell or next to it.
     - It hits the unit the player picked, if its side can see it. Otherwise it hits the most expensive enemy ground unit or parked aircraft its side can see in that cell.
     - On an enemy base with nothing seen, it craters the runway. Strikes on enemy bases are allowed only after an ROE inject.
     - Each hit does 1 damage, or 2 from a bomber.
   - **Cruise missiles:**
     - Each salvo flies to a cell within the bomber's salvo range: 4 for the JASSM-ER, 6 for the CJ-20.
     - Every enemy Active SAM within 2 cells of the target gets one try to intercept it, until one succeeds. A SAM has 2 intercepts a turn.
     - A salvo that gets through rolls to hit and does 2 damage.
   - **Civilian shipping:** a strike or salvo into a cell marked by a civilian shipping inject costs the striking side 5 VP.
7. **Logistics.**
   - **Fuel:**
     - Each airborne aircraft must end within its reach of a friendly base.
     - If it doesn't, a friendly tanker within 2 cells must refuel it. Each tanker refuels 2 aircraft a turn.
     - If neither happens, the aircraft is lost. A fuel loss gives no points to the other side.
     - Reach is 4 for the F-22, F-35A and J-35A, and 5 for the J-20. It is 6 for the H-6K, airlift and early warning, 8 for the B-2 and tankers, and 10 for drones.
   - **Landing and reloading:** an aircraft that ends on its own base lands. A bomber on the ramp reloads salvos from the base's spare stock.
   - **Garrisons:**
     - An airlift ordered to land a garrison on an island lands one there for 2 supply, unless enemy troops are already there.
     - If both sides land on the same island in the same turn, both get ashore and nobody holds it.
   - **Runway repair:** costs 2 supply, and the runway opens at the end of the next turn.
8. **Points and income.**

| Points | How |
|---|---|
| +1 a turn | For each island you hold: your garrison is on it, no enemy garrison is, and no armed enemy fighter is within 1 cell of it |
| Half the unit's listed cost, rounded up | For each enemy unit you destroy, using the cost before China's discount, so a kill is worth the same whoever bought the unit |
| +2 a turn | While the enemy's Main Base runway is cratered |
| +5 | For each island you hold at the end of turn 10 |

**Income each turn:**
- 6 from the Main Base.
- 2 from each forward field with an open runway.
- 1 from each island held. Port Selang adds 2 more.

The game ends after turn 10. Most points wins, and a tie is a draw.

## Starting forces (each side)

- 2 air superiority fighters, 2 stealth multirole jets and 1 bomber, plus 2 cruise missile salvos.
  - The H-6K carries 1 salvo and keeps the other at its Main Base.
- 2 tankers, 1 airlift and 1 early warning jet, all at the Main Base.
- 1 ISR drone at each forward field.
- 1 SAM at each base.
- 1 recon satellite and 1 cyber team.

## Not in week 1

These come in week 3:
- Buying units, buildings, upgrades and one-time items.
- The CCA wingman and DF-26.
- The ACE strip and the underground hangar.
- The side traits: Mission command and integrated air defense.
- Injects and the White Cell console.

The test mode's White Cell view has a switch that allows strikes on home bases, for testing the ROE.

## Checking the engine

`node tools/storm-front-test.mjs` checks the rules in this appendix. It then plays 300 random games to the end and prints how many each side won.
