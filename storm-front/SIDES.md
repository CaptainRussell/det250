# Storm Front: how the USA and China differ

A near mirror match: both sides share the core rules, seats, buildings, planning and economy. What differs is listed here, taken from `data.js`, `engine.js`, `COMBAT.md` and `BALANCE.md` (checked 1 Jan 2027). Change this file when one of those changes.

## The same on both sides

- Six staff seats with the same titles (JFACC, DIRMOBFOR, A2, A3, A4/A7, A5/A9).
- Starting force: 7 units at the Main Base (2 engineer teams, 1 stealth multirole fighter, 1 scout drone, 1 infantry, 1 SAM battery, the satellite), 10 supply, 1 research point, no buildings and no Outposts. The first airlifter comes from a talent (USA Rapid global mobility, China Strategic delivery) or an Air Mobility Hangar.
- Income: 8 supply a day from the Main Base, 2 from each Supply depot, plus islands. 3 XP a day, more for islands claimed and enemies destroyed; 10 XP make 1 research point.
- Bases: a Main Base has 6 hit points (destroying it wins the match at once), an Outpost 3 (8 VP, and its buildings go with it). An Outpost claims the island it stands on, and an infantry unit protects it: every infantry unit ashore attacks an enemy on its island once a day at 55%. Outposts cost 5 supply, 3 at a time, on home land or islands in any mix, and an engineer team (RED HORSE for the USA, Airfield engineers for China, same numbers) builds each one: it stays put and the Outpost opens at the end of the next day. The same team repairs damaged bases (1 supply: runway open and up to 2 hit points back by the end of the next day) and damaged buildings (1 supply, done the same day). Bases can be struck from day 1.
- The same buildings, each put up by an engineer team on its own tile with 2 hit points, and each making up to 2 units a day (Base building in COMBAT.md). The same decoys and SAM postures (Enhanced Sensors, Rapid Deployment), 4 missiles a SAM, reloads (2 a day, 1 more per Weapons Storage Area) and SAM airlift. SAMs and engineer teams move 2 tiles a day over land.
- The same five COAs and the same five main efforts.
- Airlifters have 2 cargo spaces: an infantry unit or an engineer team takes 1, a SAM battery 2.
- Tanker (KC-46A / YY-20A), airlift (C-17 / Y-20), ISR drone (RQ-4 / WZ-7), radar plane (E-3G / KJ-500: cost 4, sees 4 tiles, stealth aircraft too, carries Track and Target) and satellite (KH-11 / Yaogan) have the same numbers. The SAM batteries (Patriot / HQ-9) start with the same numbers too.
- The same deeper combat options (21 Dec 2026): SAMs also shoot at aircraft flying through their reach, fighters on Sweep or Hunt, the SEAD loadout on the multirole jet (F-35A / J-35A), Track and Target (a radar plane follows one enemy unit a day, up to 8 tiles away; two with the USA's Air battle managers), and tankers that refuel within 3 tiles.
- Kill points are a quarter of the unit's listed cost before Mass production, rounded up, so a kill is worth the same whoever bought the unit. Islands decide most matches: 2 VP a day each and 8 each at the end.

## Aircraft that differ

| Role | USA | China |
|---|---|---|
| Air superiority | F-22: cost 7, move 4, very low observable (stealth 2), starts at 85% in air combat at 1 tile, enemy shots at it hit 30% less often | J-20: cost 6, move 5, stealthy (stealth 1), starts at 70% in air combat at 2 tiles, enemy shots at it hit 15% less often, strikes at 40% (the F-22 at 25%) |
| Stealth multirole | F-35A: cost 6, sees 2, sees stealth 2, starts at 70% in air combat | J-35A: cost 5, sees 1, sees stealth 1, starts at 55% in air combat |
| Bomber | B-2: cost 9, 2 hit points, move 4, stealthy, fuel range 8, strikes at 70%, 2 stealthy JASSM-ER salvos at 4 tiles | H-6K: cost 5, 2 hit points, move 4, not stealthy, fuel range 6, strikes at 40%, 1 CJ-20 salvo at 5 tiles (SAMs shoot normally) |

In short: US jets are the better dogfighters and the stealthier ones; the J-20 flies farther in a day and shoots from farther, and Chinese jets cost less.

With both seen and in range, an F-22 hits a J-20 70% of the time and a J-20 hits an F-22 40%.

## Modernization: two different talent trees

There are no starting traits (Captain Russell, 25 Dec 2026). What used to be a trait is a talent the A5/A9 picks, and the two trees share nothing. Each has three branches of four talents, 12 in all, 1 research point each. The full table is in COMBAT.md.

| | USA | China |
|---|---|---|
| Idea | Quality and reach: better jets, farther legs, more to see | Mass and home field: missiles, a wall of SAMs, more units |
| Branches | Air Dominance, Global Reach, Information Advantage | Rocket Force, Integrated Air Defense, Mass |
| Top talents | First look, first shot; Strategic airlift; Satellite constellation | Rapid relaunch; Layered defense; Mass production |

Only China has units of its own: the fishing boat its perk brings (below) and the **DF-26 battery** (cost 6, A4/A7; the DF-26 talent opens it at the Air Defense Site, and a Weapons Storage Area has to stand too): it moves 1 tile a day over land and fires at any tile within 8 every other day, 2 damage, intercepted like a salvo. The CCA wingman, the ACE strip, Decentralized execution and Rapid fielding left the game the same day.

## COAs and perks

Both sides pick from the same five COAs (Island hop; Sweep, then seize; Strike their base; Turtle defense; Feint and land). Each side has its own perk, one ability for the whole match (two more a side are still to come):

- USA, Offensive Cyber Team: once a match, the JFACC takes every Chinese SAM offline for 2 days.
- China, Fishing Fleet: a free fishing boat that moves 3 tiles a day at sea and sees 2. The USA can see it but can't fire on it.

The JFACC picks the perk in planning and uses it: the USA's JFACC chooses the day of the cyber attack, and China's JFACC sails the boat.

## Decoys

Each side's decoys imitate its own types: USA Patriot, F-22, F-35A, B-2; China HQ-9, J-20, J-35A, H-6K. The A2 locks in one of them once per decoy, for the whole match. Both cost 1, arrive where the ISR Operations Center stands, move 3 tiles a day over land and see 2.

## The map

- Classic map: China holds the west edge, the USA the east. Not mirrored: the coasts, bases and islands sit differently, but the islands are shared out: from the default Main Bases Banoka Island is 5 steps from China and 10 from the USA, Tavu Atoll 5 from the USA and 11 from China, and Port Selang 6 from both. An Outpost can bring each side within 3 steps of its near island.
- Random maps are dealt with a loose fairness check, so one map can lean a little to either side.

## Balance so far (computer-run matches)

- With base building (27 Dec 2026): 324 matches, USA 48%, China 50%, draws 1%. The table is at the top of `BALANCE.md`.
- The rules changed a lot on 22 Dec 2026 (one starting base, Outposts, COA abilities, cheaper buildings), so older results no longer apply. The first check on the new rules (180 Classic matches, 22 Dec 2026): USA 62%, China 36%, draws 3%; 180 random maps: USA 52%, China 45%, draws 3%. Earlier reports are in `BALANCE.md`.
- Earlier runs swung both ways (USA 51% / China 46% in Wave 6; China 84% before the J-20 and CJ-20 range tuning). No numbers are changed on bot results alone: the cadet playtest decides.
