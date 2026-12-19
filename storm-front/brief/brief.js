/* Storm Front intro brief (Captain Russell, 18 Dec 2026): the introduction to the wargaming environment.
   The 4.3 Training Objective, Commander's Intent and Additional Information from AFROTCI 36-2011 V1 (26 Oct 2026),
   word for word, then one slide per staff role (Captain Russell, 18 Dec 2026: slides 1, 2, the roles slide, then the six roles). Clear graphics, little text. Then how a match runs: the phases and how you win.
   Arrow keys, Space, Page Up/Down or a click move; F is full screen; #<n> opens a slide. */
(function () {
  "use strict";
  var ART = "../art/";
  var S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var IC = {
    plan: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V3h6v1M8.5 10h7M8.5 14h7M8.5 18h4"/>',
    coa: '<circle cx="5" cy="19" r="2"/><path d="M5 17v-4c0-3 3-4 6-4h2M13 9l-2-2M13 9l-2 2M5 13c0-3 3-4 6-4M11 9c3 0 6 1 6 4v2M17 15l-2-2M17 15l2-2"/>',
    exec: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    debrief: '<path d="M4 5h16v10H9l-5 4z"/><path d="M8 9h8M8 12h5"/>',
    table: '<path d="M3 10h18M5 10v9M19 10v9M8 10V7h8v3"/><path d="M2 19h4M18 19h4"/>',
    packet: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 11h6M10 15h6M4 6v15h11"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
    chess: '<path d="M7 21h10M8 18h8l-1-6 2-3-3-5-2 2-2-1-2 4 2 3z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    laydown: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7 12l3-3 2 2 4-4"/>',
    scales: '<path d="M12 4v16M7 20h10M4 8h16M6 8l-3 6a3 3 0 0 0 6 0zM18 8l-3 6a3 3 0 0 0 6 0z"/>',
    fog: '<path d="M6 15a4 4 0 0 1 .5-8 5 5 0 0 1 9.5 1.5A3.5 3.5 0 0 1 17 15z"/><path d="M4 19h16M7 22h10"/>',
    route: '<circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6"/>',
    people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M15 14c3 0 6 1.5 6 5"/>',
    book: '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 20a2 2 0 0 0 2 1h13M9 7h6"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M15 9c-.5-1-1.6-1.5-3-1.5-1.8 0-3 .9-3 2.2 0 3 6 1.6 6 4.6 0 1.3-1.3 2.2-3 2.2-1.5 0-2.6-.6-3-1.6M12 6v1.5M12 16.5V18"/>',
    adapt: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M9.5 17.5L21 6V3h-3L6.5 14.5M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>',
    lead: '<path d="M4 21V4M4 4h12l-2 4 2 4H4"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  function ic(k, i) { return '<svg class="draw" style="--i:' + (i || 0) + '" viewBox="0 0 24 24" ' + S + ' aria-hidden="true">' + IC[k] + "</svg>"; }
  function tile(k, b, s, i, cls) { return '<div class="tile in ' + (cls || "") + '" style="--i:' + i + '"><div class="ic">' + (k.indexOf(".") > 0 ? '<img src="' + ART + k + '" alt="">' : ic(k, i)) + "</div><b>" + b + "</b>" + (s ? "<span>" + s + "</span>" : "") + "</div>"; }
  function arrow(i) { return '<div class="arrow in" style="--i:' + i + '">' + ic("arrow", i) + "</div>"; }
  function kick(txt, n) { return '<div class="kick in"><img src="../../shared/card-art/storm-front.webp" alt="">' + txt + '<span class="pg">' + n + "</span></div>"; }
  var SRC = '<span class="src">AFROTCI 36-2011 Volume 1, 26 Oct 2026 &middot; TO 4.3</span>';

  /* the seven seats (the A5/A9 added 18 Dec 2026, last so the earlier slide numbers hold), the same titles on both sides (what each does: SFGuide.GUIDE in guide.js) */
  var ROLES = [
    /* Captain Russell's slide edits of 18 Dec 2026 are written in here (edits.json emptied); the JFACC approves, the A5/A9 sets the main effort (Captain Russell, 18 Dec 2026). */
    {id: "JFACC", icon: "seat-jfacc.svg", name: "Joint Force Air Component Commander", short: "Commands the air campaign",
      real: "Commands every air force in the theater and owns the air campaign.",
      game: "Approves the Course of Action and every purchase, takes the branch when it fires, and Commands their Team.",
      tiles: [["coa", "Approves COA", "Locked in for the match"], ["coin", "Approves Spending", "Every buy and upgrade", "go"], ["branch.svg", "Takes the Branch", "When the trigger fires"], ["br-command.webp", "Commands their Team", "Commits the day's orders"]]},
    {id: "A2", icon: "seat-a2.svg", name: "Intelligence", short: "Finds the enemy",
      real: "Finds the enemy and tells the commander what it will do next.",
      game: "Directs the drones and the early warning jet, places decoys, and reports enemy movements.",
      tiles: [["rq4.webp", "Directs ISR Assets", "Cover the islands"], ["e3.webp", "Finds Hidden Enemy Assets", "See farther"], ["b-isr.webp", "Tracks Enemy SAM Sites", "Unlocks more sensors"], ["it-decoy.webp", "Identifies Enemy Decoy Systems", "Pattern analysis"]]},
    {id: "A3", icon: "seat-a3.svg", name: "Combat Operations", short: "Runs the fight",
      real: "Runs the fight: who flies, where they go and what they hit.",
      game: "Directs fighters, bombers, CCA Wingmen, and Launches Cruise Missiles",
      tiles: [["f22.webp", "Directs Fighters", "Sweep and cover", "usa"], ["b2.webp", "Directs Bombers", "Strike targets"], ["cca.webp", "Directs Wingman Drones", "Fly with the fighters"], ["jassm.webp", "Launches Cruise Missiles", "Hit from range"]]},
    {id: "DIRMOBFOR", icon: "seat-mob.svg", name: "Director of Mobility Forces", short: "Moves and refuels the force",
      real: "Directs the tankers and airlift that move and refuel the force.",
      game: "Places tankers, flies airlift and lands the garrisons to take islands.",
      tiles: [["kc46.webp", "Tankers", "Stretch fuel range"], ["c17.webp", "Airlift", "Move the force"], ["garrison-usa.webp", "Garrisons", "Take and hold islands", "usa"], ["b-ace.webp", "ACE strips", "USA forward fields"]]},
    {id: "A4/A7", icon: "seat-a4.svg", name: "Logistics and Mission Support", short: "Builds and sustains the bases",
      real: "Keeps the bases running: supply, construction, defense and repair.",
      game: "Builds every building, places the SAMs and repairs cratered runways.",
      tiles: [["b-sqops.webp", "Buildings", "Unlock what you can buy"], ["patriot.webp", "SAMs", "Defend bases and islands"], ["i-crater.webp", "Runway repair", "Get jets flying again"], ["b-depot.webp", "Depots", "More supply each day", "go"]]},
    {id: "A6", icon: "seat-a6.svg", name: "Communication and Cyber", short: "Fights in cyberspace and space",
      real: "Focuses on keeping networks, communications, and cyber operations running in contested environments",
      game: "Tasks the cyber team in offensive and defensive operations, and directs satellite usage.",
      tiles: [["cy-attack.webp", "Offensive Cyber", "Down jets in one cell"], ["cy-protect.webp", "Defensive Cyber", "Save one aircraft"], ["kh11.webp", "Satellite Usage", "See them right now"], ["monitor", "Networks and comms", "Keep the links up"]]},
    {id: "A5/A9", icon: "seat-a5.svg", name: "Plans and Assessment", short: "Plans the fight and measures it",
      real: "Plans the next fight, then measures how the current one is going.",
      game: "Picks the COAs, gives each a scheme of maneuver and recommends one; each day tracks the measures of effectiveness and sets the Main Effort; leads the debrief as the A9.",
      tiles: [["br-coa.webp", "Pick the COAs", "Up to three of six"], ["coa", "Scheme of maneuver", "Hop, sweep, strike, turtle, feint"], ["f-strike.webp", "Sets the Main Effort", "Every day of the fight"], ["br-debrief.webp", "Lead the debrief", "As the A9"]]}
  ];

  var SL = [
    /* 1 title */
    function () {
      return '<div class="slide title"><img class="art in" src="../../shared/card-art/storm-front.webp" alt="">' +
        '<h1 class="in" style="--i:1">Storm Front</h1>' +
        '<div class="sub in" style="--i:2">Training Objective 4.3 &middot; Wargaming</div>' +
        '<div class="vs in" style="--i:3"><img src="' + ART + 'flag-usa.svg" alt=""><span class="u">USA</span><i>vs</i><span class="c">China</span><img src="' + ART + 'flag-china.webp" alt=""></div></div>';
    },
    /* 2 the objective */
    function (n) {
      return '<div class="slide">' + kick("Training Objective", n) +
        '<h2 class="t in" style="--i:1">4.3 Training Objective</h2>' +
        '<div class="quote in" style="--i:2">Apply <mark>wargaming principles</mark> to analyze and solve a tactical problem, through <mark>mission planning</mark>, <mark>COA development</mark>, <mark>execution</mark>, and <mark>debriefing</mark>.' + SRC + "</div>" +
        '<div class="flow">' + tile("plan", "Mission planning", "", 3, "") + arrow(4) +
        tile("coa", "COA development", "", 5, "") + arrow(6) +
        tile("exec", "Execution", "", 7, "") + arrow(8) +
        tile("debrief", "Debriefing", "", 9, "") + "</div></div>";
    },
    /* 3 intent: roles */
    function (n) {
      return '<div class="slide">' + kick("Commander's Intent", n) +
        '<h2 class="t in" style="--i:1">Seven roles on every staff</h2>' +
        '<div class="quote sm in" style="--i:2">All participants will be <mark>assigned specific roles</mark> (e.g., Commander, Ops, Intel) and must have access to relevant reference materials.' + SRC + "</div>" +
        '<div class="roles">' + ROLES.map(function (r, i) {
          return '<div class="role in" style="--i:' + (3 + i) + '"><img src="' + ART + r.icon + '" alt=""><div><b>' + r.id + "</b><em>" + r.name + "</em></div></div>";
        }).join("") + "</div></div>";
    }
  ].concat(ROLES.map(function (r, k) {
    /* 4 to 10: one slide per role */
    return function (n) {
      return '<div class="slide">' + kick("The staff &middot; " + (k + 1) + " of " + ROLES.length, n) +
        '<div class="rhead in" style="--i:1"><img src="' + ART + r.icon + '" alt=""><div><h2 class="t">' + r.id + "</h2><div class=\"rname\">" + r.name + "</div></div></div>" +
        '<div class="rline in" style="--i:2"><span>In the real world</span>' + r.real + "</div>" +
        '<div class="rline game in" style="--i:3"><span>In Storm Front</span>' + r.game + "</div>" +
        '<div class="row pics" style="grid-template-columns:repeat(4,1fr)">' + r.tiles.map(function (t, i) { return tile(t[0], t[1], "", 4 + i, t[3] || ""); }).join("") + "</div></div>";
    };
  }));

  /* how a match runs (Captain Russell, 18 Dec 2026: the brief also walks the phases of the game), after the roles so the earlier slide numbers hold */
  var PHASES = [
    {id: "setup", icon: "people", name: "Set up", lead: "Before day 1 &middot; White Cell",
      line: "Read the packet, join the room, take your seats and try a practice turn.",
      tiles: [["packet-cover.webp", "Scenario packet", "24 hours ahead"], ["way-join.svg", "Join the room", "Code or QR"], ["people", "Take your seats", "4 to 7 per team"], ["way-test.svg", "Guided turn", "Practice, nothing counts", "go"]]},
    {id: "plan", icon: "coa", name: "Mission planning and COA development", lead: "15 to 30 minutes &middot; the A5/A9 leads",
      line: "Read the mission, pick up to three of six courses of action, give each a scheme of maneuver and pick one.",
      tiles: [["plan", "Mission", "A2: what the enemy will do"], ["br-coa.webp", "Pick the COAs", "Extra unit and building"], ["chess", "Scheme of maneuver", "Pre-filled, with options"], ["lead", "Decide", "JFACC locks in COA, backup, trigger", "go"]]},
    {id: "day", icon: "exec", name: "Execution: one day", lead: "10 days &middot; 3 minutes of orders each",
      line: "Every seat orders its own units at the same time. Both sides resolve at once.",
      tiles: [["target", "Give orders", "Right click on the map"], ["coin", "Approve spending", "JFACC: Approve or Deny", "go"], ["bolt", "Commit", "JFACC sends the day"], ["eye", "Watch the day", "Under fog of war"]]},
    {id: "adapt", icon: "adapt", name: "Adapt", lead: "Every day &middot; the whole staff",
      line: "The enemy and the White Cell change the problem. Adjust the plan, not just the moves.",
      tiles: [["i-typhoon.webp", "Injects", "About every other day"], ["branch.svg", "The branch", "Switch when the trigger fires"], ["monitor", "Measures", "A5/A9 tracks them daily"], ["f-strike.webp", "Main effort", "The A5/A9 sets it each day"]]},
    {id: "debrief", icon: "debrief", name: "Debriefing", lead: "After day 10 &middot; the A9 leads",
      line: "The after action review: what happened, why, and what you would do next time.",
      tiles: [["chess", "The result", "The game decides"], ["route", "Plan vs reality", "Scheme over real tracks"], ["fog", "What each side saw", "Replay against the truth"], ["br-debrief.webp", "Went well, didn't", "Team notes, not scored"]]}
  ];
  SL = SL.concat([
    /* 11 overview */
    function (n) {
      return '<div class="slide why">' + kick("How a match runs", n) +
        '<h2 class="t in" style="--i:1">One match, start to finish<small>The same steps as the training objective</small></h2>' +
        '<div class="lede in" style="--i:2">Execution repeats for 10 days: orders, approvals, commit, watch, adapt.</div>' +
        '<div class="flow">' + tile("people", "Set up", "Join and take seats", 2, "") + arrow(3) +
        tile("coa", "Plan", "Mission and COAs", 4, "") + arrow(5) +
        tile("exec", "Execute", "10 days", 6, "go") + arrow(7) +
        tile("debrief", "Debrief", "The after action review", 8, "") + "</div></div>";
    }
  ]).concat(PHASES.map(function (p, k) {
    /* 12 to 16: one slide per phase */
    return function (n) {
      return '<div class="slide">' + kick("How a match runs &middot; " + (k + 1) + " of " + PHASES.length, n) +
        '<div class="rhead in" style="--i:1"><div class="phic">' + ic(p.icon, 1) + '</div><div><h2 class="t">' + p.name + '</h2><div class="rname">' + p.lead + "</div></div></div>" +
        '<div class="rline game in" style="--i:2">' + p.line + "</div>" +
        '<div class="row pics" style="grid-template-columns:repeat(4,1fr)">' + p.tiles.map(function (t, i) { return tile(t[0], t[1], t[2], 3 + i, t[3] || ""); }).join("") + "</div></div>";
    };
  })).concat([
    /* 17 how you win */
    function (n) {
      return '<div class="slide">' + kick("How a match runs", n) +
        '<h2 class="t in" style="--i:1">How you win<small>Most Victory Points (VP) after day 10. The game decides, nothing else.</small></h2>' +
        '<div class="lede in" style="--i:2">No votes and no judges. The White Cell runs the clock and never changes the score.</div>' +
        '<div class="row pics" style="grid-template-columns:repeat(4,1fr)">' +
        tile("garrison-usa.webp", "+1 a day", "Each island you hold", 2, "usa") +
        tile("swords", "Kills", "Half the unit's cost", 3, "") +
        tile("i-crater.webp", "+2 a day", "Enemy Main Base runway cratered", 4, "") +
        tile("garrison-china.webp", "+5 each", "Islands held at the end", 5, "china") + "</div></div>";
    }
  ]);

  var stage = document.getElementById("stage"), dots = document.getElementById("dots"), num = document.getElementById("num");
  var prev = document.getElementById("prevBtn"), next = document.getElementById("nextBtn"), fs = document.getElementById("fsBtn");
  var at = Math.max(0, Math.min(SL.length - 1, (parseInt(location.hash.slice(1), 10) || 1) - 1));
  dots.innerHTML = SL.map(function (_, i) { return '<button type="button" aria-label="Slide ' + (i + 1) + '"></button>'; }).join("");

  function fit() {
    var box = document.getElementById("deck").getBoundingClientRect();
    var k = Math.min(box.width / 1600, box.height / 900) * (document.fullscreenElement ? 1 : 0.96);
    stage.style.transform = "translate(-50%,-50%) scale(" + k + ")";
    stage.style.transformOrigin = "50% 50%";
    stage.style.left = "50%"; stage.style.top = "50%";
  }
  function show(i) {
    at = Math.max(0, Math.min(SL.length - 1, i));
    stage.innerHTML = SL[at](at + 1 + " / " + SL.length);
    [].forEach.call(dots.children, function (b, j) { b.classList.toggle("on", j === at); });
    num.textContent = at + 1 + " of " + SL.length;
    prev.disabled = at === 0; next.disabled = at === SL.length - 1;
    history.replaceState(null, "", "#" + (at + 1));
    HOOK.forEach(function (f) { f(); });
  }
  prev.onclick = function () { show(at - 1); };
  next.onclick = function () { show(at + 1); };
  dots.onclick = function (e) { var b = e.target.closest("button"); if (b) show([].indexOf.call(dots.children, b)); };
  stage.onclick = function () { if (!document.documentElement.classList.contains("editing")) show(at + 1); };
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
  fs.onclick = full;
  document.addEventListener("fullscreenchange", function () { fs.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(fit, 50); });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest("textarea, input, #sfedit")) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " ") { e.preventDefault(); show(at + 1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); show(at - 1); }
    else if (k === "Home") show(0);
    else if (k === "End") show(SL.length - 1);
    else if (k === "f" || k === "F") full();
  });
  /* for edit.js: each slide's id (edits are kept per slide id, so a slide keeps its edits if slides move) */
  var SID = ["title", "objective", "roles"].concat(ROLES.map(function (r) { return "role-" + r.id; }), ["phases"], PHASES.map(function (p) { return "phase-" + p.id; }), ["win"]);
  var HOOK = [];
  window.SFBrief = { stage: stage, id: function () { return SID[at]; }, num: function () { return at + 1; }, onShow: function (f) { HOOK.push(f); } };
  window.addEventListener("resize", fit);
  fit(); show(at);
})();
