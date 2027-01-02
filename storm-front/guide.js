/* Storm Front (Storm HQ, Det 250): the Guide and the scenario packet.
   The Guide (Captain Russell, 25 Dec 2026: pictures, not pages of text): one tab per seat, a picture for every unit,
   job and building that seat has, and the detail pane at the left for the one you point at or click. The packet prints
   the same cards, plus the doctrine excerpts (short plain-language summaries, not quotations).
   SFGuide.button(seats, side) gives a button; any [data-guide] button opens the Guide. */
(function (root) {
"use strict";
var E = root.SFEngine, SC = E.SCENARIO, U = E.UNITS, NAME = E.SIDE_NAME;
function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
var AF = "https://www.doctrine.af.mil/", JOINT = "https://www.jcs.mil/Doctrine/Joint-Doctrine-Pubs/";

/* ---------- Reference: doctrine excerpts (plain-language summaries) ----------
   to: on the reference list of TO 4.3 in AFROTCI 36-2011 V1 (26 Oct 2026); all six are here. Titles checked at
   doctrine.af.mil and jcs.mil on 1 Jan 2027: AFDP 4-0 became Sustainment (1 May 2026) and AFDP 3-14 Space Support (1 Apr 2025). */
var REFS = {
  "afdp1": {num: "AFDP 1", title: "The Air Force", site: AF, seats: ["JFACC", "A3"],
    ideas: ["Mission command: the commander gives clear intent and the trust to act on it, so Airmen can keep going when plans change or communications fail.",
      "Centralized command, distributed control and decentralized execution: one airman commander sets priorities, and the people closest to the action decide how.",
      "Air and space power is flexible: the same aircraft can be shifted between missions as the commander's priorities change."],
    game: "The main effort and the JFACC's intent. The A5/A9 sets the main effort each day; a staff that shares the JFACC's intent before day 1 keeps working when plans change."},
  "afdp1-1": {num: "AFDP 1-1", title: "Mission Command", site: AF, to: 1, seats: ["JFACC", "A5"],
    ideas: ["The commander says what has to happen and why, then trusts Airmen to work out how when things change fast.",
      "It rests on trust, shared awareness and a clear picture of the commander's intent, which a team builds before the fight.",
      "In the air component it takes the form of centralized command, distributed control and decentralized execution."],
    game: "Once orders open there is no time to ask permission for every move. A JFACC who explained the plan gets a staff that makes good calls alone. Only spending, satellite photos and tracking wait for a yes."},
  "jp3-0": {num: "JP 3-0", title: "Joint Campaigns and Operations", site: JOINT, to: 1, seats: ["JFACC", "A5", "A2", "A3", "DIRMOBFOR", "A4/A7"],
    ideas: ["Seven joint functions have to work together: command and control, information, intelligence, fires, movement and maneuver, protection, and sustainment.",
      "The twelve principles of joint operations are a quick check on any plan, among them objective, mass, maneuver, surprise and simplicity.",
      "Objective comes first: every operation aims at a clear goal it can reach."],
    game: "Each seat carries part of a function: the A2 intelligence, the A3 fires, the DIRMOBFOR movement, the A4/A7 protection and sustainment, and the JFACC and A5/A9 command and control. A staff that lets one of them slip feels it in the others."},
  "jp5-0": {num: "JP 5-0", title: "Joint Planning", site: JOINT, to: 1, seats: ["JFACC", "A5", "A2", "A3", "DIRMOBFOR", "A4/A7"],
    ideas: ["The joint planning process runs from planning initiation and mission analysis through COA development, COA analysis and wargaming, COA comparison and approval, to the plan or order.",
      "A good course of action is adequate, feasible, acceptable, distinguishable from the others and complete.",
      "Decision points tie a planned decision to something the staff can see happen, so the commander decides on time."],
    game: "Planning time: the A5/A9 builds three COAs and recommends one, the JFACC locks one in on the Decision step, and picks the perk earlier, on its own step. Neither can be changed once locked in."},
  "afdp3-0": {num: "AFDP 3-0", title: "Operations", site: AF, to: 1, seats: ["JFACC", "A3", "DIRMOBFOR", "A2"],
    ideas: ["The Air Force brings airpower through five core functions: air superiority, global precision attack, rapid global mobility, intelligence, surveillance and reconnaissance, and command and control.",
      "Airpower is used across the whole range from cooperation and competition to armed conflict, in support of the joint force.",
      "It is commanded through one air component commander, and it starts with generating forces that are ready to fight."],
    game: "All five are in the match: fighters for air superiority, strikes and cruise missiles for attack, the DIRMOBFOR's airlifters and tankers for mobility, the A2's sensors, and the JFACC and A5/A9 running the staff."},
  "afdp5-0": {num: "AFDP 5-0", title: "Planning", site: AF, to: 1, seats: ["A5", "JFACC"],
    ideas: ["Planning is how a staff makes sense of a complicated problem and finds a way to solve it that meets the objective.",
      "The Air Force Planning Process gives every Airman the same steps and fits beside the joint process. It helps most in a wing with an A-staff.",
      "Every Airman is a planner."],
    game: "The seven planning steps before day 1: understand the problem (Mission analysis), work out what each side could do (Build COAs, Enemy COAs), then compare and let the JFACC decide (Decision)."},
  "afdp3-99": {num: "AFDP 3-99", title: "The Department of the Air Force Role in Joint All-Domain Operations", site: AF, to: 1, seats: ["JFACC", "A2"],
    ideas: ["Bring effects from the air, land, sea, space and cyberspace together at the same time, so the enemy faces several problems at once.",
      "Command and control comes down to sense, make sense and act, faster than the enemy can.",
      "Expect communications to be cut. Clear intent and authority given ahead of time let dispersed teams keep fighting."],
    game: "The A2's satellite finds a SAM, the staff works out what it means, and the A3 hits it the same day: sense, make sense, act. The USA's Offensive Cyber Team reaches the same SAMs from cyberspace."},
  "jp3-30": {num: "JP 3-30", title: "Joint Air Operations", site: JOINT, seats: ["JFACC", "A3", "DIRMOBFOR"],
    ideas: ["The JFACC plans, coordinates, allocates and tasks joint air operations for the joint force commander, through an air operations center.",
      "Air tasking runs on a cycle: objectives and guidance, target development, weaponeering and allocation, the air tasking order, execution, and assessment.",
      "Assessment feeds the next cycle: what worked last cycle shapes the next set of tasks."],
    game: "Every day is one tasking cycle: guidance (main effort), orders, the clock runs out, the day resolves, and the log is your assessment."},
  "afdp2-0": {num: "AFDP 2-0", title: "Intelligence", site: AF, seats: ["A2", "JFACC"],
    ideas: ["Intelligence supports the commander's decisions; collection is planned against the commander's questions, not just what sensors happen to see.",
      "Analysts estimate the adversary's most likely and most dangerous courses of action so the commander can plan for both.",
      "Information has a shelf life: an old sighting is a clue, not a fact."],
    game: "Your sensors set the fog of war. Last seen markers carry the day they were seen; decoys look real for the whole match, unless one is hit. Each radar plane follows one enemy unit a day with Track and Target, picked from the enemies in sight within " + E.TRACK_R + " tiles of it (two a day with the USA's Air battle managers talent): it stays in sight through the next day, attacks on it hit 15% more often, and every attack that can reach it goes for it first."},
  "afdp3-01": {num: "AFDP 3-01", title: "Counterair Operations", site: AF, seats: ["A3", "A4/A7", "JFACC"],
    ideas: ["Counterair aims for the degree of control of the air the joint force needs, for the time and place it needs it, rather than control everywhere at once.",
      "Offensive counterair goes after enemy air and missile threats at their source; defensive counterair protects friendly forces.",
      "Passive defense (dispersal, hardening, camouflage, deception and quick repair) keeps forces alive when active defenses miss."],
    game: "Fighters on Sweep or Hunt, SEAD jets that silence enemy SAMs, SAMs that also shoot at aircraft flying through their reach, decoys and runway repair. An island gives nothing on a day an enemy fighter is next to it and none of yours are."},
  "afdp4-0": {num: "AFDP 4-0", title: "Sustainment", site: AF, seats: ["A4/A7", "DIRMOBFOR"],
    ideas: ["Sustainment is the logistics and people support that keep a force fighting until the mission is done.",
      "It covers posturing, basing and protecting the force, then generating missions from those bases, with engineers opening and repairing them.",
      "Good support is flexible, responsive and simple, and a base should be able to keep going when it is cut off."],
    game: "Engineer teams put up every building: the Air Mobility Hangar for the DIRMOBFOR, the ISR Operations Center for the A2, Squadron Operations for the A3 and the Air Defense Site for the A4/A7. Each building then makes that seat's units. The A4/A7 approves buildings and the JFACC approves units."},
  "afdn1-21": {num: "AFDN 1-21", title: "Agile Combat Employment", site: AF, seats: ["DIRMOBFOR", "A4/A7", "JFACC"],
    ideas: ["Agile combat employment moves forces between a network of main and smaller locations to keep the adversary guessing and still generate air power.",
      "Dispersal complicates enemy targeting, at the cost of more logistics to sustain the spread-out force.",
      "Airmen trained in more than one skill let small teams open and run a location."],
    game: "Outposts claim the islands and give your aircraft a runway there. The USA's Rapid base build talent opens an Outpost the same day a RED HORSE team starts it."},
  "afdp3-36": {num: "AFDP 3-36", title: "Air Mobility Operations", site: AF, seats: ["DIRMOBFOR"],
    ideas: ["Air mobility is airlift, air refueling and aeromedical evacuation; it extends the reach of every other mission.",
      "The Director of Mobility Forces coordinates mobility forces for the air component commander.",
      "Tankers are a high-value, limited resource: where they orbit decides how far the force can fight."],
    game: "Tankers keep aircraft past their fuel range alive (within 3 tiles, 2 aircraft each); airlift lands infantry and engineer teams on the islands, then goes back for more."},
  "afdp3-14": {num: "AFDP 3-14", title: "Space Support", site: AF, seats: ["A2"],
    ideas: ["The Space Force runs space operations. The Air Force supports it and counts on what space provides to run air operations.",
      "Space superiority is a joint priority: protect your own space systems and counter the enemy's.",
      "The air component works through Space Force and U.S. Space Command partners, so space support has to be asked for and planned for."],
    game: "Your recon satellite opens once your engineers finish a Data-link. From then on it is overhead every day and photographs the tile the A2 picks and the ring around it, 7 tiles (two rings, 19 tiles, with the USA's Satellite constellation talent): once the JFACC approves the pick, your side sees where the enemy is right now, not where they will move. It misses stealth aircraft in the air. You get one photo a day. The enemy's works the same way. A Solar storm is an inject that cuts both sides' photos to a single tile for the day."}
};

/* ---------- the Guide: what each seat has, as picture cards ---------- */
/* one line on the job, then what the seat does itself. Units, buildings and talents come from data.js. */
var GUIDE = {
  "JFACC": {job: "Pick the plan and approve what the staff asks for."},
  "DIRMOBFOR": {job: "Move troops to the islands and keep aircraft fueled."},
  "A2": {job: "Find the enemy and tell the staff where they are."},
  "A3": {job: "Fly the fighters and bombers."},
  "A4/A7": {job: "Build, supply, defend and repair your bases."},
  "A5": {job: "Lead the planning, pick your side's talents and set the main effort each day."}
};
/* the jobs of a seat: [picture, name, when, what it does] */
function jobs(seat, side) {
  var cn = side === "china", v = function (f) { return cn ? f + "-china" : f; }, C = root.SFUI, ch = function (k) { return C.choiceArt(C.CHOICE_ART[k], side); };
  var post = function (k) { return [C.choiceArt(C.POSTURE_ART[k], side), E.SAM_MODES[k].name, "SAM posture", E.SAM_MODES[k].text]; };
  switch (seat) {
  case "JFACC": return [
    [v("br-coa"), "Lock in the COA", "Planning", "The A5/A9 builds three COAs. You pick the one your staff will fly, and it can't change after that."],
    [E.perkArt(E.perksFor(side)[0].k, side), "Pick the perk", "Planning", "One advantage for the whole match. It can't change after planning."],
    cn ? null : [E.perkArt("cyber", side), "Launch the cyber attack", "Once a match", "The Offensive Cyber Team takes every Chinese SAM offline for " + E.CYBER_DAYS + " days, starting right away. The enemy knows at once."],
    ["br-command", "Approve requests", "Every day", "Every unit, repair, satellite photo and Track and Target waits for your yes or no. The A4/A7 approves buildings."],
    [v("i-allies"), "Pick an ally", "When allies arrive", "If the Allied reinforcements inject is drawn, you choose what joins your Main Base."]].filter(Boolean);
  case "DIRMOBFOR": return [
    [v("u-lift"), "Load and fly cargo", "Every day", "Pick what waits in the airlifter's tile and lock it in: an infantry unit and an engineer team together, or a SAM battery, which takes 2 spaces."],
    [E.UNITS.garrison && C.unitArt("garrison", side), "Land on an island", "Every day", "Land the infantry and the engineers together. The infantry attacks any enemy ashore, fires at aircraft in the next tile and protects the engineers while they build the Outpost that claims the island."],
    [v("u-boom"), "Refuel aircraft", "Every day", "End a tanker's move within " + C.TREACH + " tiles of the aircraft that need fuel, and choose which ones it serves first."]];
  case "A2": return [
    [cn ? "yaogan" : "kh11", "Satellite photo", "Every day", "Opens once a Data-link stands. Aim it anywhere on the map. Once the JFACC approves, you see the enemy in those 7 tiles right now. It misses stealth aircraft in the air."],
    ["a-track", "Track and Target", "Every day", "Pick an enemy unit in sight within " + E.TRACK_R + " tiles of a radar plane. It stays in sight through tomorrow, and attacks on it today hit 15% more often."],
    [C.unitArt("decoy", side), "Lock in a decoy", "When one arrives", "Choose what the enemy sees it as. It looks real for the rest of the match, until it is hit."]];
  case "A3": return [
    [ch("sweep"), "Sweep", "Fighter task", "This fighter shoots at enemy fighters first."],
    [ch("hunt"), "Hunt", "Fighter task", "This fighter goes for bombers, tankers, radar planes and drones first."],
    [ch("aa"), "Air-to-air", "Loadout", C.LOADOUT_FX.aa],
    [ch("strike"), "Strike", "Loadout", C.LOADOUT_FX.strike],
    [ch("sead"), "SEAD", "Loadout", C.LOADOUT_FX.sead],
    [cn ? "cj20" : "jassm", "Cruise missiles", "Bombers", "A bomber fires a salvo from up to " + U[cn ? "h6k" : "b2"].salvoRange + " tiles away. It starts at 70% to hit for 2 damage, unless a SAM stops it."]];
  case "A4/A7": return [
    [C.unitArt(cn ? "cneng" : "redhorse", side), "Build with your engineers", "Every day", "You start with two engineer teams. Click one, pick a building, then right click a lit tile. The team stays put until it is done. Two teams on one tile finish a two day job in one."],
    post("sensors"), post("rapid"),
    ["u-mags", "Reload", "Every day", "A SAM holds 4 missiles. You have 2 reloads a day, and 1 more for each Weapons Storage Area, to fill a SAM or give a parked bomber a salvo."],
    ["base-op-" + side, "Build an Outpost", "Engineer team", "An Outpost on an island claims it, for " + E.SCORE.island + " VP a day. Aircraft refuel and are repaired there. It opens at the end of the next day and costs " + E.BUILDINGS.outpost.cost + " supply."],
    [v("u-rrr"), "Make repairs", "Engineer team", "Send the team to a damaged base or building and it starts repairs the same day, for " + E.fixCost() + " supply. A building is fixed by the end of that day. A base takes one more day: the runway is open and up to " + E.FIX_HP + " hit points are back."],
    ["br-command", "Approve buildings", "Every day", "Every building an engineer team wants to start waits for your yes or no."]];
  case "A5": return [
    [v("br-coa"), "Build three COAs", "Planning", "Lead the staff through the planning steps, build three COAs and recommend one to the JFACC."],
    [cn ? "tal-tel" : "tal-firstlook", "Pick the talents", "Modernization", "You choose every talent on your side's Modernization tree. Pick the first in planning, then spend 1 research point on each one after that. A talent works at once."],
    [v("br-debrief"), "Lead the debrief", "After the match", "Compare the plan with what happened."]];
  }
  return [];
}
/* every card of a seat, in groups: {id, name, items: [{id, art, name, kind, text, unit?, bld?}]} */
function cards(seat, side) {
  var C = root.SFUI, B = E.BUILDINGS, out = [];
  var add = function (id, name, items) { if (items.length) out.push({id: id, name: name, items: items.map(function (q, n) { q.id = id + n; return q; })}); };
  add("u", "Units you order", Object.keys(U).filter(function (k) { var d = U[k]; return d.seat === seat && d.kind !== "space" && (d.side === side || d.side === "both"); })
    .map(function (k) { return {art: C.unitArt(k, side), name: U[k].name, kind: C.JOB[k] || U[k].role, text: C.unitText(k), unit: k}; }));
  add("j", "What you do", jobs(seat, side).map(function (q) { return {art: q[0], name: q[1], kind: q[2], text: q[3]}; }));
  if (seat === "A5") {
    add("m", "Main effort, one a day", E.FOCUS.map(function (f) { return {art: C.focusArt(f, side), name: f.name, kind: "Main effort", text: f.text}; }));
    E.BRANCHES.filter(function (b) { return b.side === side; }).forEach(function (b) {
      add("t-" + b.k, "Talents you pick: " + b.name, Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k].branch === b.k; })
        .map(function (k) { var q = E.UPGRADES[k]; return {art: C.upgArt(k), name: q.name, kind: "Talent", text: q.text, after: q.req && E.UPGRADES[q.req].name}; }));
    });
  }
  /* a building belongs to the seat whose production building it grows from, as in Force Development */
  var home = function (k) { while (B[k].needs) k = B[k].needs; return E.itemSeat("bld:" + k); };
  add("b", "Buildings you need", Object.keys(B).filter(function (k) { return !B[k].team && home(k) === seat; })
    .map(function (k) { return {art: C.itemArt("bld:" + k, side), name: B[k].name, kind: B[k].one ? "Unique building" : "Building", text: B[k].text, bld: k}; }));
  return out;
}
function findCard(seat, side, id) {
  var all = cards(seat, side).reduce(function (a, g) { return a.concat(g.items); }, []);
  return all.filter(function (q) { return q.id === id; })[0] || all[0];
}
/* the detail pane, the same block as Force Development's */
function cardHtml(q, side) {
  var C = root.SFUI, d = q.unit ? U[q.unit] : q.bld ? E.BUILDINGS[q.bld] : null, n = q.unit ? SC.start[side].filter(function (r) { return r[0] === q.unit; }).length : 0;
  var h = '<div class="ttdet std"><div class="tdpic">' + C.img(q.art, "", q.name) + '</div><div class="tdname"><b>' + esc(q.name) + '</b><span class="jobt">' + esc(q.kind) + "</span>" +
    (n ? '<span class="tdst built">You start with ' + n + "</span>" : "") + '</div><p class="tdtx">' + esc(q.text) + "</p>";
  if (q.unit) h += '<p class="blk2">Numbers</p>' + C.stats(d);
  if (d && (d.cost || d.needs || d.talent)) {
    h += '<p class="blk2">To get ' + (q.unit ? (n ? "another" : "one") : "it") + '</p><p class="tdtx gget">' + (d.cost ? C.amt(d.cost) : "Free") +
      (d.needs ? "<span>Needs " + esc(E.BUILDINGS[d.needs].name) + (d.also ? " and " + esc(E.BUILDINGS[d.also].name) : "") + "</span>" : "") + (d.talent ? "<span>and the " + esc(E.UPGRADES[d.talent].name) + " talent</span>" : "") + "</p>";
  }
  if (q.unit === "boat") h += '<p class="tdtx">Comes with the Fishing Fleet perk.</p>';
  if (q.after) h += '<p class="blk2">Comes after</p><p class="tdtx">' + esc(q.after) + "</p>";
  return h + "</div>";
}
/* A side's talent tree as a list, a branch at a time, each in the order it is worked */
function treeList(side) {
  return '<div class="tbranches">' + E.BRANCHES.filter(function (b) { return b.side === side; }).map(function (b) { return "<div><h4>" + esc(b.name) + '</h4><ul class="ups">' + Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k].branch === b.k; }).map(function (k) {
    var u = E.UPGRADES[k]; return "<li><b>" + esc(u.name) + ":</b> " + esc(u.text) + "</li>"; }).join("") + "</ul></div>"; }).join("") + "</div>";
}
function seatName(id) { var s = E.SEATS.filter(function (q) { return q.id === id; })[0]; return s ? s.name : id; }
function seatLong(id) { var s = E.SEATS.filter(function (q) { return q.id === id; })[0]; return s ? s.long : ""; }
function refsFor(seat) { return Object.keys(REFS).filter(function (k) { return REFS[k].seats.indexOf(seat) >= 0; }); }

/* a seat's page in the packet: the same cards with their one line, for print; a click opens the Guide on that card */
function guideHtml(seat, side) {
  var C = root.SFUI;
  var h = '<article class="sguide"><header>' + C.img(C.seatArt(seat), "gimg") + '<div><p class="kick">' + esc(NAME[side]) + " guide</p><h3>" + esc(seatName(seat)) + "</h3><p>" + esc(GUIDE[seat].job) + "</p></div></header>";
  /* the talents are already listed in section 3 */
  cards(seat, side).filter(function (g) { return g.id.indexOf("t-") !== 0; }).forEach(function (g) {
    h += "<h4>" + esc(g.name) + '</h4><div class="gsheet">' + g.items.map(function (q) {
      return '<button type="button" class="gsc" data-guide="' + esc(seat) + '" data-gside="' + esc(side) + '" data-gcard="' + q.id + '">' + C.img(q.art, "", "") + "<span><b>" + esc(q.name) + "</b>" + esc(q.text) + "</span></button>"; }).join("") + "</div>";
  });
  /* nothing in a printed packet may wait for a scroll */
  return C.vpx(h + "</article>", side).replace(/ loading="lazy"/g, "");
}
function refHtml(keys) {
  return '<div class="refs">' + keys.map(function (k) {
    var r = REFS[k];
    return '<section class="ref"><h4><span class="rnum">' + esc(r.num) + "</span> " + esc(r.title) + (r.to ? ' <span class="rto">TO 4.3 reference</span>' : "") + '</h4><p class="rsub">Key ideas, in plain words:</p><ul>' + r.ideas.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") +
      '</ul><p class="rgame"><b>In Storm Front:</b> ' + esc(r.game) + '</p><p class="rlink"><a href="' + r.site + '" target="_blank" rel="noopener">Read the current edition at ' + (r.site === AF ? "doctrine.af.mil" : "jcs.mil") + "</a></p></section>";
  }).join("") + '<p class="note">These are short summaries to point you at the right publication, not quotations. Joint publications are on the Joint Chiefs of Staff doctrine site; Air Force doctrine publications and notes are on the LeMay Center site.</p></div>';
}

/* ---------- the Guide dialog ---------- */
function button(seats, side, label) {
  return '<button type="button" class="btn sm" data-guide="' + esc(seats.join(",")) + '" data-gside="' + esc(side) + '">' + esc(label || "Guide") + "</button>";
}
var dlg = null, cur = {seat: "JFACC", side: "usa", pick: "", hov: ""};
function pane() {
  var id = cur.hov || cur.pick, box = dlg.querySelector(".gpane"); if (!box || box.dataset.at === cur.seat + id) return;
  box.dataset.at = cur.seat + id; box.innerHTML = root.SFUI.vpx(cardHtml(findCard(cur.seat, cur.side, id), cur.side), cur.side); box.scrollTop = 0;
}
function drawDlg() {
  var C = root.SFUI, gs = cards(cur.seat, cur.side);
  if (!cur.pick) cur.pick = gs[0].items[0].id;
  dlg.innerHTML = '<div class="gdhead"><div class="gtabs" role="group" aria-label="Seats">' + E.SEATS.map(function (s) {
      return '<button type="button" data-gtab="' + esc(s.id) + '" aria-pressed="' + (cur.seat === s.id) + '">' + C.img(C.seatArt(s.id), "", "") + "<b>" + esc(seatName(s.id).split(" /")[0]) + "</b></button>"; }).join("") +
    '</div><button type="button" class="btn sm go" data-gclose>Close</button></div>' +
    '<div class="gmain"><aside class="gpane" aria-live="polite"></aside><div class="gtiles"><header><h3>' + esc(seatLong(cur.seat)) + "</h3><p>" + esc(GUIDE[cur.seat].job) + "</p></header>" + gs.map(function (g) {
      return "<section><h4>" + esc(g.name) + '</h4><div class="ggrid">' + g.items.map(function (q) {
        return '<button type="button" class="gtile" data-gpick="' + q.id + '" aria-pressed="' + (cur.pick === q.id) + '">' + C.img(q.art, "", "") + "<b>" + esc(q.name) + "</b></button>"; }).join("") + "</div></section>"; }).join("") + "</div></div>";
  pane();
}
function open(seats, side, card) {
  if (!dlg) {
    dlg = document.createElement("dialog"); dlg.className = "sfguide"; dlg.setAttribute("aria-label", "Guide"); document.body.appendChild(dlg);
    dlg.addEventListener("click", function (e) {
      var t = e.target.closest("[data-gtab]"), p = e.target.closest("[data-gpick]");
      if (t) { cur.seat = t.dataset.gtab; cur.pick = cur.hov = ""; drawDlg(); dlg.querySelector('[data-gtab][aria-pressed="true"]').focus(); return; }
      if (p) { cur.pick = p.dataset.gpick; cur.hov = ""; dlg.querySelectorAll("[data-gpick]").forEach(function (b) { b.setAttribute("aria-pressed", String(b === p)); }); pane(); return; }
      if (e.target.closest("[data-gclose]") || e.target === dlg) dlg.close();
    });
    /* pointing at a tile reads it at the left; a click keeps it */
    dlg.addEventListener("pointerover", function (e) {
      if (e.pointerType === "touch") return;
      var p = e.target.closest("[data-gpick]"), id = p ? p.dataset.gpick : ""; if (id !== cur.hov) { cur.hov = id; pane(); }
    });
    dlg.addEventListener("focusin", function (e) { var p = e.target.closest("[data-gpick]"); if (p && p.matches(":focus-visible")) { cur.hov = p.dataset.gpick; pane(); } });
  }
  cur = {seat: seats[0] || E.SEATS[0].id, side: side || "usa", pick: card || "", hov: ""};
  drawDlg(); if (dlg.showModal) { if (!dlg.open) dlg.showModal(); } else dlg.setAttribute("open", "");
}
if (typeof document !== "undefined") document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("[data-guide]"); if (!b) return;
  open(b.dataset.guide ? b.dataset.guide.split(",") : [], b.dataset.gside, b.dataset.gcard);
});

/* ---------- the map and ground table (packet) ---------- */
function groundHtml() {
  var order = ["sea", "coast", "hills", "city", "beach", "jungle", "base"];
  return '<table class="gtable"><thead><tr><th>Ground</th><th>Rule</th></tr></thead><tbody>' + order.map(function (k) {
    return '<tr><td><i class="lg t-' + k + '"></i> ' + esc(E.TILES[k].name) + "</td><td>" + esc(E.TILES[k].text) + "</td></tr>"; }).join("") + "</tbody></table>" +
    '<ul class="isles">' + SC.islands.map(function (i) { return "<li><b>" + esc(i.name) + "</b>: " + esc(i.note) + "</li>"; }).join("") + "</ul>";
}
/* A labelled map for print: the drawn terrain plus bases, islands and the side's own starting units. */
/* example: the packet wasn't opened from a White Cell's room, so the match's own map will differ (Captain Russell, 25 Dec 2026) */
function mapSvg(side, example) {
  var svg = root.SFUI ? root.SFUI.terrainSvg().replace('class="terrain"', 'class="terrain pmap"') : "";
  var MW = E.mapW(), MH = E.mapH(), mid = E.hexMid;
  var o = '<svg class="pmap-ov" viewBox="0 0 ' + MW + " " + MH + '" aria-hidden="true">';
  SC.bases.filter(function (b) { return b.side === side; }).forEach(function (b) {
    var m = mid(b.x, b.y);
    o += '<svg class="bldg ' + b.side + '" x="' + (m[0] - .45) + '" y="' + (m[1] - .45) + '" width=".9" height=".9" viewBox="0 0 100 100">' + (root.SFShape ? root.SFShape.art("main") : "") + "</svg>";
  });
  SC.islands.forEach(function (i) { var c = i.cells[0], m = mid(c[0], c[1]); o += '<text x="' + m[0] + '" y="' + (m[1] - .65) + '" class="it">' + esc(i.name) + "</text>"; });
  ((SC.tiles || {}).city || []).forEach(function (c) { if (!E.islandAt(c[0], c[1])) o += '<text x="' + mid(c[0], c[1])[0] + '" y="' + (mid(c[0], c[1])[1] + .8) + '" class="ct">' + esc(c[2]) + "</text>"; });
  if (example) o += '<text x="' + MW / 2 + '" y="' + MH / 2 + '" class="exm" transform="rotate(-24 ' + MW / 2 + " " + MH / 2 + ')">EXAMPLE</text>';
  return '<div class="pmapbox">' + svg + o + "</svg></div>";
}

/* ---------- where the game cuts corners (Captain Russell's full review, 2 Jan 2027), so nobody learns the wrong thing from it ---------- */
var SIMPLE = [
  "A tile isn't a set distance and a day isn't 24 hours. Move is how far a unit gets in one turn, not its top speed, so a tanker can cover more tiles than a fighter.",
  "One aircraft on the map stands for a squadron. Refueling, arming and repairs take real crews hours of work; here they happen overnight if the aircraft lands in the right place.",
  "The ranges, odds and costs were picked to make a fair game. The real ones are classified or argued over, so don't quote these.",
  "Your six seats blend two real things: the air operations center that runs the air war each day, and the A-staff behind the commander. A real DIRMOBFOR advises and coordinates, and the center's air mobility division tasks the aircraft.",
  "Each staff orders everything on its side. In real life the U.S. Army runs Patriot batteries, and China's Rocket Force runs the DF-26.",
  "Both sides use the same six seats so everyone learns one staff. China's air force is organized differently.",
  "A real staff writes an operations order and an air tasking order. Here the COA you lock in and the orders you give each day stand in for them."
];
function simpleHtml() { return "<ul>" + SIMPLE.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>"; }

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
    "Your national leaders want the islands claimed by the end of the crisis. Bases on both sides can be struck from the first day. Expect the unexpected: weather, disasters, shortages and outside help will arrive during the match."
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
/* the enemy's branches and what each ends in, for the intelligence report */
function talentLine(side) {
  return E.BRANCHES.filter(function (b) { return b.side === side; }).map(function (b) { return "<li><b>" + esc(b.name) + "</b>: " + Object.keys(E.UPGRADES).filter(function (k) { return E.UPGRADES[k].branch === b.k; }).map(function (k) { return esc(E.UPGRADES[k].name); }).join(", ") + "</li>"; }).join("");
}
function packetHtml(side, example) {
  var them = E.OTHER[side], h = "";
  h += '<section class="ppage cover"><p class="kick">Storm Front · Scenario packet</p><h2>' + esc(SC.random ? "Random map: " + SC.layoutName + ", " + SC.islands.length + " islands" : SC.name) + "</h2><p class=\"for " + side + '">' + NAME[side] + " staff</p>" +
    '<p>Read this before the match.' + (example ? " The map is an example: your match will have its own islands and coasts. The forces and the rules are the same." : " The map, the forces and the rules are the ones your match uses.") + "</p>" +
    '<ol class="toc"><li>Situation: the operational environment and strategic context</li><li>Intelligence report</li><li>Your force laydown</li><li>Objectives and how the game is scored</li><li>Guide, one page per seat</li><li>Reference: doctrine excerpts</li><li>What the game simplifies</li></ol>' + mapSvg(side, example) + "</section>";
  h += '<section class="ppage"><h3>1. Situation</h3><h4>Strategic context</h4>' + context().map(function (t) { return "<p>" + esc(t) + "</p>"; }).join("") +
    "<h4>Operational environment</h4><p>The map is " + SC.w + " by " + SC.h + " hex tiles. " + coastLine() + " Each side starts with one Main Base, shown at its default spot; your staff picks where yours stands during planning, then builds Outposts during the match. Enemy bases stay hidden until you find them.</p>" + '<h4>How far the islands are</h4><table class="gtable"><thead><tr><th>Island</th><th>From your Main Base (default spot)</th></tr></thead><tbody>' + SC.islands.map(function (i) {
      var a = nearest(side, i.id);
      return "<tr><td>" + esc(i.name) + "</td><td>" + a.d + " tiles</td></tr>"; }).join("") + "</tbody></table>" + groundHtml() + "</section>";
  h += '<section class="ppage"><h3>2. Intelligence report</h3><p class="note">Prepared for the ' + NAME[side] + " staff. Assessed from before the crisis: expect it to be out of date once the match starts.</p>" +
    "<h4>Enemy forces (" + NAME[them] + ")</h4><table class=\"gtable\"><tbody>" + forceList(them) + "</tbody></table>" +
    "<h4>What they can modernize</h4><p>The enemy opens these talents during the match, each branch from left to right. You never see which ones they pick.</p><ul>" + talentLine(them) + "</ul>" +
    "<h4>Enemy space</h4><p>Their recon satellite is overhead every day once their Data-link stands, as yours is. Each photo shows the tile they pick and the ring around it as it is at that moment.</p>" +
    "<h4>Questions for your A2</h4><ul><li>Which island will they go for first, and how fast can they get an infantry unit and engineers there?</li><li>Where will their SAMs and radar plane be, and which routes do their SAMs cover?</li><li>What is their most dangerous course of action against our nearest island?</li></ul></section>";
  h += '<section class="ppage"><h3>3. Your force laydown (' + NAME[side] + ")</h3><table class=\"gtable\"><tbody>" + forceList(side) + "</tbody></table>" +
        "<p>Your force starts small, with one Main Base and two engineer teams, both the A4/A7's. The teams put up every building, each on its own tile near your bases, and the A4/A7 approves each one. The Weapons Storage Area and an Outpost take 2 days, everything else 1. Buildings make your units, up to " + E.MAKE + " a day each: the Air Mobility Hangar makes tankers and airlifters, the ISR Operations Center drones, radar planes and decoys, Squadron Operations fighters, the Weapons Storage Area bombers and the Air Defense Site SAMs. The Main Base makes engineer teams and infantry. The Data-link opens your satellite, and each Supply depot brings in " + SC.income.depot + " supply a day. Click a building to see what it makes; the seat that flies the unit asks for it and the JFACC approves. A building has " + E.BLD_HP + " hit points, the enemy can strike it, and an engineer team can repair it. You start with " + SC.startSupply[side] + " supply. Income each day: " + SC.income.main + " from the Main Base, " + SC.income.depot + " from each Supply depot, and " + SC.income.island + " for each island you claim, plus that island's own bonus (dealt at random each game, listed with the islands).</p>" +
    "<h4>Outposts</h4><p>An Outpost is a small base your engineer team builds for " + E.BUILDINGS.outpost.cost + " supply. An Outpost on an island is what claims the island for your side, and a second one there earns nothing more. You can have " + E.OUTPOST_MAX + " Outposts at a time, on islands or your home land. The DIRMOBFOR flies the team to an island, or the A4/A7 drives it to a site on your own land. It stays put while it works, and the Outpost opens at the end of the next day. It gives your aircraft a place to refuel and be repaired, and your buildings more ground to stand on. It has " + E.BASE_HP.forward + " hit points (a Main Base has " + E.BASE_HP.main + "); if it falls, the buildings it serves go with it.</p>" +
    "<h4>Infantry</h4><p>An infantry unit protects the engineers and the Outpost on its island. It can also land on the enemy's coast. Once a day it attacks one enemy next to it: enemy troops first, then engineers and SAMs, then buildings, the Outpost or the Main Base. It hits " + E.pctFor(E.UNITS.garrison.ground) + "% of the time, and each of your strike aircraft that ends the day next to the island adds 15%, up to two. Wherever it stands, it also fires at one enemy aircraft within " + E.UNITS.garrison.flak.range + " tile every day, starting at " + E.pctFor(E.UNITS.garrison.flak.power) + "%.</p>" +
    "<h4>Modernization: the A5/A9 picks the talents</h4><p>Your side has its own talent tree, in three branches. The A5/A9 chooses every talent on it: the first during planning, then one for each research point your side earns. Talk with your A5/A9 about what your seat needs.</p><p> You start with " + SC.startResearch[side] + " research point" + (SC.startResearch[side] === 1 ? "" : "s") + ". Your side earns XP: " + E.XP.day + " every day, " + E.XP.island + " for each island you claim, " + E.XP.kill + " for each enemy unit or building destroyed and " + E.XP.effort + " from the Research main effort. Every " + E.XP.bar + " XP fills the bar and gives 1 research point. A talent works as soon as the A5/A9 picks it, and it opens the next one down its branch.</p>" + treeList(side) + "</section>";
  h += '<section class="ppage"><h3>4. Objectives and scoring</h3><p>There are two ways to win: the most Victory Points after ' + SC.turns + " days, or destroying the enemy Main Base, which ends the match at once. Nothing anyone writes or says changes the score.</p><ul>" +
    "<li>+" + E.SCORE.island + " points each day for each island your Outpost stands on (" + E.SCORE.capital + " for the regional capital), from the day it opens.</li><li>+" + E.SCORE.end + " points for each island you still claim at the end.</li><li>A contested island gives nothing that day: no points, supply or XP, and on the last day none of the points at the end either. It is contested while enemy troops are ashore with none of your infantry, or an enemy fighter is on it or next to it with none of your fighters.</li><li>Points for kills: a quarter of the unit's cost, rounded up.</li><li>+" + E.SCORE.outpost + " points for each enemy Outpost destroyed or overrun.</li><li>+" + E.SCORE.building + " point for each enemy building destroyed.</li><li>+" + E.SCORE.show + " point each time the A5/A9 locks in the Show of force main effort.</li>" +
    "<li>-2 points for a strike or missile aimed into a city.</li></ul>" +
    "<h4>Rules of engagement</h4><p>Both sides may strike any enemy base from day 1. The White Cell runs the clock and answers rules questions; it never changes an outcome.</p>" +
    "<h4>Before the match</h4><ol><li>Know your seat: read your page in section 5.</li><li>Watch the Intro Brief (Storm HQ, Storm Front).</li><li>Planning comes first, in seven steps, led by the A5/A9: Mission analysis, Modernization, the Perk (the JFACC picks it), Main Base, Build COAs, Enemy COAs, then the Decision, where the JFACC locks in one COA. Orders open on day 1.</li></ol>" +
    "<h4>Mission objective</h4><p>" + (root.SFPlan && root.SFPlan.missionHtml ? root.SFPlan.missionHtml(side) : "") + "</p><h4>The five COAs</h4><p>Your A5/A9 builds three of these in planning, each with its own target, and the JFACC locks in one. The enemy picks from the same five.</p><table class=\"gtable\"><tbody>" + Object.keys(E.COAS).map(function (k) { var c = E.COAS[k]; return "<tr><td><b>" + esc(c.name) + "</b></td><td>" + esc(c.text) + "<br><b>Risk Consideration:</b> " + esc(c.risk) + "</td></tr>"; }).join("") + "</tbody></table><h4>Perk</h4><p>Your JFACC picks one perk during planning and controls it. It lasts the whole match.</p><table class=\"gtable\"><tbody>" + E.perksFor(side).map(function (q) { return "<tr><td><b>" + esc(q.name) + "</b></td><td>" + esc(q.effect) + "</td></tr>"; }).join("") + "</tbody></table></section>";
  h += E.SEATS.map(function (s) { return '<section class="ppage">' + guideHtml(s.id, side) + "</section>"; }).join("");
  h += '<section class="ppage"><h3>6. Reference: doctrine excerpts</h3>' + refHtml(Object.keys(REFS)) + '<div class="keep"><h3>7. What the game simplifies</h3>' + simpleHtml() + "</div></section>";
  return h;
}

root.SFGuide = {REFS: REFS, GUIDE: GUIDE, guideHtml: guideHtml, refHtml: refHtml, button: button, open: open, packetHtml: packetHtml, cards: cards, mapSvg: mapSvg, groundHtml: groundHtml};
})(typeof window !== "undefined" ? window : globalThis);
