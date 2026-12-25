/* Storm Front unit shapes (Captain Russell, 22 Dec 2026: the boxed chips were hard to tell apart). One shaded,
   top-down picture per airframe and one per ground system, drawn from code so it stays sharp at any size.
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
var ENG = {redhorse: 1, cneng: 1};
function known(t) { return !!(AIR[SAME[t] || t] || GROUND[t] || t === "patriot" || t === "hq9" || ENG[t]); }
function art(t, turn) {
  var k = SAME[t] || t;
  return AIR[k] ? air(k, turn || 0) : t === "patriot" || t === "hq9" ? GROUND.sam : ENG[t] ? GROUND.eng : GROUND[t] || "";
}
function svg(t, turn, cls) { return known(t) ? '<svg class="ushape' + (cls ? " " + cls : "") + '" viewBox="0 0 100 100" aria-hidden="true">' + art(t, turn) + "</svg>" : ""; }
root.SFShape = {art: art, svg: svg, known: known};
})(typeof window !== "undefined" ? window : globalThis);
