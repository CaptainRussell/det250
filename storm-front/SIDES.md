# Storm Front: how the USA and China differ

A near mirror match: both sides share the core rules, seats, buildings, upgrades and economy. What differs is listed here, taken from `data.js`, `engine.js`, `COMBAT.md` and `BALANCE.md` (22 Dec 2026). Change this file when one of those changes.

## The same on both sides

- Seven staff seats with the same titles (JFACC, A2, A3, DIRMOBFOR, A4/A7, A5/A9, A6).
- Starting force: 7 units at the Main Base (1 air superiority fighter, 1 airlifter, 1 garrison, 1 ISR drone, 1 SAM battery, the satellite, the cyber team), 20 supply, 3 research points, no buildings and no Outposts.
- Income: 8 supply and 2 research points a day from the Main Base, 2 supply from each open Outpost, plus islands and Agile logistics.
- Bases: a Main Base has 8 hit points (15 VP once for knocking it out, then half its supply), an Outpost 3 (8 VP, and its buildings go with it). Outposts cost 5 supply, up to 3 at a time. Home bases can be struck from day 6.
- The same production buildings, support buildings, 14 upgrades (same research point costs) and decoys. The same SAM postures (Enhanced Sensors, Stealth, Hit and Run), 4 missiles a SAM, reloads (2 a day, 1 more per Munitions Storage) and SAM airlift.
- The same six COA types (each gives one ability for the whole match), the same schemes of maneuver and the same five main efforts.
- Tanker (KC-46A / YY-20A), airlift (C-17 / Y-20), ISR drone (RQ-4 / WZ-7), satellite (KH-11 / Yaogan) and cyber team (CMT / CSF) have the same numbers. The SAM batteries are the same except against missiles (below).
- The same deeper combat options (21 Dec 2026): SAMs also shoot at aircraft flying through their reach, fighters on Sweep or Hunt, the SEAD loadout on the multirole jet (F-35A / J-35A), up to 2 A2 designated targets a day, and tankers that refuel within 3 cells.
- Kill points are a quarter of the unit's listed cost before China's discount, rounded up, so a kill is worth the same whoever bought the unit. Islands decide most matches: 2 VP a day each and 8 each at the end.

## Aircraft that differ

| Role | USA | China |
|---|---|---|
| Air superiority | F-22: cost 7, move 4, very low observable (stealth 2), starts at 85% in air combat at 1 cell, enemy shots at it hit 30 points less often | J-20: cost 6, move 5, stealthy (stealth 1), starts at 70% in air combat at 2 cells, enemy shots at it hit 15 points less often, strikes at 40% (the F-22 at 25%) |
| Stealth multirole | F-35A: cost 6, sees 2, sees stealth 2, starts at 70% in air combat | J-35A: cost 5, sees 1, sees stealth 1, starts at 55% in air combat |
| Bomber | B-2: cost 9, stealthy, fuel range 8, strikes at 70%, 2 stealthy JASSM-ER salvos at 4 cells | H-6K: cost 5, not stealthy, fuel range 6, strikes at 40%, 1 CJ-20 salvo at 5 cells (SAMs shoot normally) |
| Early warning | E-3G: sees stealth 2 cells away | KJ-500: sees stealth 3 cells away |

In short: US jets are the better dogfighters and the stealthier ones; the J-20 flies farther in a day and shoots from farther, and Chinese jets cost less.

With both seen and in range, an F-22 hits a J-20 70% of the time and a J-20 hits an F-22 40%.

## Unique units

- **USA, CCA wingman** (cost 3, A3, needs Squadron Operations): a drone that ends its move in a US fighter's cell flies as its wingman: the fighter hits 15 points more often in the air and on strikes (for example 55% becomes 70%), and it takes the first hit meant for the fighter.
- **China, DF-26 battery** (cost 6, A3, needs Weapons Storage Area): stands on a Chinese base and fires at any cell within 8, then fires again two days later (every other day); 2 damage. Intercepted like a salvo.

## Unique building

- **China, Underground hangar** (5 supply, needs Civil Engineer Squadron): aircraft parked there can't be struck, but move 1 less the day they launch.
- **USA, ACE strip** (3 supply, JFACC approves; Captain Russell, 21 Dec 2026): a US garrison that stays put on an island the USA holds builds it (an order on the garrison, not Force Development). From the next day US aircraft refuel and park there, one strip an island. It is the cheap version of an Outpost: no supply income, no radar and no other base buildings.

## Traits

- **Economy, China:** every unit costs 1 less supply (2 at least).
- **Upgrades, USA:** a US upgrade works the day it is bought; China's is ready the next day.
- **Integrated air defense, China:** a Chinese SAM fires at any aircraft its side sees, and reaches 1 cell farther on a Chinese base. A US SAM fires only at what its own radar sees.
- **Patriot vs HQ-9:** the Patriot stops a CJ-20 or a DF-26 70% of the time. The HQ-9 stops an ordinary missile 55% of the time, and the stealthy JASSM-ER only 40%.
- **Decentralized execution, USA** (mission command; Captain Russell, 22 Dec 2026): a US strike or salvo whose target is gone picks another target in reach by itself, and a bomber with nothing in range keeps its salvo; China's finds nothing and the missile is spent (`adapt` in the engine; rules in COMBAT.md). It replaced a daily supply allowance.

The in-game Traits tab (`TRAITS` in `data.js`) shows each side's traits, unique unit and unique building.

## COAs (same six abilities, each side's own names)

| COA | USA | China | Ability for the whole match |
|---|---|---|---|
| Air | Air Dominance | Fighter Sweep | Aces: a fighter that shoots one down hits 15 points more often |
| Seize | Island Hop | Island Grab | Garrisons hold an island the day they land |
| Strike | Long-Range Strike | Missile Barrage | Every hit on an enemy base burns 2 of its supply |
| ISR | Eyes Forward | Eyes Forward | 2 satellite photos a day |
| Defend | Fortress Bases | Home Fortress | Parked fighters shoot at aircraft within 2 cells |
| Sustain | Sustain the Fight | Sustain the Fight | Outposts cost 3 supply, not 5 |

Where the sides feel different: a scrambling F-22 starts from better odds than a J-20, and burning supply suits China's DF-26, which reaches 8 cells every other day, or the B-2's two stealthy salvos.

## Decoys

Each side's decoys imitate its own types: USA F-22, F-35A, B-2, Patriot; China J-20, J-35A, H-6K, HQ-9.

## The map

- Classic map: China holds the west edge, the USA the east. Not mirrored: the coasts, bases and islands sit differently, but the islands are shared out: from the default Main Bases Banoka Island is 5 steps from China and 10 from the USA, Tavu Atoll 5 from the USA and 11 from China, and Port Selang 5 from the USA and 7 from China. An Outpost can bring each side within 3 steps of its near island.
- Random maps are dealt with a loose fairness check, so one map can lean a little to either side.

## Balance so far (computer-run matches)

- The rules changed a lot on 22 Dec 2026 (one starting base, Outposts, COA abilities, cheaper buildings), so older results no longer apply. The first check on the new rules (180 Classic matches, 22 Dec 2026): USA 62%, China 36%, draws 3%; 180 random maps: USA 52%, China 45%, draws 3%. Earlier reports are in `BALANCE.md`.
- Earlier runs swung both ways (USA 51% / China 46% in Wave 6; China 84% before the J-20 and CJ-20 range tuning). No numbers are changed on bot results alone: the cadet playtest decides.
