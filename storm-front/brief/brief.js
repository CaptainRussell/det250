/* Storm Front intro brief (Captain Russell, 18 Dec 2026; reworked 20 Dec 2026): a quick reference for "What role am I,
   and what can each role do?". The title, the 4.3 Training Objective and the Commander's Intent roles sentence from
   AFROTCI 36-2011 V1 (26 Oct 2026) word for word, one slide per seat and a mock game that
   plays the seat's key actions (mock.js), the dual hatted slide, then a snapshot playthrough of the main screens.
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
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  function ic(k, i) { return '<svg class="draw" style="--i:' + (i || 0) + '" viewBox="0 0 24 24" ' + S + ' aria-hidden="true">' + IC[k] + "</svg>"; }
  function tile(k, b, s, i, cls) { return '<div class="tile in ' + (cls || "") + '" style="--i:' + i + '"><div class="ic">' + (k.indexOf(".") > 0 ? '<img src="' + ART + k + '" alt="">' : ic(k, i)) + "</div><b>" + b + "</b>" + (s ? "<span>" + s + "</span>" : "") + "</div>"; }
  function arrow(i) { return '<div class="arrow in" style="--i:' + i + '">' + ic("arrow", i) + "</div>"; }
  function kick(txt, n) { return '<div class="kick in"><img src="../../shared/card-art/storm-front.webp" alt="">' + txt + '<span class="pg">' + n + "</span></div>"; }
  var SRC = '<span class="src">AFROTCI 36-2011 Volume 1, 26 Oct 2026 &middot; TO 4.3</span>';

  /* the seven seats (the A5/A9 added 18 Dec 2026, last so the earlier slide numbers hold), the same titles on both sides (what each does: SFGuide.GUIDE in guide.js) */
  /* the seven seats, the same titles on both sides, in the order of the role slides (Captain Russell, 20 Dec 2026:
     A2, A3, DIRMOBFOR, A4/A7, A6, A5/A9, then the JFACC last, since it approves what the others asked for).
     Each role slide plays its own mock game (mock.js, key `mock`) beside the seat's duties. */
  var ROLES = [
    {id: "A2", icon: "seat-a2.svg", mock: "a2", name: "Intelligence",
      real: "Finds the enemy and tells the commander what it will do next.",
      acts: ["Fly the ISR drone to find the enemy", "Move the E-3G: it sees 3 cells", "Designate up to 2 targets: a 70% strike becomes 85%", "Move a decoy over land: the enemy sees a real unit"]},
    {id: "A3", icon: "seat-a3.svg", mock: "a3", name: "Combat Operations",
      real: "Runs the fight: who flies, where they go and what they hit.",
      acts: ["Send a fighter: Sweep or Hunt", "Fly SEAD to silence a SAM", "Aim a bomber at the SAM", "Watch the day play out"]},
    {id: "DIRMOBFOR", icon: "seat-mob.svg", mock: "mob", name: "Director of Mobility Forces",
      real: "Directs the tankers and airlift that move and refuel the force.",
      acts: ["Move the tanker up", "Refuel the fighter and the bomber", "Lock in a garrison as cargo, then land it: it holds the island the next day"]},
    {id: "A4/A7", icon: "seat-a4.svg", mock: "a4", name: "Logistics and Mission Support",
      real: "Keeps the bases running: supply, construction and defense.",
      acts: ["Lock in each SAM's posture", "Hand out the day's reloads", "Approve the building a seat asks for", "Place an Outpost: 2 supply a day"]},
    {id: "A6", icon: "seat-a6.svg", mock: "a6", name: "Communication and Cyber",
      real: "Keeps networks and communications running, and fights in cyberspace and space.",
      acts: ["Pick the satellite", "Aim it at a patch of hexes", "Once the JFACC approves, the photo shows the enemy there now", "Cyber Attack: enemy SAMs in that area go offline for the day"]},
    {id: "A5/A9", icon: "seat-a5.svg", mock: "a5", name: "Plans and Assessment",
      real: "Leads planning, sets the main effort each day and leads the debrief.",
      acts: ["Pick and lock in the main effort", "Approve research requests", "Analysis Window: track the fight every day"]},
    {id: "JFACC", icon: "seat-jfacc.svg", mock: "jf", name: "Joint Force Air Component Commander",
      real: "Commands the air campaign and approves units, repairs and A6 tasks.",
      acts: ["Lock in the COA for the mission", "Read each request from the staff", "Approve or deny, then confirm"]}
  ];

  /* no example cadets (Captain Russell, 21 Dec 2026): each seat shows its own icon; the dual hatted slide says Cadet 1 to 4 */
  function face(seat, cls) {
    var r = ROLES.filter(function (x) { return x.id === seat; })[0];
    return '<img class="' + (cls || "face") + ' nf" src="' + ART + (r ? r.icon : "seat-jfacc.svg") + '" alt="">';
  }
  if (window.SFMock) ROLES.forEach(function (r) { SFMock.face(r.id, function () { return '<span class="mface">' + face(r.id, "mf") + "</span>"; }); });
  var M = function (k, seat, cls) { return window.SFMock ? SFMock.html(k, seat, cls) : ""; };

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
        '<div class="flow">' + tile("plan", "Mission planning", "", 3, "") + arrow(4) +
        tile("coa", "COA development", "", 5, "") + arrow(6) +
        tile("exec", "Execution", "", 7, "") + arrow(8) +
        tile("debrief", "Debriefing", "", 9, "") + "</div></div>";
    },
    /* 3 the seven seats */
    function (n) {
      return '<div class="slide">' + kick("Commander's Intent", n) +
        '<h2 class="t in" style="--i:1">Seven roles on every staff</h2>' +
        '<div class="quote sm in" style="--i:2">All participants will be <mark>assigned specific roles</mark> (e.g., Commander, Ops, Intel) and must have access to relevant reference materials.' + SRC + "</div>" +
        '<div class="roles">' + ROLES.map(function (r, i) {
          return '<div class="role in" style="--i:' + (3 + i) + ";--st:" + SFTone(r.id) + '"><img src="' + ART + r.icon + '" alt=""><div><b>' + r.id + "</b><em>" + r.name + "</em></div></div>";
        }).join("") + "</div></div>";
    }
  ].concat(ROLES.map(function (r, k) {
    /* 4 to 10: one slide per seat, with its own mock game */
    return function (n) {
      return '<div class="slide rs">' + kick("The staff &middot; " + (k + 1) + " of " + ROLES.length, n) +
        '<div class="rgrid"><div class="rleft">' +
        '<div class="rh in" style="--i:1;--st:' + SFTone(r.id) + '"><img src="' + ART + r.icon + '" alt=""><div><h2 class="t">' + r.id + '</h2><div class="rname">' + r.name + "</div></div></div>" +
        '<div class="rreal in" style="--i:3">' + r.real + "</div>" +
        '<ol class="acts in" style="--i:4">' + r.acts.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ol></div>" +
        '<div class="rright in" style="--i:2">' + M(r.mock, r.id) + "</div></div></div>";
    };
  }));

  /* dual hatted (Captain Russell, 18 and 20 Dec 2026): with 4 to 6 cadets one cadet holds several seats; a hat switch in the top bar swaps them */
  var TEAM4 = [["JFACC", "A5/A9"], ["A2", "A6"], ["A3"], ["DIRMOBFOR", "A4/A7"]];
  var HATS = {A2: [["rq4.webp", "ISR drones"], ["e3.webp", "E-3G Sentry"], ["it-decoy.webp", "Decoys"]],
    A6: [["kh11.webp", "Satellite photo"], ["cy-attack.webp", "Cyber Attack"], ["cy-protect.webp", "Cyber Protection"]]};
  SL.push(function (n) {
    return '<div class="slide rs">' + kick("The staff &middot; dual hatted", n) +
      '<div class="rgrid"><div class="rleft">' +
      '<h2 class="t in" style="--i:1">One cadet, two seats<small>4 to 6 players? Some cadets wear two hats.</small></h2>' +
      '<div class="t4 in" style="--i:2"><small>A team of 4</small>' + TEAM4.map(function (g, i) {
        return '<div class="t4r">' + face(g[0], "rf") + "<b>Cadet " + (i + 1) + "</b><span>" + g.map(function (s) { return '<i style="--st:' + SFTone(s) + '">' + s + "</i>"; }).join("+") + "</span></div>";
      }).join("") + "</div></div>" +
      '<div class="rright in" style="--i:2"><div class="mock hatbox" data-hat="A2">' +
      '<div class="mbar"><div class="mwho"><span class="mface">' + face("A2", "mf") + '<span>Cadet 2</span></span></div>' +
      '<div class="hat" role="group" aria-label="Seat"><button type="button" data-h="A2" aria-pressed="true">A2</button><button type="button" data-h="A6" aria-pressed="false">A6</button></div>' +
      '<div class="mres"><span class="hint">Tap to switch hats</span></div></div>' +
      '<div class="mcur"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 2v18l4.6-4.2 3.1 6.6 3-1.4-3.1-6.5H18z"/></svg></div>' +
      ["A2", "A6"].map(function (s) {
        var r = ROLES.filter(function (x) { return x.id === s; })[0];
        return '<div class="hatp" data-p="' + s + '" style="--st:' + SFTone(s) + '"><div class="hbig"><img src="' + ART + r.icon + '" alt=""><div><small>Wearing the hat of</small><b>' + s + "</b><span>" + r.name + "</span></div></div>" +
          '<small class="hlab">Actions available</small><div class="hacts">' + HATS[s].map(function (h) { return '<div class="ha"><img src="' + ART + h[0] + '" alt=""><b>' + h[1] + "</b></div>"; }).join("") + "</div></div>";
      }).join("") + "</div></div></div></div>";
  });

  /* snapshot playthrough (Captain Russell, 20 Dec 2026): the main screens, playing */
  var SNAP = [
    {id: "plan", title: "Mission planning", line: "Before day 1. Seven steps, led by the A5/A9.",
      acts: ["Mission analysis: the mission and the map", "Traits: what each side does best", "Main Base: pick its spot", "Build COAs: three plans, one recommended", "Enemy COAs: most likely and most dangerous", "Perk: one ability for the whole match", "Decision: the JFACC locks in one COA"]},
    {id: "map", title: "The game map", line: "10 days. Every seat orders its own units at the same time.",
      acts: ["Victory Points: most after day 10 wins", "Supply buys units and buildings", "Research points buy upgrades", "Left click selects, right click orders", "Force Development: everything you can buy"]},
    {id: "fd", title: "Force Development", line: "One window for every building, unit and upgrade.",
      acts: ["One row per directorate", "Buildings unlock units and research", "Ask for it, then the approver decides", "Approvers: A4/A7, JFACC and A5/A9"]},
    {id: "fog", title: "Fog of war", line: "You only see what your units see.",
      acts: ["The clock runs out: the day resolves", "The jets fly and the fog clears where they see", "Enemies they spot show for the whole staff"]},
    {id: "debrief", title: "The debrief", line: "After day 10 the A9 leads the after action review.",
      acts: ["The result: the game decides", "Victory Points day by day", "The plan against what happened", "Went well, didn't go well"]}
  ];
  SL = SL.concat(SNAP.map(function (p, k) {
    return function (n) {
      return '<div class="slide rs">' + kick("Snapshot playthrough &middot; " + (k + 1) + " of " + SNAP.length, n) +
        '<div class="rgrid"><div class="rleft">' +
        '<h2 class="t in" style="--i:1">' + p.title + "</h2>" +
        '<div class="rreal in" style="--i:2">' + p.line + "</div>" +
        '<ol class="acts in" style="--i:3">' + p.acts.map(function (a) { return "<li>" + a + "</li>"; }).join("") + "</ol></div>" +
        '<div class="rright in" style="--i:2">' + M(p.id, "", "snap s-" + p.id) + "</div></div></div>";
    };
  }));
  function SFTone(id) { return (window.SFMock && SFMock.TONE[id]) || "#f1be48"; }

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
    if (window.SFMock) SFMock.stop();
    stopHat();
    stage.innerHTML = SL[at](at + 1 + " / " + SL.length);
    [].forEach.call(dots.children, function (b, j) { b.classList.toggle("on", j === at); });
    num.textContent = at + 1 + " of " + SL.length;
    prev.disabled = at === 0; next.disabled = at === SL.length - 1;
    history.replaceState(null, "", "#" + (at + 1));
    HOOK.forEach(function (f) { f(); });
    if (window.SFMock) SFMock.start(stage, function () { HOOK.forEach(function (f) { f(); }); });
    startHat();
  }
  /* the dual hatted slide: a cursor clicks the other hat every few seconds; a click picks one and holds it a while */
  var hatT = null;
  function stopHat() { clearInterval(hatT); clearTimeout(hatT); hatT = null; var c = stage.querySelector(".hatbox .mcur"); if (c) c.classList.remove("on"); }
  function setHat(box, s) {
    box.setAttribute("data-hat", s);
    [].forEach.call(box.querySelectorAll(".hat button"), function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-h") === s ? "true" : "false"); });
  }
  function startHat() {
    var box = stage.querySelector(".hatbox"); if (!box) return;
    box.querySelector(".hat").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; e.stopPropagation();
      setHat(box, b.getAttribute("data-h")); stopHat(); hatT = setTimeout(function () { autoHat(box); }, 8000);
    });
    autoHat(box);
  }
  function autoHat(box) {
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    /* a cursor glides to the other hat and clicks it (Captain Russell, 21 Dec 2026) */
    var cur = box.querySelector(".mcur");
    function aim(b) {
      var a = box.getBoundingClientRect(), k = a.width / box.offsetWidth || 1, r = b.getBoundingClientRect();
      return [(r.left - a.left) / k + r.width / k / 2, (r.top - a.top) / k + r.height / k / 2 + 4];
    }
    function step() {
      var to = box.getAttribute("data-hat") === "A2" ? "A6" : "A2", b = box.querySelector('.hat button[data-h="' + to + '"]'), p = aim(b);
      cur.classList.add("on"); cur.style.transform = "translate(" + p[0] + "px," + p[1] + "px)";
      hatT = setTimeout(function () {
        var r = document.createElement("i"); r.className = "rip"; r.style.left = p[0] + "px"; r.style.top = p[1] + "px"; box.appendChild(r);
        setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 900);
        setHat(box, to); hatT = setTimeout(step, 2600);
      }, 900);
    }
    hatT = setTimeout(step, 1200);
  }
  prev.onclick = function () { show(at - 1); };
  next.onclick = function () { show(at + 1); };
  dots.onclick = function (e) { var b = e.target.closest("button"); if (b) show([].indexOf.call(dots.children, b)); };
  stage.onclick = function (e) { if (e.target.closest && e.target.closest(".hat")) return; if (!document.documentElement.classList.contains("editing")) show(at + 1); };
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
  var SID = ["title", "objective", "roles"].concat(ROLES.map(function (r) { return "role-" + r.id; }), ["dual"], SNAP.map(function (p) { return "snap-" + p.id; }));
  var HOOK = [];
  window.SFBrief = { stage: stage, id: function () { return SID[at]; }, num: function () { return at + 1; }, onShow: function (f) { HOOK.push(f); } };
  window.addEventListener("resize", fit);
  fit(); show(at);
})();
