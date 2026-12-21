# Storm Front: how the USA and China differ

A near mirror match: both sides share the core rules, seats, buildings, upgrades and economy. What differs is listed here, taken from `data.js`, `engine.js`, `COMBAT.md` and `BALANCE.md` (20 Dec 2026). Change this file when one of those changes.

## The same on both sides

- Seven staff seats with the same titles (JFACC, A2, A3, DIRMOBFOR, A4/A7, A5/A9, A6).
- Starting force: 12 units (2 air superiority fighters, 1 airlifter, 1 tanker, 1 garrison at the Main Base, 2 ISR drones, 3 SAM batteries, the satellite, the cyber team), 20 supply, 5 research points, no buildings.
- Income from bases: Main Base 6 supply and 1 research point, each open Outpost 2 supply and 1 research point, plus islands and Agile logistics.
- The same production buildings, support buildings, 14 upgrades (same research point costs) and decoys. The same SAM postures (Enhanced Sensors, Stealth, Hit and Run), 4 missiles a SAM, reloads (2 a day, +1 per Munitions Storage) and SAM airlift.
- The same six COA types (each gives one extra unit and one building at the Main Base on day 1), the same schemes of maneuver and the same five main efforts.
- Tanker (KC-46A / YY-20A), airlift (C-17 / Y-20), ISR drone (RQ-4 / WZ-7), satellite (KH-11 / Yaogan) and cyber team (CMT / CSF) have the same numbers. The SAM batteries are the same except against missiles (below).
- The same deeper combat options (21 Dec 2026): SAMs also shoot at aircraft flying through their reach, fighters on Sweep or Hunt, the SEAD loadout on the multirole jet (F-35A / J-35A), up to 2 A2 designated targets a day, and tankers that refuel within 3 cells.
- Kill points are a quarter of the unit's listed cost before China's discount, rounded up, so a kill is worth the same whoever bought the unit. Islands decide most matches: 2 VP a day each and 8 each at the end.

## Aircraft that differ

| Role | USA | China |
|---|---|---|
| Air superiority | F-22: cost 7, move 4, very low observable (stealth 2), air-to-air 5 at 1 cell, evade 2 | J-20: cost 6, move 5, stealthy (stealth 1), air-to-air 4 at 2 cells, evade 1, strike 2 |
| Stealth multirole | F-35A: cost 6, sees 2, sees stealth 2, air-to-air 4 | J-35A: cost 5, sees 1, sees stealth 1, air-to-air 3 |
| Bomber | B-2: cost 9, stealthy, fuel range 8, strike 4, 2 stealthy JASSM-ER salvos at 4 cells | H-6K: cost 5, not stealthy, fuel range 6, strike 2, 1 CJ-20 salvo at 5 cells (SAMs shoot normally) |
| Early warning | E-3G: sees stealth 2 cells away | KJ-500: sees stealth 3 cells away |

In short: US jets are the better dogfighters and the stealthier ones; Chinese jets fly farther in a day, shoot from farther, and cost less.

## Unique units

- **USA, CCA wingman** (cost 3, A3, needs Squadron Operations): a drone that ends its move in a US fighter's cell flies as its wingman: +1 to the fighter's air-to-air and strike odds, and it takes the first hit meant for the fighter.
- **China, DF-26 battery** (cost 6, A3, needs Weapons Storage Area): stands on a Chinese base and fires at any cell within 8, then reloads for 2 days; 2 damage. Intercepted like a salvo.

## Unique building

- **China, Underground hangar** (6 supply, needs Civil Engineer Squadron): aircraft parked there can't be struck, but move 1 less the day they launch.
- **USA, ACE strip** (3 supply, JFACC approves; Captain Russell, 21 Dec 2026): a US garrison that stays put on an island the USA holds builds it (an order on the garrison, not Force Development). From the next day US aircraft refuel and park there, one strip an island.

## Traits

- **Economy, China:** every unit costs 1 less supply (2 at least).
- **Upgrades, USA:** a US upgrade works the day it is bought; China's is ready the next day.
- **Integrated air defense, China:** a Chinese SAM fires at any aircraft its side sees, and reaches 1 cell farther on a Chinese base. A US SAM fires only at what its own radar sees.
- **Patriot vs HQ-9:** the Patriot gets +1 against missiles (cruise missiles and the DF-26); the HQ-9 gets nothing extra.
- **Decentralized execution, USA** (mission command; Captain Russell, 21 Dec 2026): each US staff seat may spend up to 4 supply a day with no approval. Its spends are approved at once, in the order asked, while the seat's total stays within 4 and supply covers it; research points and the A6's tasks still need their approver. Once approved it is locked in like any approval (`DECENTRAL`, `autoKeys`, `syncAuto` in the engine; the host writes them, `autoOk` in the draft marks them).

The in-game Traits tab (bottom bar, `TRAITS` in `data.js`) shows each side's traits, unique unit and unique building.

## COAs (same six types, side's own unit)

| COA | USA | China | Building |
|---|---|---|---|
| Air | Air Dominance: F-22 | Fighter Sweep: J-20 | Squadron Operations |
| Seize | Island Hop: C-17 | Island Grab: Y-20 | Air Mobility Hangar |
| Strike | Long-Range Strike: B-2 | Missile Barrage: DF-26 battery | Weapons Storage Area |
| ISR | Eyes Forward: E-3G | Eyes Forward: KJ-500 | ISR Operations Center |
| Defend | Fortress Bases: Patriot | Home Fortress: HQ-9 | Civil Engineer Squadron |
| Sustain | Sustain the Fight: KC-46A | Sustain the Fight: YY-20A | Fuel farm |

The Strike COA differs most: the USA gets a mobile stealth bomber, China a fixed long-range missile battery.

## Decoys

Each side's decoys imitate its own types: USA F-22, F-35A, B-2, Patriot; China J-20, J-35A, H-6K, HQ-9.

## The map

- Classic map: China holds the west edge, the USA the east. Not mirrored: the coasts, bases and islands sit differently, but each side has one island 3 steps from an Outpost, and Port Selang is 5 steps from each side's nearest field.
- Random maps are dealt with a loose fairness check, so one map can lean a little to either side.

## Balance so far (computer-run matches)

- Classic map, latest (21 Dec 2026, gameplay review with the deeper options): USA 40%, China 58%, draws 2%.
- Random maps, latest (20 Dec 2026, new inject deck): USA 43%, China 54%, draws 2%.
- Earlier runs swung both ways (USA 51% / China 46% in Wave 6; China 84% before the J-20 and CJ-20 range tuning). No numbers are changed on bot results alone: the cadet playtest decides.
