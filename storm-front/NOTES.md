# Storm Front: notes for whoever works on it next

Read this before you change anything in the game. It holds what Captain Russell has decided, how each part works and where its code is, how to test, and a checklist for each kind of thing you might add. A line marked **Rule** is his decision: ask him (or whoever runs Operations after him) before you go against one.

Keep it current. A new note goes under its topic, and the line it replaces comes out in the same change. The day by day notes this file took the place of (12 Dec 2026 to 1 Jan 2027) are in the Git history of `CLAUDE.md`. The repo is public, so no cadet details, passwords or email addresses go in here.

| Document | What's in it |
|---|---|
| `COMBAT.md` | Every rule of play and every number. Change it together with `engine.js`. |
| `SIDES.md` | How the USA and China differ. |
| `BALANCE.md` | What computer-run matches measured, newest first. |
| `run-sheet/` | The White Cell's one printed page: setup, pace, time settings, what to do when something breaks. |
| This file | Everything else. |

## What the game is for

- It meets TO 4.3 of AFROTCI 36-2011 Vol 1 (26 Oct 2026): "Apply wargaming principles to analyze and solve a tactical problem, through mission planning, COA development, execution, and debriefing." It's played in AFAS 3420 and in LLAB by two staffs of four to six cadets, the USA and China, with a White Cell.
- **Rule:** follow the commander's intent in Vol 1. Its performance measures are only examples (12 Dec 2026). The OPORD step is out of the game on purpose; the run sheet has each JFACC give the staff their order out loud instead.
- **Rule:** four questions judge every seat (24 Dec 2026). Does it have about the same number of choices all match? Does it work with the other seats? Is it pseudo-realistic? Is it fun?
- **Rule:** keep each seat simple. Cadets get about an hour to learn and plan and about 90 minutes to play (25 Dec 2026).
- **Rule:** nothing subjective changes play or the score, and the White Cell never changes an outcome. The engine reads orders and dice.
- **Rule:** fog of war stays. Units are aircraft and systems the two air forces fly today. Maps are never mirrored. An inject never aims at one side.
- **Rule:** the name is Storm Front.
- Tried and taken out. Don't bring these back unless he asks:
  - Steps and controls: Done marks, a JFACC commit, team chat, the OPORD, a war-gaming step in planning, a planned branch, the guided turn.
  - Seats: a seventh seat (A6), and a 24 Dec rework that moved the main effort to the JFACC and added supply runs, group orders and lessons.
  - Cyber beyond the USA's one perk: daily Cyber Attack and Cyber Protection, jamming, satellite blinding. Don't offer jammer aircraft either.
  - Units and abilities: the ACE strip, the CCA wingman, starting traits, Decentralized execution, the Stealth and Hit and Run SAM postures, the Force protection, Air superiority and Strike main efforts, hardened shelters, the Civil Engineer Squadron building, munitions storage, the expeditionary airstrip, the underground hangar.
  - Ground: the shallows tile, map sectors.

## The files

| File | What it does |
|---|---|
| `data.js` | `SF_DATA`: units, buildings, talents, injects, island bonuses, the Classic map, and `ART`, which names every picture. Plain data. |
| `engine.js` | `SFEngine`: every rule, with no page code, so it runs in the browser and in Node. Same orders and seed, same day. |
| `mapgen.js` | `SFMap`: a random map from a seed. |
| `bot.js` | `SFBot`: the computer staff. It plays from its own side's fogged view. |
| `plan.js` | `SFPlan`: the planning room, the COA on the live map, the Analysis Window and the debrief. |
| `ui.js` | `SFUI.make(cfg)`: the map, the left pane, the right tabs, the strip under the map and every window. Shared by all screens; its header lists the options. |
| `fx.js` | `SFFX`: the day's playback and the header numbers. Drawing only. |
| `shapes.js` | `SFShape`: the top-down unit and building shapes, drawn in code. |
| `sound.js` | `SFSound`: every sound, made in the browser. |
| `net.js` | `SFNet`: the room between the White Cell laptop and the seats (PeerJS). |
| `guide.js` | `SFGuide`: the Guide window and the packet. |
| `style.css` | All the styles. `brief/` has its own. |
| `index.html` | The landing page: Intro Brief, Join Game, Host Game, Test Game, and the photo credits (`#credits`). |
| `host/` | The White Cell console. Holds the one real game. |
| `play/` | A seat's screen. |
| `test/` | Test Game: one screen plays everything. Also the backup when nobody can connect. |
| `desk/` | Several matches on one laptop, one console per frame. |
| `bench/` | Several seats of a room in one tab, for trying a match alone. |
| `practice/` | An older practice mode. Works, but nothing links to it. |
| `packet/` | One side's printed packet. |
| `run-sheet/` | The White Cell's printed page. |
| `brief/` | The intro brief: 18 slides and 13 clips of real footage. |
| `art/` | Every picture. |

Tools, from the repo folder: `tools/storm-front-test.mjs` (rule checks), `tools/storm-front-balance.mjs` (computer-run matches), `tools/storm-front-art.py` (crops his photos), `tools/storm-front-icons.py` (drawn icons), `tools/storm-front-footage/` (films the brief's clips).

Each code file opens with a comment that says what it does. Comments in the code say "cell"; players read "tile".

## A match from start to finish

1. **Lobby.** The White Cell opens a room, deals a map, sets the length and fills the seats. Seats see only the seat picker.
2. **Planning** (10 to 30 minutes, 25 by default). Every staff screen goes straight into the planning room: seven steps, ending when the JFACC locks in a COA. After that the staff may look over the map, with orders closed.
3. **Days.** 8 to 15 of them, 12 by default. Orders open, the clock runs out (or the White Cell presses Resolve now), the day resolves, every screen plays it back, and the next day starts by itself.
4. **Debrief.** The result, the points by day, each staff's plan against what happened, a replay and notes.

**Rule:** two ways to win: the most Victory Points after the last day, or destroying the enemy Main Base, which ends the match on the spot (24 Dec 2026).

**Rule:** never write the number of days as a fixed number on a game screen. Read `turns` from the state or the view.

How long it takes, from eight whole matches timed at normal speed on 1 Jan 2027: 8 days about 28 minutes, 10 about 38, 12 about 48, plus planning and the debrief. The time table on the run sheet comes from those. For an 8 day match use a random map: on Classic a short match leans to China (`BALANCE.md`). Time it again if the clocks, the playback speed or the number of events in a day changes.

## The six seats

| Seat | Orders | Asks for | Approves | Jobs of its own |
|---|---|---|---|---|
| JFACC | China's fishing boat | Nothing | Units, decoys, repairs, satellite photos, tracking | The perk, allied reinforcements, locking in the COA |
| DIRMOBFOR | Tankers, airlifters, infantry | The same | | Cargo, landings, who each tanker refuels |
| A2 | Radar planes, scout drones, decoys, the satellite | The same, without the satellite | | Satellite photo, Track and Target, what a decoy looks like |
| A3 | Fighters and bombers | The same | | Loadouts, Sweep or Hunt, strikes, cruise missiles |
| A4/A7 | SAMs, engineer teams, the DF-26 | The same | Buildings and Outposts | SAM postures, reloads, all building and repairs |
| A5/A9 | Nothing | Nothing | | Main effort, talents, the Analysis Window; leads the planning and the debrief |

- **Rule:** the staff always reads JFACC, DIRMOBFOR, A2, A3, A4/A7, A5/A9, everywhere it's listed (25 Dec 2026). The ids in code are the same, except `A5` for the A5/A9.
- **Rule:** the JFACC controls the perk directly: picks it, uses it, and orders the unit it brings (28 Dec 2026).
- **Rule:** a seat asks only for what's in its own row of Force Development (`rowSeat`). The JFACC and the A5/A9 have no row, so they never ask.
- Every daily job is one picture card on that seat's Actions tab, and it glows until it's done.
- With four cadets: JFACC and A5/A9 together, DIRMOBFOR and A4/A7 together, A2, A3. A device that holds two seats wears one hat at a time; the switch is Your staff at the top left (`staffBox`, `hatNow` in `play/app.js`).
- A seat nobody plays is filled by a **Computer** (never "test player"), with a robot where a face would be. An open seat that nobody fills just sits still, so its units do nothing.
- Who may order what is decided in `engine.js`: `seatOfType`, `seatOrders` and `seatTeam` for orders, `BUY_FIELD` for asking, `approverOf` for approving. `SEAT_TONE` in `ui.js` is each seat's color on the map.
- Counted on 1 Jan 2027 (648 matches): the A4/A7 has the most to do from day 1 (5 to 8 choices a day), the A2 the least early (1 a day through day 5, then about 4), the A5/A9 1 to 2 all match.

## The map

- 16 by 14 hexes, pointy top, odd rows half a tile to the right, indexed (x, y) in code. `dist` counts hex steps.
- **Rule:** map coordinates run like a chess board: A1 is the bottom left tile, letters along the top and bottom, numbers down both sides, plus the name on the tile pointed at or selected. Never on every tile, and never raw (x, y) numbers to players (1 Jan 2027). `coord` in `engine.js`, `coordFrame` and `coordTag` in `ui.js`.
- The White Cell plays the Classic map or a random one. A match carries its map as a seed in `st.map` (`null` is Classic), and `SFEngine.useMap` swaps `SCENARIO` in place. Terrain and plans are cached by `mapKey`.
- Islands have 3 to 6 tiles and one bonus each, dealt at random (`ISLAND_PERKS`). Anything that reads what an island gives passes the state or the view (`islandVp`, `islandPerk`, `prizeHtml`), so the World spotlight's doubling shows.
- His ten island photos are `art/isl-1.webp` to `art/isl-10.webp`. `islandArt` picks them; no photo repeats in a match.
- An island's name shows who claims it by color alone, and it changes on its own line in the playback. Its card gives the Victory Points first, then its bonus.
- Coasts and islands are drawn from `SCENARIO.terrain` (`terrainSvg`), which changes nothing in play. After redrawing one, check that the middle of every land tile is still on land. The hex helpers (`hexMid`, `hexPts`, `mapW`, `mapH`) live in `engine.js`, and every drawing uses them.
- **Rule:** say claim, never hold, for owning an island. It belongs to the side whose Outpost stands on it. A contested island pays nothing (28 Dec 2026).
- Infantry, engineers, SAMs and the boat travel tile by tile; only aircraft fly straight. Anything that draws a move reads `moveRoute` or `way` on the move event.

## Building, buying and approving

- **Engineers put up every building** (27 Dec 2026). Pick an engineer team, press Build, pick a building in the window over the map, then right click a lit tile. The A4/A7 approves. Order `site`, or `op` for an Outpost; `siteWhy`, `siteCells` and `outpostWhy` say where it may go.
- **Rule:** hovering a tile that can't take the picked building says "Can't build here" and the plain reason (1 Jan 2027). A new build rule needs its own reason.
- **Rule:** at most 3 Outposts a side at a time, in any mix of home land and islands. A second one on an island earns nothing more. The count shows on its tile, "2 of 3" (1 Jan 2027).
- A building with a limit wears a white tag: "Unique" on the Supply depot (one to a base, two with China's War reserves), "N of 3" on the Outpost.
- Build window order (his): Supply depot, Squadron Operations, Air Mobility Hangar, ISR Operations Center; Maintenance hangar, Weapons Storage Area, Fuel farm, Data-link; Outpost, Air Defense Site, Radar site. `BUILD_ORDER` in `ui.js`.
- **Units** are asked for in Force Development (F) or on the card of the building that makes them, at most 2 a day from each building. A new unit appears on its building's own tile.
- Force Development's tiles are pictures only, sized from the window (`--ttw` in `style.css`) so every row fits with no scrolling. Check 1366, 1536 and 1920 px after adding one. It's look only while the planning room is open (`ttLook`). On the last day this window and Build both say that what's made now arrives too late (`lastDay`); only an Outpost with Rapid base build still pays.
- Approvals wait on one card, Approvals, on the approving seat's Actions tab. Buildings go to the A4/A7, everything else to the JFACC; talents need no approval. An approval can't pass the supply that's left (`approveBlock`, `trimApprovals`), so supply never goes below zero. A seat's own asks wait on its card too. Each row takes Approve or Deny, then one green Confirm; until then the item reads Pending wherever it's listed (`listState`).
- `spendsOf` lists what's waiting, `approve` in the orders holds the answers by key (`buildKey`, `spendKey`, `actKeys`).
- **Rule:** the DF-26 can't be airlifted. A SAM or an engineer team that already has orders today can't be loaded.
- The satellite, its card and its unit stay off the screen until a Data-link stands (`satUp`).

## Modernization, perks, main efforts, injects

- **Modernization** (M): each side has its own tree of 12 talents in three branches, nothing shared (`BRANCHES`, `UPGRADES`). One research point each, in order down a branch, and only the A5/A9 spends. The first is picked in planning. **Rule:** no talent gives a fighter on day 1.
- The first talent of Global Reach (USA) or Mass (China) is the quick way to an airlifter, since he took the starting ones out on 27 Dec. The other way is an Air Mobility Hangar and 4 more supply. In computer matches a staff that starts on another branch usually loses; see `BALANCE.md`.
- **Perks:** one settled for each side (`PERKS`: the USA's Offensive Cyber Team, China's Fishing Fleet) and two open places a side, held for a cadet's ideas. Don't propose others until he brings them. Each side may read the enemy's list, never which one was picked. A perk needs `effect` and `foe`, the same line written from the other side.
- China's Mass production talent is strong on purpose: it sits at the end of its branch, and he wants it kept as it is.
- **Main efforts** are five (`FOCUS`): Afterburners, Research, Intelligence, Logistics, Show of force. The A5/A9 locks one in each day. Research, Logistics and Show of force pay at once; Afterburners and Intelligence say "Today only".
- **Rule:** exactly ten injects, each big and the same for both sides (25 Dec 2026). None before day 4 (`INJECT_FROM`). The White Cell can release the next card early but never picks it. He turned down a GPS outage, a shipping crisis, crew rest and weapons free.
- The Solar storm changed nothing in over 90% of computer matches, since satellites come up late. That's with him to decide.

## The game screen

From 1000 px wide: the map in the middle at full height, Your staff and the selection pane at the left, tabs at the right, one header row above the map, and the notes and the strip under it. Below 1000 px it all stacks.

- **Rule:** the detail pane is at the left everywhere, and full details live only there. Tiles and cards show pictures and as few words as they can (23 Dec 2026).
- **Rule:** the left pane never scrolls (27 Dec 2026). `setSel` adds the classes `fit1` to `fit6` one at a time until the card fits: a smaller picture, tighter rows, then the lesser parts hidden, and at `fit6` the Close link of an overfull base or tile card. Check a new card in a 1366 x 650 window with an order on it and with damage.
- A card reads: picture, name, a small kind tag, health, Orders, bonuses and notes, numbers. **Rule:** one short line says what a thing does, and nothing on a card repeats the screen.
- **Rule:** the map never scrolls and nothing shifts. The header row is sized from the window, never from its content (`fitHead`; `fitMap` sizes the tiles through `--c`). Narrower windows get a slimmer row from `style.css`, at 1500, 1340 and 1200 px. If you add to that row, check 1280, 1366, 1536 and 1920 px.
- Header, left to right: the COA badge, Victory Points, supply, research points with the XP bar, the main effort. The White Cell and the test page show one row a side.
- **Rule:** left click selects, deselects or cancels. Right click places and orders everything, the Main Base included (23 and 25 Dec 2026). A tap does both on a touch screen. Keys: N next unit, H hold, Delete clears, Esc cancels, F, M, P for a pin.
- **Rule:** no hover text that repeats the screen (25 Dec 2026). `title` only says something shown nowhere else; screen readers get an `aria-label`.
- The strip under the map has two tabs, Units and Buildings, one slot for each type with ×N. It never runs over down to 1366 px; check it with every unit type on the field. `slot` in `data.js` is a unit's short name there. A gold dot means it waits for orders, a green check means it's set (`nothingToDo`).
- **Rule:** key messages go in the strip of notes right under the map, in green, never in the right panel. A note about a unit shows only to the seat that orders it.
- A unit at work says what it's doing ("Building an Outpost"), never "No orders yet" (`busySay`).
- Everything damaged wears one mark, a cracked amber plate, from the moment the hit lands.
- The selected unit draws its ranges: a white line for movement, an amber patch where it would need a tanker, and a bubble in its seat's color for what it can do (`rangesOf`, `rangeSvg`).
- One aircraft a side to an open tile (`airTaken`). Bases and ramps are exempt, and ground units may share.
- An aircraft points the way it flies (`headAngle`); ground units never turn. A damaged one on its way home shows its flight path, never a movement range.
- Pins: P or the Drop pin button, then a right click. A pin shows in the seat's color to the whole staff, on the planning maps too, and fades in a few seconds.
- With nothing selected, the left pane reads the tile under the pointer (`hoverCard`), and a click keeps it. Tiles that join or leave the strip slide (`tileFx`).
- The COA badge turns the plan on and off over the live map (`liveOverlay`, `liveCard` in `plan.js`).
- After the last day nothing asks for orders: only what can be read stays on Actions.
- Before day 1 a staff that's locked in may look but not order. Any new order button's `data-act` goes in `LOOK_ACTS`.
- New screen parts read `st()` and `view()` in `ui.js`, never `cfg.state()` or `cfg.view()`: see "No spoilers" below.
- On a phone, `openOnBase` centers the map on your Main Base and the map's own buttons sit clear of it.

## Colors, words and looks

- Blue is the USA and orange is China, for units and lines. The Victory Points shield is blue and red. A side's screens wear a light blue or light red background from planning to the debrief (`tint`); the White Cell's stay neutral.
- **Rule:** a side heading shows its flag, never a colored dot or the country's name (26 Dec 2026). `SFUI.flag(side)`. White Cell cards show the flag with the name beside it.
- Gold is what you picked and the hat you wear. Green is the main action and the seat in the lead. Amber is damaged, out of fuel or full. Teal is tracking. Red is otherwise only Reset Everything, a locked padlock, and China's build area.
- Victory Points, supply, XP and research points show as an icon and a number. Write the plain words in the data ("+2 supply") and `vpx` and `ecx` swap them in.
- **Rule:** a bonus reads as a percent, and a chance to hit reads "starts at N%". Never a flat "+1" (22 and 23 Dec 2026). `startPct`, `oddsLine` and `stepChips` in `ui.js` write them.
- **Rule:** high rolls win, the roll says "Target: 41+", and the result never shows before the roll lands (25 Dec 2026).
- **Rule:** one name for one thing: Main Base, Outpost, satellite photo, radar plane, cruise missiles, Infantry (never garrison, though code keeps `garrison`), tile (never cell). Nothing may sound like a team can have a second Main Base.
- **Rule:** a talent's text speaks to its own side ("Your ...") and says only what it does, with no worked example. `theirs` turns it to "Their" on the enemy's tree, so never name the side in it.
- Plain, conversational words, with contractions. No em dashes and no slogans. "Risk Consideration" keeps his capitals.
- **Rule:** never show an enemy unit's number (`noCount`, `hideCounts`), the enemy's COA, perk, research, XP or SAM postures. The enemy is told when it's tracked, when a satellite photo covers tiles it can see, and when the cyber attack happens.

## The planning room

- Seven steps (`STEPS` in `plan.js`): Mission analysis, Modernization, Perk, Main Base, Build COAs, Enemy COAs, Decision. The A5/A9 works all of them except the Perk and the Decision, which are the JFACC's. The rest of the staff reads along and talks.
- Every step has a band across the top with what to do (`INTRO`), one layout (`stdView`: detail pane left, map middle, choices right, Your day 1 forces under the map), and its one button in the bar at the bottom right (`stepBar`). Put no step button anywhere else.
- `fitRoom`, `fitSide` and `fitPane` shrink the map, the choices and the detail pane until the step fits the window. It was checked at eight sizes from 1280 x 590 to 2560 x 1300; do that again after adding to a step.
- Five COAs (`COAS`: hop, sweep, base, turtle, feint), the same five for both sides, in a random order. The A5/A9 builds three, gives each a target and recommends one with the wide button on its card. COAs are only plans: nothing about them changes play.
- The Modernization step is the real Modernization window. Force Development and Modernization can be opened from the room's head, to look only.
- The host checks every edit (`applyPatch`). A plan keeps its step, 0 to 6.
- A staff that runs out of time plays without a COA or a perk; the White Cell is asked a second time before day 1 starts. With a Computer at the JFACC or the A5/A9 seat, the Computer finishes that part.

## The White Cell console

- The console's page holds the only real game, runs the engine, and sends each seat only its own side's view, draft and events (`stateFor`). Nothing about the map goes to a seat before planning.
- The White Cell sees both staffs' planned moves at once, with no fog, and can switch to View as USA or China to watch what that staff sees.
- Layout (his pick, 28 Dec 2026): the lobby is four numbered cards (Cadets join, Fill the seats, Pick the map, Start); planning is a clock over one card a staff; from day 1 there are three tabs, Match, Room and Log. New cards use `wHead`, `wBtn`, `wLink`, `wPick` and the line icons in `WI`.
- **Each day starts by itself** 5 seconds after the last seat's playback ends. `waitsFor` lists everything that holds it up. Hold stops it once.
- Days 1 to 3 run 2 minutes, later days 3 (`QUICK_DAYS`); both can be changed in the room.
- A cadet who's signed in to Storm HQ joins under their own name and face; only a guest types a name.
- A seat that drops: the same tab comes back by itself. A new tab gets its seats back once the old one has been silent 25 seconds (`takeBack`), by profile or by the same typed name. A device silent for 75 seconds reads Offline.
- **A second laptop** can watch (Copy White Cell link). It keeps a copy of the whole match (`keepUp`, `kept`), and if the first laptop dies, Run the match here takes over with the same room code (`runHere`). That took 41 seconds to offer and 71 to have all six seats back in a test. With several matches on one laptop, the second laptop needs one watching tab per match.
- **Several matches** (up to 8) run side by side in `desk/`. Match 2 is `host/?m=2`, with its own save, room and lock. Frames that aren't showing are hidden with `visibility`, never `display:none`, or their playback stops. A hidden match doesn't redraw until it's picked (`SFHost.shown`).
- A page that adds its own button with a `data-act` that `ui.js` also uses must leave off `data-val`, or `ui.js` takes the click. That's why the Release inject button did nothing from 23 Dec 2026 to 2 Jan 2027.

## Playback and sound

- After a day resolves, `SFFX.play` runs its events in log order. Everything here is drawing; the engine is already done.
- **Rule: no spoilers** (24 Dec 2026). While a day plays, every part of every screen reads the day only as far as it has played. `st()` and `view()` lay the morning's state over anything whose event hasn't played (`LATE`, `lateState`, `lateView`, `latePlayed`), and the log, the totals, the result and the debrief wait (`SFFX.busy`, `SFFX.ended`). That covers the last day, and the Day N done card.
- A building or talent that opens the map (a Radar site, an Outpost, Signals intelligence, the Listening post) waits for its own event (`OPENS`).
- The fog opens and closes with each unit as it flies (`fogView`). An enemy's move draws no arrow unless it's tracked, and the aircraft is gone the moment it enters the fog.
- An inject the White Cell releases mid-day plays on every screen from the day as it stands (`ui.released`).
- All new buildings finish in one step and all new units arrive in one. Each unit moves at a speed set by its daily move (`pace`).
- Speed is 1x, 2x or 4x, remembered on each computer. The next day waits for the slowest screen, so 2x only saves time if every seat picks it.
- With reduced motion on (Windows "Animation effects" off), nothing plays. The written log shows as a Last day tab instead, or as a Match tab beside it on a watching screen.
- **Rule:** every sound is soft and low: no note above about 800 Hz, no bright hiss (27 Dec 2026). Seats start with sound off, the White Cell and test screens with it on, the bench is always silent.

## The network and saved games

- `net.js` is PeerJS over WebRTC. The free public broker only introduces the two ends; after that the laptops talk straight to each other. The room code is the address (`d250-stormfront-` and four letters).
- PeerJS drops any message of 16,300 bytes or more without an error, so `post` sends anything over 12,000 bytes in parts. `?local=1` has no such limit, so test big messages over a real broker.
- **Big messages go zipped** (2 Jan 2027), about a quarter of the size on the Wi-Fi: five matches late in the day sent 23 megabits a second and now send 6. The part a side's seats share is zipped once (`sideFor` in `host/app.js`, `more` in `send`). Each browser tries zipping on itself first, and one that can't gets plain parts. Bump `net.js?v=` in `play/` and `host/` with every change to the file.
- **Who hears about an order, and when** (2 Jan 2027): `pushSoon` in `host/app.js` answers whoever sent it at once. Everyone else, the save and the White Cell screen follow together (`pushNow`), a fifth of a second apart at most, or longer on a slow laptop. `pushEach` works out each side's view once for all its seats. Before that, one laptop running five matches froze for up to 6 seconds late in a match when all 60 seats clicked at once. Use `pushSoon` for anything a seat does a lot, and `pushAll` for a new phase or a White Cell button. Checked with five whole matches at once, 12 days and 60 seats from one page over the real connection code: nobody dropped, and the page's memory stayed under 20 MB.
- **If the broker goes down mid-match**, everyone already in keeps playing. The host keeps its peer and its links and only calls `reconnect`; destroying the peer is what used to cut everyone off. After 20 seconds the console says what's going on (`netOut`). New people can't join until it's back.
- The class decks (Financial Readiness, Cyberwarfare, AFAS 3420) have older copies of this file that still cut every phone off when the broker drops. Tested on 2 Jan 2027, not changed.
- **Save game** writes the whole match to one file; **Load a saved game** opens it on any White Cell laptop, clock paused, and people get their seats back when they join. Test Game opens and saves the same file, so a match can go on with no network at all and come back later.
- **Rule:** matches can be kept for weeks, so don't break old saves. Bump `RULES` in `engine.js` (now 16) only when an older match really can't run, and tell him first. `mapFits` decides what opens.

## The debrief, the packet, the Guide and the run sheet

- The debrief (`aarHtml` in `plan.js`) prints on 5 Letter pages. It never scores anyone's words. It has nothing per seat yet: an idea to show him.
- The packet is 14 pages a side and matches the map and length the room will play when it's opened from the White Cell's map card; otherwise it says EXAMPLE. Its list of what the game simplifies is `SIMPLE` in `guide.js`. Doctrine excerpts are our own short summaries (`REFS`), all six of TO 4.3's references included; check the titles each year.
- **Rule:** the Guide is pictures first, one line a seat, no paragraphs of rules (25 Dec 2026). It reads the game's own data, so a new unit or building shows up by itself; a new kind of order needs a line in `jobs`.
- The run sheet must stay one printed page.
- Printing: the site is dark, so `style.css` sets `color-scheme:light` for print. Without it the margins print black.

## The intro brief and its clips

- 18 slides (`SID` in `brief/brief.js` lists their ids), 13 clips of the real game, made by `tools/storm-front-footage/film.cjs` from `scenes.cjs`. Presenter text edits: E, then Push to brief, which writes `brief/edits.json`.
- **Rule:** never film a clip again without his approval. When a change alters what a clip shows, tell him which ones are out of date (26 Dec 2026). After filming, bump `clips.js?v=` in `brief/index.html`.
- **Rule:** how a clip looks: no cuts or jumps, one smooth camera move or a dissolve; what you press and what it does in the same picture; a day's playback at 1x, stopping before the Day N done card; a unit it reveals stays unseen until then; nobody runs out of fuel except in the DIRMOBFOR's; the JFACC approves a unit, never the satellite; a tracked jet ends well past the vision line; no example cadets.
- **Rule:** the list on a role's slide names that role's jobs ("Controls SAM sites"), three to five words each, never steps. The bar under a clip always shows. A clip holds on its first picture until a click.
- The large clip size leaves room for the slide buttons on a laptop (`brief.css`); check 1366 x 650 after changing either.
- Film the JFACC's clip by itself; it hung once beside another.

## Computer staffs and balance

- Three styles (balanced, aggressive, defensive) and two levels. **Rule:** Easy plays by the same rules and odds with every ability, only slower (25 Dec 2026; `EASY` in `bot.js`, measured with `--easy usa`).
- **Rule:** a change to a combat number or a build rule is measured first, on both maps, and each side should win about half: `node tools/storm-front-balance.mjs 36` and the same with `--random`. That's 324 matches a map, good to about 5 points either way. `--set UNITS.f35.cost=5` tries a number without saving it.
- The computers are a yardstick, not good play. Write what you measure in `BALANCE.md` with the date.

## Photos and credits

- Nearly every picture is a photo he found. He's happy to find more: give him search words. `ART` in `data.js` holds a name, or `{usa, china}` when each side has its own; read it through `SFUI.itemArt`, `unitArt` or `focusArt`, never straight.
- To add one: put the original in the project's own folder (never the repo), add a line to `tools/storm-front-art.py` with where to crop, run it, and check that an aircraft fills about 90% of the frame (`BOX`).
- **Write down the owner when you add it.** US Government photos are the easy ones. Anything else goes in the credit line on the landing page (`#credits`), the only place credits live. Captain Russell has a sheet of every photo, its file and its owner, made on 1 Jan 2027, with the ones to replace first and search words for each. Add a new photo to it.
- New visuals: show him choices to pick from before you build one.

## Testing

Serve the folder that holds `det250/` (`python3 -m http.server 8765`) and open `http://localhost:8765/det250/storm-front/`.

- `node tools/storm-front-test.mjs` runs about 1,700 rule checks in under a minute. Most of them play a staged opening with every building standing (`CLASSIC`); `real()` is the one cadets get. Run it after any change to `data.js`, `engine.js`, `mapgen.js`, `plan.js` or `ui.js`; it also checks that every picture the data names is there.
- **One screen:** `test/` plays both sides. Its state is in localStorage (`d250-storm-front-test-v1`), so a built match can be put there and the page reloaded.
- **A real room without a network:** open `host/?local=1` and `play/?local=1&room=CODE` in tabs of one browser. `bench/?local=1&room=CODE` opens several seats at once. `&seat=usa:A2` takes a seat by itself.
- **A real room over WebRTC on one machine:** install the npm package `peer` outside the repo, run its broker with `--host 127.0.0.1`, and point `window.Peer` at it from a Playwright init script. To imitate a dead broker, kill it with SIGKILL; it ignores a normal stop while links are open.
- **Load:** five matches in `desk/` with 60 light clients over that broker, started from a saved day 10, each sending an order every 2 to 6 seconds. Measure the longest stall on the White Cell page and how long an order takes to come back. One match's save is about 300,000 characters after 15 days, so eight fit in the browser's storage.
- Window sizes that matter: 1366 x 650 (a small laptop, inside the browser), 1536 x 730 (1080p at 125%), 1280 x 590 (1080p at 150%), 1920 x 945, 2560 x 1300, and a phone at 390 x 844.
- To see an inject, set `g.lastInject = 1` and `g.deck = ["typhoon"]` before the day resolves; `g.lastInject = 99` keeps them off.
- Traps: tabs of one browser share localStorage, so run one built match at a time. Playwright's reduced motion turns the playback off. A day's events carry that day's number, except an inject and the Listening post, which carry the new day's.
- After any change, bump `?v=wNNN` on every page (`sed -i 's/=w230/=w231/g' *.html */index.html` in this folder), or browsers keep the old files beside the new ones.

## Adding something

**A unit:** `UNITS` in `data.js` (with `seat`, `needs`, `cost`, `short`, `slot` if its name is long); its rules in `engine.js` and `COMBAT.md`; `UNIT_TEXT`, `JOB` and a line in `rangesOf` in `ui.js`; a shape in `shapes.js`; its photo in `ART`; the computer staff's shopping in `bot.js`; a test. Measure the balance. Check the strip under the map at 1366 px with everything on the field.

**A building:** `BUILDINGS` in `data.js` and `BUILD_ORDER` in `ui.js`; what it makes (`makerOf`, `makes`); a shape; a photo; `OPENS` if it opens the map; the white tag if it has a limit; where the computers put it. Check the Build window and Force Development at 1366 x 650 with no scrolling.

**A talent:** `UPGRADES` in `data.js` with `side`, `branch`, `req`, `art`; its effect in `engine.js` through `has`; `talented` in `ui.js` if it changes a number on a unit card, and `upgFits` for the units it changes; a photo; the table in `COMBAT.md`; a test. Twelve a side, three branches of four.

**A perk:** `PERKS` in `engine.js` with `side`, `effect` and `foe`; its card on the JFACC's Actions tab; `unit` if it brings one; a picture.

**A main effort:** `FOCUS` in `engine.js`; a photo for each side (`f-<key>.webp` and `f-<key>-china.webp`); "Today only" if it ends with the day; the computers' pick.

**An inject:** he keeps exactly ten, so one comes out when one goes in. `INJECTS` in `data.js`, its effect in `engine.js`, a photo, its picture on the map, and a full playback on a real map.

**An order button:** `LOOK_ACTS`, `seatOrders` or `seatTeam`, `validate` in `engine.js`, and what the host does when it must happen at once (`satNow`, `learnNow`, `cyberNow`, `allyNow` in `host/app.js`; the test page does the same).

**An event in the playback:** its step in `fx.js` with a `cue`, the sound in `sound.js`, its icon (`KIND_ICON`), `LATE` if something on screen must wait for it, and both sides' logs (`eventsFor`).

**A slide or a clip:** `brief/brief.js`; film only with his approval.

## Waiting on him

- Two perks a side.
- Whether each side should start with an airlifter again, so the first talent is a real choice.
- What to do about the Solar storm.
- Whether a staff that never locks in should still get its side's perk.
- Which photos to replace first (the sheet has the list).
- Smaller ones: infantry and engineers made at Outposts (advised against), China's extra depot per base or per side (the game plays it per base), a part of the debrief for each seat, and the White Cell setting the playback speed for the whole room.
