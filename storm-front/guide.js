/* Storm Front (Storm HQ, Det 250): seat guides, the Reference tab and the scenario packet (week 5).
   The design doc (Captain Russell, 12 Dec 2026): every seat gets a one-page guide in the packet, a Reference
   tab holds short doctrine excerpts for that seat's job, and the packet is printed from the same scenario file
   the game plays (data.js). Doctrine excerpts are short plain-language summaries, not quotations: each one
   links to the publication's official site so cadets read the current edition there.
   SFGuide.button(seats, side) gives a button; any [data-guide] button opens the guide dialog. */
(function (root) {
"use strict";
var E = root.SFEngine, SC = E.SCENARIO, U = E.UNITS, NAME = E.SIDE_NAME;
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
var AF = "https://www.doctrine.af.mil/", JOINT = "https://www.jcs.mil/Doctrine/Joint-Doctrine-Pubs/";

/* ---------- Reference: doctrine excerpts (plain-language summaries) ---------- */
var REFS = {
  "afdp1": {num: "AFDP 1", title: "The Air Force", site: AF, seats: ["JFACC", "A3"],
    ideas: ["Mission command: the commander gives clear intent and the trust to act on it, so Airmen can keep going when plans change or communications fail.",
      "Centralized command, distributed control and decentralized execution: one airman commander sets priorities, and the people closest to the action decide how.",
      "Air and space power is flexible: the same aircraft can be shifted between missions as the commander's priorities change."],
    game: "The main effort and the JFACC's intent. The JFACC sets the main effort each day; a staff that shares the JFACC's intent before day 1 keeps working when plans change."},
  "jp5-0": {num: "JP 5-0", title: "Joint Planning", site: JOINT, seats: ["JFACC", "A5", "A2", "A3", "DIRMOBFOR", "A4/A7"],
    ideas: ["The joint planning process runs from planning initiation and mission analysis through COA development, COA analysis and wargaming, COA comparison and approval, to the plan or order.",
      "A good course of action is adequate, feasible, acceptable, distinguishable from the others and complete.",
      "Decision points tie a planned decision to something the staff can see happen, so the commander decides on time."],
    game: "Planning time: the A5/A9 builds three COAs and recommends one, the JFACC locks one in on the Decision step, and the A5/A9 picks a perk to back it. Neither can be changed once locked in."},
  "jp3-30": {num: "JP 3-30", title: "Joint Air Operations", site: JOINT, seats: ["JFACC", "A3", "DIRMOBFOR"],
    ideas: ["The JFACC plans, coordinates, allocates and tasks joint air operations for the joint force commander, through an air operations center.",
      "Air tasking runs on a cycle: objectives and guidance, target development, weaponeering and allocation, the air tasking order, execution, and assessment.",
      "Assessment feeds the next cycle: what worked last cycle shapes the next set of tasks."],
    game: "Every day is one tasking cycle: guidance (main effort), orders, the clock runs out, the day resolves, and the log is your assessment."},
  "afdp2-0": {num: "AFDP 2-0", title: "Intelligence", site: AF, seats: ["A2", "JFACC"],
    ideas: ["Intelligence supports the commander's decisions; collection is planned against the commander's questions, not just what sensors happen to see.",
      "Analysts estimate the adversary's most likely and most dangerous courses of action so the commander can plan for both.",
      "Information has a shelf life: an old sighting is a clue, not a fact."],
    game: "Your sensors set the fog of war. Last seen markers carry the day they were seen; decoys look real for the whole match, unless one is hit. The A2/A6 designates up to 2 targets a day that the side sees now: fighters and SAMs shoot at them first, and strikes, missiles and SEAD on them hit 15% more often, for example 70% becomes 85%."},
  "afdp3-01": {num: "AFDP 3-01", title: "Counterair Operations", site: AF, seats: ["A3", "A4/A7", "JFACC"],
    ideas: ["Counterair aims for the degree of control of the air the joint force needs, for the time and place it needs it, rather than control everywhere at once.",
      "Offensive counterair goes after enemy air and missile threats at their source; defensive counterair protects friendly forces.",
      "Passive defense (dispersal, hardening, camouflage, deception and quick repair) keeps forces alive when active defenses miss."],
    game: "Fighters on Sweep or Hunt, SEAD jets that silence enemy SAMs, SAMs that also shoot at aircraft flying through their reach, hardened shelters, decoys and runway repair. Islands can't be held while an enemy fighter is next to them, unless yours are there too."},
  "afdp4-0": {num: "AFDP 4-0", title: "Combat Support", site: AF, seats: ["A4/A7", "DIRMOBFOR"],
    ideas: ["Combat support readies, sustains and protects the force: no sortie flies without fuel, munitions, maintenance and a runway.",
      "Installations are weapon systems: their defense and recovery decide how long a force can keep fighting.",
      "Sustainment is planned ahead: shortfalls show up days after the decision that caused them."],
    game: "Each staff seat asks for the building that unlocks its own units and upgrades (the tech tree): Squadron Operations for the A3, the ISR Operations Center for the A2/A6, the Air Mobility Hangar for the DIRMOBFOR; the A4/A7 asks for the Civil Engineer Squadron and support buildings, approves every building and repairs runways. The A4/A7 also sends the engineer team to build Outposts, small bases that bring in supply. Income comes from bases and islands."},
  "afdn1-21": {num: "AFDN 1-21", title: "Agile Combat Employment", site: AF, seats: ["DIRMOBFOR", "A4/A7", "JFACC"],
    ideas: ["Agile combat employment moves forces between a network of main and smaller locations to keep the adversary guessing and still generate air power.",
      "Dispersal complicates enemy targeting, at the cost of more logistics to sustain the spread-out force.",
      "Airmen trained in more than one skill let small teams open and run a location."],
    game: "Outposts on your coast or a held island, the USA's ACE strips, forward refueling points and hardened shelters."},
  "afdp3-36": {num: "AFDP 3-36", title: "Air Mobility Operations", site: AF, seats: ["DIRMOBFOR"],
    ideas: ["Air mobility is airlift, air refueling and aeromedical evacuation; it extends the reach of every other mission.",
      "The Director of Mobility Forces coordinates mobility forces for the air component commander.",
      "Tankers are a high-value, limited resource: where they orbit decides how far the force can fight."],
    game: "Tankers keep aircraft past their fuel range alive (within 3 cells, a few receivers each); airlift lands garrisons, then flies back to a base for the next one."},
  "afdp3-14": {num: "AFDP 3-14", title: "Counterspace Operations", site: AF, seats: ["A2"],
    ideas: ["Space superiority lets friendly forces use space for intelligence, navigation, timing and communications while denying it to the adversary.",
      "Counterspace has offensive and defensive sides: protecting friendly space capabilities and denying the adversary's.",
      "Satellites pass on a schedule the adversary can learn, so timing matters."],
    game: "Your recon satellite is overhead every day and photographs the cell the A2/A6 picks and the ring around it, 7 cells (two rings, 19 cells, with the constellation upgrade): once the JFACC approves the pick, your side sees where the enemy is right now, not where they will move. You get one photo a day, two with the Second look perk. The enemy's works the same way. Solar storms (one-cell photos) and space debris (no photos) are injects that hit both sides."}
};

/* ---------- seat guides ---------- */
var GUIDE = {
  "JFACC": {job: "Command the air campaign. You approve every unit buy and every other use of supply (the A4/A7 approves buildings, the A5/A9 research); and you pick the main effort each day; the day ends when the clock runs out.",
    turn: ["Planning: the A5/A9 leads it. Talk through the mission and the COAs with the staff, then make your one call: lock in a COA on the Decision step.", "Read the day log with the staff: what changed, what did we lose, what did the A2/A6 see?", "Pick the day's main effort and lock it in: afterburners (every aircraft moves 1 farther with 1 more fuel range), research (2 more research points), intelligence (sensors see 2 farther), logistics (4 more supply), show of force (" + E.SCORE.show + " Victory Point) or force protection (tomorrow the enemy's satellite photo shows none of your units).", "Read the A5/A9's objective for today and point the main effort at it.", "Agree the build order: each directorate asks for its own building and the A4/A7 approves it. What stands first decides what your staff can buy from the next day (fighters, bombers, tankers, more drones).", "Approve the staff's requests: every unit, garrison, runway repair and satellite photo needs your approval. Buildings are the A4/A7's to approve, research the A5/A9's.", "Look over the plan on the map with the staff before the clock runs out."],
    watch: ["Your COA and the perk behind it: the perk lasts the whole match, so play to both.", "Enemy SAMs also shoot at aircraft flying through their reach: route around them, or send SEAD first.", "The score: island points every day, and +" + E.SCORE.end + " per island at the end. Islands win the match on points; kills only help.", "Bases can be struck from day 1. Destroying the enemy Main Base wins the match at once, and losing yours loses it; an Outpost destroyed is worth " + E.SCORE.outpost + ".", "Cities and shipping lanes: firing into them costs points."],
    talk: "Everyone, but mostly A2/A6 (what's out there) and A3 (what we can hit).",
    tips: ["Decide the build order before day 1: you start with 8 units and " + SC.startSupply.usa + " supply, so choose what comes first: fighters, garrisons or an Outpost.", "Give intent before day 1, so the staff keeps working when plans change.", "The main effort is the strongest single choice of the day. A day without one wastes it."]},
  "A2": {job: "Find the enemy and tell the JFACC what they are likely to do. You start with one drone and the recon satellite; once an ISR Operations Center stands you buy more drones, decoys and the early warning jet. You designate targets for the A3 and move decoys to fool their A2.",
    turn: ["Move your drone (and early warning jet) to cover the islands and where the fight will be.", "Each day, aim the satellite: one photo of the cell you pick and the ring around it (two photos a day with the Second look perk, aimed together). Once the JFACC approves, it shows the enemy where they are at that moment.", "Report what you saw to the staff, with the day it was seen.", "Watch for enemy buildings: Squadron Operations means fighters are coming, a Weapons Storage Area means bombers.", "Give the A5/A9 and the JFACC your read of what the enemy will most likely do, and the most dangerous thing it could do, and update it when the picture changes.", "Designate up to 2 enemy units or buildings your side sees now: strikes, missiles and SEAD on them hit 15% more often, for example 70% becomes 85%.", "Set up the datalink every day: pick one sensor aircraft and one fighter. That fighter can shoot 1 cell farther at any aircraft the sensor sees from where it ends the day.", "Move your decoys (up to 3 cells a day over your own land) and pick what each one looks like, to draw fire and confuse their A2. They see 2 cells too."],
    watch: ["Last seen markers age: a D2 marker on day 5 is old news.", "Decoys look real all match. Only a hit gives one away; a satellite photo can't tell one from the real thing.", "Jungle hides ground units, but not from the satellite."],
    talk: "JFACC (approves your photos) and A3 (what to hit, and which fighter to link) every day; A5/A9 for the enemy's next move.",
    tips: ["Save the photo for where your drones can't reach, such as their Main Base.", "Link the radar plane when you have one: it sees the farthest, so its fighter gets the most out of the datalink.", "Park the early warning jet behind your fighters, not in front of them.", "Designate the SAM in the bombers' path, what the A3 strikes today, or the aircraft you want your fighters to shoot down first.", "A ground unit on high ground sees 1 cell farther.", "Three decoys in a row look like a real buildup."]},
  "A3": {job: "Run combat operations: fighters, bombers, cruise missile salvos, and the side's unique unit (the CCA wingman or the DF-26). You start with 2 fighters; you buy more once Squadron Operations stands, and bombers once a Weapons Storage Area does.",
    turn: ["Pick each fighter's task, which stays set: Sweep (enemy fighters first) or Hunt (bombers, tankers, radar planes and drones first, but 15% less likely to hit when enemy fighters are close, for example 55% drops to 40%).", "Set each multirole jet's loadout: air-to-air, strike or SEAD (suppression of enemy air defenses: it fires at an enemy SAM within 2 cells and silences it for the day).", "Move fighters close together: every fighter in range shoots at the same enemy aircraft until it is down, then at the next. Shift + click picks several aircraft, and one right click sends them all. A CCA that ends the day in a fighter's cell flies as its wingman.", "Pick strike and salvo targets; check the odds the game shows before the clock runs out.", "Plan routes around enemy SAM reach: a SAM also shoots at aircraft flying through, not just where they end the day.", "Watch your missiles: each fighter carries 2, and every shot uses one. An empty fighter can't shoot until it is parked on a base and the A4/A7 reloads it.", "Keep every aircraft within its fuel range of a base, or near a tanker."],
    watch: ["Enemy SAM rings: a SAM in Stealth stays hidden until it fires (SEAD can't find it either), and a Hit and Run SAM is gone from where it fired.", "Enemy bases can be struck from day 1, once your side has found them.", "Cities: a strike or missile into one costs 2 points, hit or miss.", "A squadron that takes a hit is damaged: it flies home on its own and can't fight until it is repaired (a full day parked, or one day at a Maintenance hangar). One more hit destroys it.", "Strike aircraft that end the day next to a contested island give your garrison close air support."],
    talk: "A2/A6 for targets, DIRMOBFOR for tankers (an aircraft on the refuel plan flies " + E.TANK_MOVE + " cells farther), A4/A7 for missiles.",
    tips: ["Send SEAD in with the bombers: a silenced SAM can't shoot at them or at your missiles.", "Ask the A2/A6 to designate your targets: a 70% strike becomes 85%.", "Destroy an enemy Outpost (" + E.BASE_HP.forward + " hit points) for " + E.SCORE.outpost + " points: every building on it goes too. A bomber hit does 2 damage, a fighter's 1.", "An enemy fighter next to an island stops the enemy holding it.", "Missiles fired over enemy SAMs can be shot down before they arrive."]},
  "DIRMOBFOR": {job: "Move and sustain the force: tankers, airlift and island garrisons, which you also move (1 cell a day on their own island). You start with one airlifter and one garrison, and no tanker; you build the Air Mobility Hangar, which unlocks tankers, more airlift and more garrisons.",
    turn: ["Place tankers within 3 cells of the aircraft that will end past their fuel range.", "Fill each tanker's refuel plan first: a planned aircraft can fly " + E.TANK_MOVE + " cells farther that day if it ends within 3 cells of the tanker. Tell the A3, so they can use it.", "Buy garrisons in Force Development (2 supply, needs your Air Mobility Hangar); they wait at that base.", "On a base, pick each empty airlifter's cargo, the garrisons, one SAM or the engineer team waiting there, and lock it in: it loads at once and stays aboard until it lands.", "Fly airlift to an island beach and land the garrison (already paid for). The map shows an Island Takeover marker so the staff knows.", "A SAM or engineer team aboard can't act or be seen; land it on an island your side holds (free). An empty airlifter flies back to a base to load again.", "Fly supply runs when nothing else needs the lift: load supplies at the Main Base, then deliver them to an island you hold (" + E.SUPPLY_RUN.island + " supply) or an Outpost (" + E.SUPPLY_RUN.home + " supply).", "USA: A garrison that stays put on a held island can build an ACE strip (3 supply, JFACC approves) so your aircraft refuel and park there."],
    watch: ["Airlift can't land in jungle or on high ground.", "Two garrisons on one island means nobody holds it: they fight each day until one is gone, and strike aircraft next to the island help yours.", "A garrison holds an island, and scores it, from the day after it lands (the same day on the Island Hop or Island Grab COA), while enemy fighters stay away or yours are there too.", "A tanker caught by enemy fighters strands every aircraft counting on it."],
    talk: "A3 every day (who needs fuel), A4/A7 for supply, JFACC for which island first.",
    tips: ["Your airlifter and the garrison waiting at your Main Base can land on day 1 and hold the island from day 2; build the Air Mobility Hangar early for more troops.", "Land the garrison when your fighters can cover the island for two days.", "Strategic airlift lets an airlifter carry 2 garrisons, so it takes two islands before it flies back."]},
  "A4/A7": {job: "Keep the force fighting: Outposts, the Civil Engineer Squadron, support buildings, the SAMs and base repairs are yours, and you approve every building. You start with 1 SAM and 1 engineer team. The other seats build their own production buildings.",
    turn: ["Set each SAM's posture: Enhanced Sensors (sees 1 cell farther, but its radar is on, so enemy SEAD hits it 70% of the time, not 55%), Stealth (hidden until it shoots, from SEAD too) or Hit and Run (moves to a next cell after it fires).", "Hand out the day's reloads: fighters carry 2 missiles and SAMs 4, and neither can shoot when empty. A reload fills one fighter or SAM, or puts a salvo on a bomber; aircraft must be parked on a base (" + E.RELOADS + " a day, 1 more for each Munitions Storage).", "Send the engineer team to build Outposts (" + E.BUILDINGS.outpost.cost + " supply each, up to " + E.OUTPOST_MAX + " at a time) on your coast, at least 2 cells from your other bases. It stays put while it works; the Outpost opens at the end of the next day and brings in " + SC.income.forward + " supply a day.", "For an Outpost on an island your garrison holds, ask the DIRMOBFOR to fly the team there.", "Read income and ask for your buildings: the Civil Engineer Squadron (SAMs) and support buildings. A building is ready the next day.", "Pick where each goes: your Main Base is the hardest to destroy; an Outpost puts new units closer to the fight, but falls after " + E.BASE_HP.forward + " damage and takes its buildings with it.", "Approve or deny the buildings each directorate asks for in Force Development.", "Keep an eye on your bases. To repair one, move the engineer team onto it and pick Repair (2 supply): by the end of the next day the runway is open and it has up to " + E.FIX_HP + " hit points back. The team can't build an Outpost while it does that.", "Move SAMs to cover bases, held islands and the routes enemy aircraft fly."],
    watch: ["You approve every building; the A5/A9 approves research and the JFACC everything else. Once approved it is locked in; a denied item comes off the list.", "Only the seat whose Force Development row holds an item can ask for it: units (supply), buildings (supply) and research (research points: " + SC.researchFrom.main + " a day from the Main Base).", "Your SAMs also take one shot at each enemy aircraft their radar sees fly through their reach, while they have missiles.", "SAMs on high ground reach 1 cell farther.", "If the engineer team is destroyed while it builds, the Outpost and its supply are gone. The same goes for a repair, and nothing gets repaired until you buy another team."],
    talk: "The A3 every day (whose missiles come first). Each directorate asks for its own buildings and you approve them, so agree the build order with the JFACC.",
    tips: ["Agree the build order with the JFACC before day 1.", "Income first: an Outpost pays back its cost in 3 days, and held islands pay every day.", "Don't send your only engineer team too far away. Repair your Main Base first: nothing launches from a cratered one, and enemy strikes will aim for it from day 1. It has " + E.BASE_HP.main + " hit points, and if it is destroyed the match is lost, so keep SAMs near it.", "A cratered main runway grounds every parked aircraft there."]},
  "A5": {job: "Plan and assess. Before day 1 you lead planning: mission analysis, both sides' traits, the Main Base, three COAs with one recommended to the JFACC, the enemy's most likely and most dangerous COAs, and the perk that backs your plan. The JFACC then locks in the COA. During play you set the objective for tomorrow, turn each day into a lesson, and approve the research the staff asks for. After the match you lead the debrief.",
    turn: ["Planning: build three of the five COAs (island hop, sweep then seize, strike their base, turtle defense, feint and land), give each a target, weigh its risk consideration, and recommend one.", "Before the JFACC decides: pick one of the six perks to back your plan. It lasts the whole match.", "Each day, first pick a lesson: the game offers up to three from what happened yesterday. It works at once and lasts the rest of the match.", "Then set tomorrow's objective: take an island, defend one, or destroy a target you can see. The whole staff sees it on the map. Meet it and you pick two lessons, not one.", "Read the Analysis Window (islands held, aircraft flying, losses, kills, supply) and tell the JFACC what is working."],
    watch: ["The perk is the only part of the plan the game enforces. The COA is your plan; your staff still has to fly it.", "Pick an objective the staff can reach tomorrow. Defending an island only counts if an enemy you can see comes within " + E.GOAL_NEAR + " cells of it."],
    talk: "JFACC above all; A2/A6 for the enemy picture; every seat to check that a COA works for them.",
    tips: ["Make the COAs really different, or the decision means nothing.", "Match the perk to the COA: Hold on landing suits an island hop, Scramble a turtle defense.", "In the debrief, compare the COA with what really happened."]}
};
function seatUnits(seat, side) {
  return Object.keys(U).filter(function (k) { var d = U[k]; return d.seat === seat && (d.side === side || d.side === "both"); })
    .map(function (k) { return U[k].name; });
}
function seatUpgrades(seat) { return Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k].seat === seat; }).map(function (k) { return E.UPGRADES[k]; }); }
function seatName(id) { var s = E.SEATS.filter(function (q) { return q.id === id; })[0]; return s ? s.name : id; }
function seatLong(id) { var s = E.SEATS.filter(function (q) { return q.id === id; })[0]; return s ? s.long : ""; }
function refsFor(seat) { return Object.keys(REFS).filter(function (k) { return REFS[k].seats.indexOf(seat) >= 0; }); }

function guideHtml(seat, side) {
  var g = GUIDE[seat], units = seatUnits(seat, side), team = (E.SEATS.filter(function (q) { return q.id === seat; })[0] || {}).team || [];
  var TEAM = {mainEffort: "Main effort", approve: "Approving requests: the JFACC units, repairs and satellite photos, the A4/A7 buildings, the A5/A9 research", meLock: "Locking in the main effort", buy: "Support buildings, SAMs and engineer teams (the A4/A7 row)", buyA2: "Your drones, early warning jets, decoys and upgrades", buyA3: "Your fighters, bombers and upgrades", buyMob: "Your tankers, airlift and upgrades", sat: "Satellite photo", mark: "Target designation", link: "The datalink", goal: "Tomorrow's objective", lesson: "Lessons learned", reload: "Reloads for fighters, SAMs and bombers"};
  var h = '<article class="sguide"><header>' + (root.SFUI ? root.SFUI.img(root.SFUI.seatArt(seat), "gimg") : "") + '<div><p class="kick">' + esc(NAME[side]) + " seat guide</p><h3>" + esc(seatName(seat)) + "</h3><p>" + esc(seatLong(seat)) + "</p></div></header>";
  h += '<p class="job">' + esc(g.job) + "</p>";
  h += '<div class="gcols"><section><h4>You order</h4><ul>' + (units.length ? units.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") : "<li>No units of your own</li>") + team.filter(function (t) { return TEAM[t]; }).map(function (t) { return "<li>" + esc(TEAM[t]) + "</li>"; }).join("") + "</ul></section>";
  h += "<section><h4>Each day</h4><ol>" + g.turn.filter(function (t) { return t.indexOf("USA: ") !== 0 || side === "usa"; }).map(function (t) { return "<li>" + esc(t.replace(/^USA: /, "")) + "</li>"; }).join("") + "</ol></section></div>";
  h += '<div class="gcols"><section><h4>Watch for</h4><ul>' + g.watch.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></section>";
  h += "<section><h4>Talk to</h4><p>" + esc(g.talk) + "</p><h4>Tips</h4><ul>" + g.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></section></div>";
  var up = seatUpgrades(seat);
  if (up.length) h += '<section><h4>Your upgrades (you ask, the A5/A9 approves)</h4><ul class="ups">' + up.map(function (q) { return "<li><b>" + esc(q.name) + "</b> <small>" + E.upgCost(side, Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k] === q; })[0]) + " RP</small> " + esc(q.text) + "</li>"; }).join("") + "</ul></section>";
  h += '<p class="gref">Reference: ' + refsFor(seat).map(function (k) { return esc(REFS[k].num) + " " + esc(REFS[k].title); }).join(", ") + ".</p>";
  return h + "</article>";
}
function refHtml(keys) {
  return '<div class="refs">' + keys.map(function (k) {
    var r = REFS[k];
    return '<section class="ref"><h4><span class="rnum">' + esc(r.num) + "</span> " + esc(r.title) + '</h4><p class="rsub">Key ideas, in plain words:</p><ul>' + r.ideas.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
      '</ul><p class="rgame"><b>In Storm Front:</b> ' + esc(r.game) + '</p><p class="rlink"><a href="' + r.site + '" target="_blank" rel="noopener">Read the current edition at ' + (r.site === AF ? "doctrine.af.mil" : "jcs.mil") + "</a></p></section>";
  }).join("") + '<p class="note">These are short summaries to point you at the right publication, not quotations. Joint publications are on the Joint Chiefs of Staff doctrine site; Air Force doctrine publications and notes are on the LeMay Center site.</p></div>';
}

/* ---------- the dialog (the Reference tab on every seat's screen) ---------- */
function button(seats, side, label) {
  return '<button type="button" class="btn sm" data-guide="' + esc(seats.join(",")) + '" data-gside="' + esc(side) + '">' + esc(label || "Seat guide and reference") + "</button>";
}
var dlg = null, cur = {seats: [], side: "usa", tab: null};
function drawDlg() {
  var tabs = cur.seats.map(function (s) { return [s, seatName(s)]; }).concat([["ref", "Reference"], ["ground", "Map and ground"]]);
  if (!cur.tab) cur.tab = tabs[0][0];
  var body = cur.tab === "ref" ? refHtml(cur.seats.reduce(function (a, s) { refsFor(s).forEach(function (k) { if (a.indexOf(k) < 0) a.push(k); }); return a; }, [])) :
    cur.tab === "ground" ? groundHtml() : guideHtml(cur.tab, cur.side);
  dlg.innerHTML = '<div class="gdhead"><div class="seg sm" role="tablist">' + tabs.map(function (t) { return '<button type="button" data-gtab="' + esc(t[0]) + '" aria-pressed="' + (cur.tab === t[0]) + '">' + esc(t[1]) + "</button>"; }).join("") +
    '</div><button type="button" class="btn sm go" data-gclose>Close</button></div><div class="gdbody">' + (root.SFUI && root.SFUI.vpx ? root.SFUI.vpx(body, cur.side) : body) + "</div>";
}
function open(seats, side) {
  if (!dlg) {
    dlg = document.createElement("dialog"); dlg.className = "sfguide"; dlg.setAttribute("aria-label", "Seat guide and reference"); document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      var t = e.target.closest("[data-gtab]"); if (t) { cur.tab = t.dataset.gtab; drawDlg(); dlg.querySelector(".gdbody").scrollTop = 0; return; }
      if (e.target.closest("[data-gclose]") || e.target === dlg) dlg.close();
    });
  }
  cur = {seats: seats.length ? seats : E.SEATS.map(function (q) { return q.id; }), side: side || "usa", tab: null};
  drawDlg(); if (dlg.showModal) dlg.showModal(); else dlg.setAttribute("open", "");
}
if (typeof document !== "undefined") document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-guide]"); if (!b) return;
  open(b.dataset.guide ? b.dataset.guide.split(",") : [], b.dataset.gside);
});

/* ---------- the map and ground table (packet and dialog) ---------- */
function groundHtml() {
  var order = ["sea", "coast", "hills", "city", "beach", "jungle", "base"];
  return '<table class="gtable"><thead><tr><th>Ground</th><th>Rule</th></tr></thead><tbody>' + order.map(function (k) {
    return '<tr><td><i class="lg t-' + k + '"></i> ' + esc(E.TILES[k].name) + "</td><td>" + esc(E.TILES[k].text) + "</td></tr>"; }).join("") + "</tbody></table>" +
    '<ul class="isles">' + SC.islands.map(function (i) { return "<li><b>" + esc(i.name) + "</b>: " + esc(i.note) + "</li>"; }).join("") + "</ul>";
}
/* A labelled map for print: the drawn terrain plus bases, islands and the side's own starting units. */
function mapSvg(side) {
  var svg = root.SFUI ? root.SFUI.terrainSvg().replace('class="terrain"', 'class="terrain pmap"') : "";
  var MW = E.mapW(), MH = E.mapH(), mid = E.hexMid;
  var o = '<svg class="pmap-ov" viewBox="0 0 ' + MW + " " + MH + '" aria-hidden="true">';
  SC.bases.filter(function (b) { return b.side === side; }).forEach(function (b) {
    var m = mid(b.x, b.y);
    o += '<rect x="' + (m[0] - .4) + '" y="' + (m[1] - .4) + '" width=".8" height=".8" rx=".12" class="bs ' + b.side + '"/><text x="' + m[0] + '" y="' + (m[1] + .12) + '" class="bt">' + "M" + "</text>";
  });
  SC.islands.forEach(function (i) { var c = i.cells[0], m = mid(c[0], c[1]); o += '<text x="' + m[0] + '" y="' + (m[1] - .65) + '" class="it">' + esc(i.name) + "</text>"; });
  ((SC.tiles || {}).city || []).forEach(function (c) { if (!E.islandAt(c[0], c[1])) o += '<text x="' + mid(c[0], c[1])[0] + '" y="' + (mid(c[0], c[1])[1] + .8) + '" class="ct">' + esc(c[2]) + "</text>"; });
  return '<div class="pmapbox">' + svg + o + "</svg></div>";
}

/* ---------- the scenario packet ---------- */
/* written from the match's map, so a random map's packet names its own islands, cities and sea */
function context() {
  var cities = ((SC.tiles || {}).city || []).filter(function (c) { return !E.islandAt(c[0], c[1]); }).map(function (c) { return c[2]; });
  var port = SC.islands.filter(function (i) { return i.bonus === "port"; })[0], sea = SC.seaName || "Halvara Sea";
  var names = root.SFMap ? root.SFMap.islandList(SC) : SC.islands.map(function (i) { return i.name; }).join(", ");
  var count = ["No", "One", "Two", "Three", "Four", "Five"][SC.islands.length] || String(SC.islands.length);
  return [
    "This is a fictional training scenario. The places, the dispute and the events are made up; the aircraft are named after real ones and simplified for play.",
    count + " small islands in the " + sea + ", " + names + ", sit between two powers' coasts. Both claim them. Talks have stalled, and both sides are building up air forces along their coasts.",
    "Civilian life goes on: fishing fleets and cargo ships still cross the " + sea + (cities.length ? ", and the coastal cities of " + (cities.length > 1 ? cities.slice(0, -1).join(", ") + " and " + cities[cities.length - 1] : cities[0]) : "") + (port ? " and the town on " + port.name : "") + " are full of people.",
    "Your national leaders want the islands held by the end of the crisis. Bases on both sides can be struck from the first day. Expect the unexpected: weather, equipment failures, civilian traffic and new orders from higher headquarters will arrive during the match."
  ];
}
function forceList(side) {
  var by = {};
  SC.start[side].forEach(function (r) { var k = r[1] || "space"; (by[k] = by[k] || {}); by[k][r[0]] = (by[k][r[0]] || 0) + 1; });
  return Object.keys(by).map(function (k) {
    var b = SC.bases.filter(function (q) { return q.id === k; })[0];
    return "<tr><td>" + esc(b ? b.name : "In orbit") + "</td><td>" + Object.keys(by[k]).map(function (t) { return (by[k][t] > 1 ? by[k][t] + " x " : "") + esc(U[t].name); }).join(", ") + "</td></tr>";
  }).join("");
}
/* Each side's traits and unique pieces come from the game's own list (SF_DATA.TRAITS in data.js, the one the Traits
   tabs show), so the packet never falls behind the game (Captain Russell, 21 Dec 2026). */
function traitsOf(side) { return ((root.SF_DATA && root.SF_DATA.TRAITS) || {})[side] || []; }
function traitItems(side) {
  return traitsOf(side).map(function (t) { return "<li><b>" + esc(t.name) + "</b> <small>(" + esc(t.kind.toLowerCase()) + ")</small>: " + esc(t.text) + "</li>"; }).join("");
}
var TRAITS = {usa: traitsOf("usa").map(function (t) { return t.name + ": " + t.text; }), china: traitsOf("china").map(function (t) { return t.name + ": " + t.text; })};
function nearest(side, id) {
  var best = null;
  SC.bases.filter(function (b) { return b.side === side; }).forEach(function (b) {
    var isl = SC.islands.filter(function (q) { return q.id === id; })[0];
    var d = Math.min.apply(null, isl.cells.map(function (c) { return E.dist(b.x, b.y, c[0], c[1]); }));
    if (!best || d < best.d) best = {b: b, d: d};
  });
  return best;
}
/* which coast each side holds, from where its Main Base sits (random maps put them anywhere) */
function coastLine() {
  var at = function (s) { var b = SC.bases.filter(function (q) { return q.side === s && q.kind === "main"; })[0]; return E.hexMid(b.x, b.y); };
  var u = at("usa"), c = at("china"), dir = function (a, b) { var dx = a[0] - b[0], dy = a[1] - b[1], v = Math.abs(dy) * 2.2 >= Math.abs(dx) ? (dy < 0 ? "north" : "south") : "", h = Math.abs(dx) * 2.2 >= Math.abs(dy) ? (dx < 0 ? "west" : "east") : ""; return v && h ? v + h : v || h; };
  return "China holds the " + dir(c, u) + " coast and the USA the " + dir(u, c) + " coast.";
}
function packetHtml(side) {
  var them = E.OTHER[side], h = "";
  h += '<section class="ppage cover"><p class="kick">Storm Front · Scenario packet</p><h2>' + esc(SC.random ? "Random map: " + SC.layoutName + ", " + SC.islands.length + " islands" : SC.name) + "</h2><p class=\"for " + side + '">' + NAME[side] + " staff</p>" +
    '<p>Read this before the match. It is printed from the same scenario file the game uses, so the map, bases and forces match what you will see on your screen.</p>' +
    '<ol class="toc"><li>Situation: the operational environment and strategic context</li><li>Intelligence report</li><li>Your force laydown</li><li>Objectives and how the game is scored</li><li>Seat guides, one page per seat</li><li>Reference: doctrine excerpts</li></ol>' + mapSvg(side) + "</section>";
  h += '<section class="ppage"><h3>1. Situation</h3><h4>Strategic context</h4>' + context().map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
    "<h4>Operational environment</h4><p>The map is " + SC.w + " by " + SC.h + " hex cells. " + coastLine() + " Each side starts with one Main Base, marked M at its default spot; your staff picks where yours stands during planning, then builds up to " + E.OUTPOST_MAX + " Outposts during the match. Enemy bases stay hidden until you find them.</p>" + '<h4>How far the islands are</h4><table class="gtable"><thead><tr><th>Island</th><th>From your Main Base (default spot)</th></tr></thead><tbody>' + SC.islands.map(function (i) {
      var a = nearest(side, i.id);
      return "<tr><td>" + esc(i.name) + "</td><td>" + a.d + " cells</td></tr>"; }).join("") + "</tbody></table>" + groundHtml() + "</section>";
  h += '<section class="ppage"><h3>2. Intelligence report</h3><p class="note">Prepared for the ' + NAME[side] + " staff. Assessed from before the crisis: expect it to be out of date once the match starts.</p>" +
    "<h4>Enemy forces (" + NAME[them] + ")</h4><table class=\"gtable\"><tbody>" + forceList(them) + "</tbody></table>" +
    "<h4>Enemy strengths</h4><ul>" + traitItems(them) + "</ul>" +
    "<h4>Enemy space</h4><p>Their recon satellite is overhead every day, as yours is. Each photo shows the cell they pick and the ring around it as it is at that moment.</p>" +
    "<h4>Questions for your A2/A6</h4><ul><li>Which island will they go for first, and how fast can they get a garrison there?</li><li>Where will their SAMs and early warning jet be, and which routes do their SAMs cover?</li><li>What is their most dangerous course of action against our nearest island?</li></ul></section>";
  h += '<section class="ppage"><h3>3. Your force laydown (' + NAME[side] + ")</h3><table class=\"gtable\"><tbody>" + forceList(side) + "</tbody></table>" +
    "<h4>What makes your side different</h4><ul>" + traitItems(side) + "</ul>" +
    "<p>Your force starts small, with one Main Base and no buildings; Force Development unlocks the rest. Each seat asks for its own: the A3 Squadron Operations (fighters), the A2/A6 an ISR Operations Center (drones, early warning, decoys), the DIRMOBFOR an Air Mobility Hangar (tankers, airlift) and the A4/A7 a Civil Engineer Squadron (SAMs, engineer teams, support buildings), then a Weapons Storage Area after Squadron Operations (bombers). The A4/A7 approves each building, ready the next day; each seat then asks for its own units (the JFACC approves), which arrive at that building's base. You start with " + SC.startSupply[side] + " supply. Income each day: " + SC.income.main + " from the Main Base, " + SC.income.forward + " from each Outpost with an open runway, and " + SC.income.island + " for each island held, plus that island's own bonus (dealt at random each game, listed with the islands).</p>" +
    "<h4>Outposts</h4><p>An Outpost is a small base your engineer team builds for " + E.BUILDINGS.outpost.cost + " supply, up to " + E.OUTPOST_MAX + " at a time. The A4/A7 drives the team to a site on your own land, or the DIRMOBFOR flies it to an island you hold. It stays put while it works, and the Outpost opens at the end of the next day. It brings in " + SC.income.forward + " supply a day, and gives your aircraft a place to refuel and park and your buildings a place to stand. It has " + E.BASE_HP.forward + " hit points (a Main Base has " + E.BASE_HP.main + "); if it falls, everything built on it is gone.</p>" +
    "<h4>Research</h4><p>You start with " + SC.startResearch[side] + " research points and earn " + SC.researchFrom.main + " a day from the Main Base. The directorates spend them on upgrades (2 or 4 each, approved by the A5/A9).</p></section>";
  h += '<section class="ppage"><h3>4. Objectives and scoring</h3><p>There are two ways to win: the most points after ' + SC.turns + " days, or destroying the enemy Main Base, which ends the match at once. Nothing anyone writes or says changes the score.</p><ul>" +
    "<li>+" + E.SCORE.island + " points each day for each island you hold (" + E.SCORE.capital + " for the regional capital): your garrison on it, none of theirs, and no enemy fighters next to it unless yours are there too. A garrison counts from the day after it lands.</li><li>+" + E.SCORE.end + " points for each island you hold at the end.</li><li>Points for kills: a quarter of the unit's cost, rounded up.</li><li>+" + E.SCORE.outpost + " points for each enemy Outpost destroyed or overrun.</li><li>+" + E.SCORE.show + " point each time the A5/A9 locks in the Show of force main effort.</li>" +
    "<li>-5 points for a strike or missile in a marked civilian shipping lane; -2 points for one aimed into a city.</li></ul>" +
    "<h4>Rules of engagement</h4><p>Both sides may strike any enemy base from day 1. The White Cell runs the clock and answers rules questions; it never changes an outcome.</p>" +
    "<h4>Before the match</h4><ol><li>Know your seat: read your page in section 5.</li><li>Try your seat in practice mode (Storm HQ, Storm Front, Practice a seat).</li><li>Planning comes first, in seven steps, led by the A5/A9: Mission analysis, Traits, Main Base, Build COAs, Enemy COAs, the Perk, then the Decision, where the JFACC locks in one COA. The map opens on day 1.</li></ol>" +
    "<h4>Mission objective</h4><p>" + esc(root.SFPlan && root.SFPlan.MISSION ? root.SFPlan.MISSION[side] : "") + "</p><h4>The five COAs</h4><p>Your A5/A9 builds three of these in planning, each with its own target, and the JFACC locks in one. The enemy picks from the same five.</p><table class=\"gtable\"><tbody>" + Object.keys(E.COAS).map(function (k) { var c = E.COAS[k]; return "<tr><td><b>" + esc(c.name) + "</b></td><td>" + esc(c.text) + "<br><b>Risk Consideration:</b> " + esc(c.risk) + "</td></tr>"; }).join("") + "</tbody></table><h4>The six perks</h4><p>Once the COA is locked in, your A5/A9 picks one perk to back it. It lasts the whole match.</p><table class=\"gtable\"><tbody>" + E.PERKS.map(function (q) { return "<tr><td><b>" + esc(q.name) + "</b></td><td>" + esc(q.effect) + "</td></tr>"; }).join("") + "</tbody></table></section>";
  h += E.SEATS.map(function (s) { return '<section class="ppage">' + guideHtml(s.id, side) + "</section>"; }).join("");
  h += '<section class="ppage"><h3>6. Reference: doctrine excerpts</h3>' + refHtml(Object.keys(REFS)) + "</section>";
  return h;
}

root.SFGuide = {REFS: REFS, GUIDE: GUIDE, guideHtml: guideHtml, refHtml: refHtml, refsFor: refsFor, button: button, open: open, packetHtml: packetHtml, mapSvg: mapSvg, groundHtml: groundHtml, TRAITS: TRAITS};
})(typeof window !== "undefined" ? window : globalThis);
