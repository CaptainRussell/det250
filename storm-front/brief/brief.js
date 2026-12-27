/* Storm Front intro brief (Captain Russell, 18 Dec 2026; reworked 20 Dec 2026): a quick reference for "What role am I,
   and what can each role do?". The title, the 4.3 Training Objective and the Commander's Intent roles sentence from
   AFROTCI 36-2011 V1 (26 Oct 2026) word for word, the old paper wargame beside this one, one slide per seat with footage of the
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
     Each role slide plays the seat's clip (`clip`, a key of SF_CLIPS); its `acts` are the jobs that seat holds, one per part of
     the clip, with no numbers or checks since they aren't steps (Captain Russell, 27 Dec 2026). */
  var TONE = {JFACC: "#f1be48", A2: "#3fc1ae", A3: "#a984f0", DIRMOBFOR: "#7bcf6a", "A4/A7": "#d9a15a", "A5/A9": "#b9d45a"};
  var ROLES = [
    {id: "JFACC", icon: "seat-jfacc.svg", clip: "jfacc", name: "Joint Force Air Component Commander",
      real: "Leads the staff and approves new units.",
      acts: ["Commands the team", "Approves the Course of Action", "Controls unit purchases"]},
    {id: "DIRMOBFOR", icon: "seat-mob.svg", clip: "mob", name: "Director of Mobility Forces",
      real: "Moves and refuels the force.",
      acts: ["Positions the tankers", "Decides who gets fuel", "Airlifts troops and engineers", "Keeps the force flying"]},
    {id: "A2", icon: "seat-a2.svg", clip: "a2", name: "Intelligence, Surveillance and Reconnaissance",
      real: "Finds the enemy.",
      acts: ["Scouts with drones", "Directs the satellite", "Deceives with decoys", "Tracks enemy aircraft"]},
    {id: "A3", icon: "seat-a3.svg", clip: "a3", name: "Combat Operations",
      real: "Runs the fight.",
      acts: ["Commands the fighters", "Plans bomber strikes", "Fights for the skies", "Destroys enemy defenses"]},
    {id: "A4/A7", icon: "seat-a4.svg", clip: "a4", name: "Logistics and Mission Support",
      real: "Builds and defends the bases.",
      acts: ["Controls SAM sites", "Builds the bases", "Claims islands with Outposts", "Approves building costs"]},
    {id: "A5/A9", icon: "seat-a5.svg", clip: "a5", name: "Plans and Assessment",
      real: "Leads the plan and the debrief.",
      acts: ["Sets the main effort", "Chooses new talents", "Assesses the fight"]}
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
  function acts(list, i, jobs) { return '<ol class="acts in' + (jobs ? " jobs" : "") + (list.length > 5 ? " many" : "") + '" style="--i:' + i + '">' + list.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ol>"; }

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
    /* 3 the old system, then this one (Captain Russell, 26 Dec 2026): his photo of a paper wargame fills the slide, and the
       next click moves it to the left and brings in the real game, playing the A3 clip's dogfight */
    function (n) {
      var c = (window.SF_CLIPS || {}).a3;
      function card(cls, pic, name, list) { return '<div class="tcard ' + cls + '">' + pic + "<b>" + name + "</b><ul>" + list.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>"; }
      return '<div class="slide tran">' + kick("Wargaming", n) +
        '<h2 class="t in" style="--i:1">From a paper map to Storm Front</h2>' +
        '<div class="tw in" style="--i:2">' +
        card("old", '<img src="old-wargame.webp" alt="Cadets sit around a paper wargame map on the classroom floor">', "Old wargaming system",
          ["One paper map", "Counters moved by hand", "Turns tracked by hand"]) +
        '<div class="tarr"><svg viewBox="0 0 24 24" ' + S + ' aria-hidden="true">' + IC.arrow + "</svg></div>" +
        card("new", c ? '<video muted playsinline preload="auto" poster="clips/a3.jpg?v=' + c.v + '" src="clips/a3.mp4?v=' + c.v + '" aria-label="Storm Front, playing"></video>' : "", "New digital wargame tool",
          ["A live map with fog of war", "Each seat orders its own units", "The game keeps the score"]) +
        "</div></div>";
    },
    /* 4 the random maps (Captain Russell, 27 Dec 2026): the maps roll, where the paper wargame had one */
    function (n) {
      return '<div class="slide rs">' + kick("Wargaming", n) +
        '<div class="rgrid"><div class="rleft">' +
        '<h2 class="t in" style="--i:1">A new map every match</h2>' +
        '<div class="rreal in" style="--i:2">The White Cell rolls it before planning starts.</div>' +
        acts(["East against west", "North against south", "Corner to corner", "Two to four islands", "New island bonuses"], 3) + "</div>" +
        '<div class="rright in" style="--i:2">' + clip("maps") + "</div></div></div>";
    },
    /* 5 the six seats */
    function (n) {
      return '<div class="slide">' + kick("Commander's Intent", n) +
        '<h2 class="t in" style="--i:1">Six roles on every staff</h2>' +
        '<div class="quote sm in" style="--i:2">All participants will be <mark>assigned specific roles</mark> (e.g., Commander, Ops, Intel) and must have access to relevant reference materials.' + SRC + "</div>" +
        '<div class="roles">' + ROLES.map(function (r, i) {
          return '<div class="role in" style="--i:' + (3 + i) + ";--st:" + SFTone(r.id) + '"><img src="' + ART + r.icon + '" alt=""><div><b>' + r.id + "</b><em>" + r.name + "</em></div></div>";
        }).join("") + "</div></div>";
    }
  ].concat(ROLES.map(function (r, k) {
    /* one slide per seat, with its own footage */
    return function (n) {
      return '<div class="slide rs">' + kick("The staff &middot; " + (k + 1) + " of " + ROLES.length, n) +
        '<div class="rgrid"><div class="rleft">' +
        '<div class="rh in" style="--i:1;--st:' + SFTone(r.id) + '"><img src="' + ART + r.icon + '" alt=""><div><h2 class="t">' + r.id + '</h2><div class="rname">' + r.name + "</div></div></div>" +
        '<div class="rreal in" style="--i:3">' + r.real + "</div>" +
        acts(r.acts, 4, true) + "</div>" +
        '<div class="rright in" style="--i:2">' + clip(r.clip) + "</div></div></div>";
    };
  }));

  /* dual hatted (Captain Russell, 18 and 20 Dec 2026): with 4 to 6 cadets one cadet holds several seats; a click on your other seat in Your staff swaps them */
  var TEAM4 = [["JFACC", "A5/A9"], ["DIRMOBFOR", "A4/A7"], ["A2"], ["A3"]];
  SL.push(function (n) {
    return '<div class="slide rs">' + kick("The staff &middot; dual hatted", n) +
      '<div class="rgrid"><div class="rleft">' +
      '<h2 class="t in" style="--i:1">One cadet, two seats<small>With fewer than 6 players</small></h2>' +
      '<div class="t4 in" style="--i:2"><small>A team of 4</small>' + TEAM4.map(function (g, i) {
        return '<div class="t4r">' + face(g[0], "rf") + "<b>Cadet " + (i + 1) + "</b><span>" + g.map(function (s) { return '<i style="--st:' + SFTone(s) + '">' + s + "</i>"; }).join("+") + "</span></div>";
      }).join("") + "</div>" + acts(["Gold is the hat you wear", "Click to switch hats", "Order that seat's units"], 3) + "</div>" +
      '<div class="rright in" style="--i:2">' + clip("dual") + "</div></div></div>";
  });

  /* snapshot playthrough (Captain Russell, 20 Dec 2026): the main screens, playing */
  var SNAP = [
    {id: "plan", title: "Mission planning", line: "Seven steps before day 1.",
      acts: ["Mission analysis", "Modernization", "Perk", "Main Base", "Build COAs", "Enemy COAs", "Decision"]},
    {id: "map", title: "The game map", line: "Every seat orders its units at the same time.",
      acts: ["Victory Points win the match", "Supply buys units and buildings", "XP earns new talents", "Left click selects, right click orders"]},
    {id: "fd", title: "Force Development", line: "Engineers build the buildings. The buildings make your units.",
      acts: ["Open Force Development", "A row for each directorate", "Ask a building for a unit", "The JFACC approves it"]},
    {id: "fog", title: "Fog of war", line: "You only see what your units see.",
      acts: ["The enemy is hidden", "Your units clear the fog", "What they see, everyone sees"]},
    {id: "debrief", title: "The debrief", line: "The A9 leads it after the last day.",
      acts: ["Points by day", "How the fight went", "The plan and what happened", "What the team learned"]}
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
  /* the last slide, so the room knows the brief is over (Captain Russell, 26 Dec 2026) */
  SL.push(function () {
    return '<div class="slide title"><img class="art in" src="../../shared/card-art/storm-front.webp" alt="">' +
      '<h1 class="in" style="--i:1">Questions?</h1></div>';
  });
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
    startTran(); startClip();
  }
  /* old to new: the slide waits on the old photo, and the next click brings in the game, looping the dogfight (the A3 clip's third step to its end) */
  function startTran() {
    var sl = stage.querySelector(".tran"); if (!sl) return;
    var v = sl.querySelector("video"), c = (window.SF_CLIPS || {}).a3, from = c && c.cues[2] ? c.cues[2][0] : 0;
    if (v) {
      v.currentTime = from;
      v.addEventListener("ended", function () { setTimeout(function () { if (v.isConnected) { v.currentTime = from; v.play().catch(function () {}); } }, 2000); });
    }
    held = function () { held = null; sl.classList.add("go"); if (v) v.play().catch(function () {}); };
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
      cap.innerHTML = n && li[n - 1] ? (li[n - 1].closest(".jobs") ? "" : "<b>" + n + "</b>") + li[n - 1].innerHTML : "&nbsp;";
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
  var SID = ["title", "objective", "old-new", "maps", "roles"].concat(ROLES.map(function (r) { return "role-" + r.id; }), ["dual"], SNAP.map(function (p) { return "snap-" + p.id; }), ["questions"]);
  var HOOK = [];
  window.SFBrief = { stage: stage, id: function () { return SID[at]; }, num: function () { return at + 1; }, onShow: function (f) { HOOK.push(f); } };
  window.addEventListener("resize", fit);
  fit(); show(at);
})();
