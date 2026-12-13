# Storm Front balance run

540 computer-run matches (60 per pairing of the 3 bot styles), 10 turns each.

## Hex grid update (13 Dec 2026)

After the switch to a hex grid (Captain Russell's pick: diagonal moves were too strong on squares), 810 computer-run matches (90 per pairing) came out **USA 11%, China 86%, draw 3%**, against 43% / 53% on squares. The islands still split the same way (Banoka Island China about 93%, Tavu Atoll USA about 54%, Port Selang nobody); the swing is in kills. The US computer staff now loses many more support aircraft in the open (per 30 games: C-17 50, KC-46 58, E-3G 23, B-2 11), while it kills far fewer J-35As. The bots were written for square cells and may be part of this; nothing has been tuned yet. Everything below is the square-grid run, kept for comparison.

## Who wins

| | USA | China | Draw |
|---|---|---|---|
| All games | 43% | 53% | 4% |
| balanced vs balanced | 53% | 45% | 2% |
| balanced vs aggressive | 33% | 63% | 3% |
| balanced vs defensive | 48% | 47% | 5% |
| aggressive vs balanced | 50% | 47% | 3% |
| aggressive vs aggressive | 38% | 60% | 2% |
| aggressive vs defensive | 48% | 47% | 5% |
| defensive vs balanced | 42% | 52% | 7% |
| defensive vs aggressive | 40% | 57% | 3% |
| defensive vs defensive | 37% | 62% | 2% |

Average score USA 30.2, China 31.6. Median margin (USA minus China) -2. Orders the engine rejected: 0.

## Where the points come from (average per game)

| Source | USA | China |
|---|---|---|
| island each turn | 4.6 | 8.9 |
| island at the end | 2.4 | 4.9 |
| kills | 23.3 | 17.8 |
| enemy main base out | 0.0 | 0.0 |
| penalties | 0.0 | 0.0 |

## Who holds each island at the end

| Island | USA | China | Nobody |
|---|---|---|---|
| Banoka Island | 0% | 97% | 3% |
| Port Selang | 0% | 1% | 99% |
| Tavu Atoll | 47% | 0% | 53% |

## Losses (average per game)

| Side | Units lost | Out of fuel | Most lost |
|---|---|---|---|
| USA | 8.4 | 0.0 | RQ-4 Global Hawk 2.0, F-35A Lightning II 1.8, Island garrison 1.7, KC-46A Pegasus 1.4 |
| China | 10.0 | 0.0 | J-35A 3.2, Island garrison 1.9, J-20 Mighty Dragon 1.7, WZ-7 Soaring Dragon 1.3 |

## What the computer staffs bought (per game)

- USA: f35 11.8, patriot 2.3, depot 1.0, agile 1.0, lraam 1.0, erint 0.7, pods 0.3
- China: j35 14.3, hq9 3.9, depot 1.0, agile 1.0, lraam 1.0, erint 0.7, pods 0.3

## Levers tried (60 games per pairing, 540 matches each, unless noted)

| Change tried for one run | USA | China | Draw |
|---|---|---|---|
| None (today's numbers) | 43% | 53% | 4% |
| H-6K salvo range 6 to 5 | 44% | 52% | 4% |
| F-35A cost 6 to 5 | 50% | 46% | 3% |
| Banoka Island: swap its beach and jungle cells (China lands 1 cell farther out) | 59% | 37% | 4% |
| Banoka Island one cell east (40 per pairing) | 54% | 42% | 4% |

## What it means

- The match is close against computer staffs: China wins about 53% to 43%, with a median margin of 1 point. The style of play swings it far more than the side does (30% to 65% for the same side across style pairings).
- Banoka Island almost never changes hands. Its beach is 3 cells from China North Field, and the US has to fly 7 cells from its North Field to get over it. China's strike route to Tavu Atoll is shorter (about 5 to 6 cells). Watch this in the cadet playtest.
- Port Selang is a meat grinder: both sides keep killing each other's garrisons there, so nobody holds it at the end in almost every match.
- The US scores more from kills (about 24 a game to 18); China scores more from holding islands (about 14 to 7).
- The computer staffs don't use every US strength (they rarely set up ACE strips, buy few of the cheaper US upgrades and don't route stealth jets around radars), so these numbers likely understate the US.

Rerun any time: `node tools/storm-front-balance.mjs 60`, and try a change without saving it: `--set UNITS.f35.cost=5`.

_Note, 13 Dec 2026: since playtest wave 2 each side starts day 1 with 10 supply and the Logistics main effort is +2 supply; the numbers above were measured before that._
