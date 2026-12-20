/* Storm Front guided turn (Captain Russell, 13 Dec 2026: before the merge, a guided turn that walks through the
   core gameplay so cadets know what they can and can't do). Runs on the practice page with ?tour=1: one fixed
   game as the whole USA staff against the computer staff, and a coach card that walks one full turn. Steps that
   ask you to do something wait until you have done it on the real map and panel; nothing moves on by itself.
   Uses window.SFPractice (practice/app.js). Progress is kept in the tour's own save (d250-storm-front-tour-v1). */
(function () {
"use strict";
var P = window.SFPractice; if (!P) return;
var E = window.SFEngine, U = E.UNITS, esc = SFUI.esc;
/* ?side=china plays it as the China staff: same steps, China's own units, base and nearest island. */
var SD = P.side || "usa", CN = SD === "china";
var T = CN ? {f22: "j20", c17: "y20", f35: "j35", b2: "h6k", patriot: "hq9"} : {f22: "f22", c17: "c17", f35: "f35", b2: "b2", patriot: "patriot"};
var N = CN ? {side: "China", f22: "J-20", c17: "Y-20", base: "China Main Base", isle: "Banoka Island", where: "the island in the north", isleCells: [[5, 2], [6, 2]], baseCell: [1, 5], mine: "<b>Orange</b> chips are yours, <b>blue</b> are the USA's."}
  : {side: "USA", f22: "F-22", c17: "C-17", base: "USA Main Base", isle: "Tavu Atoll", where: "the island in the south", isleCells: [[10, 10], [11, 10]], baseCell: [14, 6], mine: "<b>Blue</b> chips are yours, <b>orange</b> are China's."};
function S() { return P.state(); }
function sel() { var s = S(); return s && P.ui.sel ? E.unitById(s.game, P.ui.sel) : null; }
function ordOf(type) { var s = S(); if (!s) return null; var u = s.game.units.filter(function (q) { return q.side === SD && q.type === T[type]; }); for (var i = 0; i < u.length; i++) { var o = s.orders.units[u[i].id]; if (o) return o; } return null; }
function rowOf(type) { var s = S(); var u = s && s.game.units.filter(function (q) { return q.side === SD && q.type === T[type] && q.alive; })[0]; return u ? '[data-sel="' + u.id + '"]' : null; }
/* Mouse or touch: the steps say right click on a desktop and tap on a phone or tablet. */
var TOUCH = matchMedia("(hover: none)").matches;
function rc(mouse, touch) { return TOUCH ? touch : mouse; }
function cell(x, y) { return '.cell[data-x="' + x + '"][data-y="' + y + '"]'; }
function li(a) { return "<ul>" + a.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul>"; }

/* Each step: title, html, hl() selectors to light up, done() true once the action is done (no done = read and Next). */
var STEPS = [
  {t: "Welcome to Storm Front", h: "<p>This guided day plays one full day as the <b>whole " + N.side + " staff</b>, starting on day 2, after a first day's income is in, so you see every seat's job. In a real match you hold one seat and order only that seat's units.</p><p>About 5 minutes. Steps marked <b>Do it</b> wait for you to act on the real map.</p>"},
  {t: "How you win", hl: function () { return ["#score", ".iname"]; },
    h: "<p>After 10 days the side with more <b>victory points (VP)</b> wins.</p>" + li(["Each day you hold an island: <b>+1 VP</b>. Holding it at the end: <b>+5 VP</b>.", "Destroying an enemy unit: half its cost in VP.", "Knocking out the enemy main base runway: +2 VP a day."]) + "<p>The three islands are Banoka Island, Port Selang and Tavu Atoll.</p>"},
  {t: "Reading the map", hl: function () { return ["#map"]; },
    h: li([N.mine, "<b>Dark cells</b> are fog: your side can't see them. Your aircraft, drones, radar planes and satellite clear it.", "A <b>dashed chip</b> is where an enemy was last seen, with the day.", "Ground matters: jungle hides units and blocks landing, high ground sees farther, cities cost VP to strike. <b>Map key</b> at the bottom right lists them all."])},
  {t: "Pick a unit", act: rc("<b>Left click</b> the <b>" + N.f22 + "</b> under <b>Actions available</b>, or left click " + N.base + " on the map and <b>Select</b> the " + N.f22 + " in the list.", "Tap the <b>" + N.f22 + "</b> under <b>Actions available</b>, or tap " + N.base + " on the map and <b>Select</b> the " + N.f22 + " in the list."),
    hl: function () { return [rowOf("f22"), cell(N.baseCell[0], N.baseCell[1])]; }, done: function () { var u = sel(); return !!(u && u.type === T.f22); },
    h: "<p>Every unit belongs to one seat. The " + N.f22 + " is an <b>A3 / Combat Ops</b> fighter.</p><p><b>Actions available</b> shows a card for every unit you order; gold means it has no orders yet. <kbd>N</kbd> jumps to the next one. A cell with several units opens a list to pick from.</p>"},
  {t: "The command bar", hl: function () { return ["#sel", "#cmd"]; },
    h: "<p>The <b>bottom left box</b> always explains whatever you picked, with its options: a unit (picture, hits left, move, sight, stealth, then its orders), a main effort or an action card. <b>Force Development</b> is where you buy, and <b>Units</b> lists your whole force.</p><p>Odds are shown <b>before</b> you commit, so a staff can weigh a risky shot.</p>"},
  {t: "Move it", act: rc("<b>Right click</b> a cell with a <b>white dot</b> to send the " + N.f22 + " there.", "Tap a cell with a <b>white dot</b> to send the " + N.f22 + " there."),
    hl: function () { return [".cell.reach"]; }, done: function () { var o = ordOf("f22"); return !!(o && o.to); },
    h: "<p>Like other strategy games: <b>left click selects, right click gives the order</b>. White dots mark where the unit can reach today; the cursor tip says what a right click will do. A gold arrow shows the plan.</p><p><b>Can't:</b> a cell with no dot is out of reach. Aircraft also need fuel: if it ends too far from a base, ACE strip or tanker, the selection box at the bottom left warns you and it may be lost. <kbd>H</kbd> holds, <kbd>Esc</kbd> cancels.</p>"},
  {t: "Take an island", act: rc("Pick the <b>" + N.c17 + "</b>, then <b>right click</b> <b>" + N.isle + "</b> (" + N.where + "). Its garrison lands by itself.", "Pick the <b>" + N.c17 + "</b>, then tap <b>" + N.isle + "</b> (" + N.where + "). Its garrison lands by itself."),
    hl: function () { var o = ordOf("c17"); return o && o.to ? ["[data-act=drop]"] : [rowOf("c17")].concat(N.isleCells.map(function (c) { return cell(c[0], c[1]); })); },
    done: function () { var o = ordOf("c17"); return !!(o && o.drop); },
    h: "<p>Islands score only when a <b>garrison</b> holds them. The airlifter (<b>DIRMOBFOR</b>) carries it for 2 supply. Moving it onto an open island ticks <b>Land a garrison</b> in its Orders.</p><p><b>Can't:</b> land in jungle, or on an island the enemy already holds. Two sides landing the same day both get ashore and it's contested.</p>"},
  {t: "Fighting", hl: function () { return [rowOf("f22"), rowOf("patriot")]; },
    h: li(["<b>Air-to-air</b> is automatic: fighters fire at enemy aircraft in range when the day resolves.", rc("<b>Attack</b>: pick a striker or bomber and <b>right click</b> an enemy you can see. It strikes, fires a missile salvo, or flies close enough first. <b>Shift + right click</b> only moves.", "<b>Attack</b>: pick a striker or bomber and tap an enemy you can see. It strikes, fires a missile salvo, or flies close enough first."), "<b>SAMs</b> (A4/A7) are Active to shoot, or Silent to hide from enemy eyes.", "Every shot is a roll against the odds shown in Orders and in the cursor tip. Stealth, sensors, GPS jamming and the main effort change them."]) + "<p><b>Can't:</b> strike enemy home bases unless a random ROE inject allows it, or fire into the no-strike sector an inject names.</p>"},
  {t: "The A5/A9's main effort", act: "Open the <b>Main effort</b> tab in the command bar and pick one area.",
    hl: function () { return document.querySelector("[data-act=focus]") ? [".ftiles"] : ['[data-act=ctab][data-val=focus]']; }, done: function () { var s = S(); return !!(s && s.orders.mainEffort); },
    h: "<p>The <b>A5/A9</b> sets the main effort each day. The <b>JFACC</b> approves units and commits the side's orders; the <b>A4/A7</b> approves buildings and the A5/A9 research.</p><p>The main effort gives one ability, and it can change each day: <b>Afterburners</b> (every aircraft moves and flies 1 farther), <b>Research</b> (+2 research points), <b>Intelligence</b> (every aircraft, drone, SAM, garrison and base sees 2 farther), <b>Logistics</b> (+4 supply) or <b>Force protection</b> (tomorrow the enemy's satellite photo shows none of your units; nothing changes today).</p>"},
  {t: "Supply, cyber and space", hl: function () { return ['[data-act=fdopen]', "[data-act=apick][data-val=cyber]", "[data-act=apick][data-val=sat]"]; },
    h: li(["You start small. <b>Buildings unlock everything else</b>: anyone on the staff can ask for one in <b>Force Development</b> (the big green button at the top of Actions available), and the A4/A7 approves it (the A3 Squadron Operations for fighters and a Weapons Storage Area for bombers, the A2 an ISR Operations Center, the DIRMOBFOR an Air Mobility Hangar, the A6 a Cyber Operations Center, the A4/A7 a Civil Engineer Squadron). A locked tile names the building it needs.", "Once its building stands, <b>anyone can ask for its units</b> (they arrive at that building's base) and research with <b>research points</b> (5 to start, then 1 a day from the Main Base and 1 from each outpost). The JFACC approves units, the A4/A7 buildings and the A5/A9 research.", "Supply comes from your bases (6 from the Main Base, 2 from each outpost), held islands and depots each day.", "<b>A6</b> runs the cyber team (every task needs the JFACC's approval), one task a day (both with a Cyber Operations Center): a <b>Cyber Attack</b> on one cell crashes enemy jets that end the day there, or <b>Cyber Protection</b> keeps one of your aircraft from being destroyed. It aims the satellite each day: once the JFACC approves, its photo shows at once where the enemy is in the cell you click and the ring around it (not where they will move).", "<b>A2 / ISR</b> places drones and the radar plane to see through the fog."])},
  {t: "What you can't do", h: li(["Order the other side's units, or (in a match) another seat's units.", "Move past the white dots, or fly beyond fuel range with no tanker near.", "Fly into a typhoon, or land a garrison in jungle.", "Spend more supply than you have; every use of supply waits for the JFACC's approval.", "Strike enemy home bases unless an ROE inject unlocks it.", "Change the result: the dice decide, and the White Cell never changes outcomes or the score."]) + "<p>If an order breaks a rule, a list at the top of the right-hand panel says why, and that order is dropped when the day resolves.</p>"},
  {t: "End the day", act: "Press <b>End the day</b>.", hl: function () { return ["#resolveBtn"]; },
    done: function () { var s = S(); return !!(s && s.game.turn > (s.tourStart || 1)); },
    h: "<p>Here one press ends the day. In a match each staff seat presses <b>Done</b>, then the JFACC <b>commits</b>. Both sides' orders resolve at the same moment, so you never see the enemy's plan first.</p>"},
  {t: "Watch it play out", hl: function () { return ["#map"]; }, done: function () { return !SFFX.playing(); }, wait: "Wait for the day to finish playing (or press Skip).",
    h: "<p>The day plays on the map: moves first, then every shot with its <b>odds and roll</b>, explosions, points and injects. The caption reads each line of the log.</p>"},
  {t: "Read the results", hl: function () { return ["#log", "#replayBtn", "#score"]; },
    h: "<p>The log lists what <b>your side saw</b>. Tap a line to find it on the map, or <b>Watch the day</b> to play it again.</p><p>Check the score, then plan the next day. That's the whole loop: <b>plan, order, commit, watch, adapt</b>.</p>"}
];

var KEYD = "d250-storm-front-tour-step";
var nm = document.querySelector(".d250-tool span"); if (nm) nm.textContent = "Storm Front guided day";
document.title = "Storm Front guided day · Storm HQ"; document.documentElement.classList.add("touring", "tour-" + SD);
if (P.embed) sessionStorage.setItem(KEYD, "0"); /* the lobby sandbox starts a fresh game, so the steps start over too */
var step = +(sessionStorage.getItem(KEYD) || 0), mini = false, lastHl = "";
var box = document.createElement("aside");
box.className = "tour"; box.setAttribute("aria-live", "polite"); box.setAttribute("aria-label", "Guided day");
document.body.appendChild(box);

function done(s) { return !s.done || !!s.done(); }
function draw() {
  if (step >= STEPS.length) return finished();
  var s = STEPS[step], ok = done(s);
  box.className = "tour" + (mini ? " mini" : "");
  if (mini) { box.innerHTML = '<button type="button" class="tour-open" data-t="open">Guided turn: step ' + (step + 1) + " of " + STEPS.length + (s.done && !ok ? " (your move)" : "") + "</button>"; return; }
  box.innerHTML = '<div class="tour-top"><small>Guided day · step ' + (step + 1) + " of " + STEPS.length + '</small><button type="button" class="lnk" data-t="mini">Hide</button></div>' +
    '<div class="tour-bar"><i style="width:' + Math.round((step + 1) / STEPS.length * 100) + '%"></i></div>' +
    "<h3>" + esc(s.t) + "</h3>" + s.h +
    (s.act ? '<p class="tour-act' + (ok ? " ok" : "") + '"><b>' + (ok ? "Done" : "Do it") + ":</b> " + s.act + "</p>" : "") +
    (s.wait && !ok ? '<p class="tour-act">' + esc(s.wait) + "</p>" : "") +
    '<div class="tour-row">' + (step ? '<button type="button" class="btn sm" data-t="back">Back</button>' : "") +
    '<button type="button" class="lnk" data-t="end">' + (P.embed ? "Back to the match" : "End the guided turn") + '</button>' +
    '<button type="button" class="btn sm go" data-t="next"' + (ok ? "" : " disabled") + ">" + (step === STEPS.length - 1 ? "Finish" : "Next") + "</button></div>";
}
function finished() {
  box.className = "tour";
  if (P.embed) { box.innerHTML = '<div class="tour-top"><small>Guided day</small></div><h3>You know the core game</h3><p>That was practice: nothing here touched the real match. Read your seat guide (the Guide button at the top right) before day 1.</p>' +
    '<div class="tour-row"><button type="button" class="btn sm" data-t="again">Start over</button><button type="button" class="btn sm go" data-t="back2match">Back to the match</button></div>'; return; }
  box.innerHTML = '<div class="tour-top"><small>Guided day</small></div><h3>You know the core game</h3><p>Keep playing this match against the computer staff, or practice your own seat. Read your seat guide (the Guide button at the top right) before the match.</p>' +
    '<div class="tour-row"><button type="button" class="btn sm" data-t="again">Start over</button><a class="btn sm" href="./">Practice a seat</a><button type="button" class="btn sm go" data-t="close">Keep playing</button></div>';
}
function light() {
  var s = STEPS[step], sels = step < STEPS.length && s.hl ? s.hl().filter(Boolean) : [], key = step + "|" + sels.join(",");
  document.querySelectorAll(".tour-hl").forEach(function (el) { if (!sels.some(function (q) { return el.matches(q); })) el.classList.remove("tour-hl"); });
  sels.forEach(function (q) { document.querySelectorAll(q).forEach(function (el) { el.classList.add("tour-hl"); }); });
  if (key !== lastHl) {
    lastHl = key;
    var first = sels.length && document.querySelector(sels[0]);
    /* bring the lit target into the open space above the coach card */
    /* on the desktop game screen everything fits one screen: scroll only when the target is off it */
    if (first && innerWidth >= 1000) { var rr = first.getBoundingClientRect(); if (rr.top < 0 || rr.top > innerHeight - 40) scrollTo({top: 0, behavior: SFFX.calm() ? "auto" : "smooth"}); }
    else if (first && !mini) { var r = first.getBoundingClientRect(), room = innerHeight - box.offsetHeight - 16, top = 60;
      if (r.top < top || r.bottom > room) scrollBy({top: r.top - (top + Math.max(0, (room - top - r.height) / 2)), behavior: SFFX.calm() ? "auto" : "smooth"}); }
  }
}
var shown = "";
function tick() {
  if (!S()) return;
  var s = STEPS[step], sig = step + ":" + (s ? done(s) : "f") + ":" + mini;
  if (sig !== shown) { shown = sig; draw(); }
  light();
}
box.addEventListener("click", function (e) {
  var b = e.target.closest("[data-t]"); if (!b) return;
  var t = b.dataset.t;
  if (t === "back2match" || (t === "end" && P.embed)) { try { parent.postMessage({sfTour: "close"}, location.origin); } catch (er) {} if (t === "back2match") return; }
  if (t === "next" && done(STEPS[step])) step++;
  if (t === "back" && step) step--;
  if (t === "mini") mini = true;
  if (t === "open") mini = false;
  if (t === "end" || t === "close") { sessionStorage.setItem(KEYD, STEPS.length); box.remove(); document.querySelectorAll(".tour-hl").forEach(function (el) { el.classList.remove("tour-hl"); }); clearInterval(iv); return; }
  if (t === "again") { step = 0; P.restart(); }
  sessionStorage.setItem(KEYD, step); shown = ""; tick();
});
var iv = setInterval(tick, 250);
if (step >= STEPS.length) { box.remove(); clearInterval(iv); }
else tick();
window.SFTour = {steps: STEPS.length, go: function (n) { step = n; sessionStorage.setItem(KEYD, n); shown = ""; tick(); }};
})();
