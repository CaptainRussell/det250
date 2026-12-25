/* Storm Front intro brief (Captain Russell, 18 Dec 2026; reworked 20 Dec 2026): a quick reference for "What role am I,
   and what can each role do?". The title, the 4.3 Training Objective and the Commander's Intent roles sentence from
   AFROTCI 36-2011 V1 (26 Oct 2026) word for word, one slide per seat with footage of the
   real game showing the seat's key actions, the dual hatted slide, then a snapshot playthrough of the main screens
   (Captain Russell, 24 Dec 2026: real footage, not mock-ups, so the buttons match the game). The clips and their step
   marks are in clips/ (window.SF_CLIPS); after a screen changes, film them again: node tools/storm-front-footage/film.cjs.
   Arrow keys, Space, Page Up/Down or a click move; F is full screen; #<n> opens a slide. */
(function () {
  "use strict";
  var ART = "../art/";
  var S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var IC = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  function ic(k, i) { return '<svg class="draw" style="--i:' + (i || 0) + '" viewBox="0 0 24 24" ' + S + ' aria-hidden="true">' + IC[k] + "</svg>"; }
  /* a phase card with the same photo as the game's three phases screen (Captain Russell, 25 Dec 2026) */
  function photo(k, b, i) { return '<div class="tile ph in" style="--i:' + i + '"><img src="' + ART + k + '.webp" alt=""><b>' + b + "</b></div>"; }
  function arrow(i) { return '<div class="arrow in" style="--i:' + i + '">' + ic("arrow", i) + "</div>"; }
  function kick(txt, n) { return '<div class="kick in"><img src="../../shared/card-art/storm-front.webp" alt="">' + txt + '<span class="pg">' + n + "</span></div>"; }
  var SRC = '<span class="src">AFROTCI 36-2011 Volume 1, 26 Oct 2026 &middot; TO 4.3</span>';

  /* the six seats, the same titles on both sides, in the staff order used everywhere (Captain Russell, 25 Dec 2026):
     JFACC, DIRMOBFOR, A2, A3, A4/A7, A5/A9.
     Each role slide plays the seat's clip (`clip`, a key of SF_CLIPS); its `acts` are the clip's steps. */
  var TONE = {JFACC: "#f1be48", A2: "#3fc1ae", A3: "#a984f0", DIRMOBFOR: "#7bcf6a", "A4/A7": "#d9a15a", "A5/A9": "#b9d45a"};
  var ROLES = [
    {id: "JFACC", icon: "seat-jfacc.svg", clip: "jfacc", name: "Joint Force Air Component Commander",
      real: "Commands the air campaign and approves units, repairs, satellite photos and targets.",
      acts: ["Lock in the COA for the mission", "Read each request from the staff", "Approve or deny, then confirm"]},
    {id: "DIRMOBFOR", icon: "seat-mob.svg", clip: "mob", name: "Director of Mobility Forces",
      real: "Directs the tankers and airlift that move and refuel the force.",
      acts: ["Move the tanker up", "Pick who it refuels", "Load a garrison and lock in the cargo", "Fly to an island and land it there"]},
    {id: "A2", icon: "seat-a2.svg", clip: "a2", name: "Intelligence, Surveillance and Reconnaissance",
      real: "Finds the enemy and tells the commander what it will do next.",
      acts: ["Fly the radar plane: it spots stealth aircraft", "Aim the satellite: the JFACC approves, then the photo is taken", "Track and Target: one enemy stays in sight, and a 55% shot at it becomes 70%", "Pick what a decoy looks like, then move it"]},
    {id: "A3", icon: "seat-a3.svg", clip: "a3", name: "Combat Operations",
      real: "Runs the fight: who flies, where they go and what they hit.",
      acts: ["Send a fighter: Sweep or Hunt", "Fly SEAD to silence a SAM", "Aim a bomber at the SAM", "Watch the day play out"]},
    {id: "A4/A7", icon: "seat-a4.svg", clip: "a4", name: "Logistics and Mission Support",
      real: "Keeps the bases running: supply, construction and defense.",
      acts: ["Lock in each SAM's posture", "Hand out the day's reloads", "Approve the building a seat asks for", "RED HORSE builds an Outpost, which pays 2 supply a day"]},
    {id: "A5/A9", icon: "seat-a5.svg", clip: "a5", name: "Plans and Assessment",
      real: "Leads planning, sets the main effort, picks new talents and leads the debrief.",
      acts: ["Pick and lock in the main effort", "Spend a research point on a talent in Modernization", "Analysis Window: track the fight every day"]}
  ];

  /* no example cadets (Captain Russell, 21 Dec 2026): each seat shows its own icon; the dual hatted slide says Cadet 1 to 4 */
  function face(seat, cls) {
    var r = ROLES.filter(function (x) { return x.id === seat; })[0];
    return '<img class="' + (cls || "face") + ' nf" src="' + ART + (r ? r.icon : "seat-jfacc.svg") + '" alt="">';
  }
  /* a clip and its bar; the steps are the slide's own .acts list */
  function clip(k) {
    var c = (window.SF_CLIPS || {})[k]; if (!c) return "";
    return '<div class="clip" data-clip="' + k + '"><video muted playsinline preload="auto" poster="clips/' + k + ".jpg?v=" + c.v + '" src="clips/' + k + ".mp4?v=" + c.v + '" aria-label="Game footage"></video>' +
      '<div class="ccap"></div><div class="cbar"><button type="button" class="cplay">Pause</button><div class="ctrack">' + c.cues.map(function (q) { return '<i style="left:' + (q[0] / c.len * 100).toFixed(2) + '%"></i>'; }).join("") +
      '<input type="range" min="0" max="' + c.len + '" step="0.05" value="0" aria-label="Position in the clip"></div><button type="button" class="cbig">Bigger</button></div></div>';
  }
  function acts(list, i) { return '<ol class="acts in' + (list.length > 5 ? " many" : "") + '" style="--i:' + i + '">' + list.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ol>"; }

  var SL = [
    /* 1 title */
    function () {
      return '<div class="slide title"><img class="art in" src="../../shared/card-art/storm-front.webp" alt="">' +
        '<h1 class="in" style="--i:1">Storm Front</h1>' +
        '<div class="sub in" style="--i:2">Training Objective 4.3 &middot; Wargaming</div>' +
        '<div class="vs in" style="--i:3"><img src="' + ART + 'flag-usa.webp" alt=""><span class="u">USA</span><i>vs</i><span class="c">China</span><img src="' + ART + 'flag-china.webp" alt=""></div></div>';
    },
    /* 2 the objective */
    function (n) {
      return '<div class="slide">' + kick("Training Objective", n) +
        '<h2 class="t in" style="--i:1">4.3 Training Objective</h2>' +
        '<div class="quote in" style="--i:2">Apply <mark>wargaming principles</mark> to analyze and solve a tactical problem, through <mark>mission planning</mark>, <mark>COA development</mark>, <mark>execution</mark>, and <mark>debriefing</mark>.' + SRC + "</div>" +
        '<div class="flow">' + photo("br-coa", "Mission planning<br>and COA development", 3) + arrow(4) +
        photo("f22", "Execution", 5) + arrow(6) +
        photo("br-debrief", "Debriefing", 7) + "</div></div>";
    },
    /* 3 the six seats */
    function (n) {
      return '<div class="slide">' + kick("Commander's Intent", n) +
        '<h2 class="t in" style="--i:1">Six roles on every staff</h2>' +
        '<div class="quote sm in" style="--i:2">All participants will be <mark>assigned specific roles</mark> (e.g., Commander, Ops, Intel) and must have access to relevant reference materials.' + SRC + "</div>" +
        '<div class="roles">' + ROLES.map(function (r, i) {
          return '<div class="role in" style="--i:' + (3 + i) + ";--st:" + SFTone(r.id) + '"><img src="' + ART + r.icon + '" alt=""><div><b>' + r.id + "</b><em>" + r.name + "</em></div></div>";
        }).join("") + "</div></div>";
    }
  ].concat(ROLES.map(function (r, k) {
    /* 4 to 10: one slide per seat, with its own footage */
    return function (n) {
      return '<div class="slide rs">' + kick("The staff &middot; " + (k + 1) + " of " + ROLES.length, n) +
        '<div class="rgrid"><div class="rleft">' +
        '<div class="rh in" style="--i:1;--st:' + SFTone(r.id) + '"><img src="' + ART + r.icon + '" alt=""><div><h2 class="t">' + r.id + '</h2><div class="rname">' + r.name + "</div></div></div>" +
        '<div class="rreal in" style="--i:3">' + r.real + "</div>" +
        acts(r.acts, 4) + "</div>" +
        '<div class="rright in" style="--i:2">' + clip(r.clip) + "</div></div></div>";
    };
  }));

  /* dual hatted (Captain Russell, 18 and 20 Dec 2026): with 4 to 6 cadets one cadet holds several seats; a click on your other seat in Your staff swaps them */
  var TEAM4 = [["JFACC", "A5/A9"], ["DIRMOBFOR", "A4/A7"], ["A2"], ["A3"]];
  SL.push(function (n) {
    return '<div class="slide rs">' + kick("The staff &middot; dual hatted", n) +
      '<div class="rgrid"><div class="rleft">' +
      '<h2 class="t in" style="--i:1">One cadet, two seats<small>Fewer than 6 players? Some cadets wear two hats.</small></h2>' +
      '<div class="t4 in" style="--i:2"><small>A team of 4</small>' + TEAM4.map(function (g, i) {
        return '<div class="t4r">' + face(g[0], "rf") + "<b>Cadet " + (i + 1) + "</b><span>" + g.map(function (s) { return '<i style="--st:' + SFTone(s) + '">' + s + "</i>"; }).join("+") + "</span></div>";
      }).join("") + "</div>" + acts(["The gold seat is the hat you wear", "Click your other seat to switch hats", "Now you order that seat's units"], 3) + "</div>" +
      '<div class="rright in" style="--i:2">' + clip("dual") + "</div></div></div>";
  });

  /* snapshot playthrough (Captain Russell, 20 Dec 2026): the main screens, playing */
  var SNAP = [
    {id: "plan", title: "Mission planning", line: "Before day 1. Seven steps, led by the A5/A9.",
      acts: ["Mission analysis: the mission and the map", "Modernization: pick your first talent", "Perk: one ability for the whole match", "Main Base: right click its spot", "Build COAs: three plans, one recommended", "Enemy COAs: most likely and most dangerous", "Decision: the JFACC locks in one COA"]},
    {id: "map", title: "The game map", line: "Every seat orders its own units at the same time.",
      acts: ["Victory Points: the most after the last day wins, or destroy the enemy Main Base", "Supply buys units and buildings", "A full XP bar gives a research point", "Left click selects, right click orders", "Force Development: buildings and units", "Modernization: your side's talents"]},
    {id: "fd", title: "Force Development", line: "One window for every building and unit.",
      acts: ["One row per directorate", "Red padlock: it needs a building first", "Add the building to the buy list", "Its approver says yes: A4/A7 for buildings, JFACC for units"]},
    {id: "fog", title: "Fog of war", line: "You only see what your units see.",
      acts: ["The clock runs out: the day resolves", "The jets fly and the fog clears where they see", "Enemies they spot show for the whole staff"]},
    {id: "debrief", title: "The debrief", line: "After the last day the A9 leads the after action review.",
      acts: ["The result, and Victory Points day by day", "The main effort and what it did", "The COA against what happened", "The team: went well, didn't go well"]}
  ];
  SL = SL.concat(SNAP.map(function (p, k) {
    return function (n) {
      return '<div class="slide rs">' + kick("Snapshot playthrough &middot; " + (k + 1) + " of " + SNAP.length, n) +
        '<div class="rgrid"><div class="rleft">' +
        '<h2 class="t in" style="--i:1">' + p.title + "</h2>" +
        '<div class="rreal in" style="--i:2">' + p.line + "</div>" +
        acts(p.acts, 3) + "</div>" +
        '<div class="rright in" style="--i:2">' + clip(p.id) + "</div></div></div>";
    };
  }));
  function SFTone(id) { return TONE[id] || "#f1be48"; }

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
    held = null; next.textContent = "Next"; next.setAttribute("aria-label", "Next slide");
    prev.disabled = at === 0; next.disabled = at === SL.length - 1;
    history.replaceState(null, "", "#" + (at + 1));
    HOOK.forEach(function (f) { f(); });
    startClip();
  }
  /* the footage: it holds on its first frame with no step lit, so the class can take in the scene, and the next click
     (or Next, or an arrow key) starts it (Captain Russell, 25 Dec 2026). Once it plays it starts over by itself, each
     step lights as the clip reaches it, and a click on a step goes to it. A click on the picture pauses. Bigger stays on from slide to slide. */
  var big = false, held = null;   /* held: starts the slide's clip while it still waits on its first frame */
  function startClip() {
    var box = stage.querySelector(".clip"); if (!box) return;
    var c = window.SF_CLIPS[box.getAttribute("data-clip")], v = box.querySelector("video"), play = box.querySelector(".cplay"), bar = box.querySelector("input"), bg = box.querySelector(".cbig"), cap = box.querySelector(".ccap");
    var li = [].slice.call(stage.querySelectorAll(".acts li")), sl = box.closest(".slide"), on = -1, again = null;
    function mark() {
      bar.value = v.currentTime; var n = 0; if (!held) c.cues.forEach(function (q) { if (v.currentTime >= q[0] - .02) n = q[1]; });
      if (n === on) return; on = n;
      li.forEach(function (e, i) { e.classList.toggle("on", i === n - 1); e.classList.toggle("done", i < n - 1); });
      cap.innerHTML = n && li[n - 1] ? "<b>" + n + "</b>" + li[n - 1].innerHTML : "&nbsp;";
    }
    function begin() { held = null; next.disabled = at === SL.length - 1; next.textContent = "Next"; next.setAttribute("aria-label", "Next slide"); }
    function go() { clearTimeout(again); begin(); if (v.ended) v.currentTime = 0; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    function flip() { if (v.paused) go(); else v.pause(); }
    function to(t) { clearTimeout(again); begin(); v.currentTime = t; mark(); }
    function size() { sl.classList.toggle("big", big); bg.textContent = big ? "Smaller" : "Bigger"; }
    function frame() { if (!v.isConnected) { v.pause(); clearTimeout(again); return; } mark(); requestAnimationFrame(frame); }
    ["play", "pause", "ended"].forEach(function (e) { v.addEventListener(e, function () { play.textContent = v.paused ? "Play" : "Pause"; }); });
    v.addEventListener("ended", function () { again = setTimeout(go, 3000); });
    v.addEventListener("click", function () { if (!editing()) flip(); });
    play.onclick = flip; bg.onclick = function () { big = !big; size(); };
    bar.oninput = function () { to(+bar.value); };
    li.forEach(function (e, i) { e.addEventListener("click", function () { if (editing()) return; var q = c.cues.filter(function (q) { return q[1] === i + 1; })[0]; if (q) { to(q[0]); go(); } }); });
    held = go; next.disabled = false; next.textContent = play.textContent = "Play"; next.setAttribute("aria-label", "Play the clip");
    size(); mark(); frame();
  }
  function editing() { return document.documentElement.classList.contains("editing"); }
  prev.onclick = function () { show(at - 1); };
  function forward() { if (held) held(); else show(at + 1); }
  next.onclick = forward;
  dots.onclick = function (e) { var b = e.target.closest("button"); if (b) show([].indexOf.call(dots.children, b)); };
  stage.onclick = function (e) { if (e.target.closest && e.target.closest(".clip, .acts li")) return; if (!editing()) forward(); };
  function full() { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen && document.documentElement.requestFullscreen(); }
  fs.onclick = full;
  document.addEventListener("fullscreenchange", function () { fs.textContent = document.fullscreenElement ? "Exit full screen" : "Full screen"; setTimeout(fit, 50); });
  document.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.target.closest && e.target.closest("textarea, input:not([type=range]), #sfedit")) return;
    var k = e.key;
    if (k === "ArrowRight" || k === "PageDown" || k === " ") { e.preventDefault(); forward(); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); show(at - 1); }
    else if (k === "Home") show(0);
    else if (k === "End") show(SL.length - 1);
    else if (k === "f" || k === "F") full();
  });
  /* for edit.js: each slide's id (edits are kept per slide id, so a slide keeps its edits if slides move) */
  var SID = ["title", "objective", "roles"].concat(ROLES.map(function (r) { return "role-" + r.id; }), ["dual"], SNAP.map(function (p) { return "snap-" + p.id; }));
  var HOOK = [];
  window.SFBrief = { stage: stage, id: function () { return SID[at]; }, num: function () { return at + 1; }, onShow: function (f) { HOOK.push(f); } };
  window.addEventListener("resize", fit);
  fit(); show(at);
})();
