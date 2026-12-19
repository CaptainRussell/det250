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
  "afdp1": {num: "AFDP 1", title: "The Air Force", site: AF, seats: ["JFACC", "A3", "A6"],
    ideas: ["Mission command: the commander gives clear intent and the trust to act on it, so Airmen can keep going when plans change or communications fail.",
      "Centralized command, distributed control and decentralized execution: one airman commander sets priorities, and the people closest to the action decide how.",
      "Air and space power is flexible: the same aircraft can be shifted between missions as the commander's priorities change."],
    game: "The main effort and the JFACC's intent. The US Mission command trait lets uncommitted orders still go through, and a comms inject can cut the main effort for a day: the staff that shares intent before day 1 copes best."},
  "jp5-0": {num: "JP 5-0", title: "Joint Planning", site: JOINT, seats: ["JFACC", "A5", "A2", "A3", "DIRMOBFOR", "A4/A7", "A6"],
    ideas: ["The joint planning process runs from planning initiation and mission analysis through COA development, COA analysis and wargaming, COA comparison and approval, to the plan or order.",
      "A good course of action is adequate, feasible, acceptable, distinguishable from the others and complete.",
      "Decision points tie a planned decision to something the staff can see happen, so the commander decides on time."],
    game: "Planning time: the staff briefs three COAs to the JFACC, who locks one in after the team talks it over. Each COA adds one extra airframe or system at the Main Base on day 1, and it can't be changed once locked in."},
  "jp3-30": {num: "JP 3-30", title: "Joint Air Operations", site: JOINT, seats: ["JFACC", "A3", "DIRMOBFOR"],
    ideas: ["The JFACC plans, coordinates, allocates and tasks joint air operations for the joint force commander, through an air operations center.",
      "Air tasking runs on a cycle: objectives and guidance, target development, weaponeering and allocation, the air tasking order, execution, and assessment.",
      "Assessment feeds the next cycle: what worked last cycle shapes the next set of tasks."],
    game: "Every day is one tasking cycle: guidance (main effort), orders, the JFACC commits, the day resolves, and the log is your assessment."},
  "afdp2-0": {num: "AFDP 2-0", title: "Intelligence", site: AF, seats: ["A2", "JFACC"],
    ideas: ["Intelligence supports the commander's decisions; collection is planned against the commander's questions, not just what sensors happen to see.",
      "Analysts estimate the adversary's most likely and most dangerous courses of action so the commander can plan for both.",
      "Information has a shelf life: an old sighting is a clue, not a fact."],
    game: "Your sensors set the fog of war. Last seen markers carry the day they were seen; decoys look real until something gets next to them."},
  "afdp3-01": {num: "AFDP 3-01", title: "Counterair Operations", site: AF, seats: ["A3", "A4/A7", "JFACC"],
    ideas: ["Counterair aims for the degree of control of the air the joint force needs, for the time and place it needs it, rather than control everywhere at once.",
      "Offensive counterair goes after enemy air and missile threats at their source; defensive counterair protects friendly forces.",
      "Passive defense (dispersal, hardening, camouflage, deception and quick repair) keeps forces alive when active defenses miss."],
    game: "Fighters, SAMs, dispersed bases, shelters, decoys and runway repair. Islands can't be held while an enemy fighter is next to them."},
  "afdp4-0": {num: "AFDP 4-0", title: "Combat Support", site: AF, seats: ["A4/A7", "DIRMOBFOR"],
    ideas: ["Combat support readies, sustains and protects the force: no sortie flies without fuel, munitions, maintenance and a runway.",
      "Installations are weapon systems: their defense and recovery decide how long a force can keep fighting.",
      "Sustainment is planned ahead: shortfalls show up days after the decision that caused them."],
    game: "The A4/A7 builds the buildings that unlock every unit and upgrade (the tech tree), plus base posture and runway repair; each directorate then buys its own units and upgrades. Income comes from bases, islands and depots."},
  "afdn1-21": {num: "AFDN 1-21", title: "Agile Combat Employment", site: AF, seats: ["DIRMOBFOR", "A4/A7", "JFACC"],
    ideas: ["Agile combat employment moves forces between a network of main and smaller locations to keep the adversary guessing and still generate air power.",
      "Dispersal complicates enemy targeting, at the cost of more logistics to sustain the spread-out force.",
      "Airmen trained in more than one skill let small teams open and run a location."],
    game: "US ACE strips on the coast or a held island, forward refueling points, dispersed posture, and China's underground hangar as the opposite answer."},
  "afdp3-36": {num: "AFDP 3-36", title: "Air Mobility Operations", site: AF, seats: ["DIRMOBFOR"],
    ideas: ["Air mobility is airlift, air refueling and aeromedical evacuation; it extends the reach of every other mission.",
      "The Director of Mobility Forces coordinates mobility forces for the air component commander.",
      "Tankers are a high-value, limited resource: where they orbit decides how far the force can fight."],
    game: "Tankers keep aircraft past their fuel range alive (within 2 cells, a few receivers each); airlift lands garrisons and ACE strips."},
  "afdp3-12": {num: "AFDP 3-12", title: "Cyberspace Operations", site: AF, seats: ["A6"],
    ideas: ["Cyberspace operations include offensive operations against an adversary, defensive operations to protect friendly networks, and running and securing the network itself.",
      "Effects in cyberspace can be timed to support air operations in a chosen place.",
      "Defending your own networks is as much a mission as attacking theirs."],
    game: "Each day the cyber team runs one task: a Cyber Attack on one cell (every aircraft that ends the day flying there, yours too, loses its instruments and crashes) or Cyber Protection on one of your aircraft (enemy attacks can't destroy it that day)."},
  "afdp3-14": {num: "AFDP 3-14", title: "Counterspace Operations", site: AF, seats: ["A6", "A2"],
    ideas: ["Space superiority lets friendly forces use space for intelligence, navigation, timing and communications while denying it to the adversary.",
      "Counterspace has offensive and defensive sides: protecting friendly space capabilities and denying the adversary's.",
      "Satellites pass on a schedule the adversary can learn, so timing matters."],
    game: "Your recon satellite is overhead every day and photographs the cell A6 clicks and the ring around it, 7 cells (two rings, 19 cells, with the constellation upgrade): the moment A6 clicks, your side sees where the enemy is right now, not where they will move. The enemy's works the same way. GPS jamming and satellite outages are injects."}
};

/* ---------- seat guides ---------- */
var GUIDE = {
  "JFACC": {job: "Command the air campaign. You approve every use of supply and commit your side's orders each day; the A5/A9 sets the main effort.",
    turn: ["Planning: hear the A5/A9's COAs and schemes of maneuver, then lock in one on the Decision step, with a backup scheme and the trigger that would make you switch.", "Read the day log with the staff: what changed, what did we lose, what did A2 see?", "Check the main effort the A5/A9 set for today, and talk it over if you disagree.", "Set the build order: which building the A4/A7 puts up first decides what your staff can buy from the next day (fighters, bombers, tankers, more drones, a working cyber team).", "Approve the staff's spending: every buy, garrison, ACE strip, runway repair and decoy (supply) and every upgrade (research points) needs your approval.", "Check every seat is Done, look over the plan on the map, then commit or send it back with a note."],
    watch: ["Your COA: play to it, since its edge holds all match.", "The score: island points every day, and +5 per island at the end.", "Cities and shipping lanes: firing into them costs points."],
    talk: "Everyone, but mostly A2 (what's out there) and A3 (what we can hit).",
    tips: ["Plan the branch before day 1, so switching is a decision you already made.", "Decide the build order before day 1: rush fighters, build toward bombers, or put the economy first.", "Give intent before day 1, so the staff keeps working when comms go down.", "A plan with no main effort spreads the force thin."]},
  "A2": {job: "Find the enemy and tell the JFACC what they are likely to do. You fly the drones and, once an ISR Operations Center stands, buy more drones and the early warning jet. You also place decoys to fool their A2.",
    turn: ["Move the drones and early warning jet to cover the islands and where the fight will be.", "Report what you saw to the staff, with the day it was seen.", "Watch for enemy buildings: Squadron Operations means fighters are coming, a Weapons Storage Area means bombers.", "Tell the JFACC what you think the enemy will most likely do, and the most dangerous thing it could do, and update it when the picture changes.", "Place decoys on your own land to draw fire and confuse their A2."],
    watch: ["Last seen markers age: a T2 marker on day 5 is old news.", "Decoys look real until a unit is next to them or you buy Pattern analysis.", "Jungle hides ground units; shallows hide low aircraft 1 cell closer."],
    talk: "JFACC and A3 every day; A6 for satellite photos.",
    tips: ["Park the early warning jet behind your fighters, not in front of them.", "High ground gives a ground sensor 1 more cell of sight.", "Three decoys in a row look like a real buildup."]},
  "A3": {job: "Run combat operations: fighters, bombers, cruise missile salvos, and the side's unique strike unit. You start with 2 fighters; you buy more once Squadron Operations stands, and bombers once a Weapons Storage Area does.",
    turn: ["Set each multirole fighter's loadout: air-to-air or strike.", "Move fighters to sweep or cover the islands. A CCA that ends the day in a fighter's cell flies as its wingman.", "Pick strike and salvo targets; check the odds the game shows before you commit.", "Keep every aircraft within its fuel range of a base, or near a tanker."],
    watch: ["Enemy SAM rings: an active SAM shows itself, a silent one may be waiting.", "Home bases are off limits until an ROE inject allows strikes there.", "Cities: a strike or missile into one costs 2 points, hit or miss."],
    talk: "A2 for targets, DIRMOBFOR for tankers, A5/A9 for the main effort.",
    tips: ["Enemy buildings at their forward fields are targets: knocking one out locks what it builds.", "An enemy fighter next to an island stops the enemy holding it.", "Missiles fired over enemy SAMs can be shot down before they arrive."]},
  "DIRMOBFOR": {job: "Move and sustain the force: tankers, airlift, island garrisons and, for the USA, ACE strips. You start with one airlifter; an Air Mobility Hangar unlocks tankers, more airlift and ACE strips.",
    turn: ["Place tankers within 2 cells of the aircraft that will end past their fuel range.", "Fly airlift to an island beach and land a garrison (2 supply).", "USA: set up ACE strips on your coast or a held island to extend fuel range."],
    watch: ["Airlift can't land in jungle or on high ground.", "Two garrisons on one island means nobody holds it.", "A tanker caught by enemy fighters strands every aircraft counting on it."],
    talk: "A3 every day (who needs fuel), A4/A7 for supply, JFACC for which island first.",
    tips: ["Your one airlifter can take an island on day 1 while everyone else builds.", "Land the garrison the day your fighters can cover the island.", "Strategic airlift lets one aircraft carry a garrison and an ACE strip together."]},
  "A4/A7": {job: "Keep the force fighting: you are the builder. Every building, the SAMs, base posture and runway repair are yours.",
    turn: ["Read income and build: each seat's production building (Squadron Operations, ISR Operations Center, Air Mobility Hangar, Cyber Operations Center, Civil Engineer Squadron, then the Weapons Storage Area), depots and support buildings. A building is ready the next day.", "Pick where each goes: Main Base is safe from strikes until an ROE inject; a forward field puts new units closer to the fight but can be struck.", "Act on the other seats' requests for buildings: add them or dismiss them.", "Set each base ready or dispersed, and repair cratered runways.", "Move SAMs to cover bases and held islands; set them active or silent."],
    watch: ["Every use of supply needs the JFACC's approval. Once approved it is locked in; a denied item comes off your list.", "Each directorate buys its own units (supply) and upgrades (research points, 2 a day for the side) once its building stands; you buy buildings, SAMs (with a Civil Engineer Squadron) and resupply.", "SAMs on high ground reach 1 cell farther."],
    talk: "Every seat sends you requests; the JFACC approves every use of supply.",
    tips: ["Agree the build order with the JFACC before day 1.", "Income first: depots and held islands pay every day after.", "A cratered main runway grounds every parked aircraft there."]},
  "A6": {job: "Fight in cyberspace and space: the cyber team and the recon satellite. The cyber team does nothing until a Cyber Operations Center stands.",
    turn: ["Give the cyber team its task: a Cyber Attack on the cell where you think enemy jets will end the day, or Cyber Protection on the aircraft you can least afford to lose.", "Each day, aim the satellite where A2 needs it: one photo of the cell you click and the ring around it, taken the moment you click, showing the enemy where they are right now."],
    watch: ["A satellite photo still sees ground units in jungle, but it can't tell a decoy from the real thing. Only a unit next to a decoy can.", "A Cyber Attack hits every aircraft that ends the day flying in that cell, yours too, but not ones parked on a base. Keep your own jets out of it or protect them."],
    talk: "A2 for where enemy jets gather, A3 for which aircraft to protect, A5/A9 for the main effort.",
    tips: ["Attack the cell where their fighters cover an island: they tend to end the day there.", "Protect the bomber or airlift on its riskiest day, like the day of a landing."]},
  "A5": {job: "Plan and assess. Before day 1 you lead COA development: pick up to three of your six courses of action, give each a scheme of maneuver, and recommend one to the JFACC. During play you are the A5/A9: track the measures of effectiveness and set each day's main effort. After the match you lead the debrief.",
    turn: ["Planning: pick two or three of the six COAs (each one puts an extra unit and a building at your Main Base on day 1).", "Give each COA a scheme of maneuver (island hop, sweep then seize, strike their base, turtle defense, feint and land) and an option, write its risk, and recommend one on the comparison matrix.", "Each day: read the measures of effectiveness (islands held, aircraft flying, losses, kills, supply) and set the main effort on the Main effort tab: air superiority (fighters shoot enemy jets flying past them), strike (hits also wreck a building and crater the runway), intelligence (sensors see 2 farther), logistics (+4 supply) or force protection (the enemy loses track of you and their next satellite photo shows nothing).", "Watch the branch trigger: when it happens, tell the JFACC whether to switch to the backup."],
    watch: ["The COA's extra unit and building are the only part of the plan the game enforces. The scheme is your plan; your staff still has to fly it.", "The main effort is the strongest single choice of the day. A day without one wastes it."],
    talk: "JFACC above all; A2 for the enemy picture; every seat to check that a COA works for them.",
    tips: ["Make the COAs really different, or the decision means nothing.", "Match the scheme to the COA: an extra C-17 suits an island hop, an extra Patriot a turtle defense.", "In the debrief, compare the scheme of maneuver with what really happened."]}
};
function seatUnits(seat, side) {
  return Object.keys(U).filter(function (k) { var d = U[k]; return d.seat === seat && (d.side === side || d.side === "both") && d.kind !== "decoy"; })
    .map(function (k) { return U[k].name; });
}
function seatUpgrades(seat) { return Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k].seat === seat; }).map(function (k) { return E.UPGRADES[k]; }); }
function seatName(id) { var s = E.SEATS.filter(function (q) { return q.id === id; })[0]; return s ? s.name : id; }
function seatLong(id) { var s = E.SEATS.filter(function (q) { return q.id === id; })[0]; return s ? s.long : ""; }
function refsFor(seat) { return Object.keys(REFS).filter(function (k) { return REFS[k].seats.indexOf(seat) >= 0; }); }

function guideHtml(seat, side) {
  var g = GUIDE[seat], units = seatUnits(seat, side), team = (E.SEATS.filter(function (q) { return q.id === seat; })[0] || {}).team || [];
  var TEAM = {mainEffort: "Main effort", approve: "Approving every use of supply and research points", posture: "Base posture", repair: "Runway repair", buy: "Buildings, SAMs and resupply (the A4/A7 buy list)", buyA2: "Your drones, early warning jets and upgrades", buyA3: "Your fighters, bombers, upgrades and the surge sortie", buyMob: "Your tankers, airlift and upgrades", buyA6: "Your directorate's upgrades", cyber: "Cyber team task", sat: "Satellite photo", decoys: "Decoys", branch: "Taking the planned branch"};
  var h = '<article class="sguide"><header>' + (root.SFUI ? root.SFUI.img(root.SFUI.seatArt(seat), "gimg") : "") + '<div><p class="kick">' + esc(NAME[side]) + " seat guide</p><h3>" + esc(seatName(seat)) + "</h3><p>" + esc(seatLong(seat)) + "</p></div></header>";
  h += '<p class="job">' + esc(g.job) + "</p>";
  h += '<div class="gcols"><section><h4>You order</h4><ul>' + (units.length ? units.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") : "<li>No units of your own</li>") + team.map(function (t) { return "<li>" + esc(TEAM[t] || t) + "</li>"; }).join("") + "</ul></section>";
  h += "<section><h4>Each day</h4><ol>" + g.turn.filter(function (t) { return t.indexOf("USA: ") !== 0 || side === "usa"; }).map(function (t) { return "<li>" + esc(t.replace(/^USA: /, "")) + "</li>"; }).join("") + "</ol></section></div>";
  h += '<div class="gcols"><section><h4>Watch for</h4><ul>' + g.watch.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></section>";
  h += "<section><h4>Talk to</h4><p>" + esc(g.talk) + "</p><h4>Tips</h4><ul>" + g.tips.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul></section></div>";
  var up = seatUpgrades(seat);
  if (up.length) h += '<section><h4>Your upgrades (you buy them)</h4><ul class="ups">' + up.map(function (q) { return "<li><b>" + esc(q.name) + "</b> <small>" + E.upgCost(side, Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k] === q; })[0]) + " RP</small> " + esc(q.text) + "</li>"; }).join("") + "</ul></section>";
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
    '</div><button type="button" class="btn sm go" data-gclose>Close</button></div><div class="gdbody">' + body + "</div>";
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
  var order = ["sea", "shallow", "coast", "hills", "city", "beach", "jungle", "base"];
  return '<table class="gtable"><thead><tr><th>Ground</th><th>Rule</th></tr></thead><tbody>' + order.map(function (k) {
    return '<tr><td><i class="lg t-' + k + '"></i> ' + esc(E.TILES[k].name) + "</td><td>" + esc(E.TILES[k].text) + "</td></tr>"; }).join("") + "</tbody></table>" +
    '<ul class="isles">' + SC.islands.map(function (i) { return "<li><b>" + esc(i.name) + "</b>: " + esc(i.note) + "</li>"; }).join("") + "</ul>";
}
/* A labelled map for print: the drawn terrain plus bases, islands and the side's own starting units. */
function mapSvg(side) {
  var svg = root.SFUI ? root.SFUI.terrainSvg().replace('class="terrain"', 'class="terrain pmap"') : "";
  var MW = E.mapW(), MH = E.mapH(), mid = E.hexMid;
  var o = '<svg class="pmap-ov" viewBox="0 0 ' + MW + " " + MH + '" aria-hidden="true">';
  var sl = "";
  for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
    var pts = E.hexPts(xx, yy), nb = E.hexNeighbors(xx, yy), me = E.sectorOf(xx, yy);
    nb.forEach(function (q, i) {
      if (q[0] < 0 || q[1] < 0 || q[0] >= SC.w || q[1] >= SC.h || E.sectorOf(q[0], q[1]) === me || i > 2) return;
      var a = pts[i], b = pts[(i + 1) % 6]; sl += "M" + a[0].toFixed(3) + " " + a[1].toFixed(3) + "L" + b[0].toFixed(3) + " " + b[1].toFixed(3);
    });
  }
  o += '<path d="' + sl + '" class="sl"/>';
  E.sectors().forEach(function (s) { var c = "ABCD".indexOf(s[0]) * 4, r = (+s[1] - 1) * 4; o += '<text x="' + (E.hexLeft(c, r) + .15) + '" y="' + (E.hexTop(c, r) + .55) + '" class="st">' + s + "</text>"; });
  SC.bases.forEach(function (b) {
    var m = mid(b.x, b.y);
    o += '<rect x="' + (m[0] - .4) + '" y="' + (m[1] - .4) + '" width=".8" height=".8" rx=".12" class="bs ' + b.side + '"/><text x="' + m[0] + '" y="' + (m[1] + .12) + '" class="bt">' + (b.kind === "main" ? "M" : b.name.indexOf("North") >= 0 ? "N" : "S") + "</text>";
  });
  SC.islands.forEach(function (i) { var c = i.cells[0], m = mid(c[0], c[1]); o += '<text x="' + m[0] + '" y="' + (m[1] - .65) + '" class="it">' + esc(i.name) + "</text>"; });
  ((SC.tiles || {}).city || []).forEach(function (c) { if (!E.islandAt(c[0], c[1])) o += '<text x="' + mid(c[0], c[1])[0] + '" y="' + (mid(c[0], c[1])[1] + .8) + '" class="ct">' + esc(c[2]) + "</text>"; });
  return '<div class="pmapbox">' + svg + o + "</svg></div>";
}

/* ---------- the scenario packet ---------- */
var CONTEXT = [
  "This is a fictional training scenario. The places, the dispute and the events are made up; the aircraft are named after real ones and simplified for play.",
  "Three small islands in the Halvara Sea, Banoka Island, Port Selang and Tavu Atoll, sit between two powers' coasts. Both claim them. Talks have stalled, and both sides have moved air forces to bases along their coasts.",
  "Civilian life goes on: fishing fleets and cargo ships still cross the Selang Strait, and the coastal cities of Lianshan and Port Halden and the town on Port Selang are full of people.",
  "Your national leaders want the islands held by the end of the crisis, without striking the other side's homeland unless the rules of engagement change. Expect the unexpected: weather, equipment failures, civilian traffic and new orders from higher headquarters will arrive during the match."
];
function forceList(side) {
  var by = {};
  SC.start[side].forEach(function (r) { var k = r[1] || "space"; (by[k] = by[k] || {}); by[k][r[0]] = (by[k][r[0]] || 0) + 1; });
  return Object.keys(by).map(function (k) {
    var b = SC.bases.filter(function (q) { return q.id === k; })[0];
    return "<tr><td>" + esc(b ? b.name + " (" + E.sectorOf(b.x, b.y) + ")" : "Space and cyberspace") + "</td><td>" + Object.keys(by[k]).map(function (t) { return (by[k][t] > 1 ? by[k][t] + " x " : "") + esc(U[t].name); }).join(", ") + "</td></tr>";
  }).join("");
}
var TRAITS = {
  usa: ["Upgrades work the day you buy them (China's the next day).", "Unique unit: the CCA drone wingman.", "Unique building: ACE strips, set up by airlift on your coast or a held island.", "Trait, mission command: if the JFACC hasn't committed when the clock runs out, your orders still go through."],
  china: ["Units cost 1 less supply.", "Unique unit: the DF-26 missile battery (8 cells, every 2 days).", "Unique building: the underground hangar (aircraft inside can't be struck).", "Trait, integrated air defense: SAMs on your bases reach 1 cell farther."]
};
function nearest(side, id) {
  var best = null;
  SC.bases.filter(function (b) { return b.side === side; }).forEach(function (b) {
    var isl = SC.islands.filter(function (q) { return q.id === id; })[0];
    var d = Math.min.apply(null, isl.cells.map(function (c) { return E.dist(b.x, b.y, c[0], c[1]); }));
    if (!best || d < best.d) best = {b: b, d: d};
  });
  return best;
}
function packetHtml(side) {
  var them = E.OTHER[side], h = "";
  h += '<section class="ppage cover"><p class="kick">Storm Front · Scenario packet</p><h2>' + esc(SC.name) + "</h2><p class=\"for " + side + '">' + NAME[side] + " staff</p>" +
    '<p>Read this before the match. It is printed from the same scenario file the game uses, so the map, bases and forces match what you will see on your screen.</p>' +
    '<ol class="toc"><li>Situation: the operational environment and strategic context</li><li>Intelligence report</li><li>Your force laydown</li><li>Objectives and how the game is scored</li><li>Seat guides, one page per seat</li><li>Reference: doctrine excerpts</li></ol>' + mapSvg(side) + "</section>";
  h += '<section class="ppage"><h3>1. Situation</h3><h4>Strategic context</h4>' + CONTEXT.map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
    "<h4>Operational environment</h4><p>The map is 16 cells by 12, in twelve 4 x 4 sectors (A to D west to east, 1 to 3 north to south). China holds the west coast and the USA the east coast. Each side has a Main Base and two forward fields.</p>" + '<h4>Islands from your bases</h4><table class="gtable"><thead><tr><th>Island</th><th>Your nearest field</th><th>Their nearest field</th></tr></thead><tbody>' + SC.islands.map(function (i) {
      var a = nearest(side, i.id), b = nearest(them, i.id);
      return "<tr><td>" + esc(i.name) + "</td><td>" + esc(a.b.name) + ", " + a.d + " cells</td><td>" + esc(b.b.name) + ", " + b.d + " cells</td></tr>"; }).join("") + "</tbody></table>" + groundHtml() + "</section>";
  h += '<section class="ppage"><h3>2. Intelligence report</h3><p class="note">Prepared for the ' + NAME[side] + " staff. Assessed from before the crisis: expect it to be out of date once the match starts.</p>" +
    "<h4>Enemy forces (" + NAME[them] + ")</h4><table class=\"gtable\"><tbody>" + forceList(them) + "</tbody></table>" +
    "<h4>Enemy strengths</h4><ul>" + TRAITS[them].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
    "<h4>Enemy space</h4><p>Their recon satellite is overhead every day, as yours is. Each photo shows the cell they pick and the ring around it as it is at that moment, and their cyber team can attack the cell where your jets end the day.</p>" +
    "<h4>Questions for your A2</h4><ul><li>Which island will they go for first, and how fast can they get a garrison there?</li><li>Where will their SAMs and early warning jet be?</li><li>What is their most dangerous course of action against our nearest island?</li></ul></section>";
  h += '<section class="ppage"><h3>3. Your force laydown (' + NAME[side] + ")</h3><table class=\"gtable\"><tbody>" + forceList(side) + "</tbody></table>" +
    "<h4>What makes your side different</h4><ul>" + TRAITS[side].map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>" +
    "<p>Your force starts small; the tech tree unlocks the rest. The A4/A7 builds Squadron Operations (fighters), an ISR Operations Center (drones, early warning), an Air Mobility Hangar (tankers, airlift" + (side === "usa" ? ", ACE strips" : "") + "), a Cyber Operations Center (the cyber team's tasks) and a Civil Engineer Squadron (SAMs, support buildings), then a Weapons Storage Area after Squadron Operations (bombers and salvos). Each building is ready the next day; each seat then buys its own units, which arrive at that building's base. You start with " + SC.startSupply[side] + " supply. Income each day: " + SC.income.main + " from the Main Base, " + SC.income.forward + " from each forward field with an open runway, and " + SC.income.island + " for each island held (Port Selang +2 more). Each side also gains " + (SC.research || 0) + " research points a day, which the directorates spend on upgrades (1 or 2 each).</p></section>";
  h += '<section class="ppage"><h3>4. Objectives and scoring</h3><p>The game decides the winner by points after ' + SC.turns + " days. Nothing anyone writes or says changes the score.</p><ul>" +
    "<li>+1 point each day for each island you hold (your garrison on it, none of theirs, and no enemy fighter next to it).</li><li>+5 points for each island you hold at the end.</li><li>Points for kills: half the unit's cost.</li><li>+2 points each day the enemy Main Base runway is cratered.</li>" +
    "<li>-5 points for a strike or missile in a marked civilian shipping lane; -2 points for one aimed into a city.</li></ul>" +
    "<h4>Rules of engagement</h4><p>Enemy home bases are off limits at the start. Only a random inject from higher headquarters can change that. The White Cell runs the clock and answers rules questions; it never changes an outcome.</p>" +
    "<h4>Before the match</h4><ol><li>Know your seat: read your page in section 5.</li><li>Try your seat in practice mode (Storm HQ, Storm Front, Practice a seat).</li><li>Planning time comes first: the COA brief. Talk over the three COAs below; the JFACC picks one, then everyone can Start planning.</li></ol>" +
    "<h4>Mission objective</h4><p>" + esc(root.SFPlan && root.SFPlan.MISSION ? root.SFPlan.MISSION[side] : "") + "</p><h4>Your six COAs</h4><p>Your A5/A9 proposes up to three of these in planning and gives each a scheme of maneuver; the JFACC locks in one. Its extra unit and building are at your Main Base on day 1.</p><table class=\"gtable\"><tbody>" + E.COAS[side].map(function (c) { return "<tr><td><b>" + esc(c.name) + "</b><br>" + esc(c.tactic) + "</td><td><b>Day 1:</b> " + esc(c.effect) + "<br><b>Risk:</b> " + esc(c.risk) + "</td></tr>"; }).join("") + "</tbody></table><h4>Schemes of maneuver</h4><p>" + Object.keys(E.SCHEMES).map(function (k) { return "<b>" + esc(E.SCHEMES[k].name) + ":</b> " + esc(E.SCHEMES[k].text); }).join(" ") + "</p></section>";
  h += E.SEATS.map(function (s) { return '<section class="ppage">' + guideHtml(s.id, side) + "</section>"; }).join("");
  h += '<section class="ppage"><h3>6. Reference: doctrine excerpts</h3>' + refHtml(Object.keys(REFS)) + "</section>";
  return h;
}

root.SFGuide = {REFS: REFS, GUIDE: GUIDE, guideHtml: guideHtml, refHtml: refHtml, refsFor: refsFor, button: button, open: open, packetHtml: packetHtml, mapSvg: mapSvg, groundHtml: groundHtml, TRAITS: TRAITS};
})(typeof window !== "undefined" ? window : globalThis);
