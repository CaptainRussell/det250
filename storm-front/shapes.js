/* Storm Front unit shapes (Captain Russell, 22 Dec 2026: the boxed chips were hard to tell apart). One shaded,
   top-down picture per airframe and one per ground system and building, drawn from code so it stays sharp at any size.
   Used by the game map (ui.js), the day's playback (fx.js) and the brief.
   SFShape.art(type, turn) is svg markup in a 100 x 100 box; the colors are the CSS variables --ua (lit side),
   --ub (shaded side) and --uk (edge), set by the side's class. */
(function (root) {
"use strict";
/* Half an outline, nose to tail: [distance from the centre line, distance from the top]. The other half is its mirror. */
var AIR = {
  f22: [[0,3],[5,22],[10,33],[40,56],[40,66],[15,68],[22,84],[22,92],[6,84],[0,87]],
  f35: [[0,6],[7,22],[13,36],[38,58],[38,68],[16,68],[26,84],[26,91],[7,88],[0,92]],
  j20: [[0,1],[5,19],[7,27],[24,36],[24,42],[9,41],[13,49],[40,72],[40,80],[13,82],[19,95],[6,90],[0,92]],
  j35: [[0,5],[6,20],[12,34],[37,55],[37,64],[14,66],[24,82],[24,89],[7,85],[0,88]],
  b2:  [[0,20],[8,26],[49,61],[43,69],[33,60],[22,72],[11,61],[0,73]],
  h6k: [[0,3],[5,9],[6,30],[13,36],[46,64],[46,71],[12,58],[7,60],[4,82],[19,90],[19,96],[0,94]],
  c17: [[0,3],[6,9],[7,32],[46,50],[46,57],[7,51],[5,80],[23,87],[23,94],[0,91]],
  kc46:[[0,2],[5,9],[6,34],[45,60],[45,66],[6,54],[4,80],[19,88],[19,94],[0,91]],
  e3:  [[0,2],[5,9],[6,34],[45,60],[45,66],[6,54],[4,80],[19,88],[19,94],[0,91]],
  rq4: [[0,12],[5,17],[6,30],[5,43],[48,47],[48,53],[5,54],[3,74],[17,88],[14,92],[0,82]]
};
var SAME = {y20: "c17", yy20: "kc46", kj500: "e3", wz7: "rq4"};
function pts(h, s) { return h.map(function (p) { return (50 + s * p[0]) + " " + p[1]; }); }
function engines(xs, y) { return xs.map(function (q) { return '<rect x="' + (50 + q[0] - 3) + '" y="' + (y + q[1]) + '" width="6" height="13" rx="3" fill="var(--uk)"/><rect x="' + (50 - q[0] - 3) + '" y="' + (y + q[1]) + '" width="6" height="13" rx="3" fill="var(--uk)"/>'; }).join(""); }
var UNDER = {c17: engines([[17, 0], [31, 5]], 30), kc46: engines([[21, 0]], 35), e3: engines([[16, 0], [30, 8]], 33)};
var OVER = {
  kc46: '<path d="M50 88v12" stroke="var(--uk)" stroke-width="7"/><path d="M50 88v11" stroke="#f1be48" stroke-width="4"/>',
  e3: '<ellipse cx="50" cy="59" rx="18" ry="17" fill="var(--uk)"/><ellipse cx="50" cy="59" rx="15.5" ry="14.5" fill="var(--ua)"/><path d="M36 53l28 12" stroke="var(--uk)" stroke-width="5"/>'
};
function air(k, turn) {
  var h = AIR[k], nose = h[0][1];
  return '<g' + (turn ? ' transform="rotate(' + turn + ' 50 50)"' : "") + ">" + (UNDER[k] || "") +
    '<path class="ue" d="M' + pts(h, 1).concat(pts(h, -1).reverse()).join("L") + 'Z" fill="var(--ub)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/>' +
    '<path d="M' + pts(h, -1).join("L") + 'Z" fill="var(--ua)"/><path d="M' + pts(h, 1).join("L") + 'Z" fill="var(--ub)"/>' +
    (k === "rq4" ? "" : '<ellipse cx="50" cy="' + (nose + (k === "b2" ? 12 : 17)) + '" rx="3" ry="6" fill="var(--uk)"/>') + (OVER[k] || "") + "</g>";
}
var WHEELS = '<circle cx="24" cy="80" r="8"/><circle cx="50" cy="80" r="8"/><circle cx="76" cy="80" r="8"/>';
var GROUND = {
  sam: '<path class="ue" d="M10 76V56l8-6h22L70 16l18 14-22 24h24v22z" fill="var(--ub)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/><path d="M12 58l7-6h20l-4 12H12z" fill="var(--ua)"/><path d="M38 54L70 18l9 7-32 34z" fill="var(--ua)"/><g fill="var(--uk)">' + WHEELS + "</g>",
  df26: '<path class="ue" d="M6 76V54h12L84 26l10 10v40z" fill="var(--ub)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/><path d="M14 58L82 28l6 6-68 32z" fill="var(--ua)"/><g fill="var(--uk)">' + WHEELS + "</g>",
  /* the engineer team: a bulldozer from the side, blade forward (24 Dec 2026) */
  eng: '<path class="ue" d="M26 56V24h26l6 20h20v18H26z" fill="var(--ub)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/><path d="M33 31h14l5 17H33z" fill="var(--uk)"/><path d="M56 50h22v7H56z" fill="var(--ua)"/><rect class="ue" x="16" y="62" width="60" height="22" rx="11" fill="var(--ua)" stroke="var(--uk)" stroke-width="6"/><g fill="var(--uk)"><circle cx="29" cy="73" r="4.5"/><circle cx="46" cy="73" r="4.5"/><circle cx="63" cy="73" r="4.5"/></g><path d="M74 66h12" stroke="var(--uk)" stroke-width="7" stroke-linecap="round"/><path class="ue" d="M84 46c8 10 8 24 2 36h9c5-13 5-26-2-36z" fill="var(--ub)" stroke="var(--uk)" stroke-width="5" stroke-linejoin="round"/>',
  /* a decoy still packed up, before the A2 locks in what it looks like: a strapped crate (25 Dec 2026) */
  decoy: '<rect class="ue" x="16" y="28" width="68" height="52" rx="5" fill="var(--ub)" stroke="var(--uk)" stroke-width="6"/><path d="M19 31h62v13H19z" fill="var(--ua)"/><path d="M34 29v50M66 29v50M17 47h66" stroke="var(--uk)" stroke-width="5"/>',
  /* a fishing boat from the side: hull, wheelhouse, mast and boom (Captain Russell's photo, 25 Dec 2026) */
  boat: '<path d="M34 54V14M34 20L14 50M34 20l22 26" fill="none" stroke="var(--uk)" stroke-width="7" stroke-linecap="round"/><path d="M34 54V14M34 20L14 50M34 20l22 26" fill="none" stroke="var(--ua)" stroke-width="2.6" stroke-linecap="round"/><path class="ue" d="M56 56V32h28v24z" fill="var(--ua)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/><path d="M61 38h7v7h-7zM72 38h7v7h-7z" fill="var(--uk)"/><path class="ue" d="M4 50l14 6h76l-6 28H24C14 78 7 66 4 50z" fill="var(--ub)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/><path d="M9 55l9 5h71l-1.6 7H14C12 63 10 59 9 55z" fill="var(--ua)"/>',
  /* a military helmet (Captain Russell, 23 Dec 2026; it was a tent): shell, rim and chin strap */
  garrison: '<path d="M74 62c2 12-4 22-15 26-8 3-17 2-23-3" fill="none" stroke="var(--uk)" stroke-width="12" stroke-linecap="round"/><path d="M74 62c2 12-4 22-15 26-8 3-17 2-23-3" fill="none" stroke="var(--ua)" stroke-width="5" stroke-linecap="round"/><path class="ue" d="M10 52C10 28 28 12 52 12c25 0 40 17 40 42v18c0 3-2 5-5 5H72c-3 0-5-2-6-5-2-8-7-12-15-12H10c-4 0-6-2-6-4s2-4 6-4z" fill="var(--ub)" stroke="var(--uk)" stroke-width="6" stroke-linejoin="round"/><path d="M10 52C10 28 28 12 52 12c9 0 17 2 23 6-22 0-38 12-42 34z" fill="var(--ua)"/><path d="M50 28c6-5 13-3 14 2s6 5 10 9-1 10-8 8-8-5-13-6-8-9-3-13zM74 52c5-2 9 2 8 7s-7 7-10 3-2-8 2-10zM30 30c4-3 8-1 7 3s-7 6-10 4 0-5 3-7z" fill="var(--uk)" opacity=".38"/>'
};
/* Buildings (Captain Russell, 27 Dec 2026: each stands on its own tile), in the same shaded style as the units: seen from the
   front, so what it is reads at a glance. */
function box(d, w) { return '<path class="ue" d="' + d + '" fill="var(--ub)" stroke="var(--uk)" stroke-width="' + (w || 6) + '" stroke-linejoin="round"/>'; }
function lit(d) { return '<path d="' + d + '" fill="var(--ua)"/>'; }
function dark(d) { return '<path d="' + d + '" fill="var(--uk)"/>'; }
var BLDG = {
  /* the Main Base: a headquarters with its control tower, and the runway in front */
  main: box("M4 92V79h92v13z") + '<path d="M12 85.5h12M32 85.5h12M56 85.5h12M76 85.5h12" stroke="var(--ua)" stroke-width="3.5"/>' + box("M44 78V46h50v32z") + lit("M47 49h44v8H47z") + dark("M52 62h8v7h-8zM65 62h8v7h-8zM78 62h8v7h-8z") +
    box("M15 78l4-46h16l4 46z") + lit("M18 75l4-40h5v40z") + box("M7 32L13 12h28l6 20z") + dark("M14 28l4-12h18l4 12z") + lit("M17 26l3-8h6l-1 8zM28 18h7l2 8h-9z") + '<path d="M27 12V3" stroke="var(--uk)" stroke-width="5" stroke-linecap="round"/>',
  /* an Outpost, the Main Base's small cousin: a watchtower and a shelter behind a wall (Captain Russell, 27 Dec 2026) */
  outpost: box("M54 66V52c0-10 8-17 18-17s18 7 18 17v14z") + lit("M58 63V52c0-8 6-13 14-13v7c-5 0-7 3-7 8v9z") + box("M17 66l3-32h18l3 32z") + lit("M21 63l2-26h6v26z") + box("M9 35l5-19h30l5 19z") + dark("M16 31l3-11h20l3 11z") + lit("M19 29l2-7h6l-1 7zM30 22h7l2 7h-9z") + '<path d="M29 16V5" stroke="var(--uk)" stroke-width="5" stroke-linecap="round"/>' +
    box("M4 92V64h12v6h12v-6h12v6h20v-6h12v6h12v-6h12v28z") + lit("M8 74h84v6H8z") + dark("M41 92V80h18v12z"),
  /* a fighter in its shelter */
  sqops: box("M6 86V54C6 30 26 16 50 16s44 14 44 38v32z") + lit("M9 83V54C9 33 27 19 50 19v14C35 33 24 41 24 56v27z") + dark("M24 86V56c0-14 11-23 26-23s26 9 26 23v30z") +
    lit("M50 44l5 12 15 12v5l-15-2-2 8h-6l-2-8-15 2v-5l15-12z"),
  /* two missile bunkers under earth, a missile on top */
  wsa: box("M4 86l12-32h68l12 32z") + lit("M9 83l9-26h32v26z") + dark("M20 86V68h20v18zM60 86V68h20v18z") + box("M16 34l12-9h44l14 9-14 9H28z", 5) + lit("M20 34l10-7h40v7z") + dark("M22 20h8l6 8h-8zM22 48h8l6-8h-8z"),
  /* a windowless operations building under a radome */
  isr: '<circle class="ue" cx="50" cy="34" r="23" fill="var(--ub)" stroke="var(--uk)" stroke-width="6"/>' + lit("M50 14a20 20 0 0 0-20 20c0 7 3 13 8 17 1-18 5-29 12-37z") + '<path d="M29 29h42M50 12v40" stroke="var(--uk)" stroke-width="2.5" opacity=".6"/>' + box("M8 86V54h84v32z") + lit("M11 57h78v9H11z") + dark("M42 86V72h16v14z"),
  /* a dish looking up */
  datalink: box("M34 88l8-30h14l12 30z") + '<path d="M52 44l24-28" stroke="var(--uk)" stroke-width="9" stroke-linecap="round"/><path d="M52 44l24-28" stroke="var(--ua)" stroke-width="3.5" stroke-linecap="round"/>' + box("M16 14C6 34 14 62 38 70c18 6 36 0 46-12z") + lit("M18 19C12 36 20 58 40 65 26 52 20 36 18 19z") + '<circle cx="77" cy="15" r="6.5" fill="var(--ua)" stroke="var(--uk)" stroke-width="4"/>',
  /* a wide hangar, an airlifter's nose and wings in the door */
  amh: box("M4 86V42l46-22 46 22v44z") + lit("M7 83V44l43-21v9L18 47v36z") + dark("M16 86V50h68v36z") + lit("M50 55c7 0 11 6 11 13h20v5H60c-2 5-5 8-10 8s-8-3-10-8H19v-5h20c0-7 4-13 11-13z") + dark("M44 63h12v4H44z"),
  /* two fuel tanks and the pipe between them */
  fuelfarm: '<path d="M30 78h40" stroke="var(--uk)" stroke-width="9"/>' + box("M6 38c0-6 9-10 20-10s20 4 20 10v38c0 6-9 10-20 10S6 82 6 76z") + lit("M9 40c3 4 9 6 17 6v36C17 82 9 80 9 75z") + box("M54 30c0-6 9-10 20-10s20 4 20 10v46c0 6-9 10-20 10s-20-4-20-10z") + lit("M57 32c3 4 9 6 17 6v44c-9 0-17-2-17-7z") + '<path d="M6 38c0 6 9 10 20 10s20-4 20-10M54 30c0 6 9 10 20 10s20-4 20-10" fill="none" stroke="var(--uk)" stroke-width="4"/>',
  /* a phased array radar face on its shelter, missile tubes beside it */
  adsite: box("M8 88V58h84v30z") + lit("M11 61h78v8H11z") + box("M12 60L22 14h34l8 46z") + lit("M18 56l8-37h13v37z") + '<path d="M27 26h26M25 36h30M22 46h36M36 18l-3 40M47 18l4 40" stroke="var(--uk)" stroke-width="2.5" opacity=".55"/>' + box("M66 58V30h10v28zM80 58V30h10v28z", 5) + dark("M22 88V76h14v12zM60 88V76h14v12z"),
  /* a lattice tower with a turning antenna */
  radar: '<path d="M30 90L44 40h12l14 50M36 70h28M40 54h20M36 70l24-16M64 70L40 54" fill="none" stroke="var(--uk)" stroke-width="11" stroke-linejoin="round"/><path d="M30 90L44 40h12l14 50M36 70h28M40 54h20M36 70l24-16M64 70L40 54" fill="none" stroke="var(--ua)" stroke-width="4.5" stroke-linejoin="round"/>' + box("M8 14c26 12 58 12 84 0v18c-26 14-58 14-84 0z") + lit("M12 20c12 5 25 7 38 7v12c-14 0-27-3-38-9z"),
  /* crates stacked on the ramp */
  depot: box("M6 88V56h42v32zM52 88V56h42v32zM28 54V20h44v34z") + lit("M9 59h36v8H9zM55 59h36v8H55zM31 23h38v9H31z") + '<path d="M27 58v28M73 58v28M50 22v30" stroke="var(--uk)" stroke-width="5"/>',
  /* a hangar with a wrench on its door */
  maint: box("M6 88V40l22-20h44l22 20v48z") + lit("M9 85V42l21-19h20v9H34L20 45v40z") + dark("M20 88V46h60v42z") + '<path d="M66 53a11 11 0 0 0-15 13L35 80a5.5 5.5 0 0 0 7 7l15-15a11 11 0 0 0 14-14l-7 7-6-1-1-6z" fill="var(--ua)"/>'
};
var ENG = {redhorse: 1, cneng: 1};
function known(t) { return !!(AIR[SAME[t] || t] || GROUND[t] || t === "patriot" || t === "hq9" || ENG[t] || BLDG[t]); }
function art(t, turn) {
  var k = SAME[t] || t;
  return AIR[k] ? air(k, turn || 0) : t === "patriot" || t === "hq9" ? GROUND.sam : ENG[t] ? GROUND.eng : GROUND[t] || BLDG[t] || "";
}
function svg(t, turn, cls) { return known(t) ? '<svg class="ushape' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' + art(t, turn) + "</svg>" : ""; }
root.SFShape = {art: art, svg: svg, known: known};
})(typeof window !== "undefined" ? window : globalThis);
