/* Storm Front intro brief (Captain Russell, 18 Dec 2026): the introduction to the wargaming environment.
   The 4.3 Training Objective, Commander's Intent and Additional Information from AFROTCI 36-2011 V1 (26 Oct 2026),
   word for word over a few slides, then three slides on why we wargame. Clear graphics, little text.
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
        '<div class="flow">' + tile("plan", "Mission planning", "Packet, mission and intel", 3, "") + arrow(4) +
        tile("coa", "COA development", "Three courses of action", 5, "") + arrow(6) +
        tile("exec", "Execution", "Day 1 to Day 10", 7, "") + arrow(8) +
        tile("debrief", "Debriefing", "After action review", 9, "") + "</div></div>";
    },
    /* 3 intent: the room and the packets */
    function (n) {
      return '<div class="slide">' + kick("Commander's Intent &middot; 1 of 3", n) +
        '<h2 class="t in" style="--i:1">The room and the packets</h2>' +
        '<div class="quote sm in" style="--i:2">This training should have a <mark>dedicated classroom or briefing room</mark> with sufficient table space to accommodate the wargame for all participants. Cadets must be provided with <mark>pre-prepared scenario packets at least 24 hours in advance</mark>, detailing the operational environment, strategic context, intelligence reports, force laydowns, and clear objectives for all player factions.' + SRC + "</div>" +
        '<div class="row" style="grid-template-columns:repeat(7,1fr)">' +
        tile("table", "Room", "", 3) + tile("clock", "24 hours", "", 4, "go") + tile("globe", "Environment", "", 5) +
        tile("chess", "Strategic context", "", 6) + tile("eye", "Intel reports", "", 7) + tile("laydown", "Force laydowns", "", 8) + tile("target", "Objectives", "", 9) + "</div></div>";
    },
    /* 4 intent: the system and the White Cell */
    function (n) {
      return '<div class="slide">' + kick("Commander's Intent &middot; 2 of 3", n) +
        '<h2 class="t in" style="--i:1">The system and the White Cell</h2>' +
        '<div class="quote sm in" style="--i:2">A <mark>specific wargaming system</mark> (e.g., board game, matrix game, or digital simulation, etc.) will be designated for the event. A <mark>"White Cell,"</mark> composed of cadre or senior cadets, must be established to <mark>adjudicate game turns</mark>, introduce dynamic <mark>"fog of war"</mark> events, and ensure the scenario <mark>progresses</mark> according to the training objectives.' + SRC + "</div>" +
        '<div class="row" style="grid-template-columns:1.2fr 1fr 1fr 1fr">' +
        tile("monitor", "Storm Front", "Our digital simulation", 3, "usa") + tile("scales", "Adjudicate", "The game rolls every shot", 4) +
        tile("i-typhoon.webp", "Fog of war", "Random inject cards", 5, "china") + tile("route", "Progress", "Clock, pace, Day 1 to 10", 6) + "</div></div>";
    },
    /* 5 intent: roles and references */
    function (n) {
      var seats = [["seat-jfacc.svg", "JFACC", "Commander"], ["seat-a3.svg", "A3", "Ops"], ["seat-a2.svg", "A2", "Intel"],
        ["seat-mob.svg", "DIRMOBFOR", "Mobility"], ["seat-a4.svg", "A4/A7", "Logistics"], ["seat-a6.svg", "A6", "Cyber and Space"]];
      return '<div class="slide">' + kick("Commander's Intent &middot; 3 of 3", n) +
        '<h2 class="t in" style="--i:1">Roles and references</h2>' +
        '<div class="quote sm in" style="--i:2">All participants will be <mark>assigned specific roles</mark> (e.g., Commander, Ops, Intel) and must have access to <mark>relevant reference materials</mark>, such as excerpts from key joint and DAF doctrine.' + SRC + "</div>" +
        '<div class="split"><div class="seats">' + seats.map(function (s, i) {
          return '<div class="seat in" style="--i:' + (3 + i) + '"><img src="' + ART + s[0] + '" alt=""><b>' + s[1] + "</b><span>" + s[2] + "</span></div>";
        }).join("") + "</div>" +
        '<div class="row" style="grid-template-columns:1fr;margin:0">' + tile("book", "Reference tab", "Joint and DAF doctrine, in every seat's Guide and the packet", 9, "go") + "</div></div></div>";
    },
    /* 6 additional information 1 */
    function (n) {
      return '<div class="slide">' + kick("Additional Information &middot; 1 of 2", n) +
        '<h2 class="t in" style="--i:1">From knowing to doing</h2>' +
        '<div class="quote sm in" style="--i:2">This objective is designed to move cadets beyond theoretical knowledge of warfighting and into a <mark>dynamic environment where they must apply it</mark>. By engaging in a competitive wargame, cadets are forced to <mark>make decisions under pressure</mark>, <mark>manage limited resources</mark>, <mark>anticipate enemy actions</mark>, and <mark>adapt to unforeseen circumstances</mark>.' + SRC + "</div>" +
        '<div class="row" style="grid-template-columns:repeat(4,1fr)">' +
        tile("clock", "Pressure", "A 3 minute clock", 3) + tile("coin", "Limited resources", "Supply and research points", 4) +
        tile("eye", "The enemy", "Fog of war, hidden orders", 5) + tile("adapt", "The unforeseen", "Injects you can't plan for", 6) + "</div></div>";
    },
    /* 7 additional information 2 */
    function (n) {
      return '<div class="slide">' + kick("Additional Information &middot; 2 of 2", n) +
        '<h2 class="t in" style="--i:1">Why it matters</h2>' +
        '<div class="quote sm in" style="--i:2">This hands-on application develops the <mark>critical thinking, tactical acumen, and decisiveness</mark> required of warrior-minded leaders. It provides a <mark>direct, practical link between doctrinal concepts</mark> and their role in successfully employing warfighting assets, preparing them to <mark>lead in complex operational environments</mark>.' + SRC + "</div>" +
        '<div class="flow">' + tile("bulb", "Critical thinking", "", 3) + tile("target", "Tactical acumen", "", 4) + tile("bolt", "Decisiveness", "", 5) +
        arrow(6) + tile("book", "Doctrine", "", 7, "go") + arrow(8) + tile("f22.webp", "Assets", "", 9, "usa") + arrow(10) + tile("lead", "Lead", "", 11) + "</div></div>";
    },
    /* 8 why 1 */
    function (n) {
      return '<div class="slide why">' + kick("Why we wargame &middot; 1 of 3", n) +
        '<div class="big in" style="--i:1">You never get <em>enough time</em>,<br><em>enough money</em> or <em>the full picture</em>.</div>' +
        '<div class="lede in" style="--i:2">Real staffs decide anyway. A wargame lets you feel that before it counts.</div>' +
        '<div class="row" style="grid-template-columns:repeat(3,1fr)">' +
        tile("clock", "3:00", "on the clock every day", 3) + tile("coin", "20", "supply to start a war", 4) + tile("fog", "Fog of war", "you only see what you scout", 5) + "</div></div>";
    },
    /* 9 why 2 */
    function (n) {
      return '<div class="slide why">' + kick("Why we wargame &middot; 2 of 3", n) +
        '<div class="big in" style="--i:1">Doctrine only matters<br>when you <em>use it</em>.</div>' +
        '<div class="lede in" style="--i:2">Every seat is a real Air Operations Center job. You learn what the A2, A3 and JFACC do by doing it.</div>' +
        '<div class="flow">' + tile("book", "Read it", "Joint and DAF doctrine", 3, "go") + arrow(4) +
        tile("seat-jfacc.svg", "Own a seat", "Six AOC jobs per side", 5) + arrow(6) +
        tile("j20.webp", "Use it", "Against a thinking enemy", 7, "china") + "</div></div>";
    },
    /* 10 why 3 */
    function (n) {
      return '<div class="slide why">' + kick("Why we wargame &middot; 3 of 3", n) +
        '<div class="big in" style="--i:1">Officers lead <em>staffs</em>,<br>not just themselves.</div>' +
        '<div class="lede in" style="--i:2">Plan, fight, adapt, debrief. The same cycle runs every exercise and deployment you will join.</div>' +
        '<div class="flow">' + tile("plan", "Plan", "", 3) + arrow(4) + tile("swords", "Fight", "", 5) + arrow(6) +
        tile("adapt", "Adapt", "", 7) + arrow(8) + tile("debrief", "Debrief", "", 9) + arrow(10) + tile("people", "Lead better", "", 11, "go") + "</div></div>";
    }
  ];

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
  }
  prev.onclick = function () { show(at - 1); };
  next.onclick = function () { show(at + 1); };
  dots.onclick = function (e) { var b = e.target.closest("button"); if (b) show([].indexOf.call(dots.children, b)); };
  stage.onclick = function () { show(at + 1); };
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
  fs.onclick = full;
  document.addEventListener("fullscreenchange", function () { fs.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(fit, 50); });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " ") { e.preventDefault(); show(at + 1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); show(at - 1); }
    else if (k === "Home") show(0);
    else if (k === "End") show(SL.length - 1);
    else if (k === "f" || k === "F") full();
  });
  window.addEventListener("resize", fit);
  fit(); show(at);
})();
