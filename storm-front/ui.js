/* Storm Front: the map, the left pane, the right tabs, the strip under the map and every window, shared by the one-screen
   Test Game (test/), the White Cell console (host/), every seat's screen (play/) and practice mode (practice/), so they all
   draw the game the same way. Notes by topic: NOTES.md.

   SFUI.make(cfg) -> {drawMap(), drawPanel(), sel, pick, hl, clearPick(), ...}
   What the page gives it:
   cfg.els          {map, panel, sel, cmd, log}: the map, the right panel, the left pane, the tabs, and the written log
   cfg.state()      a game state: the whole game (test page, host) or E.stateFromView(view) on a seat. Nothing in here
                    reads it straight: st() and view() below lay the morning over what hasn't played yet
   cfg.view()       that side's view (fog), or null for the White Cell's whole truth
   cfg.side()       "usa" | "china" | null
   cfg.orders()     the side's orders being edited (the same shape as SFEngine.validate takes)
   cfg.allOrders()  White Cell only: {usa, china} drafts, so the map shows both sides' planned moves
   cfg.can(u)       may this screen order unit u
   cfg.team         the team order fields this screen may set (SFEngine.SEATS lists each seat's)
   cfg.seats()      the seats this screen plays, for the wording and for whose notes it shows; cfg.seatNote(id) a word after a
                    seat's name; cfg.seatFace(side, id, px) who holds a seat; cfg.guideSeats() which Guide tabs are yours
   cfg.autoApprove(by)  practice mode: stand in for an approver nobody plays
   cfg.changed(p)   called after an edit with what changed: {units:{id:order|null}} or {team:{field:value}}
   cfg.satShot(sd, at)  take the satellite photo (the host does it in a match)
   cfg.locked()     true when orders can't change (a day playing, the game over); cfg.look() true while a staff may only look
                    (before day 1), and cfg.lookNo() when it tries to order
   cfg.events()     the last day's events
   cfg.panelTop(), cfg.panelEnd()  extra html in the right panel; cfg.onPanel(act, el) its buttons
   cfg.panelOnly()  html that replaces the whole panel, or null
   cfg.mapNotes()   key notes for the strip under the map; cfg.focusNote() a line under the main efforts
   cfg.logName()    the written log's tab name
   cfg.mapClick(x, y)  true when the page took the click; cfg.overlayExtra(cell) an extra svg over the map (the COA's arrows)
   cfg.coaCard(), cfg.coaOn(), cfg.coaOff()  the COA on the live map (plan.js); cfg.tree() the talent tree while planning
   cfg.pin(x, y), cfg.pinSeat(), cfg.pinName()  drop a pin, and whose it is
   cfg.after()      called after every redraw
   cfg.picked       a unit id to start selected
   cfg.request(entry), cfg.requests(), cfg.requestDone(id)  the older way to ask the A4/A7 for a purchase; no screen offers it now */
(function (root) {
"use strict";
var E = root.SFEngine, U = E.UNITS, SC = E.SCENARIO, NAME = E.SIDE_NAME;
/* the White Cell's match length slider, on the console and in test mode (Captain Russell, 25 Dec 2026) */
function daysRow(n) {
  return '<div class="mrow days"><span>Days</span><label><input type="range" data-act="days" min="' + E.DAYS.min + '" max="' + E.DAYS.max + '" step="1" value="' + n + '" aria-label="Days in the match"><output class="tnum">' + n + "</output></label></div>";
}
if (typeof document !== "undefined") document.addEventListener("input", function (e) {
  if (e.target.matches && e.target.matches('input[data-act="days"]')) e.target.parentNode.querySelector("output").textContent = e.target.value;
});
/* a small closed padlock for locked build tiles (the tech tree, 16 Dec 2026) */
/* One mark for each currency across the game (Captain Russell, 20 Dec 2026): a gold $ coin for supply and a beaker for
   research points, wherever a cost, a gain or a balance shows. */
var BEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v6.2L4.6 18.4A1.8 1.8 0 0 0 6.2 21h11.6a1.8 1.8 0 0 0 1.6-2.6L14 9.2V3"/><path d="M7 15.5h10" /><circle cx="10.5" cy="18" r=".9" fill="currentColor" stroke="none"/><circle cx="13.8" cy="17" r=".7" fill="currentColor" stroke="none"/></svg>';
var SUP_I = '<i class="ico-sup" aria-hidden="true">$</i>', RP_I = '<i class="ico-rp" aria-hidden="true">' + BEAKER + "</i>";
/* Victory Points have their own mark too (Captain Russell, 22 Dec 2026): a shield with a trophy, blue for the USA and red
   for China (his colors for this mark only; China's units stay orange), slate where no side is meant. vpi() is the mark,
   vpAmt() a number with it, vpx() swaps "+2 VP", "8 Victory Points" and "VP" in already escaped text for the mark. */
var VP_PATHS = '<path class="vps" d="M12 1.2 21.6 4v8.2c0 5.4-4.2 8.8-9.6 10.8-5.4-2-9.6-5.4-9.6-10.8V4z"/><path class="vph" d="M8.2 6.6H5.8c0 2.5.9 3.9 2.7 4.2M15.8 6.6h2.4c0 2.5-.9 3.9-2.7 4.2"/><path class="vpt" d="M7.8 5.2h8.4v4.6a4.2 4.2 0 0 1-3.1 4v1.9h2.2v2.1H8.7v-2.1h2.2v-1.9a4.2 4.2 0 0 1-3.1-4z"/>';
var vpFn = null;
function vpSide(s) { return s || (vpFn && vpFn()) || ""; }
function vpi(s, quiet) { return '<i class="ico-vp ' + vpSide(s) + '"' + (quiet ? ' aria-hidden="true"' : ' role="img" aria-label="Victory Points"') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + VP_PATHS + "</svg></i>"; }
function vpAmt(n, s) { return '<span class="amt vpa">' + vpi(s) + "<b>" + n + "</b></span>"; }
function vpx(html, s) {
  return ecx(html).replace(/([+\-\u2212]?\d+) (?:VP|Victory Points)\b/g, function (m, n) { return vpAmt(n, s); }).replace(/\bVP\b/g, function () { return vpi(s); });
}
/* Supply and research points read the same way (Captain Russell, 22 Dec 2026: the icon instead of the words): ecx() swaps
   "+2 supply", "3 research points" and "4 RP" in finished markup for the coin or beaker and the number. Tags, and text a
   person can edit or pick from a list, are left alone. */
var ECX = /<(textarea|option|title)\b[\s\S]*?<\/\1>|<[^>]*>|([+\-\u2212]?\d+)( (?:more|extra|less))? (?:(supply)(?! (?:cache|stockpile|depot))|research points?|RP|research(?= a day))\b/g;
function ecx(html) {
  return String(html).replace(ECX, function (m, tag, n, w, sup) { return n == null ? m : '<span class="amt eca' + (sup ? "" : " rp") + '" role="img" aria-label="' + n + (sup ? " supply" : " research points") + '">' + (sup ? SUP_I : RP_I) + "<b>" + n + "</b></span>" + (w || ""); });
}
/* The XP bar: ten to a research point, in segments so a glance counts them (Captain Russell, 25 Dec 2026) */
function xpBar(n) {
  var h = ""; for (var i = 0; i < E.XP.bar; i++) h += "<i" + (i < n ? ' class="on"' : "") + "></i>";
  return '<span class="xpb" role="img" aria-label="' + n + " of " + E.XP.bar + ' XP"><span class="xps">' + h + "</span><b>" + n + "/" + E.XP.bar + " XP</b></span>";
}
function amt(n, res, sign) { return '<span class="amt' + (res ? " rp" : "") + '" aria-label="' + (sign && n > 0 ? "plus " : "") + n + (res ? " research point" + (Math.abs(n) === 1 ? "" : "s") : " supply") + '">' + (res ? RP_I : SUP_I) + "<b>" + (sign && n > 0 ? "+" : "") + n + "</b></span>"; }
/* Force Development's mark: a branching tech tree (Captain Russell, 20 Dec 2026) */
/* Modernization's mark: chevrons going up */
var MOD_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 27l9-8 9 8M7 19l9-8 9 8M7 11l9-8 9 8"/></svg>';
var TREE_SVG = '<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 25v-7M16 18l-8-6M16 18l8-6M8 12V9M24 12V9M8 12l-4-3M24 12l4-3"/><circle cx="16" cy="27" r="2.6" fill="currentColor"/><circle cx="16" cy="18" r="2.2" fill="currentColor"/><circle cx="8" cy="12" r="2" fill="currentColor"/><circle cx="24" cy="12" r="2" fill="currentColor"/><circle cx="8" cy="6.5" r="2.2"/><circle cx="24" cy="6.5" r="2.2"/><circle cx="3.5" cy="8" r="1.8"/><circle cx="28.5" cy="8" r="1.8"/></svg>';
var FUEL_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M2.5 21h14M4 10h11"/><path d="M15 8h1.5a2 2 0 0 1 2 2v6.5a1.5 1.5 0 0 0 3 0V8.5L19 6"/></svg>';
var LOCK_SVG = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><rect x="3" y="7" width="10" height="7.5" rx="1.5" fill="currentColor"/><path d="M5.2 7V5a2.8 2.8 0 0 1 5.6 0v2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
var SEAT_NAME = {}; E.SEATS.forEach(function (s) { SEAT_NAME[s.id] = s.name; });

function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function sec(p) { return E.placeOf(p[0], p[1]); }
/* Pictures (art/, beside this file). */
var SF_ROLES = (root.SF_DATA && root.SF_DATA.ROLES) || [];
var ART = (root.SF_DATA && root.SF_DATA.ART) || {}, ART_BASE = (function () {
  var c = root.document && root.document.currentScript; return c && c.src ? c.src.replace(/ui\.js(\?.*)?$/, "art/") : "../art/"; })();
function pick(v, side) { return v && typeof v === "object" ? v[side] : v; }
/* main effort focus areas use their own drawn icons (Captain Russell, 13 Dec 2026), art/f-<key>.webp, his photos since 18 Dec 2026 */
/* each side has its own main effort photos (Captain Russell, 24 Dec 2026): f-<key>.webp is the USA's, f-<key>-china.webp China's */
function focusArt(f, side) { return "f-" + f.k + (side === "china" ? "-china" : "") + ".webp"; }
function unitArt(type, side) { return pick((ART.unitArt || {})[type], side) || type; }
function img(name, cls, alt) {
  return name ? '<img class="' + (cls || "") + '" src="' + ART_BASE + name + (/\.\w+$/.test(name) ? "" : ".webp") + '" alt="' + esc(alt || "") + '" loading="lazy" decoding="async">' : "";
}
/* a seat the computer plays: a robot in place of a cadet's face (Captain Russell, 24 Dec 2026) */
function robot(px) { return '<img class="robo" src="' + ART_BASE + 'robot.svg" alt="" width="' + px + '" height="' + px + '">'; }
function banner(type, side, tag) {
  var n = unitArt(type, side); if (!n) return "";
  return '<figure class="uart' + ((ART.emblem || {})[type] ? " emblem" : "") + '">' + img(n, "", U[type] ? U[type].name : "") + (tag ? "<figcaption>" + esc(tag) + "</figcaption>" : "") + "</figure>";
}
function buyArt(info, side) {
  if (!info) return null;
  if (info.kind === "unit") return unitArt(info.k, side);
  if (info.kind === "bld") return pick((ART.buildings || {})[info.k], side);
  if (info.kind === "item") return pick((ART.items || {})[info.k], side);
  if (info.kind === "upg") return upgArt(info.k);
  return null;
}
/* a talent's own picture: a file name, or a unit's picture (Captain Russell, 25 Dec 2026) */
function upgArt(k) { var q = (E.UPGRADES || {})[k]; return q ? (U[q.art] ? unitArt(q.art, q.side) : q.art) : null; }
function seatArt(id) { return (ART.seats || {})[id]; }
/* One color per staff seat (the same tones as the seat icons), so every arrow and target ring on the map shows
   whose order it is (Captain Russell, 19 Dec 2026). */
var SEAT_TONE = {JFACC: "#f1be48", A2: "#3fc1ae", A3: "#a984f0", DIRMOBFOR: "#7bcf6a", "A4/A7": "#d9a15a", A5: "#b9d45a"};
var SEAT_KEY = {JFACC: "jf", A2: "a2", A3: "a3", DIRMOBFOR: "mob", "A4/A7": "a4", A5: "a5"};
function seatTone(id) { return SEAT_TONE[id] || "#f1be48"; }
/* A map pin in a seat's color, shared by the game map and the planning maps (plan.js): three pulses (3.6 s; the last
   fades out), then the pin fades away (Captain Russell, 20 Dec 2026: it froze). */
var PIN_MS = 3800;
/* The coordinates around a map (Captain Russell, 1 Jan 2027): letters along the top and bottom, numbers down both
   sides, in cell units like the island names. A letter sits over its own tile in the row next to it. */
function coordFrame() {
  var E = SFEngine, SC = E.SCENARIO, h = "", i;
  for (i = 0; i < SC.w; i++) { var l = E.coord(i, 0).charAt(0);
    h += '<b class="crx xt" data-cx="' + i + '" style="--ix:' + E.hexMid(i, 0)[0] + '">' + l + '</b><b class="crx xb" data-cx="' + i + '" style="--ix:' + E.hexMid(i, SC.h - 1)[0] + '">' + l + "</b>"; }
  for (i = 0; i < SC.h; i++) h += ["crx yl", "crx yr"].map(function (k) { return '<b class="' + k + '" data-cy="' + i + '" style="--iy:' + E.hexMid(0, i)[1] + '">' + (SC.h - i) + "</b>"; }).join("");
  return '<div class="coords" aria-hidden="true">' + h + "</div>";
}
/* light the letter and number of the tile at (x, y), and name it on the tile itself */
function coordAt(map, x, y) {
  var f = map && map.querySelector(".coords"); if (!f) return;
  [].forEach.call(f.querySelectorAll(".on"), function (q) { q.classList.remove("on"); });
  var n = f.querySelector(".cnow"); if (n) n.remove();
  if (x == null) return;
  [].forEach.call(f.querySelectorAll('[data-cx="' + x + '"],[data-cy="' + y + '"]'), function (q) { q.classList.add("on"); });
  var m = SFEngine.hexMid(x, y); f.insertAdjacentHTML("beforeend", '<i class="cnow" style="--ix:' + m[0] + ";--iy:" + SFEngine.hexTop(x, y) + '">' + SFEngine.coord(x, y) + "</i>");
}
function makePin(x, y, seat, name) {
  var el = document.createElement("div"); el.className = "mpin"; el.style.setProperty("--st", seatTone(seat));
  el.innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C12 31 2 18.5 2 11a10 10 0 0 1 20 0c0 7.5-10 20-10 20z"/><circle cx="12" cy="11" r="4"/></svg>' +
    '<span>' + SFEngine.coord(x, y) + " · " + esc((SEAT_NAME[seat] || seat || "").split(" /")[0] + (name ? " · " + name : "")) + "</span>";
  el.setAttribute("role", "status"); el.setAttribute("aria-label", "Pin from " + (SEAT_NAME[seat] || seat) + " at tile " + SFEngine.coord(x, y));
  return el;
}
function placePin(el, host, cell) {
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  var r = cell.getBoundingClientRect(), h = host.getBoundingClientRect();
  el.style.left = (r.left - h.left + host.scrollLeft + r.width / 2) + "px"; el.style.top = (r.top - h.top + host.scrollTop + r.height / 2) + "px";
  host.appendChild(el); return el;
}
function seatDot(id) { return '<i class="sdot" style="--st:' + seatTone(id) + '" aria-hidden="true"></i>'; }
function injectArt(i, sd) { return pick((ART.injects || {})[i.k], i.to === "both" ? sd || "usa" : i.to); }
function itemArt(item, side) { var p = String(item || "").split(":"); return buyArt({kind: p[0], k: p[1]}, side); }
var CELL = 44;

/* Map clip art: simple silhouettes (nose up; aircraft day to face the enemy), drawn in the chip's text color. */
/* the satellite; every other unit is a shaded shape (shapes.js) */
var ICON = {
  sat: '<path d="M10 8h4v8h-4zM1 10h8v4H1zM15 10h8v4h-8z"/>'
};
var ICON_OF = {kh11: "sat", yaogan: "sat"};
/* aircraft face the enemy: from their own Main Base toward the other side's, to the nearest 45 degrees
   (random maps put the sides east / west, north / south or on a diagonal) */
function faceAngle(side) {
  var m = function (s) { var b = SC.bases.filter(function (q) { return q.side === s && q.kind === "main"; })[0]; return b ? E.hexMid(b.x, b.y) : null; };
  var a = m(side), b = m(side === "usa" ? "china" : "usa"); if (!a || !b) return side === "usa" ? -90 : 90;
  return Math.round(Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI / 45) * 45;
}
/* the way an aircraft flying from one cell to another points, in degrees from straight up (Captain Russell, 23 Dec 2026:
   the airframe matches the direction it is flying); null when it isn't going anywhere */
function headAngle(from, to) {
  if (!from || !to || (from[0] === to[0] && from[1] === to[1])) return null;
  var a = E.hexMid(from[0], from[1]), b = E.hexMid(to[0], to[1]);
  return Math.round(Math.atan2(b[0] - a[0], -(b[1] - a[1])) * 180 / Math.PI);
}
/* head: the direction it is flying; without one an aircraft faces the enemy */
function icon(type, side, head) {
  var turn = U[type] && U[type].kind === "air" ? (head == null ? faceAngle(side) : head) : 0;
  if (root.SFShape && SFShape.known(type)) return SFShape.svg(type, turn, "ico " + (side || ""));
  var k = ICON_OF[type]; if (!k) return "";
  return '<svg class="ico" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"' + (turn ? ' style="transform:rotate(' + turn + 'deg)"' : "") + ">" + ICON[k] + "</svg>";
}
/* the unit a picture or shape shows: a decoy shows as what it looks like, once that is locked in */
/* a type's name on a tile or in a list ("Infantry", not the map's INF) */
function typeName(t) { return t === "garrison" ? "Infantry" : U[t].short; }
function lookOf(u) { return u.type === "decoy" && u.looks || u.type; }
/* ctl (Captain Russell, 13 Dec 2026: what this player can order must stand out): "mine" for a unit this screen
   orders, "other" for a unit of its own side that another seat orders. */
/* the threat overlay's button icon: a radar warning wedge */
/* pictures for SAM postures, loadouts and fighter tasks; China has its own set, <name>-china.webp, for every one
   but the strike loadout (Captain Russell, 24 Dec 2026: each side sees its own systems, and the other side's as targets) */
var POSTURE_ART = {sensors: "sam-sensors.webp", rapid: "sam-rapid.webp"};
var CHOICE_ART = {aa: "lo-aa.webp", strike: "lo-strike.webp", sead: "lo-sead.webp", sweep: "task-sweep.webp", hunt: "task-hunt.webp"};
function choiceArt(f, side) { return f && side === "china" && !/^(lo-strike|task-)/.test(f) ? f.replace(".webp", "-china.webp") : f; }
/* picture cards for a one-of choice (loadout, fighter task), the look of the SAM posture cards */
function picRow(label, act, opts, cur, side) {
  return '<div class="fld"><span>' + label + '</span><div class="pcards pic n' + opts.length + '" role="group" aria-label="' + esc(label) + '">' + opts.map(function (q) {
    return '<button type="button" class="pcard" data-act="' + act + '" data-val="' + q[0] + '"' + ' aria-pressed="' + String(String(cur) === String(q[0])) + '">' + img(choiceArt(CHOICE_ART[q[0]], side) || "", "", "") + "<b>" + esc(q[1]) + "</b></button>"; }).join("") + "</div></div>";
}
var THR_SVG = '<svg class="thri" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 14L2.5 4.5a8 8 0 0 1 11 0z"/><path d="M8 14L5.6 6.4M8 14l2.4-7.6"/></svg>';
var XHAIR = '<svg class="mkx" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8" cy="8" r="4.6"/><path d="M8 .8v4M8 11.2v4M.8 8h4M11.2 8h4"/></svg>';
/* what one bonus is worth, always with a reference point (Captain Russell, 22 Dec 2026: a flat +1 means little to a cadet) */
/* four corner brackets, r from the middle, c long */
function lockOn(r, c) { return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (k) { var x = k[0] * r, y = k[1] * r; return "M" + (x - k[0] * c).toFixed(1) + " " + y.toFixed(1) + "H" + x.toFixed(1) + "V" + (y - k[1] * c).toFixed(1); }).join(""); }
var BETTER = "hit 15% better (55% becomes 70%)";
/* the chance to hit a unit starts from before anything is added or taken away */
function startPct(n) { return Math.min(95, 10 + 15 * Math.max(0, n)); }
/* Damage shows as one mark everywhere (Captain Russell, 27 Dec 2026): a cracked amber plate on the map, in the playback,
   in the bar under the map and in every unit list. */
var CRACK_G = '<g class="ckp"><path d="M4.2 2.6h8.2L9 9l4.4 3.2L8.6 21.4H4.2A2.4 2.4 0 0 1 1.8 19V5a2.4 2.4 0 0 1 2.4-2.4z"/><path transform="rotate(7 17 12)" d="M15.6 2.6h4.2A2.4 2.4 0 0 1 22.2 5v14a2.4 2.4 0 0 1-2.4 2.4h-8.2l4.8-9.4-4.2-3.2z"/></g><path class="ckl" d="M9 9L4.6 10.6M16.6 12l3.6 2.8"/>';
var CRACK = '<svg class="crk" viewBox="0 0 24 24" aria-hidden="true">' + CRACK_G + "</svg>";
function hurtUnit(u) { var d = u && U[u.type]; return !!(d && u.alive !== false && u.hp != null && u.hp < d.hp); }
/* A SAM knocked offline by the Offensive Cyber Team (Captain Russell, 28 Dec 2026): greyed out with a crossed-out signal on it.
   SAMOFF says whose SAMs are down on the day on screen; drawMap keeps it. */
var SAMOFF = {}, ADJ = {usa: "US", china: "Chinese"};
var OFFLINE = '<svg class="ofl" viewBox="0 0 24 24" aria-hidden="true"><rect x="1" y="1" width="22" height="22" rx="6"/><path d="M5 10.5a10 10 0 0 1 14 0M8 14a5.6 5.6 0 0 1 8 0M12 17.6v.1M5 19.5l14-15"/></svg>';
function samOff(u, side) { return !!SAMOFF[u.side || side] && !!(U[lookOf(u)] || {}).sam; }
function chip(u, side, ghost, picked, ctl, cg, head) {
  var d = U[u.type], s = u.side || side, dmg = !ghost && hurtUnit(u), off = !ghost && samOff(u, side);
  /* a unit on the map is its shaded shape over a small name plate (Captain Russell, 22 Dec 2026; it was a boxed chip) */
  return '<span' + (u.id ? ' data-u="' + esc(u.id) + '"' : "") + ' class="chip mt ' + (d.kind === "air" ? "air " : "gnd ") + s + (ghost ? " ghost" : "") + (picked ? " picked" : "") + (ctl ? " " + ctl : "") + (u.parked ? " parked" : "") + (u.type === "decoy" ? " dcy" : "") + (dmg ? " dmg" : "") + (off ? " offl" : "") +
    '">' + icon(lookOf(u), s, head) + cargoBadge(cg) + (off ? OFFLINE : "") + (dmg ? CRACK : "") + "<b>" + esc(d.tag || d.short) + (ghost ? '<i class="age">D' + u.turn + "</i>" : "") + "</b></span>";
}
/* Cargo (Captain Russell, 22 Dec 2026: no tent flying around): an infantry unit or SAM aboard an airlifter is not drawn on the
   map until it lands; the airlifter wears a small badge instead, a helmet for troops, a missile for a SAM battery
   or a bulldozer for engineers,
   with the count when it carries more than one. */
var CARGO_G = {garrison: '<path d="M2.6 13C2.6 7.3 6.9 3.4 12.5 3.4c6 0 9.5 4 9.5 10v4.4c0 .7-.5 1.2-1.2 1.2h-3.6c-.7 0-1.2-.5-1.4-1.2-.5-1.9-1.7-2.8-3.6-2.8H2.6a1 1 0 0 1 0-2z"/><path d="M17.4 19.2c-.8 1.9-3.9 2.9-6.6 1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  sam: '<path d="M12 1.5c2 1.9 2.9 4.2 2.9 6.8v7.2l3.3 3.3v3.2l-4.3-1.5h-3.8L5.8 22v-3.2l3.3-3.3V8.3c0-2.6.9-4.9 2.9-6.8z"/>',
  eng: '<path d="M5 4h7l1.6 6H18v5H3v-5h2zm2 2v4h4.4l-1-4z" fill-rule="evenodd"/><rect x="2" y="16" width="16" height="5" rx="2.5"/><path d="M19.5 9.5c2.2 3.4 2.2 8 .4 11.5H23c1.2-4 1.2-8-.6-11.5z"/>'};
function cargoOf(g, u) {
  if (!u || !U[u.type] || !U[u.type].carry || !u.cargo || !u.cargo.length) return null;
  /* one icon for each kind aboard: troops and their engineers fly together (26 Dec 2026) */
  var kinds = {}; E.cargoUnits(g, u).forEach(function (q) { var k = q.type === "garrison" ? "garrison" : U[q.type].eng ? "eng" : "sam"; kinds[k] = (kinds[k] || 0) + 1; });
  var ks = Object.keys(kinds); return ks.length ? ks.map(function (k) { return {k: k, n: kinds[k]}; }) : null;
}
function cargoBadge(q) { return q ? '<i class="cgo">' + q.map(function (c) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + CARGO_G[c.k] + "</svg>" + (c.n > 1 ? "<em>" + c.n + "</em>" : ""); }).join("") + "</i>" : ""; }
/* One attack's chance as a bar that starts at the unit's own chance, then grows green or shrinks amber with each thing
   that changes it (Captain Russell, 22 Dec 2026: percents with a starting point, never a flat +1). */
function oddsLine(o, label, back) {
  var s = o.steps || [["", o.power || 1]], base = startPct(s[0][1]), lo = Math.min(base, o.pct), hi = Math.max(base, o.pct), key = label;
  return '<li class="odr' + (STAT_OPEN.o === key ? " open" : "") + (s.length > 1 ? " opens" : "") + '" data-ok="' + esc(key) + '"><b>' + o.pct + "%</b> <span>" + esc(label) + "</span>" + (back ? '<em class="oback">' + esc(back) + "</em>" : "") + '<span class="obar" aria-hidden="true"><i class="ob" style="width:' + lo + '%"></i>' + (hi > lo ? '<i class="' + (o.pct > base ? "up" : "dn") + '" style="width:' + (hi - lo) + '%"></i>' : "") + "</span>" +
    (s.length > 1 ? '<small class="osteps"><span>Starts at ' + base + "%</span>" + stepChips(s) + "</small>" : "") + "</li>";
}
/* more than two targets: one line each, and a click opens the steps of one (Captain Russell, 27 Dec 2026) */
function oddsList(rows, max) {
  var n = rows.length, cut = max && n > max;
  return '<ul class="odds' + (n > 2 ? " many" : "") + '">' + (cut ? rows.slice(0, max) : rows).join("") + (cut ? '<li class="none">and ' + (n - max) + " more</li>" : "") + "</ul>";
}
function stepChips(s) {
  return s.slice(1).filter(function (p) { return p[1]; }).map(function (p) { return '<span class="' + (p[1] > 0 ? "up" : "dn") + '">' + esc(p[0]) + " " + (p[1] > 0 ? "+" : "\u2212") + Math.abs(p[1]) + "%</span>"; }).join("");
}
/* a tanker refuels aircraft this close; live screens ask E.tankerReach */
var TREACH = 3;
/* What each unit does, in a sentence (Captain Russell, 20 Dec 2026: one clear description for every item). */
var SAT_TXT = "Photographs part of the map each day and shows the enemy there.";
var WRENCH = '<svg class="opi wr" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.5a5 5 0 0 0-5.3 6.6L3.5 16.8l3.7 3.7 6.7-6.7a5 5 0 0 0 6.6-5.3l-3 3-3.4-.6-.6-3.4z"/></svg>';
var ENG_TXT = "Builds and repairs your buildings, and the Outposts that claim islands.";
var TANK_TXT = "Refuels aircraft that end the day near it, so they can fly past their fuel range.";
var LIFT_TXT = "Carries infantry, engineers or a SAM battery.";
var RADAR_TXT = "A flying radar. Sees stealth aircraft and tracks enemy units.";
var DRONE_TXT = "An unarmed drone that scouts far ahead.";
var SAM_TXT = "Shoots down enemy aircraft and missiles in reach. Runs out of missiles without reloads.";
/* one short line each (Captain Russell, 27 Dec 2026: key information only). The numbers under it carry the rest. */
var UNIT_TEXT = {
  f22: "The best dogfighter, and very hard to see.",
  j20: "A stealth fighter that shoots from 2 tiles away.",
  f35: "A stealth fighter that can also strike ground targets.",
  j35: "A low-cost stealth fighter that can also strike ground targets.",
  b2: "A stealth bomber. Strikes up close or fires cruise missiles from far away.",
  h6k: "Fires cruise missiles from far away. Easy for the enemy to see.",
  kc46: TANK_TXT, yy20: TANK_TXT,
  c17: LIFT_TXT, y20: LIFT_TXT,
  e3: RADAR_TXT, kj500: RADAR_TXT,
  rq4: DRONE_TXT, wz7: DRONE_TXT,
  patriot: SAM_TXT, hq9: SAM_TXT,
  df26: "Hits a target far across the sea, then reloads.",
  kh11: SAT_TXT, yaogan: SAT_TXT,
  decoy: "A fake unit. The enemy sees whatever you make it look like, until it is hit.",
  redhorse: ENG_TXT, cneng: ENG_TXT,
  boat: "An unarmed scout boat. The USA can see it but can't fire on it.",
  garrison: "Protects your engineers and Outpost. Attacks enemy ground units, bases and aircraft next to it each day."
};
/* the multirole loadout and the fighter task in one short line each (Captain Russell, 21 Dec 2026, gameplay review) */
var LOADOUT_FX = {aa: "Shoots enemy aircraft in range.", strike: "Hits a ground target next to where it ends the day.",
  sead: "Fires at an enemy SAM within " + (E.SEAD_RANGE || 2) + " tiles; a hit silences it today."};
/* what each SAM posture costs; its card already says what it gives */
var POSTURE_FX = {sensors: "The enemy sees it from 2 tiles farther, and SEAD hits it 15% better.", rapid: "Uses missiles twice as fast."};
var TASK_FX = {sweep: "Fights enemy fighters first.", hunt: "Goes for enemy bombers and support aircraft first."};
function unitText(k) { var d = U[k]; return UNIT_TEXT[k] || (d ? d.role + "." : ""); }
/* Unit stats (Captain Russell, 20 Dec 2026): one row per attribute; a click on a row opens what it does in the game,
   from COMBAT.md, under the row. Open rows stay open across redraws (STAT_OPEN). */
var ODDS_LINE = "One roll of 1 to 100, high rolls hit.";
/* Game terms explain themselves where they appear in the side panels (deep dive, 21 Dec 2026: terms become tooltips that
   lead to the rules): a dotted underline, a hover or focus tip, and a click opens the Guide. */
var GLOSSARY = [
  ["Fuel range", "How far from a friendly field an aircraft may end the day. Past it, a tanker must refuel it or it is lost."],
  ["Vision", "How far a unit's sensors see enemy units. What any unit sees, the whole side sees."],
  ["SEAD", "Suppression of Enemy Air Defenses: an anti-radiation missile at an enemy SAM within 2 tiles. A hit silences it for the day."],
  ["posture", "A SAM's stance for the day, locked in by the A4/A7: Enhanced Sensors or Rapid Deployment."],
  ["Main effort", "The A5/A9's one focus area for the day, locked in for the whole staff."],
  ["Victory Points", "The score: islands claimed each day and at the end, and enemy units, buildings and Outposts destroyed."],
  ["research points", "The A5/A9 spends one on each talent in Modernization. Every full XP bar gives one."],
  ["XP", "Fills the bar that gives research points: some every day, more for islands claimed and enemies destroyed."],
  ["Track and Target", "A radar plane follows an enemy unit. It stays in sight through tomorrow and attacks on it hit 15% better today."],
  ["Outpost", "A small base your engineer team builds. Aircraft park, refuel and are repaired there. On an island it also claims the island for your side. The enemy can destroy it."],
  ["infantry", "Troops that protect an Outpost on an island and attack any enemy next to them. They walk 1 tile a day; an airlifter takes them to an island or the enemy coast."],
  ["contested", "Enemy infantry is ashore with none of yours, or an enemy fighter is next to the island with none of yours. The island gives nothing that day."],
  ["decoy", "A fake unit that looks real to the enemy until it is hit."]
];
var STAT_DEF = {
  move: "Tiles it can travel in a day. Ground units move only over your own land or the island they are on. Infantry can also land on the enemy coast and move there.",
  reach: "How far from a friendly field it may end the day. Past that it needs a tanker, or it is lost.",
  see: "How far it sees enemy units. What one unit sees, the whole side sees. Stealth is seen only from the smaller number.",
  stealth: "Most units see it only from the next tile. Very low: only from the same tile.",
  evade: "Taken off the chance of any fighter or SAM that shoots at it.",
  aa: "Chance to hit another aircraft, before its evade. It fires once a day at one in range. " + ODDS_LINE,
  strike: "Chance to hit a ground target. It must end the day on the target tile or next to it. " + ODDS_LINE,
  salvo: "How far its cruise missiles fly. Each starts at 70% to hit for 2 damage, unless a SAM near the target intercepts it.",
  refuel: "Aircraft it refuels a day. They must end the day near it.",
  carry: "An infantry unit or engineer team takes 1, a SAM battery 2.",
  missile: "Range, and how often it fires. It starts at 70% to hit for 2 damage, unless a SAM near the target intercepts it.",
  flak: "Chance to hit and reach against one enemy aircraft a day. No reloads.",
  sam: "Chance to hit and reach against enemy aircraft and missiles. Each shot uses 1 of its 4 missiles.",
  ground: "Chance to hit an enemy within 1 tile once a day: infantry first, then engineers and SAMs, then buildings and bases.",
  track: "How far away the enemy can be when you pick it for Track and Target.",
  hp: "Hits it can take before it is destroyed."
};
var STAT_OPEN = {};
if (typeof document !== "undefined") document.addEventListener("click", function (e) {
  var t = e.target && e.target.closest && e.target.closest(".stile"); if (!t) return;
  var box = t.closest(".stiles"), k = t.dataset.k, on = STAT_OPEN.k !== k;
  STAT_OPEN.k = on ? k : "";
  box.querySelectorAll(".stile").forEach(function (b) { b.setAttribute("aria-pressed", String(on && b === t)); });
  var p = box.querySelector(".sdef"); p.hidden = !on; p.textContent = on ? STAT_DEF[k] || "" : "";
});
/* the same for a chance to hit and a bonus: one open at a time, and it stays open across redraws */
if (typeof document !== "undefined") document.addEventListener("click", function (e) {
  var t = e.target && e.target.closest && e.target.closest(".odr.opens,.ubc"); if (!t) return;
  var bon = t.classList.contains("ubc"), f = bon ? "b" : "o", k = bon ? t.dataset.bk : t.dataset.ok, on = STAT_OPEN[f] !== k, box = t.parentNode;
  STAT_OPEN[f] = on ? k : "";
  if (!bon) box.querySelectorAll(".odr").forEach(function (b) { b.classList.toggle("open", on && b === t); });
  else { box.querySelectorAll(".ubc").forEach(function (b) { b.setAttribute("aria-pressed", String(on && b === t)); });
    var p = box.querySelector(".sdef"); p.hidden = !on; p.textContent = on ? t.dataset.tx : ""; }
});
/* An aircraft token is a squadron, not one jet (Captain Russell, 21 Dec 2026, gameplay review). */
/* what a unit is for, in a word or two, beside its name in every detail pane (Captain Russell, 24 Dec 2026) */
var JOB = {f22: "Fighter", j20: "Fighter", f35: "Multirole fighter", j35: "Multirole fighter", b2: "Bomber", h6k: "Bomber", kc46: "Refueler", yy20: "Refueler", c17: "Airlift", y20: "Airlift",
  e3: "Radar plane", kj500: "Radar plane", rq4: "Scout drone", wz7: "Scout drone", patriot: "SAM", hq9: "SAM", df26: "Missile battery", garrison: "Ground troops", redhorse: "Engineers", cneng: "Engineers", kh11: "Satellite", yaogan: "Satellite", decoy: "Decoy", boat: "Scout boat"};
function jobTag(k) { return JOB[k] && JOB[k] !== (U[k] || {}).name ? '<span class="jobt">' + JOB[k] + "</span>" : ""; }
/* what it is for, in one line under the name: the same place and look on every card (Captain Russell, 27 Dec 2026) */
function whatItDoes(k) { return lead(unitText(k)); }
/* the small tag beside a card's name: a unit's job, a talent's branch, COA, Perk (one look on every card) */
/* a building with a limit wears Unique on its tiles and beside its name (Captain Russell, 27 Dec 2026) */
var UNIQ = '<i class="uniq">Unique</i>';
function kindTag(t) { return t ? '<span class="jobt">' + esc(t) + "</span>" : ""; }
function lead(t) { return t ? '<p class="lead">' + esc(t) + "</p>" : ""; }
function roleOf(d) { return d.kind === "air" ? d.role + " squadron" : d.role; }
/* ---------- the talent trees (Captain Russell, 25 Dec 2026): each side has its own three branches of four tiers.
   Shared by the Modernization window and the planning step. foe: the enemy's tree, which never shows what it picked. */
/* done = picked, open = a point can go in, poor = open but no point to spend, lockd = the one before it comes first */
function resState(g, sd, k, foe) {
  if (foe) return {s: "see"};
  var w = E.learnWhy(g, sd, k);
  return {s: E.has(g, sd, k) ? "done" : w === "req" ? "lockd" : w ? "poor" : "open"};
}
/* which units a talent changes */
function upgFits(k, d, t) {
  if (!d) return false;
  var sam = !!d.sam && t !== "decoy";
  return k === "cruise" ? t === "f22" || t === "f35" : k === "pods" ? (d.kind === "air" && !!d.strike) || !!d.salvos : k === "swing" ? !!d.multirole : k === "firstlook" || k === "swarm" ? !!d.aa
    : k === "rapidbase" ? !!d.eng : k === "boom" ? !!d.refuel : k === "lift" ? !!d.carry
    : k === "abm" ? d.role === "Early warning" : k === "constellation" ? d.kind === "space"
    : k === "sattgt" ? !!d.missile || !!d.salvos : k === "relaunch" ? !!d.missile : k === "heavy" ? !!d.salvos
    : k === "home" || k === "layered" ? sam : k === "garrange" ? !!d.flak : false;
}
/* the talent in a detail pane: what it does, what comes first, the units it changes (left open for a button) */
/* a talent speaks to its own side, so the enemy's tree says their (29 Dec 2026) */
function theirs(t) { return t.replace(/\bYour\b/g, "Their").replace(/\byour\b/g, "their"); }
function talentCard(g, sd, k, foe, noState) {
  var UP = E.UPGRADES, u = UP[k], q = resState(g, sd, k, foe), br = E.BRANCHES.filter(function (b) { return b.k === u.branch; })[0];
  var ST = {done: "✓ Unlocked", open: "Available", poor: "Fill the XP bar", lockd: "Locked", see: ""}[q.s];
  /* every unit it changes, bought yet or not (Captain Russell, 26 Dec 2026) */
  var fits = Object.keys(U).filter(function (t) { return (U[t].side === sd || U[t].side === "both") && upgFits(k, U[t], t); }).map(typeName);
  var h = '<div class="ttdet std"><div class="tdpic">' + img(upgArt(k), "", u.name) + "</div>" +
    '<div class="tdname"><b>' + esc(u.name) + "</b>" + kindTag(br.name) + (ST && !noState ? '<span class="tdst ' + q.s + '">' + ST + "</span>" : "") + "</div>";
  h += '<p class="tdtx">' + esc(foe ? theirs(u.text) : u.text) + "</p>";
  if (u.req && !foe) { var ok = E.has(g, sd, u.req); h += '<p class="blk2">Comes after</p><p class="ttneed ' + (ok ? "ok" : "no") + '">' + (ok ? "✓ " : LOCK_SVG) + esc(UP[u.req].name) + "</p>"; }
  if (fits.length) h += '<p class="blk2">Units it changes</p><p class="tdtx">' + esc(fits.join(", ")) + "</p>";
  return h;
}
/* the Modernization window's head and research points, shared with the planning step (Captain Russell, 27 Dec 2026) */
function modHead(rest) { return '<div class="tthead"><span class="tti">' + MOD_SVG + "</span><b>Modernization</b>" + ecx(rest) + "</div>"; }
function modXp(g, sd) { return '<span class="ttxp">' + amt(E.researchOf(g, sd), true) + xpBar(E.xpOf(g, sd)) + "</span>"; }
/* one side's tree: a column per branch, worked from the top down. o: {foe, pick, act, look(k) -> disabled} */
function talentTree(g, sd, o) {
  o = o || {};
  var UP = E.UPGRADES, before = {}, p = UP[o.pick] && UP[o.pick].req; while (p) { before[p] = 1; p = UP[p].req; }
  return '<div class="rtree ' + sd + '">' + E.BRANCHES.filter(function (b) { return b.side === sd; }).map(function (b) {
    return '<section class="rbr"><h4>' + esc(b.name) + "</h4>" + Object.keys(UP).filter(function (k) { return UP[k].branch === b.k; }).map(function (k) {
      var u = UP[k], q = resState(g, sd, k, o.foe), link = u.req ? '<i class="rln' + (!o.foe && E.has(g, sd, u.req) ? " on" : "") + '"></i>' : "";
      return link + '<button type="button" class="rt ' + q.s + (o.pick === k ? " on" : "") + (o.first === k ? " first" : "") + '" data-act="' + (o.act || "ttpick") + '" data-val="' + (o.act ? k : "upg:" + k) + '" data-tip="tal:' + k + '"' + (before[k] && q.s !== "done" ? ' data-rel="need"' : "") +
        ' aria-label="' + esc(u.name + (q.s === "done" ? ", unlocked" : q.s === "lockd" ? ", locked: " + UP[u.req].name + " comes first" : "")) + '">' + img(upgArt(k), "", "") +
        '<span class="rnm">' + esc(u.name) + "</span>" + (q.s === "lockd" ? '<i class="ctl">' + LOCK_SVG + "</i>" : "") +
        (q.s === "done" ? '<b class="rkn">✓</b>' : "") + "</button>";
    }).join("") + "</section>";
  }).join("") + "</div>";
}
/* the satellite acts from off the map */
function offBoard(d) { return d.kind === "space" || d.kind === "sea"; }   /* nothing can hit it, so it shows no hit points */
/* bar: the health bar beside the name already shows the hit points */
function stats(d, bar) {
  var s = [];
  if (d.move != null && d.kind !== "space") s.push(["move", "Move", d.move]);
  if (d.reach) s.push(["reach", "Fuel range", d.reach]);
  if (d.see) s.push(["see", "Vision", d.see + (d.seeStealth > 1 ? " (stealth " + d.seeStealth + ")" : "")]);
  if (d.stealth) s.push(["stealth", "Stealth", d.stealth === 2 ? "Very low" : "Yes"]);
  if (d.evade) s.push(["evade", "Evade", "\u2212" + 15 * d.evade + "%"]);
  if (d.aa) s.push(["aa", "Air-to-air", startPct(d.aa) + "%" + (d.aaRange > 1 ? ", " + d.aaRange + " tiles" : "")]);
  if (d.strike) s.push(["strike", "Strike", startPct(d.strike) + "%" + (d.dmg > 1 ? ", " + d.dmg + " damage" : "")]);
  if (d.ground) s.push(["ground", "Ground attack", startPct(d.ground) + "%"]);
  if (/^(e3|kj500)$/.test(d.key || "") || d.role === "Early warning") s.push(["track", "Track and Target", E.TRACK_R + " tiles"]);
  if (d.salvos) s.push(["salvo", "Missile range", d.salvoRange]);
  if (d.refuel) s.push(["refuel", "Refuels", d.refuel]);
  if (d.carry) s.push(["carry", "Cargo", d.carry]);
  if (d.missile) s.push(["missile", "Missile", d.missile.range + " tiles, every " + (d.missile.every > 1 ? d.missile.every + " days" : "day")]);
  if (d.flak) s.push(["flak", "Anti-air", startPct(d.flak.power) + "%, " + d.flak.range + (d.flak.range > 1 ? " tiles" : " tile")]);
  if (d.sam) s.push(["sam", "SAM", startPct(d.sam) + "%" + (d.samTwo ? " x 2" : "") + ", " + d.samRange + " tiles"]);
  /* the satellite is never on the map, so nothing can hit it (Captain Russell, 23 Dec 2026) */
  if (d.hp && !bar && !offBoard(d)) s.push(["hp", "Hit points", d.hp]);
  if (!s.length) return "";
  /* condensed (Captain Russell, 21 Dec 2026: the rows took too much room): a grid of small tiles; a click shows what
     that number does in one line under the grid */
  var k = s.some(function (q) { return q[0] === STAT_OPEN.k; }) ? STAT_OPEN.k : "";
  return '<div class="stiles">' + s.map(function (q) {
    return '<button type="button" class="stile' + (String(q[2]).length > 4 || q[1].length + 1.2 * String(q[2]).length > 13.5 ? " wide" : "") + '" data-k="' + q[0] + '" aria-pressed="' + String(q[0] === k) + '"><span class="sk">' + q[1] + '</span><b>' + q[2] + "</b></button>";
  }).join("") + '<p class="sdef"' + (k ? "" : " hidden") + ">" + esc(k ? STAT_DEF[k] || "" : "") + "</p></div>";
}
/* your own unit's numbers with your talents in them, so the Numbers match what it does today */
function talented(g, u) {
  var d = Object.assign({}, U[u.type]), r = function (k) { return E.has(g, u.side, k); };
  if (E.cruises(g, u)) { d.move++; d.reach++; }
  var ff = E.farmBoost(g, u); if (ff) { d.move += ff; d.reach += ff; }   /* parked at a fuel farm */
  if (d.sam) { d.samRange = E.samRangeOf(g, u); d.samTwo = E.rapidFire(g, u); if (E.sensing(g, u)) d.see++; }
  if (d.flak && r("garrange")) { d.flak = E.flakOf(g, u) || d.flak; d.see++; }
  if (d.aa) d.aaRange = E.aaRangeOf(g, u);
  if (d.strike && r("pods")) d.strike++;
  if (d.refuel) d.refuel = E.tankCap(g, u.side, u);
  if (d.carry) d.carry = E.cargoCap(g, u);
  if (d.kind === "air") { d.move += E.windMove(g); if (d.reach) d.reach = Math.max(0, d.reach + E.windFuel(g)); }   /* Tailwinds, Fuel shortage */
  if (E.endlessFuel(g, u)) d.reach = "No limit";   /* Tanker boom */
  if (d.missile && r("relaunch")) d.missile = Object.assign({}, d.missile, {every: 1});
  return d;
}
function numbers(d, bar) { var s = stats(d, bar); return s ? '<p class="blk2">Numbers</p>' + s : ""; }
function segRow(label, act, opts, cur, dis) {
  return '<div class="fld"><span>' + label + '</span><div class="seg sm">' + opts.map(function (q) {
    return '<button type="button" data-act="' + act + '" data-val="' + q[0] + '" aria-pressed="' + String(String(cur) === String(q[0])) + '"' + (dis ? " disabled" : "") + ">" + q[1] + "</button>"; }).join("") + "</div></div>";
}
function groundName(x, y) {
  var t = E.tileAt(x, y), c = E.cityAt(x, y);
  return c ? "City: " + c : E.TILES[t].name;
}
function isLand(st, x, y) {
  return !!(E.baseAt(st, x, y) || E.islandAt(x, y) || SC.coast.usa.concat(SC.coast.china).some(function (r) { return x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3]; }));
}
/* The drawn map under the grid (SCENARIO.terrain): smooth coastlines through the outline points
   (closed Catmull-Rom curves), a shallow shelf around every coast, rivers, roads, hills, reefs and sea names. */
function curve(pts, closed) {
  var n = pts.length, P = function (i) { return closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]; };
  var f = function (v) { return Math.round(v * 1000) / 1000; };
  var d = "M" + f(pts[0][0]) + " " + f(pts[0][1]);
  for (var i = 0; i < (closed ? n : n - 1); i++) {
    var p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    d += "C" + f(p1[0] + (p2[0] - p0[0]) / 6) + " " + f(p1[1] + (p2[1] - p0[1]) / 6) + " " + f(p2[0] - (p3[0] - p1[0]) / 6) + " " + f(p2[1] - (p3[1] - p1[1]) / 6) + " " + f(p2[0]) + " " + f(p2[1]);
  }
  return d + (closed ? "Z" : "");
}
/* A little seeded roughness so coasts read as real shorelines, not smooth blobs: every edge is split in three
   and the new points nudged sideways (the same every time, so every screen draws the same map). */
function rough(pts, amp, seed) {
  var r = seed, rnd = function () { r = (r * 16807) % 2147483647; return r / 2147483647 - .5; }, out = [], n = pts.length;
  for (var i = 0; i < n; i++) {
    var a = pts[i], b = pts[(i + 1) % n], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    out.push(a);
    if (a[0] > SC.w || b[0] > SC.w || a[0] < 0 || b[0] < 0 || a[1] > SC.h || b[1] > SC.h || a[1] < 0 || b[1] < 0) continue;
    [1 / 3, 2 / 3].forEach(function (t) { var k = rnd() * amp * Math.min(1, len); out.push([a[0] + dx * t - dy / len * k, a[1] + dy * t + dx / len * k]); });
  }
  return out;
}
/* Hex grid (Captain Russell, 13 Dec 2026). The outlines in data.js are drawn over the old square grid (a cell's
   centre at x+0.5, y+0.5). toHex moves a point onto the hex map: rows close up to ROW_H apart, and every odd row
   slides half a cell right, blended between row centres, so each cell centre keeps the same side of every coast. */
function rowShift(py) {
  var t = Math.max(0, Math.min(SC.h - 1, py - .5)), r = Math.floor(t), f = t - r, a = (r & 1) ? .5 : 0, b = ((r + 1) & 1) ? .5 : 0;
  return r >= SC.h - 1 ? a : a + (b - a) * f;
}
function toHex(p) { return [p[0] + rowShift(p[1]), (p[1] - .5) * E.ROW_H + E.HEX_H / 2]; }
function dense(pts, closed, step) {
  var out = [], n = pts.length;
  for (var i = 0; i < (closed ? n : n - 1); i++) {
    var a = pts[i], b = pts[(i + 1) % n], k = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / step));
    for (var j = 0; j < k; j++) out.push([a[0] + (b[0] - a[0]) * j / k, a[1] + (b[1] - a[1]) * j / k]);
  }
  if (!closed) out.push(pts[n - 1]);
  return out;
}
function hexLine(pts, closed) { return dense(pts, closed, .25).map(toHex); }
/* a point inside cell c, given as a fraction of the old square cell (0 to 1 across and down) */
function inCell(c, fx, fy) { var m = E.hexMid(c[0], c[1]); return [m[0] + (fx - .5) * .86, m[1] + (fy - .5) * .86]; }
function f3(v) { return Math.round(v * 1000) / 1000; }
/* drawn once per map: a random map (mapgen.js) gives its outlines already on the hex grid (T.hex) */
var TERRAIN = null, TERRAIN_KEY = null;
function mapKeyNow() { return E.mapKey ? E.mapKey() : "classic"; }
function terrainSvg() {
  if (TERRAIN_KEY !== mapKeyNow()) { TERRAIN = null; LANDS = null; TERRAIN_KEY = mapKeyNow(); }
  if (TERRAIN != null) return TERRAIN;
  var T = SC.terrain; if (!T) return (TERRAIN = "");
  var MW = E.mapW(), MH = E.mapH();
  var lands = landList();
  var h = '<svg class="terrain" viewBox="0 0 ' + f3(MW) + " " + f3(MH) + '" preserveAspectRatio="none" aria-hidden="true"><defs>' +
    '<pattern id="tOff" patternUnits="userSpaceOnUse" width=".15" height=".15" patternTransform="rotate(45)"><rect width=".15" height=".15" fill="rgba(2,4,10,.74)"/><rect width=".04" height=".15" fill="rgba(255,255,255,.035)"/></pattern>' +
        '<linearGradient id="tChina" x1="0" x2="1"><stop offset="0" stop-color="#2c4430"/><stop offset="1" stop-color="#3d5b3d"/></linearGradient>' +
    '<linearGradient id="tUsa" x1="1" x2="0"><stop offset="0" stop-color="#2e4632"/><stop offset="1" stop-color="#405f40"/></linearGradient>' +
    '<radialGradient id="tIsle"><stop offset="0" stop-color="#5d7f4c"/><stop offset=".8" stop-color="#4e6f42"/><stop offset="1" stop-color="#8a8a5c"/></radialGradient>' +
    "</defs>" + '<rect x="-1" y="-1" width="' + f3(MW + 2) + '" height="' + f3(MH + 2) + '" fill="#123058"/>';
  /* no reef ellipses or sea names (Captain Russell, 13 Dec 2026: they meant nothing in play and cluttered the map) */
  /* one color for all water, no deep or shallow shading (Captain Russell, 19 Dec 2026: it hid the fog of war line) */
  lands.forEach(function (x) {
    var fill = x.l.id === "china" ? "url(#tChina)" : x.l.id === "usa" ? "url(#tUsa)" : "url(#tIsle)";
    h += '<path class="t-land" d="' + x.d + '" fill="' + fill + '" fill-rule="evenodd" data-land="' + x.l.id + '"/>';
    if (x.l.lagoon) h += '<path d="' + curve(hexLine(x.l.lagoon, true), true) + '" fill="#2f8fa6" fill-opacity=".7"/>';
  });
  var line = function (r) { return T.hex ? curve(r, false) : curve(hexLine(r, false), false); };
  (T.rivers || []).forEach(function (r) { h += '<path class="t-river" d="' + line(r) + '"/>'; });
  (T.roads || []).forEach(function (r) { h += '<path class="t-road" d="' + line(r) + '"/>'; });
  var G = SC.tiles || {};
  function hill(x, y, s) { return '<path class="t-hill" d="M' + (x - .28 * s) + " " + (y + .1 * s) + "Q" + (x - .12 * s) + " " + (y - .22 * s) + " " + x + " " + (y - .2 * s) + "Q" + (x + .14 * s) + " " + (y - .2 * s) + " " + (x + .3 * s) + " " + (y + .1 * s) + '"/>'; }
  /* ground types (data.js TILES): drawn inside their own cells so a cadet can tell which cell is which */
  (G.hills || []).forEach(function (c) { var a = inCell(c, .38, .52), b = inCell(c, .68, .4), d = inCell(c, .6, .78); h += hill(f3(a[0]), f3(a[1]), .9) + hill(f3(b[0]), f3(b[1]), .72) + hill(f3(d[0]), f3(d[1]), .63); });
  (G.jungle || []).forEach(function (c) {
    [[.25, .3, .17], [.55, .22, .2], [.78, .42, .16], [.35, .62, .2], [.66, .7, .18], [.2, .82, .13]].forEach(function (t) {
      var p = inCell(c, t[0], t[1]); h += '<circle class="t-tree" cx="' + f3(p[0]) + '" cy="' + f3(p[1]) + '" r="' + f3(t[2] * .86) + '"/>'; });
  });
  (G.city || []).forEach(function (c) {
    [[.22, .3, .18, .26], [.44, .22, .16, .34], [.62, .36, .2, .2], [.3, .6, .22, .18], [.56, .6, .16, .22]].forEach(function (b) {
      var p = inCell(c, b[0], b[1]); h += '<rect class="t-city" x="' + f3(p[0]) + '" y="' + f3(p[1]) + '" width="' + f3(b[2] * .86) + '" height="' + f3(b[3] * .86) + '" rx=".03"/>'; });
  });
  SC.islands.forEach(function (i) { i.cells.forEach(function (c) {
    if (E.tileAt(c[0], c[1]) !== "beach") return;
    [[.2, .25], [.7, .2], [.45, .5], [.15, .75], [.8, .7], [.55, .85]].forEach(function (d) { var p = inCell(c, d[0], d[1]); h += '<circle class="t-sand" cx="' + f3(p[0]) + '" cy="' + f3(p[1]) + '" r=".035"/>'; });
  }); });
  h += hexGrid() + offMap();
  var rose = T.hex ? T.rose : toHex([11.35, 1.0]);
  if (rose) h += '<g class="t-rose" transform="translate(' + f3(rose[0]) + " " + f3(rose[1]) + ') scale(.42)"><circle r="1" /><path d="M0 -1.25L.22 0L0 1.25L-.22 0Z"/><path class="n" d="M0 -1.25L.22 0L-.22 0Z"/><text y="-1.45" text-anchor="middle">N</text></g>';
  return (TERRAIN = h + "</svg>");
}
/* The drawn land outlines, once: [{l, d}] in cell units. */
var LANDS = null;
function landList() {
  if (TERRAIN_KEY !== mapKeyNow()) { TERRAIN = null; LANDS = null; TERRAIN_KEY = mapKeyNow(); }
  var T = SC.terrain; if (!T) return [];
  return LANDS || (LANDS = T.land.map(function (l, i) {
    if (l.hex) return {l: l, d: curve(l.pts, true)};
    return {l: l, d: curve(hexLine(rough(l.pts, l.isle ? .22 : .3, 977 + i * 131), true), true) + (l.lagoon ? curve(hexLine(l.lagoon, true), true) : "")}; }));
}
/* One land's outline path (cell units), e.g. "usa" or "china": the planning maps shade a side's home land with it. */
function landPath(id) { return landList().filter(function (q) { return q.l.id === id; }).map(function (x) { return x.d; }).join(""); }
/* Off the board (Captain Russell, 19 Dec 2026: the half cells at the edges looked flaky): the slivers of the
   map box that no hex covers are filled like the fog of war, so the edge reads as one clean frame. */
function offMap() {
  var d = "M0 0H" + f3(E.mapW()) + "V" + f3(E.mapH()) + "H0Z";
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) {
    d += "M" + E.hexPts(x, y).map(function (p) { return f3(p[0]) + " " + f3(p[1]); }).join("L") + "Z";
  }
  return '<path class="t-off" d="' + d + '" fill="url(#tOff)" fill-rule="evenodd"/>';
}
/* The hex lines (faint). No sector borders or names since 19 Dec 2026 (Captain Russell). */
function hexGrid() {
  var all = "";
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) {
    var P = E.hexPts(x, y);
    all += "M" + P.map(function (p) { return f3(p[0]) + " " + f3(p[1]); }).join("L") + "Z";
  }
  return '<path class="t-grid" d="' + all + '"/>';
}
var B = E.BUILDINGS, UPG = E.UPGRADES;
function newId() { return "b" + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36); }
/* The turn log: quiet events (moves, refuels, income) only when asked for. */
/* while a day plays back, the log lists only what has played so far (Captain Russell, 24 Dec 2026: no spoilers) */
var logAt = -1;
function logUpTo(i) {
  var on = !!(root.SFFX && root.SFFX.busy()); logAt = !on ? -1 : i == null ? logAt : i;
  document.querySelectorAll("#log li[data-i]").forEach(function (li) { li.hidden = on && +li.dataset.i > logAt; });
}
function logHtml(events, showMoves, empty) {
  var shown = events.filter(function (e) { return showMoves || !e.quiet; });
  var idx = function (e) { return events.indexOf(e); };
  if (!shown.length) return '<li class="none">' + esc(events.length ? "Nothing your side would notice happened. Tick Show moves, refuels and income to see the quiet events." : empty) + "</li>";
  return shown.map(function (e) {
    var cls = (e.side || "") + (e.hit === true ? " hit" : "") + (e.k === "kill" || e.k === "lost" ? " kill" : "");
    return '<li data-i="' + idx(e) + '" class="' + cls + '"' + (e.at ? ' data-at="' + e.at.join(",") + '" tabindex="0"' : "") + ">" + (e.roll ? '<span class="roll" title="The roll of 1 to 100 it needed, then what it rolled">Target: ' + E.rollFor(e.pct) + "+, rolled " + e.roll + (e.roll2 ? " and " + e.roll2 : "") + "</span>" : "") + vpx(esc(e.text), e.side) + "</li>";
  }).join("");
}

function make(cfg) {
  var ui = {sel: cfg.picked || null, pick: null, hl: null, ccat: {}};
  var els = cfg.els;
  vpFn = cfg.side;
  /* The map fits its box with no scroll bars (Captain Russell, 14 Dec 2026): on the desktop game screen the
     layout fills the window under the toolbar, and the cell size --c is the largest that fits the map column. */
  /* The gold order notes sit in a strip under the map (Captain Russell, 22 Dec 2026: they are meaningful). The strip's
     height is always kept, so a note coming or going never resizes or moves the map. */
  var notesEl = null, stripEl = null;
  /* what sits under the map in its column: the forces strip and the order notes */
  function underMap() { return [stripEl, notesEl].reduce(function (a, e) { return a + (e && e.offsetHeight ? e.offsetHeight + 8 : 0); }, 0); }
  if (els.cmd && els.map && els.map.closest(".mapcol")) {
    notesEl = document.createElement("div"); notesEl.className = "mapnotes"; notesEl.setAttribute("aria-live", "polite");
    els.map.closest(".mapcol").appendChild(notesEl);
    if (els.cmd) { stripEl = document.createElement("section"); stripEl.className = "fstrip"; stripEl.hidden = true; stripEl.setAttribute("aria-label", "Your units and buildings"); notesEl.before(stripEl);
      stripEl.addEventListener("wheel", function (e) { var c = stripEl.querySelector(".fscols"); if (!c || c.scrollWidth <= c.clientWidth || !e.deltaY) return; c.scrollLeft += e.deltaY; e.preventDefault(); }, {passive: false});
      /* Units or Buildings, one at a time (Captain Russell, 23 Dec 2026) */
      stripEl.addEventListener("click", function (e) { var t = e.target.closest("[data-fstab]"); if (!t) return; e.stopPropagation(); ui.fstab = t.dataset.fstab; ui.fsub = null; drawStrip(cfg.side()); var b = stripEl.querySelector('[data-fstab="' + ui.fstab + '"]'); if (b) b.focus(); });
      /* a slot that holds several units opens them in the same bar, and the arrow goes back */
      stripEl.addEventListener("click", function (e) {
        var t = e.target.closest("[data-fsub]"); if (!t) return;
        e.stopPropagation(); var k = t.dataset.fsub, was = ui.fsub, b;
        if (k) { only(""); ui.pick = null; hideTip(); }
        ui.fsub = k || null; ui.thov = null; redraw();
        if (e.detail === 0 && (b = stripEl.querySelector(k ? ".fscols .fst" : '[data-fsub="' + was + '"]'))) b.focus(); }); }
  }
  /* Each note is its own gold tag, as many side by side as fit on the row; only the ones that don't fit go behind
     "+N more", which opens the whole list over the map (Captain Russell, 22 Dec 2026). */
  var notesKey = "[]";
  /* what is happening (the day is over, a request went out) comes first in green, then the gold order notes
     (Captain Russell, 23 Dec 2026: key notifications go under the map, not in the right panel): cfg.mapNotes() */
  function drawNotes(notes) {
    if (!notesEl) return;
    var warn = warnNotes(), info = (cfg.mapNotes ? cfg.mapNotes() || [] : []).filter(Boolean).concat(cyberNotes(), aboardNotes()), list = warn.concat(info, notes), top = warn.length + info.length;
    var key = JSON.stringify([warn, info, notes]); if (key === notesKey) return;
    var was = notesEl.querySelector("details"), open = !!(was && was.open); notesKey = key;
    notesEl.innerHTML = list.map(function (e, i) { return '<p class="mnote' + (i < warn.length ? " warn" : i < top ? " info" : "") + '"' + (i < warn.length ? ' style="--st:' + SIDE_TONE[E.OTHER[cfg.side()]] + '"' : "") + (i < top ? ' role="status"' : "") + ">" + vpx(esc(e)) + "</p>"; }).join("") +
      (list.length > 1 ? '<details class="mmore"' + (open ? " open" : "") + " hidden><summary></summary><ul>" + list.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") + "</ul></details>" : "");
    packNotes();
  }
  function packNotes() {
    var more = notesEl && notesEl.querySelector(".mmore"); if (!more) return;
    var tags = [].slice.call(notesEl.querySelectorAll(".mnote")), row = window.matchMedia && window.matchMedia("(min-width:1000px)").matches, n = tags.length;
    tags.forEach(function (t) { t.hidden = false; }); more.hidden = true; notesEl.classList.remove("full");
    if (!row || notesEl.scrollWidth <= notesEl.clientWidth) return;
    more.hidden = false;
    do { n--; tags[n].hidden = true; more.firstChild.textContent = "+" + (tags.length - n) + " more"; } while (n > 1 && notesEl.scrollWidth > notesEl.clientWidth);
    /* one long note left on its own: it shortens with an ellipsis */
    if (n === 1) { notesEl.classList.add("full"); tags[0].title = tags[0].textContent; }
  }
  /* The row above the map (COA, Victory Points, supply, research points, main effort) grows into the room the window has to
     spare (Captain Russell, 22 Dec 2026): the height a map as wide as it can be leaves over, and the width between the
     toolbar's own controls. It is one row for a side and one row per side for the White Cell (23 Dec 2026). The size
     follows the window, not the numbers, so a new number never resizes it. It sits over the middle of the map, or slides
     clear of the controls in a narrow window. */
  var HEAD = null;
  function fitHead(lay, col, w, pad) {
    var tb = lay.parentNode.querySelector(".toolbar"), sw = tb && tb.querySelector(".scorewrap"); if (!sw || !tb.offsetWidth) return;
    var both = sw.querySelectorAll(".sup").length > 1, rows = both ? 2 : 1;
    var key = innerWidth + "x" + innerHeight + (both ? "b" : ""); if (lay.classList.contains("wide") && HEAD) return;
    var box = tb.getBoundingClientRect(), cb = col.getBoundingClientRect(), c = (cb.left + cb.right) / 2, l = box.left, r = box.right;
    /* the widest the row gets at its normal size: every badge, spending waiting on the day's end, the longest main effort.
       Smaller windows draw a slimmer row (style.css), and a row that still runs wider than this counts as it is, so it
       never covers the day, the clock or your seat (full game review, 2 Jan 2027) */
    var need = both ? 580 : innerWidth < 1200 ? 770 : innerWidth < 1500 ? 840 : 910, stack = getComputedStyle(sw).position !== "absolute";
    if (!stack) need = Math.max(need, (sw.offsetWidth - 40) / (parseFloat(tb.style.getPropertyValue("--hz")) || 1) + 40);
    if (!stack) [].forEach.call(tb.children, function (k) {
      if (k === sw || !k.offsetWidth) return; var q = k.getBoundingClientRect();
      if (k.compareDocumentPosition(sw) & 4) l = Math.max(l, q.right); else r = Math.min(r, q.left);
    });
    var full = r - l - 24, mid = stack ? full : 2 * Math.min(c - l, r - c) - 24;
    var under = Math.max(0, lay.getBoundingClientRect().top - box.bottom), top = box.top + (window.scrollY || 0);
    var spare = innerHeight - 10 - top - under - (w / E.mapW() * E.mapH() + 2 + pad) - underMap();
    var a = Math.min(both ? 1.2 : 1.5, mid / need, Math.max(1, (spare - 6 * (rows - 1)) / (44 * rows)));
    if (a < 1) a = Math.max(.7, Math.min(1, full / need));
    a = Math.floor(a * 20) / 20;
    if (HEAD && HEAD.key === key && a >= HEAD.a && a < HEAD.a + .15) a = HEAD.a;
    HEAD = {key: key, a: a};
    var half = need * a / 2, x = need * a > full ? (l + r) / 2 : Math.max(l + 12 + half, Math.min(r - 12 - half, c));
    tb.style.setProperty("--hz", a); tb.style.setProperty("--hh", Math.ceil(44 * a * rows + 6 * (rows - 1)) + "px");
    tb.style.setProperty("--hcx", Math.round(x - box.left) + "px");
  }
  (function fitMap() {
    var lay = els.map && els.map.closest(".layout.game"), col = lay && els.map.closest(".mapcol");
    if (!lay || !col || !window.matchMedia) return;
    var mq = window.matchMedia("(min-width:1000px)"), busy = false;
    function fit() {
      if (busy) return; busy = true;
      packNotes();
      if (!mq.matches) { lay.style.removeProperty("--lh"); lay.style.removeProperty("--c"); lay.style.removeProperty("--mrow"); busy = false; return; }
      if (String(getComputedStyle(lay).getPropertyValue("--mapfull")).trim() === "1") fitHead(lay, col, col.clientWidth - 2 - 20, 20);
      var top = lay.getBoundingClientRect().top + (window.scrollY || 0), lh = Math.max(520, Math.floor(innerHeight - top - 10));
      lay.style.setProperty("--lh", lh + "px");
      /* the map's height follows its width: the map rows shrink to the map and the command bar under it takes the
         rest (21 Dec 2026, usability pass: no empty band under a map that is as wide as it can be) */
      var cs = getComputedStyle(lay), gap = parseFloat(cs.rowGap) || 10, bar = parseFloat(cs.getPropertyValue("--bar")) || 218;
      var r1 = parseFloat(String(cs.gridTemplateRows).split(" ")[0]) || parseFloat(cs.getPropertyValue("--sup")) || 58;
      var sc = els.map.parentNode, pad = sc ? (parseFloat(getComputedStyle(sc).paddingLeft) || 0) * 2 : 0;
      /* map first (Captain Russell, 21 Dec 2026): the map column spans the layout's whole height, beside one sidebar */
      var full = String(cs.getPropertyValue("--mapfull")).trim() === "1";
      var w = col.clientWidth - 2 - pad, h = (full ? lh - underMap() : lh - bar - gap) - 2 - pad;
      if (w > 0 && h > 0) {
        var c = Math.max(22, Math.floor(Math.min(w / E.mapW(), h / E.mapH()) * 10) / 10);
        lay.style.setProperty("--c", c + "px");
        if (!full) lay.style.setProperty("--mrow", Math.max(40, Math.ceil(E.mapH() * c + 2 + pad + 2 - r1 - gap)) + "px");
      }
      busy = false;
    }
    window.addEventListener("resize", fit);
    if (window.ResizeObserver) {
      var ro = new ResizeObserver(function () { requestAnimationFrame(fit); }); ro.observe(col);
      /* the toolbar's own parts change width too (the clock, Replay, one side or both), and the row above the map keeps clear */
      if (stripEl) ro.observe(stripEl);
      var tbar = lay.parentNode.querySelector(".toolbar"); if (tbar) [].forEach.call(tbar.children, function (k) { ro.observe(k); });
    }
    requestAnimationFrame(fit); setTimeout(fit, 300);
  })();
  /* the state's own map (random maps): switch to it before anything reads the scenario */
  function st() { var x = cfg.state(); if (x && E.useMap) E.useMap(x.map || null, x.perks || null, x.turns); return stillOn(lateState(x)); }
  /* the last day plays back like any other: the match reads as over only once it has (SFFX.ended) */
  function stillOn(x) {
    if (!x || !x.over || !root.SFFX || !SFFX.ended || SFFX.ended(true)) return x;
    if (!ui.stillOf || ui.stillOf.x !== x) ui.stillOf = {x: x, s: Object.assign({}, x, {over: false})};
    return ui.stillOf.s;
  }
  function view() { return isrView(fogView(lateView(cfg.view()))); }
  /* No spoilers (Captain Russell, 24 Dec 2026: the results showed before their animations). While a day plays back,
     everything on screen reads the day as far as it has played: a unit about to be shot down is still in the strip, a
     hit shows no damage and no way home, and a base or building still stands, each until its own event has played.
     ui.before is the state the day started from; the playback says which events are still to come. Drawing only. */
  var LATE = {kill: 1, lost: 1, damaged: 1, repair: 1, crater: 1, basehit: 1, basefall: 1};
  function workEv(e) { return (e.k === "build" && (e.what === "opwork" || e.what === "outpost" || e.what === "sitework")) || (e.k === "repair" && !!e.team); }   /* an engineer team starts or finishes */
  function lateWorthy(e) { return !!(LATE[e.k] || workEv(e) || (e.k === "build" && e.bld) || (e.hit && e.target)); }
  function remember(x) {
    if (!x || !x.units) return;
    var k = x.turn + (x.over ? "over" : "");
    if (ui.nowKey != null && ui.nowKey !== k) { ui.before = ui.nowRaw && ui.nowRaw.turn <= x.turn ? ui.nowRaw : null; ui.beforeIsr = ui.isrOn; ui.beforeMark = (ui.markOn || []).filter(function (q) { return q.ok && !q.old; }); ui.late = null; }
    ui.nowKey = k; ui.nowRaw = x;
  }
  /* an inject the White Cell releases during a day plays by itself, from the day as it stands now (1 Jan 2027) */
  function released() { ui.before = ui.nowRaw || null; ui.beforeIsr = ui.isrOn; ui.beforeMark = (ui.markOn || []).filter(function (q) { return q.ok && !q.old; }); ui.late = null; }
  /* the events of this playback that haven't played yet, null outside a playback */
  function lateEvents() {
    if (!busyFx() || !ui.before) return null;
    var q = ui.late || (ui.late = {all: cfg.events ? cfg.events() || [] : [], done: []});
    return q.all.filter(function (e) { return lateWorthy(e) && q.done.indexOf(e) < 0; });
  }
  /* the new day's inject waits for its card in the playback too: until then the map and the card show yesterday's */
  function injectWait() { return !!lateEvents() && ui.late.all.some(function (e) { return e.k === "inject" && ui.late.done.indexOf(e) < 0; }); }
  function sameAt(e, x, y) { return !!e.at && e.at[0] === x && e.at[1] === y; }
  /* one unit as it still stands: u is what the day left of it, was how it began (null when this screen hadn't seen it) */
  var WOUND = {shot: 1, sam: 1, strike: 1, salvo: 1, ground: 1};   /* a hit that costs a hit point: a SEAD hit only silences, an intercept hits a missile */
  function wounds(e, id) { return !!(e.hit && e.target === id && WOUND[e.k]); }
  function lateUnit(u, was, evs) {
    /* the team's building is finished only once its own event has played */
    var doneSite = function (e) { return e.k === "build" && !!e.bld && !!was && !!was.work && was.work.site === e.bld; };
    var about = function (e) { return (e.unit || e.team) === u.id && (e.k === "kill" || e.k === "lost" || e.k === "damaged" || e.k === "repair" || workEv(e)) || wounds(e, u.id) || doneSite(e); };
    if (!evs.some(about)) return u;
    /* damaged from the moment the hit lands; the other side may only be told of the damage, not the shot */
    var took = ui.late.done.filter(function (e) { return wounds(e, u.id); }).length || (ui.late.done.some(function (e) { return e.k === "damaged" && e.unit === u.id; }) ? 1 : 0);
    var c = Object.assign({}, u), full = was ? was.hp : U[u.type].hp;
    c.hp = Math.max(1, full - took);
    if (was && evs.some(function (e) { return (workEv(e) && (e.unit || e.team) === u.id) || doneSite(e); })) c.work = was.work;
    /* gone by the day's end: the strip still lists it, and on the map its playback token stands for it */
    if (u.alive === false) { c.alive = true; c._gone = true; }
    return c;
  }
  function lateUnits(list, side, evs) {
    var was = {}, have = {}; ui.before.units.forEach(function (u) { was[u.id] = u; });
    var out = list.map(function (u) { have[u.id] = 1; return lateUnit(u, was[u.id], evs); });
    ui.before.units.forEach(function (u) { if (u.alive !== false && !have[u.id] && (!side || u.side === side)) { var c = lateUnit(Object.assign({}, u, {alive: false}), u, evs); if (c.alive) out.push(c); } });
    return out;
  }
  function lateBase(b, was, evs) {
    if (!was || !evs.some(function (e) { return /^(crater|basehit|basefall|repair)$/.test(e.k) && !e.unit && !e.start && sameAt(e, b.x, b.y); })) return b;
    var took = ui.late.done.filter(function (e) { return e.k === "basehit" && sameAt(e, b.x, b.y); }).length;
    var hit = ui.late.done.some(function (e) { return e.k === "crater" && sameAt(e, b.x, b.y); });
    return Object.assign({}, b, {hp: was.hp == null ? was.hp : Math.max(1, was.hp - took), out: was.out, runway: hit ? "cratered" : was.runway});
  }
  /* a building goes up, takes a hit or falls as its own event plays (27 Dec 2026) */
  function lateBlds(list, evs) {
    var was = {}, by = {}, have = {}, out = [];
    (ui.before.buildings || []).forEach(function (b) { if (b.alive !== false) was[b.id] = b; });
    evs.forEach(function (e) { if (e.bld && !e.start) (by[e.bld] = by[e.bld] || []).push(e); });
    list.forEach(function (b) {
      if (b.alive === false) return;
      var q = by[b.id], w = was[b.id], c; if (q && !w && q.some(function (e) { return e.k === "build"; })) return;
      have[b.id] = 1; if (!q) return out.push(b);
      c = Object.assign({}, b);
      if (q.some(function (e) { return e.k === "build" && e.what !== "sitework"; })) c.left = (w && w.left) || 1;
      if (q.some(function (e) { return e.k === "basehit" || e.k === "repair"; })) c.hp = lateHp(b, w);
      out.push(c);
    });
    Object.keys(was).forEach(function (id) {
      var b = was[id], home = (ui.before.bases || {})[b.place]; if (have[id]) return;
      if ((by[id] || []).some(function (e) { return e.k === "kill"; }) || (home && evs.some(function (e) { return e.k === "basefall" && sameAt(e, home.x, home.y); }))) out.push(Object.assign({}, b, {hp: lateHp(b, b)}));
    });
    return out;
  }
  function lateHp(b, w) { return Math.max(1, (w && w.hp != null ? w.hp : E.BLD_HP) - ui.late.done.filter(function (e) { return e.k === "basehit" && e.bld === b.id; }).length); }
  function lateState(x) {
    remember(x); var evs = x && lateEvents(); if (!evs || !evs.length) return x;
    if (ui.lateOf && ui.lateOf.x === x && ui.lateOf.q === ui.late && ui.lateOf.n === ui.late.done.length) return ui.lateOf.s;
    var bases = {}, was = ui.before.bases || {};
    Object.keys(x.bases).forEach(function (k) { bases[k] = lateBase(x.bases[k], was[k], evs); });
    Object.keys(was).forEach(function (k) { if (!bases[k] && evs.some(function (e) { return e.k === "basefall" && sameAt(e, was[k].x, was[k].y); })) bases[k] = was[k]; });
    var s = Object.assign({}, x, {units: lateUnits(x.units, null, evs), bases: bases, buildings: lateBlds(x.buildings || [], evs), vp: ui.before.vp || x.vp});
    ui.lateOf = {x: x, q: ui.late, n: ui.late.done.length, s: s};
    return s;
  }
  function lateView(v) {
    var evs = v && ui.before && lateEvents(); if (!evs || !evs.length) return v;
    var was = ui.before.bases || {}, have = {}, wu = {}; ui.before.units.forEach(function (u) { wu[u.id] = u; });
    var bases = v.bases.map(function (b) { have[b.id] = 1; return lateBase(b, was[b.id], evs); });
    Object.keys(was).forEach(function (k) { var b = was[k]; if (!have[k] && (b.side === v.side || v.cells[b.x + "," + b.y]) && evs.some(function (e) { return e.k === "basefall" && sameAt(e, b.x, b.y); })) bases.push(Object.assign({id: k}, b)); });
    return Object.assign({}, v, {units: lateUnits(v.units, v.side, evs), enemies: v.enemies.map(function (u) { return lateUnit(u, wu[u.id], evs); }), bases: bases, vp: ui.before.vp || v.vp,
      buildings: lateBlds(v.buildings || [], evs).filter(function (b) { return b.side === v.side || b.stale || v.cells[b.x + "," + b.y]; })});
  }
  /* the playback calls these: a new run starts from the day's beginning, and each event shows its result once it has played */
  function lateStart(events) { if (ui.late && ui.late.done.length) ui.fsFx = null; ui.late = {all: events || [], done: []}; if (ui.before) { if (els.map && els.map.isConnected) drawMap(); if (events.some(lateWorthy) || injectWait()) lateDraw(); } }
  function latePlayed(e, quiet) { if (!ui.late || ui.late.done.indexOf(e) >= 0) return; ui.late.done.push(e); if (!quiet && ui.before && (lateWorthy(e) || e.k === "inject")) lateDraw(); else if (e.k === "arrive") fogTick(); if (!quiet && (e.k === "arrive" || e.k === "build")) stripTick(); }
  /* The fog of war moves with the units (Captain Russell, 24 Dec 2026). While a day plays back, a side sees what its
     sensors see from where they are at that moment: each unit from its token's cell, closing the fog behind it, and one
     that is lost that day keeps its sight until its own loss has played. An enemy shows once it comes into view.
     late.pos holds where each of the side's units is now; the end of the playback is always the side's real view. */
  function flight() {
    lateEvents(); var q = ui.late; if (!q || q.pos) return q;
    q.pos = {}; q.ride = {}; q.end = {};
    q.all.forEach(function (e) {
      if (e.unit && e.carrier) q.ride[e.unit] = e.carrier;
      if (e.k !== "move" || !e.from || !e.at) return;
      if (!q.pos[e.unit]) q.pos[e.unit] = e.from; q.end[e.unit] = e.at;
    });
    return q;
  }
  function flown(id, c) {
    var q = busyFx() && ui.before ? flight() : null; if (!q) return;
    q.pos[id] = c; Object.keys(q.ride).forEach(function (r) { if (q.ride[r] === id) q.pos[r] = c; }); fogTick();
  }
  function landed() { var q = busyFx() && ui.before ? flight() : null; if (!q) return; Object.keys(q.end).forEach(function (id) { q.pos[id] = q.end[id]; }); fogTick(); }
  function fogView(v) {
    if (!v || !busyFx()) return v;
    var g = st(), sd = v.side, shut = stillShut().filter(function (e) { return e.side === sd; }), isl = oldHolders(g), q = ui.before ? flight() : null, now = g;
    if (!q && !shut.length && !isl) return v;
    if (q) {
      var tks = E.trackOf(g, sd), trk = {}; tks.forEach(function (t) { trk[t.id] = 1; });
      var due = q.all.filter(function (e) { return e.k === "arrive" && e.side === sd && q.done.indexOf(e) < 0; }), old = {};
      ui.before.units.forEach(function (u) { old[u.id] = 1; });
      now = Object.assign({}, g, {units: g.units.filter(function (u) {
        /* a new unit sees nothing until it arrives */
        return u.side !== sd || old[u.id] || !due.some(function (e) { return sameAt(e, u.x, u.y) && (e.text || "").indexOf(" " + u.label + " arrives") >= 0; });
      }).map(function (u) { var p = u.side === sd && q.pos[u.id]; return p && (p[0] !== u.x || p[1] !== u.y) ? Object.assign({}, u, {x: p[0], y: p[1]}) : u; })
        /* the units the A2 tracks are in sight all the way to where they end the day */
        .map(function (u) { return trk[u.id] && q.pos[u.id] ? Object.assign({}, u, {x: q.pos[u.id][0], y: q.pos[u.id][1]}) : u; })
        /* Enhanced Sensors lasts through the day's playback, then ends */
        .map(function (u) { return u.side === sd && U[u.type].sam && u.modeDay === ui.before.turn ? Object.assign({}, u, {modeDay: g.turn}) : u; })});
      now.track = Object.assign({}, g.track);
      now.track[sd] = tks.map(function (t) { var p = q.pos[t.id]; return p ? Object.assign({}, t, {x: p[0], y: p[1]}) : t; });
    }
    var end = E.sightOf(cfg.state(), sd), cur = seesWithout(now, sd, shut, isl, q && ui.beforeIsr === sd), vc = Object.assign({}, cur.cells);
    Object.keys(v.cells).forEach(function (k) { if (!end.cells[k]) vc[k] = true; });   /* what no sensor explains, a satellite photo, stays */
    var bases = (ui.mem && ui.mem.bases) || {}, blds = (ui.mem && ui.mem.blds) || {}, noB = {};
    shut.forEach(function (e) { if (e.what === "outpost") Object.keys(g.bases).forEach(function (k) { if (g.bases[k].side === sd && atXY(g.bases[k], e)) noB[k] = 1; }); });
    return Object.assign({}, v, {cells: vc, enemies: v.enemies.filter(function (u) { return cur.units[u.id] || !end.units[u.id]; }),
      buildings: v.buildings.filter(function (b) { return b.side === sd || b.stale || vc[b.x + "," + b.y] || blds[b.id]; }),
      bases: v.bases.filter(function (b) { var k = b.x + "," + b.y; return !noB[b.id] && (b.side === sd || vc[k] || !v.cells[k] || bases[b.id]); })});
  }
  /* Locking in the Intelligence main effort opens the extra sight one unit at a time (Captain Russell, 24 Dec 2026): ui.isr
     holds the steps, nearest the Main Base first, and what a step adds stays under the fog until its turn. */
  /* was = {g: the state before the change, isr: whether Intelligence was already on, sam: the SAM just locked in}, or null
     when the main effort itself is what changed */
  function isrSteps(v, fog, plus, was) {
    var g = st(), sd = v.side, by = {}, main = Object.keys(g.bases).map(function (k) { return g.bases[k]; }).filter(function (b) { return b.side === sd && b.kind === "main"; })[0];
    var add = function (x, y, see, name) { var k = x + "," + y; if (see > 0 && !(by[k] && by[k].r >= see)) by[k] = {at: [x, y], r: see, name: name, cells: [], units: []}; };
    g.units.forEach(function (u) { if (u.side === sd && u.alive !== false && !u.aboard && u.x != null && U[u.type].see) add(u.x, u.y, E.sensorOf(g, u, plus).see, u.label); });
    Object.keys(g.bases).forEach(function (k) { var b = g.bases[k]; if (b.side === sd && !b.out) add(b.x, b.y, 2 + plus, b.kind === "main" ? "Main Base" : "Outpost"); });
    var steps = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return main ? E.dist(main.x, main.y, a.at[0], a.at[1]) - E.dist(main.x, main.y, b.at[0], b.at[1]) : 0; });
    var first = function (x, y) { return steps.filter(function (s) { return E.dist(s.at[0], s.at[1], x, y) <= s.r; })[0]; };
    Object.keys(v.cells).forEach(function (k) { var c = xyOf(k), s = fog[k] && first(c[0], c[1]); if (s) s.cells.push(c); });
    var plain = E.sightOf(was ? was.g : g, sd, !!was && was.isr).units;
    v.enemies.forEach(function (u) { var s = !plain[u.id] && first(u.x, u.y); if (s) s.units.push(u.id); else if (was && !plain[u.id]) steps.push({at: [u.x, u.y], r: 1, name: "", cells: [], units: [u.id]}); });
    var out = steps.filter(function (s) { return s.cells.length || s.units.length; });
    /* a SAM whose extra cell was already in view still sweeps its radar once */
    if (!out.length && was && was.sam) out.push({at: [was.sam.x, was.sam.y], r: E.sensorOf(g, was.sam, plus).see, name: was.sam.label, cells: [], units: []});
    return out;
  }
  function isrView(v) {
    var q = ui.isr; if (!v || !q || q.side !== v.side || q.turn !== v.turn || busyFx()) return v;
    var vc = Object.assign({}, v.cells), hide = {};
    q.steps.forEach(function (s) { s.cells.forEach(function (c) { delete vc[c[0] + "," + c[1]]; }); s.units.forEach(function (id) { hide[id] = 1; }); });
    return Object.assign({}, v, {cells: vc, enemies: v.enemies.filter(function (u) { return !hide[u.id]; }),
      buildings: v.buildings.filter(function (b) { return b.side === v.side || b.stale || vc[b.x + "," + b.y]; }),
      bases: v.bases.filter(function (b) { var k = b.x + "," + b.y; return b.side === v.side || vc[k] || !v.cells[k] || (ui.mem && ui.mem.bases && ui.mem.bases[b.id]); })});
  }
  function isrPlay(q) {
    var gap = Math.max(600, Math.min(1000, 9000 / q.steps.length));
    (function next() {
      if (ui.isr !== q) return;
      var s = q.steps[0], here = s && els.map && els.map.isConnected && cfg.side() === q.side && !busyFx() && st().turn === q.turn;
      if (!here) { ui.isr = null; if (s && els.map && els.map.isConnected) drawMap(); return; }
      root.SFFX.intelReveal(els.map, s.cells, [s.at], {r: s.r, quick: true, label: (s.name ? s.name.toUpperCase() + ": VISION " + s.r : "SAM FOUND")});
      setTimeout(function () { if (ui.isr !== q) return; q.steps.shift(); fogNowDraw(); }, 250);
      setTimeout(next, gap);
    })();
  }
  /* between full draws only the fog changes, unless an enemy, a base or a building came into view or left it */
  function shownKey(v) { return v.enemies.concat(v.bases, v.buildings).map(function (q) { return q.id; }).join(); }
  function fogTick() {
    if (!ui.fogT) ui.fogT = root.requestAnimationFrame(function () { ui.fogT = 0; fogNowDraw(); });
  }
  function fogNowDraw() {
    var v = els.map && els.map.isConnected && (busyFx() || ui.isr) ? view() : null, mem = ui.mem; if (!v || !mem || !mem.fog) return;
    if (mem.shown !== shownKey(v)) return drawMap();
    var fog = {};
    els.map.querySelectorAll(".cell").forEach(function (c) {
      var k = c.dataset.x + "," + c.dataset.y, on = !v.cells[k]; if (on) fog[k] = 1;
      if (on !== !!mem.fog[k]) { c.classList.toggle("fog", on); c.classList.toggle("refog", on); c.classList.toggle("unfog", !on); }
    });
    els.map.querySelectorAll(".cl").forEach(function (c) { c.classList.toggle("fog", !!fog[c.dataset.k]); });
    mem.fog = fog;
  }
  function lateDraw() {
    if (ui.lateT) return;
    ui.lateT = root.requestAnimationFrame(function () { ui.lateT = 0; if (els.map && els.map.isConnected) { drawMap(); drawPanel(); } });
  }
  function unit(id) { return E.unitById(st(), id); }
  /* a bought infantry unit waits on its base until an airlifter loads it (21 Dec 2026) */
  function waitsLift(u) { return !!u && u.type === "garrison" && !u.aboard && u.x != null && !E.islandAt(u.x, u.y) && !E.raidCell(u.side, u.x, u.y); }
  /* A unit as this screen may know it: an enemy comes from the side's view, so a decoy keeps looking like what it
     imitates (test and practice mode hold the whole game). */
  function seen(id) {
    var u = unit(id), v = view(); if (!u || !v || u.side === v.side) return u;
    var e = v.enemies.filter(function (q) { return q.id === id; })[0];
    if (!e) return null; var c = {}; Object.keys(e).forEach(function (k) { c[k] = e[k]; }); c.alive = true; return c;
  }
  function O() { return cfg.orders(); }
  /* Track and Target (Captain Russell, 25 Dec 2026): the enemy units picked for today, one for each radar plane, two with
     Air battle managers */
  function marks() { return E.markIds(O()); }
  function isMarked(t) { return !!t && marks().indexOf(t.id) >= 0; }
  /* each waits on the JFACC like the satellite photo (Captain Russell, 25 Dec 2026): the odds count it only once approved,
     and the approval locks it in */
  function isTracked(t) { return isMarked(t) && E.markOk(O(), t.id); }
  function foe(id) { var v = view(); return v && id ? v.enemies.filter(function (u) { return u.id === id; })[0] || null : null; }
  /* a unit tracked yesterday: in sight today because of it */
  function wasTracked(t) { return !!t && !!cfg.side() && E.trackOf(st(), cfg.side()).some(function (k) { return k.id === t.id && k.x === t.x && k.y === t.y; }); }
  /* the enemy units in a cell the A2 can track, the most valuable first. A right click on a cell with several makes
     them glow in the detail pane until one is picked there (Captain Russell, 25 Dec 2026; ui.mkAt is "turn:x,y") */
  function foesAt(x, y) { var v = view(); return v ? v.enemies.filter(function (u) { return u.x === x && u.y === y && canAdd(u); }).sort(function (p, q) { return (U[q.type].cost || 0) - (U[p.type].cost || 0) || (p.id < q.id ? -1 : 1); }) : []; }
  /* Track and Target is the radar plane's (Captain Russell, 25 Dec 2026): it reaches E.TRACK_R cells from where the plane is now */
  function isRadar(u) { return U[u.type].role === "Early warning"; }
  function radars() { var sd = cfg.side(); return sd ? st().units.filter(function (u) { return u.alive !== false && u.side === sd && u.x != null && isRadar(u) && !u._gone; }) : []; }
  function inTrack(t) { var sd = cfg.side(); return !!(sd && E.trackRadar(st(), sd, t)); }
  function tracksLeft() { return Math.max(0, E.trackCap(st(), cfg.side()) - marks().length); }
  /* can the A2 still pick: a free track, or a pick the JFACC hasn't approved that can still change */
  function canTrack() { return canTeam("mark") && !locked() && (tracksLeft() > 0 || marks().some(function (id) { return !E.markOk(O(), id); })); }
  function canAdd(t) { return !isMarked(t) && !!E.trackAdd(st(), cfg.side(), O(), t.id); }
  function addMark(id) { var all = E.trackAdd(st(), cfg.side(), O(), id); if (all) { ui.mkAt = null; O().mark = all; if (root.SFSound) SFSound.play("lock"); changedTeam("mark"); } }
  function trackPick(x, y) {   /* a right click on a cell: its enemy, or its enemies glowing in the detail pane */
    var f = foesAt(x, y); if (!f.length || !canTrack()) return;
    if (f.length > 1) ui.mkAt = st().turn + ":" + x + "," + y; else addMark(f[0].id);
  }
  function trackAt(x, y) { return foesAt(x, y)[0] || null; }
  /* The enemy's eyes on this side (Captain Russell, 25 Dec 2026): its own unit the enemy tracks, and the part of an enemy
     satellite photo over cells it can see. In the enemy's color, and only once the day's playback is over. */
  function warned() { var v = cfg.side() && !busyFx() && !st().over ? view() : null; return (v && v.warn) || {track: [], sat: []}; }
  function warnOn(id) { return warned().track.filter(function (q) { return q.id === id; })[0] || null; }
  function warnNotes() {
    var w = warned(); if (!w.track.length && !w.sat.length) return [];
    var them = NAME[E.OTHER[cfg.side()]];
    return w.track.map(function (q) { var u = unit(q.id), n = u ? u.label : "unit"; return q.old ? them + " still sees your " + n + ". Move it to break the track." : them + " is tracking your " + n + "."; })
      .concat(w.sat.map(function (cells) {
        var n = view().units.filter(function (u) { return u.x != null && !u.aboard && cells.some(function (c) { return c[0] === u.x && c[1] === u.y; }); }).length;
        return them + "'s satellite photographed " + sec(satSpot(cells)) + (n ? " with " + n + " of your units in it." : "."); }));
  }
  /* the cell nearest the middle of the part of the photo this side sees */
  function satSpot(cells) {
    var mx = 0, my = 0; cells.forEach(function (c) { var m = E.hexMid(c[0], c[1]); mx += m[0] / cells.length; my += m[1] / cells.length; });
    return cells.slice().sort(function (a, b) { var p = E.hexMid(a[0], a[1]), q = E.hexMid(b[0], b[1]); return Math.hypot(p[0] - mx, p[1] - my) - Math.hypot(q[0] - mx, q[1] - my); })[0];
  }
  /* every tracked unit the map should show: the side's own, or both sides' on the White Cell map; old: tracked yesterday */
  function markSets() {
    var g = st(), sd = cfg.side(), out = [];
    orderSets().forEach(function (set) { E.markIds(set.o).forEach(function (id) { out.push({id: id, s: set.s, ok: E.markOk(set.o, id)}); }); });
    (sd ? [sd] : E.SIDES).forEach(function (s) { E.trackOf(g, s).forEach(function (k) { if (k.x != null && !out.some(function (q) { return q.s === s && q.id === k.id; })) out.push({id: k.id, s: s, ok: true, old: true}); }); });
    return out;
  }
  /* the same mark in a list of units (a base, a stack): brackets on its picture and a tag, so the tracked one stands out
     from the rest (Captain Russell, 27 Dec 2026) */
  function trkIn(u) {
    var sd = cfg.side(), q = markSets().filter(function (m) { return m.id === u.id; })[0], w = !q && warnOn(u.id);
    if (!q && !w) return null;
    var wait = q && !q.ok, old = (q || w).old;
    return {style: "--st:" + (w ? SIDE_TONE[E.OTHER[sd]] : q.s === sd ? seatTone("A2") : SIDE_TONE[q.s]),
      pic: '<svg class="cptrk" viewBox="-16 -9 32 18" aria-hidden="true"><path class="trk' + (wait ? " wait" : "") + '" d="M-14 -3V-7.5H-9M9 -7.5H14V-3M14 3V7.5H9M-9 7.5H-14V3"/></svg>',
      tag: '<span class="cptag">' + (wait ? "Pending" : old ? "Tracked yesterday" : "Tracked") + "</span>"};
  }
  /* one unit in a list: tk is trkIn's answer */
  function cpOpen(u, looks, tk) {
    return '<button type="button" class="cp-row ' + u.side + (tk ? " tracked" : "") + '"' + (tk ? ' style="' + tk.style + '"' : "") + ' data-sel="' + u.id + '">' +
      (tk ? '<span class="cppic">' + thumb(looks, u.side, hurtUnit(u)) + tk.pic + "</span>" : thumb(looks, u.side, hurtUnit(u)));
  }
  /* SEAD (Captain Russell, 21 Dec 2026, gameplay review): the enemy SAMs a multirole jet on its SEAD loadout could fire
     its anti-radiation missile at from where it ends the day, the tracked one first; why is set for one it may not hit */
  function loOf(u) { var o = (O() && O().units[u.id]) || {}; return o.loadout || u.loadout || "aa"; }
  function seadOn(u) { return !!(u && U[u.type] && U[u.type].multirole && u.side === cfg.side() && loOf(u) === "sead" && !E.damaged(u)); }
  function seadTargets(u, from) {
    var v = view(), g = st(), sd = u.side; if (!v) return [];
    var e = from || endOf(u), me = {type: u.type, side: sd, x: e[0], y: e[1]};
    return v.enemies.filter(function (t) { return t.x != null && U[t.type] && U[t.type].sam && E.dist(e[0], e[1], t.x, t.y) <= E.SEAD_RANGE; }).map(function (t) {
      var why = E.cityAt(t.x, t.y) ? "In a city: off limits" : "";
      return {t: t, why: why, mk: isTracked(t), d: E.dist(e[0], e[1], t.x, t.y), o: why ? null : E.odds(g, me, t, "sead", {marked: isTracked(t)})};
    }).sort(function (p, q) { return (p.why ? 1 : 0) - (q.why ? 1 : 0) || (q.mk ? 1 : 0) - (p.mk ? 1 : 0) || p.d - q.d; });
  }
  /* a damaged aircraft in the air flies home by itself: no orders, no movement range, only its path home (Captain Russell, 24 Dec 2026) */
  function goesHome(u) { return !!(u && u.x != null && E.damaged(u)); }
  function endOf(u, ord) { ord = ord || O(); if (u.x != null && !u.parked && E.damaged(u)) return E.rtbCell(st(), u, ord); var o = ord && ord.units[u.id]; return o && o.to ? o.to : [u.x, u.y]; }
  /* Whose planned moves the map draws: a side's own orders, or for the White Cell both sides' at once, with no fog
     (Captain Russell, 20 Dec 2026; cfg.allOrders gives {usa, china}). In the White Cell view each line, arrow and
     ghost takes its side's color, so the two plans read apart. */
  function orderSets() {
    var sd = cfg.side();
    if (sd) return O() ? [{s: sd, o: O(), white: false}] : [];
    var all = cfg.allOrders && cfg.allOrders(); if (!all) return [];
    var g = st();
    return ["usa", "china"].filter(function (k) { return all[k] && !(g.basesSet && g.basesSet[k] === false); })
      .map(function (k) { return {s: k, o: all[k], white: true}; });
  }
  var SIDE_TONE = {usa: "var(--usa)", china: "var(--china)"};
  function ord(id) { var o = O().units; return o[id] || (o[id] = {}); }
  /* Looking around before day 1 (Captain Russell, 25 Dec 2026): once the COA is locked in, a seat sees its cards, units and
     ranges as they will be on day 1, and anything that would give an order only points back at the banner (LOOK_ACTS). */
  function look() { return !!(cfg.look && cfg.look()); }
  function lookNo() { ui.pick = null; hideTip(); if (cfg.lookNo) cfg.lookNo(); return true; }
  var LOOK_ACTS = ("melock drop op site makebuy fix modelock lift load loadlock unload tank reload hold loadout task mode n clear-strike clear-salvo clear-fire clear dlook dlock aimat " +
    "pick-strike pick-salvo pick-fire pick-sat satclear aimdrop track markclear addbuy unbuy okpick okconfirm learn allypick allygo cyask cygo askbuy reqbuy reqdrop posture").split(" ");
  function locked() { return look() ? false : cfg.locked ? cfg.locked() : false; }
  function canTeam(f) { return !locked() && (cfg.team || []).indexOf(f) >= 0; }
  /* An engineer team or SAM the A4/A7 already gave a job today stays off the airlifter (Captain Russell, 27 Dec 2026) */
  function heldBack(q) { return E.busyToday(q, O()) && !(cfg.a4Played && !cfg.a4Played()); }
  function canLoad(g, u) { return E.loadable(g, u).filter(function (q) { return !heldBack(q); }); }
  /* The A4/A7's troops loaded today, told to the screen that orders them */
  function aboardNotes() {
    if (!cfg.side || !cfg.side() || !st() || busyFx()) return [];
    var sd = cfg.side(), g = st();
    return g.units.filter(function (q) { return q.alive && q.side === sd && q.aboard && (U[q.type].eng || U[q.type].sam) && cfg.can(q); }).map(function (q) {
      var a = unit(q.aboard); return a && a.loadDay === g.turn && !cfg.can(a) ? q.label + " is aboard " + a.label + "." : ""; }).filter(Boolean);
  }
  /* The cyber attack, told to both staffs for as long as it lasts (Captain Russell, 28 Dec 2026) */
  function cyberNotes() {
    var g = st(), c = g && g.cyber, sd = cfg.side && cfg.side(); if (!c || !sd || g.over || !E.samsDown(g, E.OTHER[c.by])) return [];
    var last = c.turn + E.CYBER_DAYS - 1;
    return [sd === c.by ? "Every " + ADJ[E.OTHER[sd]] + " SAM is offline through day " + last + "." : "Cyber attack: every one of your SAMs is offline through day " + last + "."];
  }
  function mine(u) { return !locked() && u && u.alive && cfg.side() === u.side && cfg.can(u); }
  function changedUnit(id) { var o = O().units[id]; if (o && !Object.keys(o).length) { delete O().units[id]; o = null; } var p = {units: {}}; p.units[id] = o || null; cfg.changed(p); }
  function meNow() { return O().mainEffort; }
  function changedTeam(f) { var p = {team: {}}; p.team[f] = O()[f]; cfg.changed(p); }
  /* The A2's pick goes to the JFACC at once (Captain Russell, 20 Dec 2026: no Lock in target step). The A2 may pick
     again until the JFACC approves; the approval locks it in (and takes the photo). */
  /* A side with two photos a day aims both in a row and both wait on the JFACC together (23 Dec 2026; none has two since
     28 Dec 2026): sat and sat2 in the draft. satFree is the next empty one, or null when every photo left is aimed;
     satOpen is the aim a right click sets: the one being changed, else the next empty one, else the last one aimed. */
  function satFree() { var sd = cfg.side(), o = O(); if (!sd || !o || E.satAims(o).length >= E.satLeft(st(), sd)) return null; return !o.sat ? "sat" : !o.sat2 ? "sat2" : null; }
  function satOpen() {
    var o = O(); if (!o) return null;
    var can = function (f) { return f && o[f] && okOf(E.spendKey("sat", o[f])) !== true ? f : null; };
    return can(ui.satF) || satFree() || can(ui.satL) || can("sat2") || can("sat");
  }
  function satLocked() { var sd = cfg.side(), o = O(); return !sd || !o || locked() || !!E.satUsed(st(), sd) || !satOpen(); }
  function aimAt(k, v) {
    ui.aim = null; only("act"); ui.act = k;
    if (k === "sat") {
      if (satLocked()) return;
      var f = satOpen(), other = O()[f === "sat" ? "sat2" : "sat"];
      if (other && String(other) === String(v.at)) return void (ui.pick = "sat");   /* the other photo is aimed there already */
      O()[f] = v.at; ui.satL = f; ui.satF = null; changedTeam(f);
      /* another photo to aim: the next right click places it */
      if (satFree()) ui.pick = "sat";
    }
  }
  /* Once the JFACC approves the aim, the photo is taken at once (on a seat's screen the White Cell laptop takes it). */
  function satFire() {
    var sd = cfg.side(), o = O(); if (!sd || !o) return;
    E.satAims(o).forEach(function (q) {
      if (E.satUsed(st(), sd) || (o.approve || {})[q.key] !== true) return;
      if (cfg.satShot) cfg.satShot(sd, q.at); else E.satTake(st(), sd, o, q.at);
    });
  }
  /* "mine" when this screen orders the unit (even while orders are locked), "other" for the rest of its side */
  function ctl(u) {
    var sd = cfg.side(), d = u && U[u.type]; if (!sd || !d || u.side !== sd || !O()) return "";
    if (d.kind === "space") return canTeam("sat") || (cfg.team || []).indexOf("sat") >= 0 ? "mine" : "other";
    return cfg.can(u) ? "mine" : "other";
  }

  /* ---------- map ---------- */
  function busyFx() { return !!(root.SFFX && root.SFFX.busy && root.SFFX.busy()); }
  /* A building or upgrade that changes the map (Captain Russell, 23 Dec 2026) shows it only once its own animation has
     played: a Radar site's and an Outpost's sight, the Outpost itself, Signals intelligence, and a
     radar island's sight when the island changes hands. Drawing only: the engine already counts them. */
  var OPENS = {radar: 1, outpost: 1, sigint: 1, listen: 1};
  function openKey(e) { return [e.turn, e.side, e.what, e.at || ""].join("|"); }
  function dayOpens() { return (cfg.events ? cfg.events() : []).filter(function (e) { return (e.k === "build" || e.k === "upgrade" || e.k === "listen") && OPENS[e.what]; }); }
  function stillShut() { var op = ui.opened || {}; return dayOpens().filter(function (e) { return !op[openKey(e)]; }); }
  function atXY(b, e) { return e.at && b.x === e.at[0] && b.y === e.at[1]; }
  function seesWithout(g, s, evs, isl, isr) {
    var q = Object.assign({}, g), mine = evs.filter(function (e) { return e.side === s; });
    q.buildings = (g.buildings || []).filter(function (b) { return !mine.some(function (e) { return b.side === s && b.kind === e.what && atXY(b, e); }); });
    q.bases = {}; Object.keys(g.bases || {}).forEach(function (k) { var b = g.bases[k]; if (!mine.some(function (e) { return e.what === "outpost" && b.side === s && atXY(b, e); })) q.bases[k] = b; });
    var up = {}; Object.keys(g.upgrades || {}).forEach(function (k) { up[k] = g.upgrades[k]; });
    if (up[s]) { up[s] = Object.assign({}, up[s], {done: Object.assign({}, up[s].done)}); mine.forEach(function (e) { if (up[s].done[e.what] > 1) up[s].done[e.what]--; else delete up[s].done[e.what]; }); }
    q.upgrades = up;
    if (mine.some(function (e) { return e.what === "listen"; })) q.heard = null;
    if (isl) q.islands = isl;
    return E.sightOf(q, s, isr);
  }
  function gained(more, less) {
    return {cells: Object.keys(more.cells).filter(function (k) { return !less.cells[k]; }), units: Object.keys(more.units).filter(function (id) { return !less.units[id]; })};
  }
  function xyOf(k) { return k.split(",").map(Number); }
  /* islands as the map shows them while a playback runs: a new holder waits for the end */
  function oldHolders(g) {
    var h = (ui.mem || {}).hold, out = null;
    if (busyFx() && h) SC.islands.forEach(function (i) { var was = h[i.id]; if (i.bonus === "radar" && ui.islNow !== i.id && was != null && was !== (g.islands[i.id].holder || "")) { out = out || Object.assign({}, g.islands); out[i.id] = Object.assign({}, g.islands[i.id], {holder: was || null}); } });
    return out;
  }
  /* the day's "holds the island" line: the name takes the holder's color, and a radar island opens its sight */
  function islandNow(e) {
    var g = st(), sd = cfg.side(), v = cfg.view(), h = (ui.mem || {}).hold;
    var isl = h && SC.islands.filter(function (i) { return new RegExp(" (holds|claims) " + i.name + ":").test(e.text || "") && g.islands[i.id].holder === e.side && h[i.id] != null && h[i.id] !== e.side; })[0];
    if (!isl) return null;
    var cells = null, was = isl.bonus === "radar" && (!sd || sd === e.side) ? oldHolders(g) : null, shut = stillShut();
    if (was) cells = gained(seesWithout(g, e.side, shut), seesWithout(g, e.side, shut, was)).cells.map(xyOf).filter(function (c) { return !v || v.cells[c[0] + "," + c[1]]; });
    ui.islNow = isl.id; ui.mem.goneIsl = null; drawMap(); ui.islNow = null;
    return cells ? {cells: cells, origins: [isl.cells[0]], r: 3, label: "RADAR ISLAND: VISION 3"} : null;
  }
  function openedBy(e) {
    if (e.k === "vp") return els.map && els.map.isConnected ? islandNow(e) : null;
    if (!OPENS[e.what] || !els.map || !els.map.isConnected) return null;
    var g = st(), sd = cfg.side(), v = cfg.view(), rest = stillShut().filter(function (q) { return openKey(q) !== openKey(e); });
    (ui.opened = ui.opened || {})[openKey(e)] = 1;
    if (sd && e.side !== sd) { drawMap(); return null; }
    var n = gained(seesWithout(g, e.side, rest, oldHolders(g)), seesWithout(g, e.side, rest.concat([e]), oldHolders(g)));
    var cells = n.cells.map(xyOf).filter(function (c) { return !v || v.cells[c[0] + "," + c[1]]; });
    drawMap();
    if (e.what === "listen") return {cells: [e.at], origins: [], label: "ENEMY FOUND"};
    if (e.what === "radar") return {cells: cells, origins: [e.at], r: 3, label: "RADAR SITE: STEALTH VISION 3"};
    if (e.what === "outpost") return {cells: cells, origins: [e.at], r: 2, label: "OUTPOST: VISION 2"};
    var us = (v ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive; })).filter(function (u) { return u.x != null; });
    var found = us.filter(function (u) { return n.units.indexOf(u.id) >= 0; }).map(function (u) { return [u.x, u.y]; });
    return found.length ? {cells: found, origins: [], label: "SIGNALS INTELLIGENCE: MISSILES FOUND"} : null;
  }
  /* on a phone the map is wider than the screen, so it opens on your own Main Base instead of its left edge (1 Jan 2027) */
  function openOnBase(g, sd) {
    var box = els.map.parentNode, b = sd && g.bases[Object.keys(g.bases).filter(function (k) { return g.bases[k].side === sd && g.bases[k].kind === "main"; })[0]]; if (!b || !box) return;
    var k = sd + b.x + "," + b.y + E.mapKey(); if (ui._onBase === k || box.scrollWidth <= box.clientWidth + 4) return;
    var c = els.map.querySelector('.cell[data-x="' + b.x + '"][data-y="' + b.y + '"]'); if (!c) return;
    ui._onBase = k; box.scrollLeft += c.getBoundingClientRect().left + c.offsetWidth / 2 - box.getBoundingClientRect().left - box.clientWidth / 2;
  }
  function drawMap() {
    if (!ui._open && els.map && root.SFFX && root.SFFX.onOpen) {
      ui._open = true;
      root.SFFX.onOpen({map: els.map, open: openedBy, played: latePlayed, unit: function (id) { var v = view(); return unit(id) || (v ? v.enemies.filter(function (q) { return q.id === id; })[0] : null); }, hurt: function (id) { var v = view(); return hurtUnit(unit(id) || (v ? v.enemies : []).filter(function (q) { return q.id === id; })[0]); }, flown: flown, landed: landed, lit: function (c) { var v = view(); return !v || !!v.cells[c[0] + "," + c[1]]; }, start: function (events) { lateStart(events || []); if (dayOpens().length) { ui.opened = {}; drawMap(); } }});
    }
    if (!ui._idle && root.SFFX && root.SFFX.onIdle) { ui._idle = true; root.SFFX.onIdle(function () { ui.late = null; trimLate(); if (els.map && els.map.isConnected) { drawMap(); drawPanel(); } }); }
    var g = st(), sd = cfg.side(), v = view(), sel = ui.sel ? unit(ui.sel) : null;
    E.SIDES.forEach(function (s) { SAMOFF[s] = E.samsDown(g, s); });
    var shut = busyFx() ? stillShut().filter(function (e) { return !sd || e.side === sd; }) : [], oldIsl = oldHolders(g), noBase = {};
    shut.forEach(function (e) { if (e.what === "outpost") Object.keys(g.bases).forEach(function (k) { if (g.bases[k].side === e.side && atXY(g.bases[k], e)) noBase[k] = 1; }); });
    var reach = {}, pickable = {}, satAll = sd ? E.satAreas(st(), sd) : [], satMore = sd && !E.satUsed(st(), sd);
    /* a satellite aim the A2 picked or locked in, not yet approved: its photo area gets a dashed bubble (satSvg) */
    var satAimAreas = satMore && O() ? E.satAims(O()).map(function (q) { return E.satBox(g, sd, q.at); }) : [];
    /* the cells where the selected aircraft would run dry without a tanker in reach (Captain Russell, 20 Dec 2026); moveLines draws both */
    var dry = {};
    if (sel && mine(sel) && !ui.pick && !goesHome(sel)) E.moveCells(g, sel, O()).forEach(function (c) { reach[c[0] + "," + c[1]] = true; var f = E.fuelCheck(g, sel, c, O()); if (f && !f.ok) dry[c[0] + "," + c[1]] = f; });
    ui.zone = {move: Object.keys(reach), dry: Object.keys(dry)};
    if ((ui.pick === "strike" || ui.pick === "salvo" || ui.pick === "fire") && sel) {
      var e = endOf(sel), r = ui.pick === "strike" ? 1 : ui.pick === "fire" ? U[sel.type].missile.range : (U[sel.type].salvoRange || 0);
      for (var x = 0; x < SC.w; x++) for (var y = 0; y < SC.h; y++) if (E.dist(e[0], e[1], x, y) <= r) pickable[x + "," + y] = true;
    }
    /* with a building picked on an engineer team's card, the tiles it can reach today and build on light up (27 Dec 2026) */
    var et = ui.pick === "site" && sd && O() ? unit(ui.sel) : null;
    if (et && mine(et)) pickable = siteSpots(et, ui.siteK);
    /* while the day plays back the storm stays where it was that day */
    var fxWas = injectWait() || (lateEvents() || []).some(function (e) { return e.storm; }), fxDay = fxWas && ui.before ? ui.before.turn : g.turn, fx = {}, effs = (fxWas && ui.before.effects || (v ? v.effects : g.effects) || []).filter(function (q) { return fxDay >= q.from && fxDay <= q.to; });
    function fxAdd(x, y, c, t) { var k = x + "," + y; (fx[k] = fx[k] || {c: [], t: []}); if (fx[k].c.indexOf(c) < 0) { fx[k].c.push(c); fx[k].t.push(t); } }
    /* the injects that sit on the map (Captain Russell, 25 Dec 2026): the typhoon with its whole path, a day tag on each
       part of it, fog or fishing boats over all the water, and the spotlight's island */
    var fxLabs = "";
    function fxLab(k, name, c, edge) { var m = E.hexMid(c[0], c[1]); fxLabs += '<span class="fxname ' + k + (edge ? " " + edge : "") + '" style="--ix:' + m[0] + ";--iy:" + m[1] + '">' + name + "</span>"; }
    var overSea = function (cls, tip) { for (var sx = 0; sx < SC.w; sx++) for (var sy = 0; sy < SC.h; sy++) if (E.seaCell(sx, sy)) fxAdd(sx, sy, cls, tip); };
    effs.forEach(function (q) {
      if (q.k === "typhoon") for (var td = Math.min(q.to, g.turns || q.to); td >= fxDay; td--) {   /* today last, so its tag is on top; never a day the match won't have */
        var ta = E.effectArea(q, td), now0 = td === fxDay;
        E.zoneCells(ta).forEach(function (c) { fxAdd(c[0], c[1], now0 ? "storm" : "stormnext", now0 ? "Typhoon today: an aircraft that ends the day here is lost" : "Typhoon on day " + td); });
        fxLab("typhoon" + (now0 ? "" : " next"), now0 ? "Typhoon" : "Day " + td, [ta[0], ta[1]]);
      }
      if (q.k === "seafog") overSea("seafog", "Sea fog: seen only from the next tile");
      if (q.k === "fishing") overSea("fish", "Fishing boats: every unit here shows to both sides");
      if (q.k === "spotlight") { var li = SC.islands.filter(function (i) { return i.id === q.island; })[0];
        if (li) { var ly = Math.max.apply(null, li.cells.map(function (c) { return c[1]; }));
          li.cells.forEach(function (c) { fxAdd(c[0], c[1], "spot", "World spotlight: everything it gives is doubled"); });
          fxLab("spotlight", "Spotlight \u00d72", li.cells.filter(function (c) { return c[1] === ly; })[0], "foot"); } }
    });
    /* the White Cell doesn't guess where a staff will put its bases (Captain Russell, 20 Dec 2026): a side's bases, units
       and buildings stay off the White Cell map until its A5/A9 locks the bases in */
    var unset = function (s) { return !sd && g.basesSet && g.basesSet[s] === false; };
    var bat = {};
    (v ? v.buildings : (g.buildings || []).filter(function (b) { return b.alive && !unset(b.side); })).forEach(function (b) { (bat[b.x + "," + b.y] = bat[b.x + "," + b.y] || []).push(b); });
    /* aiming the satellite outlines nothing up front: the square it would photograph follows the pointer (satPreview) */
    var at = {};
    function put(x, y, h) { (at[x + "," + y] = at[x + "," + y] || []).push(h); }
    var shown = v ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive && !unset(u.side); });
    /* the enemy SAMs the selected SEAD jet
       could fire at get a dashed ring (Captain Russell, 21 Dec 2026, gameplay review) */
    var sdT = {};
    if (sel && sd && seadOn(sel)) seadTargets(sel).forEach(function (q) { if (!q.why) sdT[q.t.id] = 1; });
    /* which way each aircraft points: along today's move, else the way it flew in on the last day */
    var heads = {};
    (cfg.events ? cfg.events() : []).forEach(function (ev) { if (ev.k === "move" && !ev.land && !ev.carrier) { var h = headAngle(ev.from, ev.at); if (h != null) heads[ev.unit] = h; } });
    orderSets().forEach(function (set) { shown.forEach(function (u) { if (u.side !== set.s || u.x == null) return; var h = headAngle([u.x, u.y], endOf(u, set.o)); if (h != null) heads[u.id] = h; }); });
    /* where each aircraft pointed on the last draw: a new move order turns it from there first (flyPlans) */
    ui.headsWas = ui.heads || {}; ui.heads = heads;
    shown.forEach(function (u) {
      if (u.x == null || u.aboard || u._gone) return;   /* packed aboard an airlifter: the airlifter wears a badge (22 Dec 2026) */
      var o = sd && O() && u.side === sd && O().units[u.id], go = o && o.to && (o.to[0] !== u.x || o.to[1] !== u.y);
      var ex = (sdT[u.id] ? " seadt" : "");
      put(u.x, u.y, chip(u, sd, false, sel && sel.id === u.id, ctl(u) + (go ? " going" : "") + ex, !sd || u.side === sd ? cargoOf(g, u) : null, heads[u.id]));
    });
    if (v) v.ghosts.forEach(function (gh) { put(gh.x, gh.y, chip(gh, E.OTHER[sd], true)); });
    var hit = {};
    /* the crosses mark only what has already played */
    (busyFx() ? (ui.late ? ui.late.done : []) : cfg.events ? cfg.events() : []).forEach(function (ev) { if ((ev.k === "kill" || ev.k === "lost" || ev.k === "crater") && ev.at) hit[ev.at[0] + "," + ev.at[1]] = ev.k; });
    /* Week 7 effects: what changed since the last draw (selection, newly seen cells, island holders). */
    /* locking in the Intelligence main effort widens the view at once: the cells it adds play an intel reveal
       (Captain Russell, 21 Dec 2026) */
    var intelOn = !!(sd && O() && O().meLock && O().mainEffort === "isr");
    if (!busyFx() && !g.over) ui.isrOn = intelOn ? sd : null;   /* the day's sensors keep the bonus while it plays back */
    /* own SAMs with Enhanced Sensors locked in today: the extra vision opens the same way the moment one is locked in
       (Captain Russell, 25 Dec 2026) */
    var sense = sd ? g.units.filter(function (u) { return u.side === sd && u.alive !== false && !u.aboard && u.x != null && E.sensing(g, u); }).map(function (u) { return u.id; }) : [];
    if (!busyFx()) ui.markOn = markSets().concat(warned().track.map(function (q) { return {id: q.id, s: E.OTHER[cfg.side()], ok: true, old: q.old}; }));
    var fogNow = {}, mem = ui.mem || (ui.mem = {}), fogKey = (sd || "white") + ":" + g.turn + (intelOn ? ":isr" : "") + (sd ? ":" + +E.has(g, sd, "sigint") + sense.join("") : "");
    /* research that sees farther opens the same way the moment the A5/A9 picks it (Captain Russell, 25 Dec 2026) */
    var upWas = mem.upg && mem.upgSide === sd ? mem.upg : null, upNow = sd && g.upgrades && g.upgrades[sd] && g.upgrades[sd].done || {};
    var saw = upWas && (upWas.sigint || 0) < (upNow.sigint || 0), sawMe = intelOn && !!mem.fogKey && mem.fogKey.indexOf(sd + ":" + g.turn + ":isr") < 0;
    var newSam = mem.sense ? sense.filter(function (id) { return mem.sense.indexOf(id) < 0; }) : [];
    if (!busyFx()) { mem.upg = Object.assign({}, upNow); mem.upgSide = sd; mem.sense = sense; }
    var unfog = mem.fog && mem.fogSide === (sd || "white") && (mem.fogKey !== fogKey || busyFx() || ui.isr) ? mem.fog : null;
    var waitView = false;
    if (unfog && (sawMe || saw || newSam.length) && v && !busyFx() && mem.fogKey.indexOf(sd + ":" + g.turn + ":") === 0 && root.SFFX && root.SFFX.intelReveal && !(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      var isr = {side: sd, turn: g.turn, steps: isrSteps(v, mem.fog, intelOn ? 2 : 0, sawMe ? null : (function () {
        var q = Object.assign({}, g, {units: g.units.map(function (u) { return newSam.indexOf(u.id) >= 0 ? Object.assign({}, u, {modeDay: 0}) : u; })});
        if (saw) { var up = {}; up[sd] = Object.assign({}, g.upgrades[sd], {done: upWas}); q.upgrades = Object.assign({}, g.upgrades, up); }
        return {g: q, isr: intelOn, sam: newSam.length ? unit(newSam[0]) : null}; })())};
      if (isr.steps.length) { ui.isr = isr; mem.fogKey = fogKey; setTimeout(function () { isrPlay(isr); }, 30); return drawMap(); }
      /* a seat's own screen knows of the lock in before the White Cell sends the wider view: keep waiting for it (26 Dec 2026) */
      if (sawMe) waitView = true;
    }
    var fresh = mem.sel !== ui.sel; mem.sel = ui.sel;
    var holdPrev = mem.hold || null; mem.hold = {};
    var html = "", inames = "", tops = "", thr = ui.threat && v && sd ? threatCells(g, v, sd) : null;
    if (ui.thrBtn) ui.thrBtn.hidden = !sd || !v;
    for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
      var k = xx + "," + yy, cls = ["cell"], b = E.baseAt(g, xx, yy), isl = E.islandAt(xx, yy), inner = "";
      if (b && noBase[b.id]) b = null;   /* an Outpost appears as its opening plays */
      var tile = E.tileAt(xx, yy), tipsX = [], thrTip = "";   /* the hover text is only what the panes don't say: which enemies reach this cell (Captain Russell, 25 Dec 2026) */
      if (isLand(g, xx, yy)) cls.push("land");
      if (isl) cls.push("island");
      if (v && !v.cells[k]) { cls.push("fog"); if (mem.fog && mem.fogSide === sd && !mem.fog[k]) cls.push("refog"); fogNow[k] = 1; } else if (unfog && unfog[k]) cls.push("unfog");
      if (reach[k]) cls.push("reach");
      if (pickable[k]) cls.push("pickable");
      if (thr && thr[k]) { cls.push("thr", "thr-" + thr[k].k, E.OTHER ? E.OTHER[sd] : sd === "usa" ? "china" : "usa"); tipsX.push(thrTip = "Enemy threat: " + thr[k].t.join(", ")); }
      if (ui.hl && ui.hl[0] === xx && ui.hl[1] === yy) cls.push("hl");
      /* the selected unit's cell, and where its move ends (Captain Russell, 13 Dec 2026: make it plain) */
      /* a picked ground cell or stack glows like a picked unit's cell, so it is plain what a click off will clear
         (Captain Russell, 21 Dec 2026) */
      var cellOn = [ui.ground, ui.cellv].some(function (q) { return q && q[0] === xx && q[1] === yy; });
      if ((sel && sel.x === xx && sel.y === yy) || cellOn) cls.push("selcell");
      else if (sel && O() && O().units[sel.id] && O().units[sel.id].to && O().units[sel.id].to[0] === xx && O().units[sel.id].to[1] === yy) cls.push("selto");
      if (fx[k]) cls = cls.concat(fx[k].c);
      if (satAimAreas.some(function (q) { return E.inZone(q, xx, yy); })) { tipsX.push("Satellite aim, waiting on the JFACC's approval"); }
      /* an enemy base this side hasn't found stays off its map (19 Dec 2026) */
      var bv = b && (v ? v.bases.filter(function (q) { return q.id === b.id; })[0] : unset(b.side) ? null : b);
      if (bv) {
        cls.push("base", b.side);
        if (ui.base === b.id && cls.indexOf("selcell") < 0) cls.push("selcell");
        /* a base is its picture and its flag (27 Dec 2026), an Outpost a smaller one; the word shows only once it is cratered or destroyed */
        var opSh = b.kind !== "main" && (at[k] || []).length ? " shared" : "";
        if (bv.out || bv.runway === "cratered") inner += '<span class="btag' + (bv.out ? " out" : bv.runway === "cratered" ? " crater" : "") + (ui.base === b.id ? " on" : "") + '">' + (b.kind === "main" ? "MAIN" : "OP " + (/(\d+)$/.exec(b.name) || ["", "1"])[1]) + (bv.out ? "" : baseBar(bv)) + "</span>";
        if (b.kind === "main") inner += '<span class="bldg main ' + b.side + (bv.out ? " stale" : "") + ((at[k] || []).length ? " shared" : "") + '">' + SFShape.svg("main") + (bv.out || bv.runway === "cratered" ? "" : baseBar(bv)) + (!bv.out && bv.hp != null && bv.hp < baseMax(bv) ? CRACK : "") + "</span>";
        if (b.kind !== "main") inner += '<span class="bldg op ' + b.side + (bv.out ? " stale" : "") + ((at[k] || []).length ? " shared" : "") + '">' + SFShape.svg("outpost") + (bv.out || bv.runway === "cratered" ? "" : baseBar(bv)) + (!bv.out && bv.hp != null && bv.hp < baseMax(bv) ? CRACK : "") + "</span>";
        if (b.kind === "main" || !bv.out) inner += '<span class="bflag' + (b.kind === "main" ? "" : " op" + opSh) + (yy === 0 ? " low" : "") + '">' + img(flagArt(b.side), "", NAME[b.side] + " flag") + "</span>";
      }
      (bat[k] || []).forEach(function (q) {
        if (ui.bview && ui.bview.id === q.id && cls.indexOf("selcell") < 0) cls.push("selcell");
        inner += '<span class="bldg ' + q.side + (q.left ? " site" : "") + (q.stale ? " stale" : "") + ((at[k] || []).length ? " shared" : "") + '">' + SFShape.svg(q.kind) + bldBar(q) + (q.left || q.hp == null || q.hp >= E.BLD_HP ? "" : CRACK) + "</span>";
      });
      if (isl && isl.cells[0][0] === xx && isl.cells[0][1] === yy) {
        /* a new holder shows only once the playback has landed the troops and the fight is over (Captain Russell, 20 Dec 2026):
           as its "holds the island" line plays (openedBy, 23 Dec 2026), else at the end */
        var hold = g.islands[isl.id].holder;
        if (busyFx() && holdPrev && holdPrev[isl.id] != null && ui.islNow !== isl.id) hold = holdPrev[isl.id] || null;
        mem.hold[isl.id] = hold || "";
        var cap = holdPrev && holdPrev[isl.id] != null && holdPrev[isl.id] !== (hold || "") && hold;
        var ys = isl.cells.map(function (c) { return c[1]; }), top = Math.min.apply(null, ys);
        var xs = isl.cells.filter(function (c) { return c[1] === top; }).map(function (c) { return c[0]; });
        inames += '<span class="iname' + (hold ? " " + hold : "") + (cap ? " cap" : "") + '" style="--ix:' + ((E.hexMid(Math.min.apply(null, xs), top)[0] + E.hexMid(Math.max.apply(null, xs), top)[0]) / 2) + ";--iy:" + (E.hexTop(0, top) + E.HEX_H * .12) + '">' + esc(isl.name) + '<small class="iperk b-' + esc(isl.bonus || "none") + '">' + prizeIcon(isl) + "</small></span>";
      }
      if (hit[k]) inner += '<span class="boom" title="Something was destroyed here last day">✕</span>';
      /* the tracked unit sits on top of its stack, under its brackets */
      var trkd = function (c) { var id = (/data-u="([^"]*)"/.exec(c) || [])[1]; return !!id && (ui.markOn || []).some(function (q) { return q.id === id; }); };
      var rank = function (c) { return (c.indexOf(" picked") >= 0 ? 2 : 0) + (trkd(c) ? .75 : 0) + (c.indexOf(" mine") >= 0 ? 1 : 0) + (c.indexOf(" seadt") >= 0 ? .5 : 0); };
      var list = (at[k] || []).slice().sort(function (a, b) { return rank(b) - rank(a); });
      var hidMine = list.slice(1).some(function (c) { return c.indexOf(" mine") >= 0; });
      var hidHurt = list.slice(1).some(function (c) { return c.indexOf(" dmg") >= 0; });
      inner += '<span class="chips n' + Math.min(3, list.length) + '">' + list.slice(0, list.length > 2 ? 1 : 2).join("") + (list.length > 2 ? '<span class="more' + (hidMine ? " mine" : "") + (hidHurt ? " hurt" : "") + '" data-us="' + list.map(function (c) { return (/data-u="([^"]*)"/.exec(c) || [])[1] || ""; }).join(" ") + '">+' + (list.length - 1) + "</span>" : "") + "</span>";
      var tips = [groundName(xx, yy)].concat(fx[k] ? fx[k].t : [], tipsX);
      /* hex grid (Captain Russell, 13 Dec 2026): the button is the hex itself (its shape, colour and click area) and
         what stands on it (units, base and building tags) sits in a layer above that the hex shape doesn't clip */
      var pos = "--hx:" + E.hexLeft(xx, yy) + ";--hy:" + E.hexTop(xx, yy);
      html += '<button type="button" class="' + cls.join(" ") + '" style="' + pos + '" data-x="' + xx + '" data-y="' + yy + '" aria-label="' + cellLabel(xx, yy, b, isl, list.length) + ", " + esc(tips.join(", ")) + '"' + (thrTip && !ui.pick ? ' title="' + esc(thrTip) + '"' : "") + '><i class="hx"></i></button>';
      if (list.length || b || bat[k] || hit[k]) tops += '<div class="cl' + (cls.indexOf("fog") >= 0 ? " fog" : "") + '" data-k="' + k + '" style="' + pos + '">' + inner + "</div>";
    }
    /* a radar island that changed hands widens the view as its name takes the new color */
    var islNew = v && mem.goneIsl && !oldIsl && mem.goneIsl.side === sd && mem.goneIsl.turn === g.turn ? mem.goneIsl : null;
    mem.goneIsl = v && oldIsl ? {side: sd, turn: g.turn, cells: gained(seesWithout(g, sd, []), seesWithout(g, sd, [], oldIsl)).cells,
      at: SC.islands.filter(function (i) { return i.bonus === "radar" && oldIsl[i.id] !== g.islands[i.id] && g.islands[i.id].holder === sd; }).map(function (i) { return i.cells[0]; })} : null;
    if (islNew && islNew.at.length && root.SFFX.intelReveal) setTimeout(function () { root.SFFX.intelReveal(els.map, islNew.cells.map(xyOf), islNew.at, {r: 3, label: "RADAR ISLAND: VISION 3"}); }, 30);
    if (v) { mem.bases = {}; v.bases.forEach(function (b) { mem.bases[b.id] = 1; }); mem.blds = {}; v.buildings.forEach(function (b) { mem.blds[b.id] = 1; }); mem.shown = shownKey(v); }
    if (v) { mem.fog = fogNow; mem.fogSide = sd || "white"; mem.fogKey = waitView ? mem.fogKey : fogKey; }
    /* the photo plays on the map the moment it is taken, not only as shaded cells (Captain Russell, 20 Dec 2026) */
    if (mem.satSide !== sd) { mem.satKey = null; mem.satSide = sd; }   /* a view switch is not a new photo */
    /* two photos approved together play one after the other */
    var satN = satAll.length;
    if (mem.satKey != null && mem.satTurn === g.turn && satN > mem.satKey && root.SFFX && root.SFFX.satPhoto) satAll.slice(mem.satKey).forEach(function (sa, i) {
      var hits = (v ? v.enemies : []).filter(function (q) { return q.x != null && E.inZone(sa, q.x, q.y); }).map(function (q) { return [q.x, q.y]; });
      setTimeout(function () { root.SFFX.satPhoto(els.map, sa, hits); }, 30 + i * 900);
    });
    mem.satKey = satN; mem.satTurn = g.turn;
    /* the Offensive Cyber Team goes to work on both sides' screens the moment the JFACC uses it */
    var cyK = (g.cyber ? g.cyber.by + g.cyber.turn : "-");
    if (mem.cyKey === "-" && cyK !== "-" && g.cyber.turn === g.turn && !busyFx() && root.SFFX && root.SFFX.cyberAttack) {
      var hitS = E.OTHER[g.cyber.by], sams = (v ? v.units.concat(v.enemies) : g.units.filter(function (q) { return q.alive; })).filter(function (q) { return q.side === hitS && !q.aboard && q.x != null && (U[lookOf(q)] || {}).sam; }).map(function (q) { return [q.x, q.y]; });
      if (!v || sd === hitS) E.allBuildings(g, hitS).forEach(function (b) { if (E.pointDefense(g, b)) sams.push([b.x, b.y]); });
      setTimeout(function () { root.SFFX.cyberAttack(els.map, sams, ADJ[hitS].toUpperCase() + " SAMS OFFLINE"); }, 40);
    }
    mem.cyKey = cyK;
    els.map.classList.toggle("fresh", fresh);
    var ak = aimKind(); els.map.classList.toggle("aiming", ak === "sat" || ak === "mark");
    var mfo = O() ? E.focusOf(O().mainEffort) : null, mlk = !!(O() && O().meLock);
    /* the main effort sits beside the Victory Points for the whole staff, off the map (Captain Russell, 19 Dec 2026),
       as soon as the A5/A9 picks it (20 Dec 2026): dashed until it is locked in */
    var meEl = document.getElementById("meTop");
    if (meEl) { var meH = mfo && !st().over ? '<button type="button" class="mebadge' + (mlk ? "" : " pend") + (ui.meTop ? " on" : "") + '">' + img(focusArt(mfo, cfg.side()), "", "") + "<span><small>Main effort</small><b>" + esc(mfo.name) + "</b></span></button>" : ""; if (meEl.innerHTML !== meH) meEl.innerHTML = meH;
      /* a click on it explains the main effort in the selection box at the left (Captain Russell, 20 Dec 2026) */
      if (!meEl._wired) { meEl._wired = true; meEl.addEventListener("click", function () { var f = O() && O().mainEffort; if (!f) return; var was = ui.meTop && ui.fview === f; only(was ? "" : "focus"); if (!was) { ui.fview = f; ui.meTop = true; if (els.sel) ui.mePick = true; } redraw(); }); } }
    var wfl = !sd ? '<div class="wflags" aria-hidden="true">' + E.SIDES.map(function (q) { var p = flagClear(q, Object.keys(g.bases || {}).map(function (id) { return g.bases[id]; }).filter(function (b) { return b.side === q; }).concat(E.allBuildings(g, q)).map(function (b) { return [b.x, b.y, b.kind === "main"]; }));
      return '<span class="wflag ' + q + '" style="--ix:' + p[0].toFixed(3) + ";--iy:" + p[1].toFixed(3) + '">' + img(flagArt(q), "", "") + "<b>" + esc(NAME[q]) + "</b></span>"; }).join("") + "</div>" : "";
    els.map.innerHTML = terrainSvg() + html + coordFrame() + wfl + '<div class="cls" aria-hidden="true">' + tops + '</div><div class="inames" aria-hidden="true">' + seaLabel() + inames + fxLabs + "</div>" + (cfg.overlayExtra ? cfg.overlayExtra(CELL) : "") + overlay() + plans();
    coordShow();
    if (root.innerWidth < 1000) openOnBase(g, sd);
    if (busyFx() && SFFX.restack) SFFX.restack();   /* a stack count leaves out a unit still on its way */
    flyPlans();
  }
  /* A new move order plays in three steps (Captain Russell, 24 Dec 2026): the aircraft turns to its new heading, its
     arrow draws to the ordered cell, then its ghost flies there and the name plate shows. Until its step starts, the
     arrow, the ghost and whatever starts from the ordered cell (strike and salvo lines) stay hidden. The map is redrawn often (every edit comes back from the host), so a flight keeps its start
     time and carries on where it was. Nothing flies on the first draw of a day or of another side's screen. */
  function flyPlans() {
    var who = (cfg.side() || "white") + ":" + st().turn, first = ui.flyFor !== who, was = first ? {} : ui.flyEnds || {}, now = {}, fl = first ? {} : ui.flights || {}, t = Date.now();
    var calm = !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches);
    els.map.querySelectorAll(".plan[data-to]").forEach(function (el) {
      var id = el.dataset.u, u = unit(id), to = el.dataset.to; if (!u) return;
      now[id] = to;
      if (!first && !calm && was[id] !== to) {
        var p = to.split(","), b = E.hexMid(+p[0], +p[1]);
        var h0 = ui.headsWas[id], h1 = headAngle([u.x, u.y], [+p[0], +p[1]]), tw = 0;
        if (U[u.looks || u.type].kind === "air" && h1 != null) { tw = ((h0 == null ? faceAngle(u.side) : h0) - h1) % 360; if (tw > 180) tw -= 360; if (tw < -180) tw += 360; }
        var hasLn = !!els.map.querySelector('.ov .mv[data-mv="' + id + '"]'), far = E.dist(u.x, u.y, +p[0], +p[1]);
        fl[id] = {to: to, t0: t, tw: tw, line: hasLn ? Math.min(480, 200 + 60 * far) : 0, turn: Math.abs(tw) < 4 ? 0 : 160 + 1.6 * Math.abs(tw), ms: Math.min(1000, 380 + 110 * far), way: wayOf(u, [+p[0], +p[1]]).map(function (c) { var m = E.hexMid(c[0], c[1]); return [m[0] - b[0], m[1] - b[1]]; })};
      }
      var f = fl[id]; if (!f || f.to !== to || t - f.t0 >= f.turn + f.line + f.ms || !el.animate) { delete fl[id]; return; }
      el.classList.add("fly");
      /* 1. the unit turns, by the short way */
      var chip = els.map.querySelector('.chip[data-u="' + id + '"]:not(.ghost)'), pic = f.turn && chip && chip.querySelector("svg.ushape");
      if (pic) pic.animate([{transform: "rotate(" + f.tw + "deg)"}, {transform: "rotate(0deg)"}], {duration: f.turn, easing: "ease-in-out"}).currentTime = t - f.t0;
      /* 2. the arrow grows from the unit, then what starts at its end fades in */
      if (f.line) {
        growLine(els.map.querySelector('.ov .mv[data-mv="' + id + '"]'), f.t0 + f.turn, f.line);
        els.map.querySelectorAll('.ov [data-af="' + id + '"]').forEach(function (n) { n.classList.remove("new"); n.animate([{opacity: 0}, {opacity: 1}], {duration: 200, delay: f.turn + f.line, fill: "backwards"}).currentTime = t - f.t0; });
      }
      /* 3. the ghost flies along it */
      var an = el.animate(f.way.map(function (q, i) { return {offset: i / (f.way.length - 1), transform: "translate(calc(-50% + var(--c) * " + q[0].toFixed(3) + "), calc(var(--c) * " + q[1].toFixed(3) + "))"}; }).concat([{offset: 0, opacity: 0}, {offset: .15, opacity: 1}, {offset: 1, opacity: 1}]).sort(function (p, q) { return p.offset - q.offset; }), {duration: f.ms, delay: f.turn + f.line, fill: "backwards", easing: "cubic-bezier(.35,.05,.3,1)"});
      an.currentTime = t - f.t0;
      an.onfinish = function () { el.classList.remove("fly"); };
    });
    Object.keys(fl).forEach(function (id) { if (!now[id]) delete fl[id]; });
    ui.flyFor = who; ui.flyEnds = now; ui.flights = fl;
  }
  /* an order arrow drawn from its start to its end, arrowhead at the tip; a redraw replaces the line and picks up here */
  /* the cells a unit's order takes it through: straight for an aircraft, tile to tile for a ground unit or a boat */
  function wayOf(u, to) { return U[u.type].kind === "air" ? [[u.x, u.y], to] : E.moveRoute(st(), u, to); }
  function growLine(ln, t0, ms) {
    if (!ln) return;
    var pts = ln.getAttribute("points").split(" ").map(function (p) { return p.split(",").map(Number); }), legs = pts.length - 1;
    ln.classList.remove("new");
    (function step() {
      if (!ln.isConnected) return;
      var k = Math.max(0, Math.min(1, (Date.now() - t0) / ms)), q = 1 - (1 - k) * (1 - k);
      ln.style.display = k > 0 ? "" : "none";
      var i = Math.min(legs - 1, Math.floor(q * legs)), f = q * legs - i, a = pts[i], b = pts[i + 1];
      ln.setAttribute("points", pts.slice(0, i + 1).concat([[a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]]).join(" "));
      if (k < 1) root.requestAnimationFrame(step);
    })();
  }
  /* The threat overlay (deep dive, 21 Dec 2026): where the enemy units this side sees could shoot today, SAM reach
     and fighter missile reach from where they are now. Drawing only, from the side's own view. */
  function threatCells(g, v, sd) {
    var out = {};
    v.enemies.forEach(function (q) {
      if (q.x == null) return; var d = U[q.type] || {}, kind = d.sam && E.samsDown(g, q.side) ? null : d.sam || d.flak ? "sam" : d.aa && d.kind === "air" ? "air" : null; if (!kind) return;
      var r = d.flak ? (E.flakOf(g, q) || d.flak).range : kind === "sam" ? E.samRangeOf(g, q) : E.aaRangeOf(g, q);
      for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (E.dist(q.x, q.y, x, y) <= r) {
        var k = x + "," + y, o = out[k] || (out[k] = {k: kind, t: []});
        if (kind === "sam") o.k = "sam";
        var nm = (d.short || q.type) + (d.flak ? " anti-air reach" : kind === "sam" ? " SAM reach" : " missile reach");
        if (o.t.indexOf(nm) < 0) o.t.push(nm);
      }
    });
    return out;
  }
  /* a base's health: a short bar on its tag once it is hurt, and the same words in its tooltip */
  function baseMax(b) { return E.BASE_HP[b.kind] || 1; }
  function bldBar(b) { return b.left || b.hp == null || b.hp >= E.BLD_HP ? "" : '<span class="bhp"><i style="width:' + Math.round(100 * b.hp / E.BLD_HP) + '%"></i></span>'; }
  function baseBar(b) { return b.hp == null || b.hp >= baseMax(b) ? "" : '<i class="bhp"><i style="width:' + Math.round(100 * b.hp / baseMax(b)) + '%"></i></i>'; }
  function cellLabel(x, y, b, isl, n) {
    return "Tile " + E.coord(x, y) + ", " + E.placeOf(x, y) + (b ? ", " + b.name : "") + (isl ? ", " + isl.name : "") + (n ? ", " + n + " units" : "");
  }
  /* the side's nearest standing field to a cell, null when it has none */
  function nearField(sd, p) {
    var best = null, bd = 99;
    E.fieldCells(st(), sd).forEach(function (q) { var d = E.dist(p[0], p[1], q[0], q[1]); if (d < bd) { bd = d; best = q; } });
    return best;
  }
  /* ---------- range bubbles (Captain Russell, 24 Dec 2026) ----------
     One white line around everywhere the selected unit can move today, instead of a mark on every cell, and a bubble for
     what it can do from there: a faint one where it is now, a bright one where it ends the day (or where the pointer
     would send it), with brackets on what is in reach. Drawing only, from the side's own view. */
  /* the outline of a set of "x,y" cells, its corners rounded; fill: count the gaps inside it as part of it */
  function zonePath(keys, fill) {
    var set = {}, next = {}, out = "", pk = function (p) { return Math.round(p[0] * 143) + "," + Math.round(p[1] * 143); };
    keys.forEach(function (k) { set[k] = 1; });
    var hood = function (k) { var c = k.split(","); return E.hexNeighbors(+c[0], +c[1]).map(function (n) { return n[0] + "," + n[1]; }); };
    if (fill) {
      var sea = {"-1,-1": 1}, todo = ["-1,-1"];
      while (todo.length) hood(todo.pop()).forEach(function (n) { var c = n.split(","); if (sea[n] || set[n] || +c[0] < -1 || +c[1] < -1 || +c[0] > SC.w || +c[1] > SC.h) return; sea[n] = 1; todo.push(n); });
      for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (!sea[x + "," + y]) set[x + "," + y] = 1;
    }
    Object.keys(set).forEach(function (k) {
      var c = k.split(","), p = E.hexPts(+c[0], +c[1]);
      hood(k).forEach(function (n, i) { if (!set[n]) next[pk(p[i])] = [p[i], p[(i + 1) % 6]]; });
    });
    for (var at in next) {
      var loop = [], q = at;
      while (next[q]) { var e = next[q]; delete next[q]; loop.push(e[0]); q = pk(e[1]); }
      if (loop.length < 3) continue;
      var pt = function (a) { return (a[0] * CELL).toFixed(1) + " " + (a[1] * CELL).toFixed(1); };
      var mid = function (i) { var a = loop[i % loop.length], b = loop[(i + 1) % loop.length]; return pt([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]); };
      out += "M" + mid(0);
      for (var i = 1; i <= loop.length; i++) out += "Q" + pt(loop[i % loop.length]) + " " + mid(i);
      out += "z";
    }
    return out;
  }
  function near(p, r) {
    var out = []; for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (E.dist(p[0], p[1], x, y) <= r) out.push(x + "," + y); return out;
  }
  /* what a unit can do from a cell, as [{k, r, name}], its main job first */
  function rangesOf(u, p) {
    var d = U[u.type] || {}, g = st(), sd = cfg.side(), own = !sd || u.side === sd, lo = own ? loOf(u) : u.loadout || "aa", me = Object.assign({}, u, {x: p[0], y: p[1]}), out = [];
    if (u.type === "decoy" && !own) d = U[u.looks] || {};
    if (E.damaged(u) || d.kind === "space") return out;
    if (d.aa && (!d.multirole || lo === "aa" || u.swing)) out.push({k: "aa", r: E.aaRangeOf(g, me), name: "Air-to-air"});
    if (d.multirole && lo === "sead") out.push({k: "sead", r: E.SEAD_RANGE, name: "SEAD"});
    if (d.sam && !E.samsDown(g, u.side)) out.push({k: "sam", r: E.samRangeOf(g, me), name: "SAM"});
    if (d.flak && !u.aboard) out.push({k: "sam", r: E.flakOf(g, me).range, name: "Anti-air"});
    if (own && u.type === "garrison" && !u.aboard && E.raidCell(u.side, p[0], p[1])) out.push({k: "raid", r: 1, name: "Attack"});
    if (d.missile) out.push({k: "fire", r: d.missile.range, name: "Missile"});
    if (d.salvoRange && (u.salvos || !own)) out.push({k: "salvo", r: d.salvoRange, name: "Cruise missile"});
    if (d.strike && d.kind === "air" && (!d.multirole || lo === "strike")) out.push({k: "strike", r: 1, name: "Strike"});
    if (d.refuel) out.push({k: "refuel", r: E.tankerReach(g, u.side), name: "Refuel"});
    if (own && (d.seat === "A2" || u.type === "boat" || (d.seeStealth || 1) > 1)) {
      var set = orderSets().filter(function (q) { return q.s === u.side; })[0], isr = set && set.o.meLock && set.o.mainEffort === "isr";
      var s = E.sensorOf(g, me, isr ? 2 : 0), stl = Math.min(s.see, s.seeStealth);
      if (d.seat === "A2" || u.type === "boat") out.push({k: "see", r: s.see, name: stl === s.see && stl > 1 && d.seeStealth > 1 ? "Stealth Vision" : "Vision"});
      if (d.seeStealth > 1 && ((d.seat !== "A2" && u.type !== "boat") || stl < s.see)) out.push({k: "stealth", r: stl, name: "Stealth Vision"});
      if (isRadar(u)) out.push({k: "track", r: E.TRACK_R, name: "Track and Target"});
    }
    return out.filter(function (q) { return q.r > 0; });
  }
  /* jobs with the same reach share one bubble and one label */
  function oneEach(list) {
    var by = {}, out = [];
    list.forEach(function (q) { var b = by[q.r]; if (b) b.name = (b.name + " + " + q.name).replace("Air-to-air + Strike", "Combat Range"); else out.push(by[q.r] = {r: q.r, name: q.name}); });
    return out;
  }
  /* what is in reach from a cell: {"x,y": the percent to hit, or "Fuel"}; the chances are the ones its odds list gives */
  function inReach(u, p, list) {
    var v = view(), g = st(), out = {}; if (!v || u.side !== v.side) return out;
    var me = Object.assign({}, u, {x: p[0], y: p[1], parked: false}), fgt = function (t) { return !!U[t.type].aa; };
    var put = function (x, y, n) { var k = x + "," + y; if (out[k] == null || n > out[k]) out[k] = n; };
    list.forEach(function (q) {
      var hot = function (t) { return t.x != null && E.dist(p[0], p[1], t.x, t.y) <= q.r; };
      if (q.k === "aa" || (q.k === "sam" && (u.type === "garrison" || E.magOf(u) > 0))) {
        var air = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && hot(t); });
        var o = (O() && O().units[u.id]) || {};
        air.forEach(function (t) { put(t.x, t.y, E.odds(g, me, t, q.k, {at: endOf, mainEffort: meNow(), marked: isTracked(t)}).pct); });
      }
      if (q.k === "raid") { var gf = E.attackerFoe(eyes(), me), gt = gf && (gf.unit || gf.base || gf.b); if (gt) put(gt.x, gt.y, E.odds(g, me, gf.unit || {type: "garrison"}, "ground", {cas: 0}).pct); }
      if (q.k === "sead") seadTargets(u, p).forEach(function (t) { if (!t.why) put(t.t.x, t.t.y, t.o.pct); });
      if (q.k === "strike" || q.k === "salvo" || (q.k === "fire" && (!u.ready || u.ready <= g.turn))) near(p, q.r).forEach(function (k) {
        var c = k.split(","), x = +c[0], y = +c[1]; if (!targetAt(x, y)) return;
        put(x, y, attackPct(u, {k: q.k, from: p}, x, y).pct);
      });
      /* a tanker marks where its own side's aircraft end the day, when they need fuel or it plans to refuel them */
      if (q.k === "refuel") { var plan = ((O() && O().units[u.id]) || {}).tank || [];
        v.units.forEach(function (t) {
          if (t.id === u.id || t.x == null || t.aboard || U[t.type].kind !== "air") return;
          var e = endOf(t), f = E.fuelCheck(g, t, e, O()); if (E.dist(p[0], p[1], e[0], e[1]) <= q.r && (plan.indexOf(t.id) >= 0 || (f && !f.ok))) put(e[0], e[1], "Fuel");
        }); }
    });
    return out;
  }
  function bubble(p, q, tone, cls, i) {
    var m = E.hexMid(p[0], p[1]), top = m[1] - q.r * E.ROW_H - .3, y = top < .3 ? m[1] + q.r * E.ROW_H + .3 : top, w = q.name.length * 6.4 + 14;
    /* a bubble taller than the map: its name goes on whichever side edge is on the map */
    var side = y > E.mapH() - .3 ? (m[0] - q.r - .5 > .5 ? m[0] - q.r - .5 : m[0] + q.r + .5) : null; if (side != null) y = Math.max(.3, m[1]);
    var x = Math.max(w / 2 / CELL + .1, Math.min(E.mapW() - w / 2 / CELL - .1, side == null ? m[0] : side));
    return '<g class="rb ' + cls + (i ? " more" : "") + '" style="--st:' + tone + '"><path transform="translate(' + (m[0] * CELL * .04).toFixed(2) + " " + (m[1] * CELL * .04).toFixed(2) + ') scale(.96)" d="' + zonePath(q.cells ? q.cells.map(function (c) { return c.join(); }) : near(p, q.r)) + '"/>' +   /* a touch small, so it never hides the move line at the same reach */
      (cls === "now" ? "" : '<g transform="translate(' + (x * CELL).toFixed(1) + " " + (y * CELL).toFixed(1) + ')"><rect x="' + -w / 2 + '" y="-8" width="' + w + '" height="16" rx="8"/><text y="3.8">' + q.name + "</text></g>") + "</g>";
  }
  /* aim: the cell the pointer would send the unit to, null to show what is ordered */
  function rangeSvg(aim) {
    /* with Track and Target open, the map shows how far each radar plane reaches from where it is now */
    if (ui.act === "mark" && !busyFx() && !st().over) return radars().filter(function (q) { return !E.damaged(q); }).map(function (q) { return bubble([q.x, q.y], {r: E.TRACK_R, name: "Track and Target"}, seatTone("A2"), "end", 0); }).join("");
    var u = ui.sel ? seen(ui.sel) : null; if (!u || u.x == null || u.aboard || u._gone || ui.pick || busyFx() || st().over) return "";
    var sd = cfg.side(), own = !sd || u.side === sd, set = orderSets().filter(function (q) { return q.s === u.side; })[0];
    var here = [u.x, u.y], e = aim || (own && set ? endOf(u, set.o) : here), tone = !own ? SIDE_TONE[u.side] : seatTone(E.seatOf(u)), h = "";
    var z = ui.zone || {move: [], dry: []};
    if (z.move.length) h += '<path class="mvz" d="' + zonePath(z.move.concat(here.join()), true) + '"/>';
    if (z.dry.length) {
      /* past its fuel range: one dashed amber patch with one fuel pump, near its middle */
      var pts = z.dry.map(function (k) { var c = k.split(","); return E.hexMid(+c[0], +c[1]); }), av = [0, 1].map(function (i) { return pts.reduce(function (a, q) { return a + q[i]; }, 0) / pts.length; });
      var at = pts.slice().sort(function (a, b) { return Math.hypot(a[0] - av[0], a[1] - av[1]) - Math.hypot(b[0] - av[0], b[1] - av[1]); })[0];
      h += '<path class="dryz" d="' + zonePath(z.dry) + '"/><g class="dryi" transform="translate(' + (at[0] * CELL - 9).toFixed(1) + " " + (at[1] * CELL - 9).toFixed(1) + ')"><circle cx="9" cy="9" r="12"/>' + FUEL_SVG.replace("<svg", '<svg width="18" height="18"') + "</g>";
    }
    var moved = e[0] !== here[0] || e[1] !== here[1], list = rangesOf(u, e), rings = oneEach(list);
    if (moved) rangesOf(u, here).filter(function (q, i, all) { return isRadar(u) ? q.k === "track" : q === all[0]; }).forEach(function (q) { h += bubble(here, q, tone, "now", 0); });
    rings.slice().reverse().forEach(function (q) { h += bubble(e, q, tone, "end", rings.indexOf(q)); });
    var hit = inReach(u, e, list), b = CELL * .47, c = 8;
    Object.keys(hit).forEach(function (k) {
      var p = k.split(","), m = E.hexMid(+p[0], +p[1]), t = typeof hit[k] === "number" ? hit[k] + "%" : hit[k], right = m[0] > E.mapW() - 1;
      h += '<g class="rt" style="--st:' + tone + '" transform="translate(' + (m[0] * CELL).toFixed(1) + " " + (m[1] * CELL).toFixed(1) + ')"><path d="' +
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (s) { return "M" + s[0] * b + " " + s[1] * (b - c) + "V" + s[1] * b + "H" + s[0] * (b - c); }).join("") + '"/><g transform="translate(' + (right ? -b : b) + " " + -b + ')"><rect x="-16" y="-8" width="32" height="16" rx="8"/><text y="3.8">' + t + "</text></g></g>";
    });
    return h;
  }
  /* the satellite's photos wear the same bubble (Captain Russell, 24 Dec 2026): solid once taken, dashed while the JFACC
     has yet to approve, and the one under the pointer (at) while the A2 aims */
  function satSvg(at) {
    var sd = cfg.side(), g = st(), o = O(); if (!sd || g.over) return "";
    var tone = seatTone("A2"), had = E.satAreas(g, sd), aims = o && !E.satUsed(g, sd) ? E.satAims(o) : [], many = had.length + E.satLeft(g, sd) > 1;
    var name = function (n) { return many ? "Photo " + n : "Photo"; }, slot = function (f) { return had.length || f === "sat2" ? 2 : 1; }, one = function (box, n, cls, dash) { return bubble(box, {r: box[2], name: n}, tone, cls, dash); };
    if (at) return one(at, name(slot(satOpen())), "end", 0);
    return had.map(function (b, i) { return one(b, name(i + 1) + " taken", "took", 0); }).join("") +
      aims.map(function (q) { return one(E.satBox(g, sd, q.at), name(slot(q.f)) + " waiting", "end", 1); }).join("") +
      warned().sat.map(function (cells) { return bubble(satSpot(cells), {r: 1, name: NAME[E.OTHER[sd]] + " photo", cells: cells}, SIDE_TONE[E.OTHER[sd]], "took", 0); }).join("");
  }
  /* Track and Target (Captain Russell, 25 Dec 2026): lock-on brackets around the tracked enemy unit, dashed while it waits on
     the JFACC, thin on the day after; at: the unit under the pointer while the A2 picks. During a playback its token
     wears the brackets as it flies (fx.js), so only one that stays put is drawn here. */
  function markSvg(at) {
    var fx = busyFx(); if (st().over && !fx) return "";
    var v = view(), all = v ? v.enemies.concat(v.units) : st().units, sd = cfg.side(), end = fx && ui.before ? (flight() || {}).end || {} : {};
    return (at ? [{id: at, s: cfg.side(), ok: true}] : fx ? ui.beforeMark || [] : ui.markOn || markSets()).map(function (q) {
      var u = all.filter(function (t) { return t.id === q.id && t.alive !== false && t.x != null && !t.aboard && !t._gone; })[0]; if (!u || end[q.id]) return "";
      var m = E.hexMid(u.x, u.y);
      return '<path class="trk' + (q.ok ? "" : " wait") + (q.old ? " old" : "") + '" style="--st:' + (q.s === sd ? seatTone("A2") : SIDE_TONE[q.s]) + '" transform="translate(' + (m[0] * CELL).toFixed(1) + " " + (m[1] * CELL).toFixed(1) + ')" d="' + lockOn(CELL * .4, CELL * .15) + '"/>'; }).join("");
  }
  /* pointing at a cell shows the bubble from where a right click would leave the unit */
  var aimKey = "";
  function rangeAim(cell, shift) {
    var box = els.map.querySelector(".ov .rngs"), u = ui.sel ? unit(ui.sel) : null; if (!box) return;
    var to = null;
    if (cell && mine(u) && !ui.pick && !locked() && !goesHome(u)) { var c = commandAt(u, +cell.dataset.x, +cell.dataset.y, shift); to = c.k === "move" ? [+cell.dataset.x, +cell.dataset.y] : c.from || null; }
    var k = to ? to.join() : ""; if (k === aimKey && box._aim === k) return;
    if (!k && !box._aim) return void (aimKey = "");
    aimKey = box._aim = k; box.innerHTML = rangeSvg(to);
  }
  function overlay() {
    var sets = orderSets(), rng = rangeSvg(null), sat = satSvg() + markSvg(); prevKey = ""; if (!sets.length && !rng && !sat) return "";
    var lines = "", c = CELL, mid = function (p) { var m = E.hexMid(p[0], p[1]); return [m[0] * c, m[1] * c]; };
    /* Lines and reticles that weren't there last draw get class "new" and draw in (week 7). */
    var prev = ui.ovPrev || {}, now = {};
    function nw(key) { now[key] = 1; return prev[key] ? "" : " new"; }
    sets.forEach(function (set) { var ORD = set.o;
    Object.keys(ORD.units).forEach(function (id) {
      var u = unit(id), o = ORD.units[id]; if (!u || !u.alive || u.x == null || goesHome(u)) return;
      var a = mid([u.x, u.y]), e = endOf(u, ORD), b = mid(e), so = E.seatOf(u), tone = ' style="--st:' + (set.white ? SIDE_TONE[set.s] : seatTone(so)) + '"';
      if (o.to && (e[0] !== u.x || e[1] !== u.y)) lines += '<polyline pathLength="1" data-mv="' + id + '" class="mv' + nw(id + ":mv:" + e) + '"' + tone + ' points="' + wayOf(u, e).map(mid).join(" ") + '" marker-end="url(#arr-' + (set.white ? set.s : SEAT_KEY[so] || "jf") + ')"/>';
      /* an infantry unit drop: a Landing marker on the landing cell, so the whole staff sees it (Captain Russell, 19 Dec 2026) */
      if (o.drop) { var ik = nw(id + ":it:" + e); lines += '<g data-af="' + id + '" class="itk' + ik + '" transform="translate(' + b[0] + " " + b[1] + ')"><circle r="' + (c * .46) + '"/><path d="M-4 9V-10M-4 -10L9 -5L-4 0" /></g>'; }
      if (o.strike) { var t = mid([o.strike.x, o.strike.y]); var ks = nw(id + ":st:" + o.strike.x + "," + o.strike.y + ":" + e); lines += '<line data-af="' + id + '" class="st' + ks + '"' + tone + ' x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '"/><circle data-af="' + id + '" class="st' + ks + '"' + tone + ' cx="' + t[0] + '" cy="' + t[1] + '" r="13"/>'; }
      if (o.fire) { var f = mid([o.fire.x, o.fire.y]); var kf = nw(id + ":fi:" + o.fire.x + "," + o.fire.y + ":" + e); lines += '<line data-af="' + id + '" class="sv' + kf + '"' + tone + ' x1="' + b[0] + '" y1="' + b[1] + '" x2="' + f[0] + '" y2="' + f[1] + '"/><circle class="sv' + kf + '"' + tone + ' cx="' + f[0] + '" cy="' + f[1] + '" r="15"/>'; }
      if (o.salvo) { var s = mid([o.salvo.x, o.salvo.y]); var kv = nw(id + ":sv:" + o.salvo.x + "," + o.salvo.y + ":" + e); lines += '<line data-af="' + id + '" class="sv' + kv + '"' + tone + ' x1="' + b[0] + '" y1="' + b[1] + '" x2="' + s[0] + '" y2="' + s[1] + '"/><circle data-af="' + id + '" class="sv' + kv + '"' + tone + ' cx="' + s[0] + '" cy="' + s[1] + '" r="15"/>'; }
    });
    /* the way home of every damaged aircraft: a solid arrow to where it ends today, dashed on to the field when that is farther */
    if (!st().over) st().units.forEach(function (u) {
      if (!u.alive || u._gone || u.side !== set.s || u.parked || !goesHome(u)) return;
      var e = endOf(u, ORD), a = mid([u.x, u.y]), b = mid(e), f = E.fieldAt(st(), u.side, e[0], e[1]) ? null : nearField(u.side, e);
      if (f) { f = mid(f); lines += '<line class="home far" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + f[0] + '" y2="' + f[1] + '"/>'; }
      if (e[0] !== u.x || e[1] !== u.y) lines += '<polyline pathLength="1" data-mv="' + u.id + '" class="mv home' + nw(u.id + ":mv:" + e) + '" points="' + a + " " + b + '" marker-end="url(#arr-home)"/>';
    });
    });
    ui.ovPrev = now;
    var mk = function (id, fill) { return '<marker id="arr-' + id + '" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L10 5L0 10z" fill="' + fill + '"/></marker>'; };
    return '<svg class="ov" viewBox="0 0 ' + E.mapW() * c + " " + E.mapH() * c + '" aria-hidden="true"><defs>' + Object.keys(SEAT_KEY).map(function (q) { return mk(SEAT_KEY[q], seatTone(q)); }).join("") + mk("usa", "#3b82f6") + mk("china", "#f97316") + mk("home", "#f59e0b") + '</defs><g class="sats">' + sat + '</g><g class="satp"></g><g class="rngs">' + rng + "</g>" + lines + "</svg>";
  }
  /* Where each move ends (Captain Russell, 13 Dec 2026: with several units stacked on a base it was hard to see
     which one goes where): a dashed ghost of the unit sits on its end cell, one per unit, stacked under each other. */
  function plans() {
    var sets = orderSets(); if (!sets.length || st().over) return "";   /* nobody flies after the last day */
    var sd = cfg.side(), by = {}, out = "", ordOf = {}, white = !sd;
    sets.forEach(function (set) {
      Object.keys(set.o.units).forEach(function (id) {
        var u = unit(id), o = set.o.units[id]; if (!u || !u.alive || u.x == null || !o.to) return;
        var e = endOf(u, set.o); if (e[0] === u.x && e[1] === u.y) return;
        ordOf[id] = set.o;
        (by[e[0] + "," + e[1]] = by[e[0] + "," + e[1]] || []).push(u);
      });
      /* a damaged squadron heads home by itself: its ghost shows where it lands (21 Dec 2026) */
      st().units.forEach(function (u) {
        if (!u.alive || u._gone || u.side !== set.s || u.x == null || u.parked || ordOf[u.id] || !E.damaged(u)) return;
        var e = endOf(u, set.o); if (e[0] === u.x && e[1] === u.y) return;
        ordOf[u.id] = set.o; (by[e[0] + "," + e[1]] = by[e[0] + "," + e[1]] || []).push(u);
      });
    });
    /* a lone ghost sits in the middle of its cell; where something already stands (or several land) it moves up beside it */
    var v = view(), full = {};
    (v ? st().units.filter(function (u) { return u.side === v.side; }).concat(v.enemies) : st().units).forEach(function (u) { if (u.alive !== false && u.x != null && !ordOf[u.id]) full[u.x + "," + u.y] = 1; });
    Object.keys(by).forEach(function (k) {
      var p = k.split(","), list = by[k], lone = list.length === 1 && !full[k];
      list.forEach(function (u, i) {
        var d = U[u.type], s = NAME[u.side] ? u.side : sd, on = ui.sel === u.id;
        /* kept inside the map: near the right edge the ghost lines up with its cell's right side, and near the
           bottom the stack grows upward (Captain Russell, 13 Dec 2026: no scrolling at the edge) */
        var right = +p[0] >= SC.w - 1, up = +p[1] + list.length > SC.h - 1;
        var rtb = E.damaged(u) && !u.parked, dr = !rtb && ordOf[u.id].units[u.id] && ordOf[u.id].units[u.id].drop;
        out += '<span class="plan ' + s + (on ? " on" : "") + (dr ? " drop" : "") + (rtb ? " rtb" : "") + (right ? " right" : "") + (up ? " up" : "") + (lone ? " lone" : "") + '" data-u="' + esc(u.id) + '" data-to="' + k + '" style="--px:' + E.hexLeft(+p[0], +p[1]) + ";--py:" +  (E.hexTop(+p[0], +p[1]) + E.HEX_H * .75 - 1) + ";--pi:" + i + ";--st:" + (white ? SIDE_TONE[u.side] : seatTone(E.seatOf(u))) + ";--rx:" + (E.mapW() - 1 - E.hexLeft(+p[0], +p[1])) + '">' +
          icon(lookOf(u), s, headAngle([u.x, u.y], [+p[0], +p[1]])) + cargoBadge(cargoOf(st(), u)) + "<b>" + (dr ? "Landing" : rtb ? "Home for repair" : esc((d.tag || d.short) + " " + String(u.label).split(" ").pop())) + "</b></span>";
      });
    });
    /* what an engineer team will build or repair shows where it will be: pulsing until the A4/A7 approves it, steady while the work goes on (24 Dec 2026) */
    sets.forEach(function (set) {
      st().units.forEach(function (t) {
        if (!t.alive || t._gone || t.side !== set.s || !U[t.type].eng || t.aboard) return;
        var to = (set.o.units || {})[t.id] || {}, c = t.work ? [t.x, t.y] : endOf(t, set.o);
        /* a building under way already stands on its tile, and joining one needs no mark of its own */
        var what = t.work ? t.work.site ? "" : t.work.fix ? "fix" : "op" : to.fix ? "fix" : to.op ? "op" : to.site && !E.joinsSite(st(), set.s, set.o, t.id, to.site, c[0], c[1]) ? "site" : "";
        var fix = what === "fix", key = E.buildKey(st(), t.id, to); if (!what || (!t.work && (set.o.approve || {})[key] === false)) return;
        var wait = !t.work && (set.o.approve || {})[key] !== true;
        var k = c.join(","), i = (by[k] = by[k] || []).length; by[k].push(null);
        /* a new building shows on its own tile, the size it will be, dashed until approved */
        if (what === "site") { out += '<span class="plan bplan ' + set.s + (wait ? " wait" : "") + '" style="--px:' + E.hexLeft(c[0], c[1]) + ";--py:" + (E.hexTop(c[0], c[1]) + E.HEX_H / 2 - .5) + '"><span class="bldg ' + set.s + '">' + SFShape.svg(to.site) + "</span></span>"; return; }
        out += '<span class="plan dplan oplan ' + set.s + (wait ? " wait" : "") + (c[0] >= SC.w - 1 ? " right" : "") + (c[1] + i + 1 > SC.h - 1 ? " up" : "") + '" style="--px:' + E.hexLeft(c[0], c[1]) + ";--py:" + (E.hexTop(c[0], c[1]) + E.HEX_H * .75 - 1) + ";--pi:" + i + ";--st:" + (white ? SIDE_TONE[set.s] : seatTone("A4/A7")) + ";--rx:" + (E.mapW() - 1 - E.hexLeft(c[0], c[1])) + '">' +
          (fix ? WRENCH + "<b>Repair</b>" : SFShape.svg("outpost", 0, "opi") + "<b>Outpost</b>") + "</span>";
      });
    });
    return out ? '<div class="plans" aria-hidden="true">' + out + "</div>" : "";
  }
  /* what a strike or missile can hit: enemy units on the ground and parked aircraft, never a fishing boat */
  function groundTarget(u) { var k = U[u.type].kind; return k !== "sea" && (k !== "air" || u.parked); }
  function firstTarget(x, y) {
    var v = view(); if (!v) return null;
    var t = v.enemies.filter(function (u) { return u.x === x && u.y === y && groundTarget(u); })
      .sort(function (a, b) { return (isTracked(b) ? 1 : 0) - (isTracked(a) ? 1 : 0) || U[b.type].cost - U[a.type].cost; })[0];
    if (t) return t.id;
    var bl = (v.buildings || []).filter(function (b) { return b.side !== v.side && b.x === x && b.y === y; })[0];
    if (bl) return bl.id;
    var eb = seenBaseAt(x, y); return eb && eb.side !== v.side ? eb.id : null;   /* nothing else there: the base itself */
  }
  /* everything of the enemy's a strike on this cell could be sent at: units on the ground, buildings and the base */
  function targetsIn(x, y) {
    var v = view(); if (!v) return [];
    var eb = seenBaseAt(x, y), out = v.enemies.filter(function (u) { return u.x === x && u.y === y && groundTarget(u); }).map(function (u) { return {id: u.id, name: u.label || U[u.type].short}; });
    (v.buildings || []).forEach(function (b) { if (b.side !== v.side && b.x === x && b.y === y) out.push({id: b.id, name: (B[b.kind] || {}).name || b.kind}); });
    if (eb && eb.side !== v.side) out.push({id: eb.id, name: eb.kind === "main" ? "The base itself" : "The Outpost itself"});
    return out;
  }
  /* pick what the strike, salvo or DF-26 goes for when a cell holds more than one target */
  function aimRow(o, can) {
    var k = o.strike ? "strike" : o.salvo ? "salvo" : o.fire ? "fire" : null; if (!k) return "";
    var t = targetsIn(o[k].x, o[k].y); if (t.length < 2) return "";
    /* what the A2 tracks comes before any pick */
    var tk = t.filter(isTracked)[0], cur = tk ? tk.id : o[k].target || firstTarget(o[k].x, o[k].y); if (tk) can = false;
    return '<div class="aimrow"><p class="gsl">Aim at</p><div>' + t.map(function (q) { return '<button type="button" class="btn xs' + (q.id === cur ? " on" : "") + '" data-act="aimat" data-val="' + esc(q.id) + '" aria-pressed="' + (q.id === cur) + '"' + (can ? "" : " disabled") + ">" + esc(q.name) + "</button>"; }).join("") + "</div></div>";
  }
  /* ---------- RTS controls (Captain Russell, 13 Dec 2026: like other RTS games) ----------
     Left click selects (a unit, or the ground in an empty cell). Right click gives the selected unit its
     order: move to a cell inside the white line, or attack what is in the cell (strike, cruise missile salvo or DF-26; a
     striker out of range moves next to the target first). Shift + right click only moves. On a touch screen
     (no right click) a tap on a cell without your own units gives the order. Keys: N next unit without
     orders, H hold, Delete clears the unit's orders, Esc cancels. */
  var lastTouch = false;
  function unitsAt(x, y) {
    var g = st(), v = view();
    var sd = cfg.side();
    return (v ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive && !(!sd && g.basesSet && g.basesSet[u.side] === false); }))
      .filter(function (u) { return u.x === x && u.y === y && !u.aboard; }).map(function (u) { return seen(u.id) || u; })
      .sort(function (a, b) { return (mine(b) ? 1 : 0) - (mine(a) ? 1 : 0); });
  }
  function targetAt(x, y) {
    if (firstTarget(x, y)) return true;
    var b = seenBaseAt(x, y); return !!(b && b.side !== cfg.side());
  }
  /* the buildings this screen knows of: its side's own, sites included, and the enemy's it has seen */
  function blds() { var v = view(), g = st(); return v ? v.buildings || [] : (g.buildings || []).filter(function (b) { return b.alive !== false && !(g.basesSet && g.basesSet[b.side] === false); }); }
  function bldById(id) { return blds().filter(function (b) { return b.id === id; })[0] || null; }
  function bldAt(x, y) { return blds().filter(function (b) { return b.x === x && b.y === y; })[0] || null; }
  /* where an engineer team can start (or join) this building today: "x,y" -> true. k is a building, or "outpost" */
  function siteSpots(u, k) {
    var g = st(), sd = u.side, near = {}, out = {}, add = function (c) { if (near[c[0] + "," + c[1]]) out[c[0] + "," + c[1]] = true; };
    E.moveCells(g, u, O()).concat([[u.x, u.y]]).forEach(function (c) { near[c[0] + "," + c[1]] = 1; });
    if (k === "outpost") E.outpostCells(g, sd, E.queuedOutposts(g, sd, O(), u.id)).forEach(add);
    else { E.siteCells(g, sd, k, E.queuedSites(g, sd, O(), u.id)).forEach(add); E.allBuildings(g, sd).forEach(function (b) { if (b.left && b.kind === k) add([b.x, b.y]); });
      E.queuedSites(g, sd, O(), u.id).forEach(function (q) { if (q.k === k) add([q.x, q.y]); }); }
    return out;
  }
  /* Why this team can't build k on a tile, or "" if it can (Captain Russell, 1 Jan 2027): the rule first, then the distance */
  function siteNo(u, k, x, y) {
    if (!u || siteSpots(u, k)[x + "," + y]) return "";
    var g = st(), sd = u.side, o = O(), at = E.islandAt(x, y), here = E.islandAt(u.x, u.y);
    var why = k === "outpost" ? E.outpostWhy(g, sd, x, y, E.queuedOutposts(g, sd, o, u.id), u.id) : E.siteWhy(g, sd, k, x, y, E.queuedSites(g, sd, o, u.id));
    if (why) return why;
    var n = E.moveAllowance(g, u, o);
    return (at || null) !== (here || null) ? "Out of reach. An airlifter has to fly this team " + (at ? "to " + at.name : "home") + " first." : "Too far for today. This team moves up to " + n + (n === 1 ? " tile" : " tiles") + " a day.";
  }
  function reachable(u, x, y) { return E.moveCells(st(), u, O()).some(function (c) { return c[0] === x && c[1] === y; }); }
  /* What a right click on (x, y) does with unit u. */
  function hurtName(b) { return b.place ? "the " + B[b.kind].name : b.kind === "main" ? "the Main Base" : "the Outpost"; }
  function commandAt(u, x, y, moveOnly) {
    var g = st(), d = U[u.type], o = O().units[u.id] || {}, e = endOf(u), lo = o.loadout || u.loadout;
    if (E.damaged(u)) return {k: "no", why: u.parked ? "Damaged: parked for repair today" : "Damaged: flying home for repair"};
    if (u.aboard) return {k: "no", why: "Packed aboard " + ((unit(u.aboard) || {}).label || "an airlifter")};
    /* a building still going up: the team goes there and helps */
    var open = !moveOnly && d.eng && !u.work && E.openSite(g, u.side, null, x, y);
    if (open && ((u.x === x && u.y === y) || reachable(u, x, y))) return {k: "move", label: (u.x === x && u.y === y ? "Help" : "Move and help") + " build the " + B[open.kind].name, site: open.kind};
    /* a damaged base or building: the team drives there and repairs it the same day (Captain Russell, 27 Dec 2026) */
    var hurt = !moveOnly && d.eng && !u.work && E.hurtAt(g, u.side, x, y), here = u.x === x && u.y === y;
    if (E.baseHurt(hurt) && (here || reachable(u, x, y)) && !E.fixWhy(g, u.side, u, O(), [x, y])) return {k: "move", label: (here ? "Repair " : "Move and repair ") + hurtName(hurt), fix: true};
    if (u.x === x && u.y === y) return {k: "hold", label: o.to ? "Stay here" : "Already here"};
    if (!moveOnly && isRadar(u) && canTrack()) { var tf = trackAt(x, y); if (tf) return {k: "track", label: foesAt(x, y).length > 1 ? "Pick a unit here to track" : "Track " + (tf.label || U[tf.type].short)}; }
    if (!moveOnly && targetAt(x, y)) {
      if (d.strike && d.kind === "air") {
        var from = null;
        if (E.dist(e[0], e[1], x, y) <= 1) from = e;
        /* a bomber with a missile left and the target in range shoots from where it is, it doesn't fly in next to
           it (26 Dec 2026: with 4 cells a day a right click sent the B-2 into the SAM it could have hit from outside).
           To drop bombs instead, move next to the target first or press Strike on its card. */
        else if (!(u.salvos && E.dist(e[0], e[1], x, y) <= d.salvoRange)) {
          var best = null;
          E.moveCells(g, u, O()).forEach(function (c) { if (E.dist(c[0], c[1], x, y) <= 1) { var dd = E.dist(u.x, u.y, c[0], c[1]); if (!best || dd < best.d) best = {c: c, d: dd}; } });
          if (best) from = best.c;
        }
        if (from) return {k: "strike", label: "Strike", from: from, to: from === e ? null : from, loadout: d.multirole && lo !== "strike" ? "strike" : null};
      }
      if (u.salvos && E.dist(e[0], e[1], x, y) <= d.salvoRange) return {k: "salvo", label: "Fire a cruise missile salvo", from: e};
      if (d.missile && (!u.ready || u.ready <= g.turn) && E.dist(e[0], e[1], x, y) <= d.missile.range) return {k: "fire", label: "Fire the DF-26", from: e};
    }
    if (d.move && reachable(u, x, y)) {
      var isl = E.islandAt(x, y), gy = eyes(), raid = !isl && E.raidCell(u.side, x, y), drop = !!(!moveOnly && d.carry && E.garrisonUnitsAboard(g, u).length && (raid || (isl && !E.ashore(gy, u.side, isl))));
      /* the engineers come off with the troops, unless the enemy is seen ashore: then the infantry clears the way first */
      var bigs = !moveOnly && d.carry && isl && !E.onIsland(gy, E.OTHER[u.side], isl) ? E.bigsAboard(g, u) : [], team = !E.islandBase(gy, isl) && bigs.filter(function (q) { return U[q.type].eng; })[0];
      /* a SAM battery comes off too, wherever it may stand (Captain Russell, 26 Dec 2026) */
      var bat = bigs.filter(function (q) { return U[q.type].sam && !E.setDownWhy(gy, u.side, q, x, y); })[0], lift = E.liftOrder([team, bat].filter(Boolean).map(function (q) { return q.id; }));
      var down = [drop ? "infantry" : "", team ? "engineers" : "", bat ? "a SAM battery" : ""].filter(Boolean).join(" and ");
      if (d.kind === "air" && E.inStorm(g, x, y)) return {k: "move", label: "Move here: lost in the typhoon at day end", drop: drop, lift: lift};
      return {k: "move", label: down ? "Move and land " + down : "Move here", drop: drop, lift: lift};
    }
    var tk = d.kind === "air" && E.airTaken(g, u, O())[x + "," + y];
    if (tk && E.dist(u.x, u.y, x, y) <= E.moveAllowance(g, u, O())) return {k: "no", why: tk.label + " ends the day here: one aircraft to an open tile"};
    if (targetAt(x, y) && !moveOnly) return {k: "no", why: d.strike || u.salvos || d.missile ? "Target out of range" : "This unit can't attack"};
    return {k: "no", why: !d.move ? "This unit doesn't move" : E.moveAllowance(g, u, O()) ? "Out of reach today" : "Can't move today"};
  }
  function attackPct(u, c, x, y) {
    var v = view(), g = st(); if (!v) return null;
    var id = firstTarget(x, y), t = v.enemies.filter(function (q) { return q.id === id; })[0] || {x: x, y: y, type: "garrison"};
    return E.odds(g, {type: u.type, side: u.side, x: c.from[0], y: c.from[1]}, t, c.k === "strike" ? "strike" : "salvo",
      {mainEffort: meNow(), target: [x, y], from: c.from, missile: c.k === "fire" ? "DF-26 missile" : null, marked: isTracked(t)});
  }
  /* what an airlifter sets down today besides an infantry unit: a SAM battery, an engineer team or both */
  function setLift(o, ids) { if (ids.length) o.lift = E.liftOrder(ids); else delete o.lift; }
  function liftNames(o) { return E.loadList(o.lift).map(function (id) { return (unit(id) || {}).label; }).filter(Boolean); }
  /* after a new move or a hold: orders the unit can't carry out from where it now ends the day come off */
  /* Orders given while the day still played were read off the map as it stood before (Captain Russell's full review, 28 Dec
     2026): once the playback ends, a move the unit can't make after all (runway cratered, unit damaged) comes off. */
  function trimLate() {
    var g = st(), o = O(); if (!g || !o || !o.units || locked() || look()) return;
    Object.keys(o.units).forEach(function (id) {
      var u = unit(id), c = o.units[id]; if (!u || !u.alive || !c || !c.to || !mine(u)) return;
      if (!E.damaged(u) && reachable(u, c.to[0], c.to[1])) return;
      delete c.to; fitOrders(u, c); changedUnit(id); });
  }
  function fitOrders(u, o) {
    var d = U[u.type], e = o.to || [u.x, u.y], g = st(), isl = E.islandAt(e[0], e[1]);
    if (o.drop && !isl && !E.raidCell(u.side, e[0], e[1])) delete o.drop;
    if (o.lift && !o.drop) setLift(o, E.loadList(o.lift).filter(function (id) { return !E.setDownWhy(g, u.side, unit(id), e[0], e[1]); }));
    if (o.strike && E.dist(e[0], e[1], o.strike.x, o.strike.y) > 1) delete o.strike;
    if (o.salvo && E.dist(e[0], e[1], o.salvo.x, o.salvo.y) > (d.salvoRange || 0)) delete o.salvo;
    if (o.fire && E.dist(e[0], e[1], o.fire.x, o.fire.y) > (d.missile ? d.missile.range : 0)) delete o.fire;
    if (o.op && E.outpostWhy(g, u.side, e[0], e[1], E.queuedOutposts(g, u.side, O(), u.id), u.id)) delete o.op;
    if (o.site && !E.joinsSite(g, u.side, O(), u.id, o.site, e[0], e[1]) && E.siteWhy(g, u.side, o.site, e[0], e[1], E.queuedSites(g, u.side, O(), u.id))) delete o.site;
    if (o.fix && !E.baseHurt(E.hurtAt(g, u.side, e[0], e[1]))) delete o.fix;
  }
  function command(x, y, moveOnly) {
    var sd = cfg.side(), sel = ui.sel ? unit(ui.sel) : null;
    if (!mine(sel)) return false;
    var c = commandAt(sel, x, y, moveOnly), o = ord(sel.id), d = U[sel.type];
    if (c.k === "no") { nope(x, y); return true; }
    if (c.k === "track") { trackPick(x, y); hideTip(); redraw(); return true; }
    if (c.k === "hold") { if (o.to) { delete o.op; delete o.site; delete o.fix; } delete o.to; fitOrders(sel, o); }
    if (c.k === "move") {
      /* marching takes it off an airlifter's load that isn't locked in yet */
      if (U[sel.type].kind !== "air") Object.keys(O().units).forEach(function (id) { var lo = O().units[id], ids = lo.load && !lo.loadLock ? E.loadList(lo.load) : [], cr = unit(id);
        if (ids.indexOf(sel.id) < 0 || !cr || !mine(cr)) return; ids = ids.filter(function (q) { return q !== sel.id; }); if (ids.length) lo.load = ids; else delete lo.load; changedUnit(id); });
      o.to = [x, y];
      if (c.drop) o.drop = true;
      if (c.lift) o.lift = c.lift;
      if (sel.x === x && sel.y === y) delete o.to;
      delete o.op; delete o.fix; delete o.site; if (c.site) o.site = c.site; if (c.fix) o.fix = true;     /* a new move is a new plan for an engineer team */
      fitOrders(sel, o);
    }
    if (c.k === "strike") { if (c.loadout) o.loadout = c.loadout; if (c.to) o.to = c.to; o.strike = {x: x, y: y, target: firstTarget(x, y)}; if (c.to) fitOrders(sel, o); }
    if (c.k === "salvo") o.salvo = {x: x, y: y, target: firstTarget(x, y), n: (o.salvo && o.salvo.n) || 1};
    if (c.k === "fire") o.fire = {x: x, y: y, target: firstTarget(x, y)};
    if (root.SFSound) SFSound.play("order", {x: x / SC.w});
    ui.pick = null; hideTip(); changedUnit(sel.id); redraw(); return true;
  }
  function nope(x, y) {
    if (root.SFSound) SFSound.play("no", {x: x / SC.w});
    var c = els.map.querySelector('.cell[data-x="' + x + '"][data-y="' + y + '"]'); if (!c) return;
    c.classList.remove("nope"); void c.offsetWidth; c.classList.add("nope");
  }
  function myUnits() { var sd = cfg.side(); if (!sd || !O()) return []; return st().units.filter(function (u) { return u.alive && u.side === sd && u.x != null && mine(u); }); }
  function idleUnits() { return myUnits().filter(function (u) { var o = O().units[u.id]; return !nothingToDo(u) && !blockedWhy(u) && (!o || !Object.keys(o).length); }); }
  /* One thing is selected at a time, and the selection box at the bottom left explains it with its options
     (Captain Russell, 13 Dec 2026: a unit, a build tile, a main effort or an action card, all in one place). */
  function only(k) {
    if (k !== "unit") { ui.sel = null; ui.ground = null; }
    if (k !== "base") ui.base = null;
    if (k !== "act") { ui.act = null; ui.aim = null; ui.mkAt = null; }
    if (k !== "buy" && ui.buy) ui.buy.item = "";
    if (k !== "focus" && k !== "me") ui.fview = null;
    if (k !== "focus" && k !== "me") ui.mePick = false;
    ui.meTop = false;
    /* the COA drawing is on the map only while the COA is in the selection box (Captain Russell, 23 Dec 2026) */
    if (ui.coav) {
      ui.coav = false; if (cfg.coaOff) cfg.coaOff();
      els.map.querySelectorAll(".coaov").forEach(function (e) { e.remove(); });
    }
    if (k !== "bview") ui.bview = null;
    if (k !== "stat") ui.stat = null;
    if (k !== "inj") ui.inj = null;
    if (k !== "cell") ui.cellv = null;
    /* the Upgrades / Build / Main effort action stays picked while its own tiles are used (Captain Russell, 14 Dec 2026) */
    if (k !== "atab" && k !== "buy" && k !== "focus") ui.atab = null;
  }
  function nextUnit(dir) {
    var list = idleUnits(); if (!list.length) list = myUnits(); if (!list.length) return;
    var i = list.map(function (u) { return u.id; }).indexOf(ui.sel);
    only("unit"); ui.sel = list[(i + dir + list.length) % list.length].id; ui.pick = null; ui.ground = null; redraw();
  }
  function onCell(x, y, pt, place) {
    if (cfg.mapClick && cfg.mapClick(x, y)) return;
    var g = st(), sd = cfg.side(), sel = ui.sel ? unit(ui.sel) : null;
    ui.hl = null;
    if (ui.pick && sd) {
      /* a right click places, like every other order; a left click only lets go of it (Captain Russell, 23 Dec 2026).
         A tap or the keyboard has no right button, so it places. */
      if (!place) { ui.pick = null; hideTip(); closePicker(); only(""); return redraw(); }
      /* the A2 picks a target and it goes to the JFACC at once (Captain Russell, 20 Dec 2026) */
      if (ui.pick === "mark") { var tf = trackAt(x, y); ui.pick = null; if (!tf) return; if (canTrack()) { only("act"); ui.act = "mark"; trackPick(x, y); } return redraw(); }
      if (ui.pick === "sat") { ui.pick = null; aimAt("sat", {at: [x, y]}); return redraw(); }
      if (ui.pick === "fire") { var fe = endOf(sel); if (E.dist(fe[0], fe[1], x, y) <= U[sel.type].missile.range) ord(sel.id).fire = {x: x, y: y, target: firstTarget(x, y)}; ui.pick = null; changedUnit(sel.id); return redraw(); }
      if (ui.pick === "site") {
        if (!sel || !siteSpots(sel, ui.siteK)[x + "," + y]) return nope(x, y);
        var so = ord(sel.id); if (sel.x === x && sel.y === y) delete so.to; else so.to = [x, y];
        delete so.op; delete so.fix; delete so.site; if (ui.siteK === "outpost") so.op = true; else so.site = ui.siteK;
        if (root.SFSound) SFSound.play("order", {x: x / SC.w});
        ui.pick = null; hideTip(); changedUnit(sel.id); return redraw();
      }
      var e = endOf(sel), o = ord(sel.id);
      if (ui.pick === "strike" && E.dist(e[0], e[1], x, y) <= 1) o.strike = {x: x, y: y, target: firstTarget(x, y)};
      if (ui.pick === "salvo" && E.dist(e[0], e[1], x, y) <= U[sel.type].salvoRange) o.salvo = {x: x, y: y, target: firstTarget(x, y), n: (o.salvo && o.salvo.n) || 1};
      ui.pick = null; changedUnit(sel.id); return redraw();
    }
    var here = unitsAt(x, y);
    if (lastTouch && !look() && mine(sel) && !here.some(mine)) { var c = commandAt(sel, x, y); if (c.k !== "no" && c.k !== "hold") return command(x, y); }
    /* One way to select on the map (Captain Russell, 21 Dec 2026, from the base card): a click shows what is there in
       the selection box at the left, the base card on a base, the list of units when a cell holds more than one, the
       unit itself when it holds one. A second click on the same thing, or a click on empty ground while something is
       selected, deselects it. */
    closePicker();
    var same = function (c) { return c && c[0] === x && c[1] === y; }, hb = seenBaseAt(x, y), bb = hb ? null : bldAt(x, y);
    var picked = (sel && sel.x === x && sel.y === y) || (ui.base && hb && ui.base === hb.id) || (ui.bview && bb && ui.bview.id === bb.id) || same(ui.cellv) || same(ui.ground);
    if (picked) { only(""); return redraw(); }
    if (!here.length && !hb && !bb && somethingPicked()) { only(""); return redraw(); }
    if (hb) { only("base"); ui.base = hb.id; return redraw(); }
    if (bb) { only("bview"); ui.bview = {id: bb.id}; return redraw(); }
    if (!here.length) { only("ground"); ui.ground = [x, y]; return redraw(); }
    if (here.length > 1) { only("cell"); ui.cellv = [x, y]; return redraw(); }
    selectUnit(here[0].id);
  }
  /* With the satellite selected and its target not yet approved, another right click moves the target,
     as a second right click gives a unit a new order. */
  function rePick() {
    var sd = cfg.side(), o = sd && O(); if (!o || locked()) return null;
    if (ui.act === "sat") return canTeam("sat") && !satLocked() && E.satTurn(st(), sd) ? "sat" : null;
    if (ui.act === "mark") return canTrack() ? "mark" : null;
    return null;
  }
  function somethingPicked() { return !!(ui.stat || ui.inj || ui.coav || ui.mePick || ui.sel || ui.base || ui.cellv || ui.ground || ui.act || ui.fview || ui.bview || (ui.buy && ui.buy.item)); }
  /* With nothing selected, the selection box reads the cell under the pointer, as the planning maps do (Captain Russell,
     22 Dec 2026): the base, the units there or the ground, exactly what a click on it would show. It stays on the last cell
     when the pointer leaves the map, so its list can be read and clicked; a click on the map keeps a cell selected. */
  function hoverCard(c) {
    var b = seenBaseAt(c[0], c[1]);
    var q = b ? null : bldAt(c[0], c[1]);
    return (b ? baseCard(b.id) : q ? bldCard(q.id, true) : cellCard(c)).replace(/<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close<\/button><\/div>/, "") + hintCard(cfg.side(), true);
  }
  /* the tile the detail pane is about, with where its unit's move order ends */
  function paneTile() {
    if (ui.stat || ui.inj || ui.coav || (tt && tt.open && ttDock() && (tt.tab !== "site" || tt.hov))) return null;
    var g = st(), b = ui.base && (g.bases || {})[ui.base]; if (b) return [b.x, b.y];
    var q = ui.bview && bldById(ui.bview.id); if (q) return [q.x, q.y];
    if (ui.buy && ui.buy.item || ui.mePick || ui.act || (ui.meTop && ui.fview)) return null;
    var u = ui.sel ? seen(ui.sel) : null;
    if (u && u.alive !== false && u.x != null && !offBoard(U[u.type])) { var e = u.side === cfg.side() ? endOf(u) : [u.x, u.y]; return [u.x, u.y, e[0], e[1]]; }
    return ui.cellv || ui.ground || ui.hov || null;
  }
  /* its coordinate, in the same corner of every card */
  function coordTag() {
    var p = paneTile(); if (!p) return "";
    var a = E.coord(p[0], p[1]), b = p[2] == null ? a : E.coord(p[2], p[3]);
    return '<span class="ctag" aria-label="Tile ' + a + (b !== a ? ", moving to " + b : "") + '">' + a + (b !== a ? " \u2192 " + b : "") + "</span>";
  }
  function coordShow() { var p = ui.cxy || (somethingPicked() ? paneTile() : null); if (p) coordAt(els.map, p[0], p[1]); else coordAt(els.map); }
  function coordHover(c) { var p = c ? [+c.dataset.x, +c.dataset.y] : null, was = ui.cxy; if (String(p) === String(was)) return; ui.cxy = p; coordShow(); }
  function hoverRead(c) {
    if (!c || !els.sel || somethingPicked() || ui.pick || (tt && tt.open) || (cfg.panelOnly && cfg.panelOnly() != null) || (root.SFFX && SFFX.busy && SFFX.busy())) return;
    var x = +c.dataset.x, y = +c.dataset.y;
    if (ui.hov && ui.hov[0] === x && ui.hov[1] === y) return;
    ui.hov = [x, y]; els.sel.innerHTML = ecx(hoverCard(ui.hov)) + coordTag(); els.sel.scrollTop = 0; termify(els.sel);
  }
  /* the units in one cell, in the selection box: tap one to select it */
  function cellCard(c) {
    var x = c[0], y = c[1], sd = cfg.side(), list = unitsAt(x, y);
    if (!list.length) return groundCard(c);
    var isl = E.islandAt(x, y);
    return '<section class="card ucard sel bdet cellc"><div class="uhead">' + (isl ? '<span class="uthumb">' + islandPic(isl) + "</span>" : "") + '<div class="uht"><b>' + esc(isl ? isl.name : groundName(x, y)) + "</b><small>" + list.length + (list.length === 1 ? " unit here" : " units here") + (isl ? "" : " · " + sec(c)) + "</small></div></div>" +
      '<div class="bunits">' + list.map(function (u) {
        var d = U[u.type], o = O() && O().units[u.id], own = sd && u.side === sd, looks = own ? lookOf(u) : u.type, tk = trkIn(u);
        var state = !own ? (sd ? "Enemy" : NAME[u.side]) : !mine(u) ? (d.seat ? SEAT_NAME[E.seatOf(u)] || d.seat : "") : busySay(u) || (o && Object.keys(o).length ? "Has orders" : "No orders yet");
        var nm = (own || !sd ? "" : NAME[u.side] + " ") + (u.label || d.short), jb = looks !== u.type && U[looks] ? U[looks].name : JOB[u.type] || d.name;
        return cpOpen(u, looks, tk) +
          '<span class="cp-t"><b>' + esc(nm) + (nm.indexOf(jb) < 0 ? " <small>" + esc(jb) + "</small>" : "") + "</b><small class=\"cp-s" + (own && mine(u) && !nothingToDo(u) && !(o && Object.keys(o).length) ? " todo" : "") + '">' + esc(state + (u.parked && !E.damaged(u) ? " · on the ramp" : "")) + "</small></span>" + (tk ? tk.tag : "") + "</button>";
      }).join("") + "</div>" + groundCard(c, true) +
      '<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close</button></div></section>';
  }
  /* Picking your own satellite opens its action in the selection box
     (Captain Russell, 14 Dec 2026), so the A2 uses it straight from the unit. */
  function unitAction(id) {
    var u = unit(id), sd = cfg.side(); if (!u || !sd || u.side !== sd || !O()) return null;
    var k = U[u.type].kind === "space" ? "sat" : null;
    return k && actionItems(sd).some(function (q) { return q.k === k; }) ? k : null;
  }
  function selectUnit(id) { closePicker(); var ak = unitAction(id); if (ak) { only("act"); ui.act = ak; ui.ground = null;
      /* selecting the satellite goes straight to picking a cell on the map (Captain Russell, 19 Dec 2026) */
      var g = st(), sd = cfg.side();
      ui.satF = null;
      ui.pick = ak === "sat" && canTeam("sat") && !satLocked() && E.satTurn(g, sd) && satFree() ? "sat" : null;
      return redraw(); }
    only("unit"); ui.sel = id; ui.pick = null; ui.ground = null; redraw(); }
  var pickEl = null;
  function closePicker() { if (pickEl) { pickEl.remove(); pickEl = null; } }
  function showPicker(list, x, y, pt, mode) {
    closePicker(); hideTip();
    var sd = cfg.side();
    pickEl = document.createElement("div"); pickEl.className = "cellpick"; pickEl.setAttribute("role", "dialog"); pickEl.setAttribute("aria-label", "Units in " + sec([x, y]));
    pickEl.innerHTML = '<div class="cp-head"><b>' + esc(groundName(x, y)) + " " + sec([x, y]) + '</b><button type="button" class="lnk" data-cp="close" aria-label="Close">×</button></div>' + list.map(function (u) {
      var d = U[u.type], o = O() && O().units[u.id], own = sd && u.side === sd, looks = own ? lookOf(u) : u.type;
      var state = !own ? (sd ? "Enemy" : NAME[u.side]) : !mine(u) ? (d.seat ? SEAT_NAME[E.seatOf(u)] || d.seat : "") : busySay(u) || (o && Object.keys(o).length ? "Has orders" : "No orders yet");
      return '<button type="button" class="cp-row ' + u.side + (ui.sel === u.id ? " on" : "") + '" data-cp="' + u.id + '">' + thumb(looks, u.side) +
        '<span class="cp-t"><b>' + esc((own || !sd ? "" : NAME[u.side] + " ") + (u.label || d.short)) + " <small>" + esc(d.name) + "</small></b><small class=\"cp-s" + (own && mine(u) && !nothingToDo(u) && !(o && Object.keys(o).length) ? " todo" : "") + '">' + esc(state + (u.parked && !E.damaged(u) ? " · on the ramp" : "")) + "</small></span>" +
        '<span class="btn xs go">Select</span></button>';
    }).join("") + (seenBaseAt(x, y) ? '<button type="button" class="lnk cp-ground" data-cp="base">What is stationed at ' + esc(seenBaseAt(x, y).name) + '</button>' : '<button type="button" class="lnk cp-ground" data-cp="ground">Read the ground instead</button>');
    document.body.appendChild(pickEl);
    var r = pickEl.getBoundingClientRect(), px = pt ? pt[0] : innerWidth / 2, py = pt ? pt[1] : innerHeight / 2;
    pickEl.style.left = Math.max(8, Math.min(px + 12, innerWidth - r.width - 8)) + "px";
    pickEl.style.top = Math.max(8, Math.min(py - 20, innerHeight - r.height - 8)) + "px";
    pickEl.addEventListener("click", function (e) {
      var b = e.target.closest("[data-cp]"); if (!b) return;
      var v = b.dataset.cp;
      if (v === "close") return closePicker();
      if (v === "ground") { closePicker(); only("ground"); ui.ground = [x, y]; return redraw(); }
      if (v === "base") { closePicker(); only("base"); ui.base = seenBaseAt(x, y).id; return redraw(); }
      selectUnit(v);
    });
    var first = pickEl.querySelector(".cp-row"); if (first) first.focus({preventScroll: true});
  }
  document.addEventListener("pointerdown", function (e) { if (pickEl && !pickEl.contains(e.target)) closePicker(); }, true);
  addEventListener("scroll", closePicker, {passive: true});
  /* The cursor tip: what a right click would do here, with the odds for an attack. */
  var tipEl = null, tipKey = "", tipVal = null;
  function hideTip() { if (tipEl) tipEl.hidden = true; tipKey = ""; els.map.style.cursor = ""; }
  function tipFor(x, y, shift) {
    var sel = ui.sel ? unit(ui.sel) : null;
    var ak = aimKind();
    if (ak === "mark") { var tf = trackAt(x, y); return foesAt(x, y).length > 1 ? {k: "pick", t: "Right click: pick one of the " + foesAt(x, y).length + " units here"} : tf ? {k: "pick", t: "Right click: track " + NAME[tf.side] + " " + (tf.label || U[tf.type].short)} : {k: "no", t: "No enemy here within " + E.TRACK_R + " tiles of a radar plane"}; }
    var no = ui.pick === "site" && siteNo(sel, ui.siteK, x, y); if (no) return {k: "no", t: "Can't build here", why: esc(no), bad: true};
    var twice = ui.pick === "site" && ui.siteK === "outpost" && E.islandAt(x, y);   /* a second Outpost on an island you claim */
    if (twice && E.islandOwner(st(), twice) === cfg.side()) return {k: "pick", t: "Right click: build the Outpost here", why: "You already claim " + esc(twice.name) + ". A second Outpost there earns nothing more."};
    if (ui.pick) return {k: "pick", t: "Right click: " + ({strike: "strike this tile", salvo: "fire the missiles here", fire: "fire here", site: "build " + (ui.siteK === "outpost" ? "the Outpost" : "the " + (B[ui.siteK] || {}).name) + " here", sat: ui.satF || E.satLeft(st(), cfg.side()) < 2 ? "take the photo here" : "take photo " + (O().sat && O().sat2 == null ? 2 : 1) + " here"}[ui.pick] || "pick this tile") + " · left click cancels"};
    var rp = rePick(); if (rp) return {k: "pick", t: "Right click: " + {sat: "aim the photo here"}[rp]};
    if (!mine(sel)) return null;
    var c = commandAt(sel, x, y, shift);
    if (c.k === "no") return {k: "no", t: c.why};
    if (c.k === "hold") return {k: "move", t: c.label};
    var t = c.label, od = c.k === "move" || c.k === "track" ? null : attackPct(sel, c, x, y);
    if (od) t += ", " + od.pct + "% to hit" + (function (l) { return l.length ? " " + l[0].name.replace(/^The /, "the ") : ""; })(targetsIn(x, y).filter(function (q) { return q.id === firstTarget(x, y); }));
    if (c.k === "move") { var fl = E.fuelCheck(st(), sel, [x, y], O()); if (fl && !fl.ok) t += ", but it needs a tanker"; }
    if (c.k !== "move" && !shift && reachable(sel, x, y)) t += " · Shift: move only";
    /* the odds, part by part (deep dive, 21 Dec 2026: every bonus and penalty, not only the final percent) */
    var why = od && od.steps.length > 1 ? "<span>Starts at " + od.steps[0][1] + "%</span>" + stepChips(od.steps) + '<span class="eq">= ' + od.pct + "%</span>" : "";
    return {k: c.k === "move" ? "move" : c.k === "track" ? "pick" : "attack", t: "Right click: " + t.charAt(0).toLowerCase() + t.slice(1), why: why};
  }
  function showTip(cell, ev) {
    if (!cell || !pinMode && (look() || locked() && !ui.pick)) return hideTip();
    var key = cell.dataset.x + "," + cell.dataset.y + ":" + (ev.shiftKey ? 1 : 0) + ":" + ui.sel + ":" + (pinMode ? "pin" : ui.pick + ":" + ui.siteK);
    if (key !== tipKey) { tipKey = key; tipVal = pinMode ? {k: "pick", t: "Drop the pin here"} : tipFor(+cell.dataset.x, +cell.dataset.y, ev.shiftKey); }
    if (!tipVal) { if (tipEl) tipEl.hidden = true; els.map.style.cursor = ""; return; }
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "maptip"; tipEl.setAttribute("aria-hidden", "true"); document.body.appendChild(tipEl); }
    tipEl.className = "maptip " + tipVal.k + (tipVal.bad ? " bad" : ""); tipEl.innerHTML = esc(tipVal.t) + (tipVal.why ? '<span class="tipwhy">' + tipVal.why + "</span>" : ""); tipEl.hidden = false;
    var w = tipEl.offsetWidth, left = Math.min(ev.clientX + 16, innerWidth - w - 8);
    tipEl.style.left = left + "px"; tipEl.style.top = Math.max(8, ev.clientY - 34) + "px";
    els.map.style.cursor = tipVal.k === "attack" || tipVal.k === "pick" ? "crosshair" : tipVal.k === "no" ? "not-allowed" : "pointer";
  }

  /* ---------- the panels (Captain Russell, 13 Dec 2026: a command bar along the bottom, like C&C) ----------
     els.sel: what is selected. els.cmd: Orders (the selected unit's commands), Build (supply and the buy list)
     and Units. els.panel: Actions available, every decision your seats owe today. Pages that pass only
     els.panel (the White Cell console) get all of it there. */
  function drawPanel() {
    if (tt && tt.open) ttSync();
    var sd = cfg.side(), g = st(), sel = ui.sel ? seen(ui.sel) : null;
    var only = cfg.panelOnly ? cfg.panelOnly() : null, lay = els.panel.closest && els.panel.closest(".layout.game");
    if (lay) lay.classList.toggle("wide", only != null);
    if (cfg.panelOnly) { if (only != null) {
      drawNotes([]);
      drawStrip(null); els.panel.innerHTML = ecx(only); if (els.sel) els.sel.innerHTML = "";
      /* the planning and game over panels: the command bar keeps only the turn log (with the panel as its own tab
         where the panel sits in the sidebar) */
      var lt = !hasLog() || (merged() && ui.ctab !== "log") ? "acts" : "log";
      if (els.cmd) els.cmd.innerHTML = hasLog() ? tabsHtml((merged() ? [["acts", "Summary"]] : []).concat([["log", logName()]]), lt) : "";
      if (els.log) els.log.hidden = lt !== "log";
      els.panel.hidden = lt !== "acts" && merged();
      return; } }
    var h = cfg.panelTop ? cfg.panelTop() : "", notes = [];
    if (sd && O() && !locked()) {
      var V = E.validate(g, sd, O());
      notes = V.errors.filter(function (e) { return !/^No unit/.test(e); });
      /* a note about a unit is for the seat that orders it */
      if (cfg.seats && cfg.seats().length) notes = notes.filter(function (e) { return !g.units.some(function (u) { return u.side === sd && u.label && (e.indexOf(u.label + ":") === 0 || e.indexOf(u.label + " is ") === 0) && ctl(u) !== "mine"; }); });
      /* the typhoon takes every aircraft that ends the day in it, parked ones too: say so while it can still leave */
      if (E.active(g, "typhoon").length && !injectWait()) g.units.forEach(function (u) { if (u.alive === false || u.side !== sd || u.x == null || U[u.type].kind !== "air") return;
        var se = endOf(u); if (E.inStorm(g, se[0], se[1])) notes.push(u.label + " ends the day in the typhoon and will be lost."); });
    }
    drawNotes(notes);
    drawStrip(sd && O() ? sd : null);
    h += injectCard(sd, "now");
    /* a screen that only watches (White Cell, View as) keeps the written log a tab beside the panel, never in its place */
    if (!(sd && O())) ui.tabNow = hasLog() && (!merged() || ui.ctab === "log") ? "log" : "acts";
    var cmdH = sd && O() ? cmdArea(sd, sel) : hasLog() ? tabsHtml((merged() ? [["acts", "Match"]] : []).concat([["log", logName()]]), ui.tabNow) : "";
    /* a picked build tile explains itself in the selection box (Captain Russell, 13 Dec 2026) */
    var buyOn = sd && O() && ui.tabNow === "build" && ui.buy && ui.buy.item;
    var focusOn = sd && O() && (ui.tabNow === "focus" || ui.meTop) && ui.fview;
    /* the Main effort card on Actions lists the options in the selection box (Captain Russell, 21 Dec 2026) */
    var mePickOn = sd && O() && els.sel && ui.mePick;
    var actOn = sd && O() && els.sel && ui.act && actionItems(sd).filter(function (q) { return q.k === ui.act; })[0];
    if (sd && O() && ui.act && !actOn) ui.act = null;
    if (ui.bview && !bldById(ui.bview.id)) ui.bview = null;
    var bviewOn = ui.bview;
    var baseOn = ui.base && st().bases && st().bases[ui.base];
    var coaH = ui.coav && cfg.coaCard ? cfg.coaCard() : "", statH = ui.stat ? statCard(ui.stat) : ui.inj ? injectDetail(ui.inj, sd) : "";
    ["score", "supply"].forEach(function (id) { var e = document.getElementById(id); if (e) e.dataset.on = ui.stat || ""; });
    var selH = tt && tt.open && ttDock() && (tt.tab !== "site" || tt.hov) ? ttDetail(ttSide(), E.catalog(g, ttSide())) : coaH ? coaH : statH ? statH : baseOn ? baseCard(ui.base) : bviewOn ? bldCard(ui.bview.id) : buyOn ? buyDetail(sd) : mePickOn ? mePanel(sd) : focusOn ? focusDetail(sd) : actOn ? actDetail(actOn) : sel && sel.alive && sd && sel.side === sd ? unitSel(sel, sd, els.sel ? unitOrders(sel, sd) : "") : sel && sel.alive ? enemyCard(sel) : ui.cellv ? cellCard(ui.cellv) : ui.ground ? groundCard(ui.ground) : ui.hov ? hoverCard(ui.hov) : hintCard(sd);
    if (els.sel) setSel(selH, tt && tt.open && ttDock() && (tt.tab !== "site" || tt.hov) ? "tt" + (tt.hov || tt.pick) : [ui.stat, ui.inj, ui.coav ? "coa" : "", ui.base, ui.bview && ui.bview.id, ui.mePick ? "me" : "", ui.act, ui.sel, ui.cellv, ui.ground, ui.hov].join("|")); else if (sel || ui.ground || baseOn || bviewOn || coaH || statH) h += selH;
    if (els.cmd) { els.cmd.innerHTML = ecx(cmdH); var box = els.cmd.closest(".cb") || els.cmd; box.classList.toggle("apicked", !!ui.atab && ui.tabNow === ui.atab); }
    else if (sd && O()) h += (sel && sel.alive && sel.side === sd ? '<section class="card">' + unitOrders(sel, sd) + "</section>" : "") + unitList(sd);
    if (els.log) els.log.hidden = ui.tabNow !== "log";
    els.panel.hidden = merged() && ui.tabNow !== "acts";
    if (sd && O()) h += actionsCard(sd);
    /* today's inject sits over Actions available, the plan and the Analysis Window under it. Earlier injects are on the
       Analysis Window's Injects tab (Captain Russell, 25 Dec 2026); the White Cell, which has no such window, lists them here */
    if (!sd) h += injectCard(sd, "old");
    h += cfg.panelEnd ? cfg.panelEnd() : "";
    els.panel.innerHTML = ecx(h);
  }
  /* Everything the left box shows goes through here (Captain Russell, 27 Dec 2026: the detail pane fits without scrolling).
     When a card is taller than the box its picture gets smaller (fit1), then sits beside the name (fit2). A busy unit on a short window
     also gives up its description and bonuses (fit5), then its numbers (fit6). The size is kept
     for as long as the same thing is selected, so nothing jumps while its options are clicked. */
  var fitK = null, fitN = 0, fitH = 0;
  function setSel(h, key) {
    var el = els.sel; el.innerHTML = ecx(h) + coordTag(); termify(el);
    if (key !== fitK || el.clientHeight !== fitH) { fitK = key; fitN = 0; fitH = el.clientHeight; el.scrollTop = 0; }
    for (;;) {
      el.classList.toggle("fit1", fitN > 0); el.classList.toggle("fit2", fitN > 1); el.classList.toggle("fit3", fitN > 2); el.classList.toggle("fit4", fitN > 3); el.classList.toggle("fit5", fitN > 4); el.classList.toggle("fit6", fitN > 5);
      if (fitN > 5 || el.scrollHeight <= el.clientHeight + 1 || getComputedStyle(el).overflowY === "visible") break;
      fitN++;
    }
  }
  function logName() { return cfg.logName ? cfg.logName() : "Last day"; }
  /* no Last day tab (Captain Russell, 22 Dec 2026): the Replay button in the toolbar plays the day again. The written
     log stays only where nothing plays (reduced motion). */
  function hasLog() { return !!(els.log && root.SFFX && SFFX.calm()); }
  /* wrap the first use of each game term in a box in a tip (plain text only, never inside a button or link) */
  function termify(box) {
    if (!box || !document.createTreeWalker) return;
    var done = {}, w = document.createTreeWalker(box, NodeFilter.SHOW_TEXT, {acceptNode: function (n) {
      var p = n.parentNode; return p && p.closest && !p.closest("button,a,abbr,kbd,label,select,option,summary,h1,h2,h3,.tag,.tn,.maptip,.uht b") && /\w/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT; }});
    var nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
    nodes.forEach(function (n) {
      GLOSSARY.forEach(function (g) {
        if (done[g[0]] || !n.parentNode) return;
        var i = n.nodeValue.search(new RegExp("\\b" + g[0].replace(/ /g, "\\s") + "s?\\b", "i")); if (i < 0) return;
        var m = n.nodeValue.slice(i).match(new RegExp("^" + g[0].replace(/ /g, "\\s") + "s?", "i"))[0];
        var after = n.splitText(i), rest = after.splitText(m.length), ab = document.createElement("abbr");
        ab.className = "term"; ab.title = g[1] + " Click for the guide."; ab.tabIndex = 0; ab.dataset.term = g[0]; ab.textContent = m;
        after.parentNode.replaceChild(ab, after); done[g[0]] = 1; n = rest;
      });
    });
  }
  /* Map first (Captain Russell, 21 Dec 2026: a bigger map and fewer boxes for new players): one sidebar at the left
     holds the selection box over one tabbed box, and Actions available is that box's first tab. */
  function merged() { return !!(els.cmd && els.panel.closest && els.panel.closest(".cb-cmd")); }
  function tabsHtml(list, cur, off, lead) {
    return '<div class="ctabs">' + (lead || "") + '<div class="ctabl" role="tablist">' + list.map(function (q) {
      return '<button type="button" role="tab" data-act="ctab" data-val="' + q[0] + '" aria-selected="' + (cur === q[0]) + '"' + (off && off[q[0]] ? " disabled" : "") + ">" + q[1] + "</button>"; }).join("") + "</div>" + (merged() && root.SFGuide && cfg.side() ? root.SFGuide.button(cfg.seats ? cfg.seats() : [], cfg.side()) : "") + "</div>";
  }
  /* The Force Development card: what this screen can buy or ask for, with the supply left. A plain picture card like
     Modernization (Captain Russell, 25 Dec 2026: no color of its own). */
  function fdCard(sd) {
    if (!sd || !O() || !(canBuyAny() || askable() || canTeam("learn"))) return "";
    var V = E.validate(st(), sd, O()), left = (st().supply[sd] || 0) - V.spend;
    var ready = shownCatalog(sd).filter(function (c) { return !c.locked && c.cost <= left && E.arrivalsFor(st(), sd, c.item.slice(5)).some(function (b) { return E.makeLeft(st(), sd, c.item.slice(5), b, O()) > 0; }); }).length;
    return acard({art: img(itemArt("bld:sqops", sd), "", ""), title: "Force Development", act: "fdopen", on: !!(tt && tt.open && tt.tab !== "tree" && tt.tab !== "site"),
      status: '<span class="fdl">' + amt(left) + (ready ? "<span>" + ready + " available</span>" : "") + "</span>"});
  }
  function hintCard(sd, inner) {
    if (inner) return '<div class="hintc in"><p class="hint-mouse"><b>Left click</b> a unit to select it. ' + (look() ? "Orders open on day 1." : "<b>Right click</b> to move or attack.") + '</p>' +
      '<p class="hint-touch"><b>Tap</b> a unit, then <b>tap</b> where it goes.</p>' +
      '<p class="keys"><kbd>N</kbd> next unit <kbd>H</kbd> hold <kbd>Del</kbd> clear <kbd>Esc</kbd> cancel <kbd>F</kbd> Force Development <kbd>M</kbd> Modernization <kbd>P</kbd> pin</p></div>';
    if (!look() && st().over) return '<section class="card hintc"><p class="hint-mouse">The game is over, so there are no more orders. <b>Left click</b> a unit to read it.</p>' +
      '<p class="hint-touch">The game is over, so there are no more orders. <b>Tap</b> a unit to read it.</p>' +
      (sd ? '<p class="note">Point at any tile to read it. Click it to keep it here.</p>' : "") + "</section>";
    return '<section class="card hintc"><p class="hint-mouse"><b>Left click</b> a unit to select it. ' + (look() ? "Orders open on day 1." : "<b>Right click</b> to move or attack.") + '</p>' +
      '<p class="hint-touch"><b>Tap</b> a unit to select it, then <b>tap</b> where it should go or what it should hit.</p>' +
      '<p class="keys"><kbd>N</kbd> next unit <kbd>H</kbd> hold <kbd>Del</kbd> clear orders <kbd>Esc</kbd> cancel</p>' +
      (sd ? '<p class="note">Point at any tile to read it. Click it to keep it here.</p>' : "") + "</section>";
  }
  /* A base this screen can see (an enemy base only once found; on the White Cell map once its staff placed it). */
  function seenBaseAt(x, y) {
    var g = st(), b = E.baseAt(g, x, y), v = view(); if (!b) return null;
    if (v) return v.bases.some(function (q) { return q.id === b.id; }) ? b : null;
    return g.basesSet && g.basesSet[b.side] === false ? null : b;
  }
  /* The base card (Captain Russell, 21 Dec 2026: no building names on the map; click a base or outpost to see the
     units and buildings stationed there). An enemy base lists only what your side sees. */
  /* Victory Points, supply and research points explain themselves in the selection box when clicked in the toolbar
     (Captain Russell, 22 Dec 2026): what it is for, what this side has and earns now, and every way to gain or lose it.
     The numbers come from the engine and the scenario, so the card can't drift from the rules. key: "vp:usa", "sup:usa", "rp:usa". */
  function statCard(key) {
    var p = key.split(":"), k = p[0], s = p[1], sd = cfg.side(), g = st(), K = E.SCORE;
    if (sd && s !== sd) return "";
    var o = sd ? O() : (cfg.allOrders && cfg.allOrders() || {})[s], P = g.over ? null : E.projected(g, s, o), F = {};
    E.FOCUS.forEach(function (f) { F[f.k] = f.name; });
    var row = function (t, v, note, bad) { return '<li><span>' + esc(t) + (note ? "<small>" + esc(note) + "</small>" : "") + '</span><b class="' + (bad ? "bad" : "up") + '">' + (k === "vp" ? vpi(s, true) : /^[+\-\u2212]?\d/.test(v) ? (k === "sup" ? SUP_I : RP_I) + " " : "") + esc(v) + "</b></li>"; };
    var list = function (t, rows) { return '<p class="blk2">' + esc(t) + '</p><ul class="strows">' + rows.join("") + "</ul>"; };
    var parts = function (a) { return a.map(function (q) { var m = q.match(/^(.*?) (\d+)( \(.*\))?$/); return m && +m[2] ? row(m[1].charAt(0).toUpperCase() + m[1].slice(1), "+" + m[2]) : m && m[3] ? row(m[1], "0", m[3].slice(2, -1)) : ""; }); };
    var held = SC.islands.filter(function (i) { return g.islands[i.id].holder === s; });
    var perk = function (b) { return SC.islands.some(function (i) { return i.bonus === b; }); };
    var name, art, n, fx, h = "";
    if (k === "vp") {
      name = "Victory Points"; art = flagArt(s); n = vpi(s, true) + "<b>" + g.vp[s] + "</b>"; fx = "The most after day " + g.turns + " wins. Destroying the enemy Main Base wins at once.";
      if (!g.over && held.length) h += list("Islands you have claimed", held.map(function (i) { return row(i.name, "+" + E.islandVp(i, g) + " a day"); }));
      var ks = Object.keys(U).filter(function (t) { return U[t].cost && U[t].kind !== "decoy"; }).map(E.killPts);
      h += list("How they change", [
        row("Each island, every day", "+" + K.island + (perk("capital") ? " (capital +" + K.capital + ")" : ""), "A contested island pays nothing, on the last day too"),
        row("Each island at the end", "+" + K.end),
        row("Destroy an enemy unit", "+" + Math.min.apply(null, ks) + " to +" + Math.max.apply(null, ks)),
        row("Destroy an enemy building", "+" + K.building),
        row("Destroy an enemy Outpost", "+" + K.outpost),
        row(F.show + " main effort", "+" + K.show),
        row("Strike into a city", "\u22122", "", true)]);

    } else if (k === "sup") {
      var ps = o ? E.approvedSpend(g, s, o) : 0;
      name = "Supply"; art = focusArt({k: "logistics"}, s); n = SUP_I + "<b>" + Math.max(0, g.supply[s] - ps) + "</b>"; fx = "Buys units, buildings, Outposts and base repairs.";
      if (P) h += list("End of today: +" + P.sup, parts(P.supParts));
      h += list("How you gain more", [
        P ? "" : row("Main Base", "+" + SC.income.main + " a day"),
        row("Each Supply depot", "+" + SC.income.depot + " a day"),
        row("Each island you claim", "+" + SC.income.island + " a day" + (perk("port") ? " (port +" + (SC.income.island + 2) + ")" : "")),
        perk("stockpile") ? row("First to claim the stockpile island", "+6") : "",
        row(F.logistics + " main effort", "+4"),
        s === "china" ? row("War reserves talent", "a second depot") : ""]);
      h += list("How you spend it", [row("Buildings", "A4/A7 approves"), row("Everything else", "JFACC approves")]).replace(/class="up"/g, "");
    } else {
      var X = E.XP, bx = E.xpOf(g, s);
      name = "Research points"; art = focusArt({k: "research"}, s); n = RP_I + "<b>" + E.researchOf(g, s) + "</b>"; fx = "Each full XP bar gives 1. The A5/A9 spends one on each talent in Modernization.";
      h += '<p class="blk2">XP bar</p>' + xpBar(bx);
      var xr = function (t, v, note) { return "<li><span>" + esc(t) + (note ? "<small>" + esc(note) + "</small>" : "") + '</span><b class="up">' + esc(v) + "</b></li>"; };
      if (P) h += list("End of today: +" + P.xp + " XP", P.xpParts.map(function (q) { var m = q.match(/^(.*?) (\d+)( \(.*\))?$/); return m && +m[2] ? xr(m[1].charAt(0).toUpperCase() + m[1].slice(1), "+" + m[2] + " XP") : ""; }));
      h += list("How you gain more", [
        P ? "" : xr("Every day", "+" + X.day + " XP"),
        xr("Each island you claim", "+" + X.island + " XP a day"),
        perk("lab") ? xr("Research station island", "+" + X.lab + " XP a day") : "",
        xr("Each enemy unit or building destroyed", "+" + X.kill + " XP"),
        xr(F.research + " main effort", "+" + X.effort + " XP")]);
    }
    return '<section class="card ucard sel bdet stcard"><div class="uhead bigpic"><span class="uthumb">' + img(art, "", "") + "</span>" +
      '<div class="uht"><b>' + esc(name) + '</b><span class="stn">' + n + "</span></div></div>" + '<p class="mefx">' + esc(fx) + "</p>" + h + "</section>";
  }
  ["score", "supply"].forEach(function (id) {
    var e = document.getElementById(id); if (!e) return;
    var pick = function (t) { var b = t.closest("[data-stat]"); if (!b) return false; var was = ui.stat === b.dataset.stat; closePicker(); ui.pick = null; only("stat"); ui.stat = was ? null : b.dataset.stat; redraw(); return true; };
    e.addEventListener("click", function (ev) { pick(ev.target); });
    e.addEventListener("keydown", function (ev) { if ((ev.key === "Enter" || ev.key === " ") && pick(ev.target)) ev.preventDefault(); });
  });
  function baseCard(id) {
    var g = st(), b = g.bases[id], sd = cfg.side(), v = view(); if (!b) return "";
    var own = !sd || b.side === sd, bv = v ? v.bases.filter(function (q) { return q.id === id; })[0] || b : b;
    var units = (own ? g.units.filter(function (u) { return u.alive && u.side === b.side; }) : (v ? v.enemies : []))
      .filter(function (u) { return u.x === b.x && u.y === b.y; });
    var main = b.kind === "main", art = "base-" + (main ? "main" : "op") + "-" + b.side + ".webp";
    var h = '<section class="card ucard sel bdet basec ' + b.side + '"><div class="uhead"><span class="uthumb">' + img(art, "", (main ? "Main Base" : "Outpost")) + "</span>" +
      '<div class="uht"><b>' + esc(b.name) + "</b><small" + (bv.out || bv.runway === "cratered" ? ' class="todo"' : "") + ">" +
      (bv.out ? "Destroyed" : bv.runway === "cratered" ? "Runway cratered: no launches or landings" : bv.runway === "unknown" ? "Runway: not seen" : "Runway open") + "</small></div></div>";
    var bmax = baseMax(b), K = E.SCORE;
    if (!bv.out) h += '<div class="bhealth"><span>Hit points</span><i class="bhp big"><i style="width:' + Math.round(100 * (bv.hp == null ? bmax : bv.hp) / bmax) + '%"></i></i><b>' + (bv.hp == null ? "?" : bv.hp) + " of " + bmax + "</b></div>";
    h += '<p class="lead">' + (main ? (own ? "If it is destroyed, you lose the match." : "Destroy it and you win the match.") : (own ? "The enemy scores " : "Destroying it scores ") + vpAmt(K.outpost, E.OTHER[b.side]) + (own ? " for destroying it" : "") + ".") + "</p>";
    if (own && bv.stock) h += '<p class="bdtx">Spare cruise missile salvos here: ' + bv.stock + ".</p>";
    if (main && own && !bv.out && sd) h += makeHtml(sd, "main", id);
    var bi = E.islandAt(b.x, b.y); if (bi && !bv.out) h += islState(bi, true) + fightHtml(bi);
    h += '<p class="blk2">Units here' + (units.length ? " <small>" + units.length + "</small>" : "") + "</p>";
    h += units.length ? unitTiles(units) : '<p class="note">' + (own ? "None right now." : "None seen.") + "</p>";
    return h + '<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close</button></div></section>';
  }
  /* the units at a base or a building, one small picture each: click one to select it */
  function unitTiles(list) {
    var sd = cfg.side();
    return '<div class="bunits tiles">' + list.map(function (u) {
      var own = !sd || u.side === sd, tk = trkIn(u), o = O() && O().units[u.id], todo = own && sd && mine(u) && !nothingToDo(u) && !(o && Object.keys(o).length);
      return cpOpen(u, own ? lookOf(u) : u.type, tk) + '<span class="cp-t"><b>' + esc(own ? u.label || U[u.type].short : U[u.type].short) + "</b>" + (tk ? tk.tag : '<small class="cp-s' + (todo ? " todo" : "") + '">' + (E.damaged(u) ? "Damaged" : !own || !sd ? esc(JOB[u.type] || "") : mine(u) && busySay(u) ? esc(busySay(u)) : todo ? "No orders yet" : esc(JOB[u.type] || "")) + "</small>") + "</span></button>"; }).join("") + "</div>";
  }
  /* A building in a list: tap it to open it */
  function bldRow(q) {
    var n = (B[q.kind] || {}).name || q.kind;
    return '<button type="button" class="cp-row ' + q.side + '" data-act="bview" data-id="' + esc(q.id) + '"><span class="uthumb">' + img(itemArt("bld:" + q.kind, q.side), "", "") + '</span><span class="cp-t"><b>' + esc(n) + '</b><small class="cp-s">' + esc(bldState(q)) + "</small></span></button>";
  }
  function siteDone(q) { var c = E.crewOf(st(), q).length; return c ? st().turn + Math.ceil(q.left / c) - 1 : 0; }
  function bldState(q) {
    var sd = cfg.side(), own = !sd || q.side === sd, n = own && q.left ? siteDone(q) : 0;
    return q.left ? own ? n ? "Ready at the end of day " + n : "Work stopped: needs an engineer team" : "Going up" : q.stale ? "Last seen, may have changed" : q.hp < E.BLD_HP ? "Damaged" : "Standing";
  }
  /* What a building (or the Main Base) makes, each with its cost and one press to ask for it (Captain Russell, 27 Dec
     2026: click a building to see what it creates). at: the building's id, or the Main Base's; its units appear there. */
  function makeHtml(sd, k, at) {
    var g = st(), cat = E.catalog(g, sd), o = O(), list = E.makes(sd, k); if (!list.length || !o) return "";
    var left = (g.supply[sd] || 0) - E.validate(g, sd, o).spend, room = Math.max(0, E.makeLeft(g, sd, list[0], at, o)), mineK = false, whoK = [];
    var rows = list.map(function (t) {
      var it = "unit:" + t, c = cat.filter(function (q) { return q.item === it; })[0]; if (!c) return "";
      var can = canBuyItem(it), tl = E.talentOf(it), lk = tl && !E.has(g, sd, tl), ms = E.missingOf(g, sd, it); if (can) mineK = true; else if (whoK.indexOf(E.itemSeat(it)) < 0) whoK.push(E.itemSeat(it));
      var on = E.allBuys(o).filter(function (q) { return q.b.item === it && q.b.at === at && (o.approve || {})[q.b.id] !== false; });
      var open = on.filter(function (q) { return (o.approve || {})[q.b.id] !== true; }), have = g.units.filter(function (u) { return u.alive && u.side === sd && u.type === t; }).length;
      var why = lk ? "Needs the " + UPG[tl].name + " talent" : ms ? "Needs " + E.an(B[ms].name) : look() ? "" : !room ? "" : c.cost > left ? "Not enough supply left today" : "";
      return '<div class="mkr' + (on.length ? " on" : "") + '">' + thumb(t, sd) + '<span class="mkt"><b>' + esc(t === "garrison" ? "Infantry" : U[t].name) + "</b><small>" + amt(c.cost) + (have ? "<span>Have " + have + "</span>" : "") + "</small>" +
        (on.length ? "<em>" + (open.length ? "Pending" : "Approved") + (on.length > 1 ? " \u00d7" + on.length : "") + (can && open.length && !locked() ? ' <button type="button" class="lnk" data-act="unbuy" data-id="' + esc(open[open.length - 1].b.id) + '">Take one off</button>' : "") + "</em>" : why ? '<em class="gwhy">' + esc(why) + "</em>" : "") + "</span>" +
        (can ? '<button type="button" class="btn sm go" data-act="makebuy" data-val="' + t + '" data-id="' + esc(at) + '"' + (why || !room || locked() ? " disabled" : "") + ">Make</button>" : "") + "</div>";
    }).join("");
    return '<p class="blk2">Makes <small>' + (room ? "up to " + room + (room < E.MAKE ? " more" : "") + " today" : "full for today") + "</small></p><div class=\"mkl\">" + rows + "</div>" + (whoK.length ? '<p class="note">The ' + esc(whoK.map(byName).join(" and the ")) + (whoK.length > 1 ? " ask for " : " asks for ") + (mineK ? "the rest" : "these") + ".</p>" : "");
  }
  /* The place a unit is made, told apart by where it stands when there is more than one of a kind */
  function makerName(id) { var q = E.makerOf(st(), id); return !q ? "" : q.place ? B[q.kind].name + ", " + sec([q.x, q.y]) : q.name; }
  /* The selected building, in the selection box at the left */
  function bldCard(id, hov) {
    var q = bldById(id); if (!q) return "";
    var g = st(), sd = cfg.side(), k = q.kind, own = !sd || q.side === sd, n = B[k] || {}, un = own && !q.left ? unlocksOf(q.side, k) : [], here = unitsAt(q.x, q.y);
    var h = '<section class="card ucard sel bdet ' + q.side + '"><div class="uhead"><span class="uthumb">' + img(itemArt("bld:" + k, q.side), "", n.name) + '</span><div class="uht"><b>' + esc(n.name) + (n.one ? " " + kindTag("Unique") : "") + "</b><small>" + esc(own ? E.placeName(g, q.place) : NAME[q.side]) + "</small><small" + (q.left || q.hp < E.BLD_HP ? ' class="todo"' : "") + ">" + esc(bldState(q)) + "</small></div></div>";
    if (!q.left) h += '<div class="bhealth"><span>Hit points</span><i class="bhp big"><i style="width:' + Math.round(100 * q.hp / E.BLD_HP) + '%"></i></i><b>' + q.hp + " of " + E.BLD_HP + "</b></div>";
    h += lead(own ? bldText(q.side, k) : n.text);
    if (own && E.pointDefense(g, q)) h += '<p class="note">Point defense: fires at an enemy aircraft within ' + E.POINT_DEF.range + " tiles each day, " + E.pctFor(E.POINT_DEF.power) + "% to hit.</p>";
    if (!own) h += '<p class="note">Destroying it scores ' + vpAmt(E.SCORE.building, sd) + ".</p>";
    if (sd && own && !q.left) h += makeHtml(sd, k, q.id);
    if (un.length) h += '<p class="blk2">Opens up</p><p class="tdtx">' + esc(un.join(", ")) + "</p>";
    if (here.length) h += '<p class="blk2">Units here</p>' + unitTiles(here);
    return h + '<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close</button></div></section>';
  }
  /* An island's own photo heads its card, with who claims it and what it gives before the ground (Captain Russell, 27 Dec
     2026: the island photos belong in the match too, not only in planning). inCell: under a list of the units there, whose
     card already has the photo. */
  function groundCard(c, inCell) {
    var t = E.tileAt(c[0], c[1]), info = E.TILES[t], isl = E.islandAt(c[0], c[1]), b = E.baseAt(st(), c[0], c[1]);
    var gr = "<h3><i class=\"lg t-" + t + '"></i> ' + esc(groundName(c[0], c[1])) + (isl ? "" : ' <small>' + sec(c) + "</small>") + "</h3><p>" + esc(info.text) + "</p>";
    var on = isl ? islState(isl) + fightHtml(isl) + prizeHtml(isl, "it", st()) + islBlds(c) : b ? '<p class="note">' + esc(b.name) + "</p>" : "";
    if (inCell) return '<div class="cellgr">' + on + (/^(hills|city|jungle)$/.test(t) ? gr : "") + "</div>";
    if (!isl) return '<section class="card ground">' + gr + on + "</section>";
    return '<section class="card ucard sel bdet ground"><div class="uhead"><span class="uthumb">' + islandPic(isl) + '</span><div class="uht"><b>' + esc(isl.name) + "</b></div></div>" + on + (t === "beach" ? "" : gr) + "</section>";
  }
  /* Who claims the island and who protects it (Captain Russell, 26 Dec 2026: an Outpost claims it, an infantry unit protects it) */
  /* the match as this screen's side sees it: its own units, the enemy in sight and the bases it knows about */
  function eyes() {
    var g = st(), v = view(), b = {}; if (!v) return g;
    v.bases.forEach(function (q) { b[q.id] = q; });
    return Object.assign({}, g, {units: g.units.filter(function (u) { return u.side === cfg.side(); }).concat(v.enemies), bases: b});
  }
  /* onBase: under the Outpost's own card, which already shows its name and hit points */
  function islState(isl, onBase) {
    var g = eyes(), sd = cfg.side(), b = E.islandBase(g, isl), mh = (ui.mem || {}).hold,
      hd = busyFx() && mh && mh[isl.id] != null ? mh[isl.id] || null : (st().islands[isl.id] || {}).holder;   /* a playback changes it on its own line */
    var on = function (s) { return g.units.filter(function (q) { return q.alive !== false && q.side === s && !q.aboard && q.x != null && E.islandAt(q.x, q.y) === isl; }); };
    var row = function (s, big, small) { return '<p class="ist ' + (s || "none") + '">' + (onBase ? islandPic(isl) : s ? img("base-op-" + s + ".webp", "", "") : "") + "<span><b>" + big + "</b><small>" + small + "</small></span></p>"; };
    var ct = (st().islands[isl.id] || {}).contested, cw = ct && !(busyFx() && mh && mh[isl.id] != null) && (!sd || sd === ct) ? '<p class="ist cont"><span><b>Contested</b><small>It gave nothing yesterday. Put a fighter or infantry there.</small></span></p>' : "";
    var bare = '<em class="warn">No infantry protecting it</em>';
    if (b) {
      var gr = on(b.side).filter(function (q) { return q.type === "garrison"; })[0], own = !sd || b.side === sd;
      return row(b.side, onBase ? "Claims " + esc(isl.name) : esc(b.name) + " claims this island",
        (onBase || b.hp == null ? "" : b.hp + " of " + E.BASE_HP.forward + " hit points. ") + (gr ? "Protected by " + (own ? esc(gr.label) : "an infantry unit") : own ? bare : "No infantry seen")) + cw;
    }
    if (hd && sd && hd !== sd) return row(hd, esc(NAME[hd]) + " claims this island", "Its Outpost is out of sight");
    var w = g.units.filter(function (q) { return E.atOutpost(q) && E.islandAt(q.x, q.y) === isl; });
    return w.length ? w.map(function (q) { return row(q.side, esc(NAME[q.side]) + " Outpost in work", "Opens at the end of day " + Math.max(g.turn, q.work.turn + 1) + (on(q.side).some(function (t) { return t.type === "garrison"; }) ? "" : ". " + bare)); }).join("")
      : row(null, "Unclaimed", "An Outpost claims it");
  }
  /* Ground fight (Captain Russell, 21 and 26 Dec 2026): every infantry unit ashore attacks once a day, and strike aircraft next
     to the island add close air support. The card shows who attacks what and the odds. */
  /* a SAM the Offensive Cyber Team took down, on its card */
  function offNote(g) { return '<div class="dmgnote offnote">' + OFFLINE + "<b>Offline</b><span>No radar or missiles through day " + (g.cyber.turn + E.CYBER_DAYS - 1) + ".</span></div>"; }
  function fightHtml(isl, one) {   /* one: this infantry unit alone, on the mainland (28 Dec 2026) */
    var g = eyes(), sd = cfg.side();
    var row = function (s) {
      var a = one ? (one.side === s ? one : null) : g.units.filter(function (q) { return q.alive !== false && q.side === s && q.type === "garrison" && !q.aboard && q.x != null && E.islandAt(q.x, q.y) === isl; })[0], f = a && (one ? E.attackerFoe(g, a) : E.groundFoe(g, s, isl)); if (!f) return "";
      var tq = f.unit || f.base || f.b, by = isl ? isl.cells : [[tq.x, tq.y]];
      var own = !sd || s === sd, cas = 0;
      if (own) g.units.forEach(function (q) { if (!q.alive || q.side !== s || !E.isAir(q) || q.x == null || E.damaged(q)) return;
        var d = U[q.type], o = (O() && s === sd ? O().units[q.id] : null) || {}, lo = o.loadout || q.loadout, e = s === sd ? endOf(q) : [q.x, q.y];
        if ((d.strike || 0) < 2 || (d.multirole && lo !== "strike") || (q.parked && !o.to)) return;
        if (by.some(function (c) { return E.dist(c[0], c[1], e[0], e[1]) <= 1; })) cas++; });
      var t = f.unit ? (sd && f.unit.side !== sd ? "the enemy " + (f.unit.type === "garrison" ? "infantry" : U[f.unit.type].name) : f.unit.label) : f.base ? f.base.name : "the " + ADJ[f.b.side] + " " + B[f.b.kind].name;
      return '<p class="gfr ' + s + '"><b>' + esc(own && sd ? a.label : NAME[s] + " infantry") + "</b> attacks " + esc(t) + ": " + E.odds(g, a, f.unit || {type: "garrison"}, "ground", {cas: cas}).pct + "%" + (cas ? ", with " + Math.min(2, cas) + " in close air support" : "") + "</p>";
    };
    var rows = (sd ? [sd, E.OTHER[sd]] : ["usa", "china"]).map(row).join("");
    return rows ? '<div class="gfight"><b>Ground fight</b>' + rows + "</div>" : "";
  }
  /* Buildings on an island (no names on the map since 21 Dec 2026): listed on its ground card. */
  function islBlds(c) {
    var isl = E.islandAt(c[0], c[1]);
    var list = blds().filter(function (q) { return E.islandAt(q.x, q.y) === isl; });
    return list.length ? '<p class="blk2">Buildings on this island</p><div class="bunits">' + list.map(bldRow).join("") + "</div>" : "";
  }
  /* the owning seat's icon on the corner of a unit's picture */
  function seatPic(th, seat) {
    var a = seat && seatArt(seat);
    return a ? th.replace(/<\/span>$/, '<span class="useat">' + img(a, "", SEAT_NAME[seat] || seat) + "</span></span>") : th;
  }
  function thumb(type, side, hurt) {
    var n = unitArt(type, side), ck = hurt ? CRACK : "";
    return n ? '<span class="uthumb' + ((ART.emblem || {})[type] ? " emblem" : "") + '">' + img(n, "", U[type] ? U[type].name : "") + ck + "</span>" : '<span class="uthumb none">' + icon(type, side) + ck + "</span>";
  }
  /* The selection box: picture, name, health and the numbers that matter. */
  function unitSel(u, sd, orders) {
    var d = U[u.type], g = st(), e = endOf(u), h = '<section class="card ucard sel">';
    /* (Captain Russell, 21 Dec 2026) no repeated type, owner or place lines: the owning seat's icon sits on the picture,
       the map shows where it is, and the orders come before the numbers */
    h += '<div class="uhead">' + seatPic(thumb(lookOf(u), sd), E.seatOf(u)) + '<div class="uht"><b>' + esc(u.label) +
      (offBoard(d) ? "" : '<span class="hpbar" role="img" aria-label="' + u.hp + " of " + d.hp + ' hits left">' + Array.apply(null, Array(d.hp)).map(function (_, i) { return "<i" + (i < u.hp ? ' class="on"' : "") + "></i>"; }).join("") + "</span>") + jobTag(u.type) + "</b>" +
      (u.salvos != null ? "<small>" + u.salvos + " salvo" + (u.salvos === 1 ? "" : "s") + " aboard</small>" : "") + "</div></div>" + whatItDoes(d.kind === "decoy" ? "decoy" : u.type);
    if (orders) h += '<div class="uord">' + orders + "</div>";
    var bon = unitBonuses(u, sd);
    h += bonusBox(bon);
    var notes = [];
    /* the ground it is on, only where it changes something */
    var gt = u.x != null && d.kind !== "air" && !offBoard(d) ? E.tileAt(u.x, u.y) : "";
    if (gt === "hills") notes.push("High ground: sees 1 farther" + (d.sam ? " and shoots 1 farther" : "") + ".");
    if (gt === "jungle") notes.push("Jungle: hidden except from the next tile.");
    if (d.kind === "decoy" && u.looks) notes.push(u.exposed ? "The enemy knows it's a decoy." : "The enemy sees " + (/^[FH]/.test(U[u.looks].short) ? "an " : "a ") + U[u.looks].short + ".");
    if (u.type === "garrison" && !u.aboard && waitsLift(u)) notes.push("Waiting for an airlifter. It can also walk 1 tile a day.");
    if (u.rest === g.turn) notes.push("Sitting out today after a surge sortie.");
    if (notes.length) h += '<p class="note">' + notes.map(esc).join(" ") + "</p>";
    /* a damaged squadron flies home on its own (Captain Russell, 21 Dec 2026, gameplay review) */
    if (E.damaged(u)) h += '<div class="dmgnote">' + img("dmg.svg", "dmgi", "") + '<b>Damaged</b><span>' + (u.parked ? "Repaired after a full day parked." : "Flying home for repair. A Maintenance hangar fixes it the day it lands.") + " One more hit destroys it.</span></div>";
    var wt = warnOn(u.id);
    if (wt) h += '<div class="dmgnote trknote" style="--st:' + SIDE_TONE[E.OTHER[sd]] + '"><b>Tracked by ' + NAME[E.OTHER[sd]] + "</b><span>" + (wt.old ? "Move it off this tile to break the track." : "In sight through tomorrow. Their attacks hit it 15% better today.") + "</span></div>";
    if (u.type === "garrison" && !u.aboard && u.x != null && E.islandAt(u.x, u.y)) h += fightHtml(E.islandAt(u.x, u.y));
    else if (u.type === "garrison" && !u.aboard && u.x != null) h += fightHtml(null, u);
    if (samOff(u, sd) && !(d.sam && u.type !== "decoy")) h += offNote(g);
    return h + numbers(talented(g, u), true) + "</section>";
  }
  /* The command card: everything the selected unit can be told to do today. */
  /* the tanker that plans to refuel this aircraft today, if any */
  function plannedTanker(id) {
    var us = O() && O().units || {};
    for (var k in us) if (us[k] && us[k].tank && us[k].tank.indexOf(id) >= 0) return unit(k);
    return null;
  }
  /* A big green check over the picture of a building the side already has, with how many when it is more than one (Captain
     Russell, 27 Dec 2026) */
  /* An hourglass while one is asked for, approved or going up (Captain Russell, 27 Dec 2026) */
  var GLASS = '<svg class="hg" viewBox="0 0 24 24" aria-hidden="true"><path class="hgs" d="M8 6.8h8L12 11.4zM7.6 18.6c.6-2.4 2.6-3.6 4.4-3.6s3.8 1.2 4.4 3.6z"/><path d="M5.5 3h13M5.5 21h13M7 3v3.2c0 2.6 5 4.2 5 5.8s-5 3.2-5 5.8V21M17 3v3.2c0 2.6-5 4.2-5 5.8s5 3.2 5 5.8V21"/></svg>';
  function comingOf(sd, k) {
    var g = st();
    if (k === "outpost") return g.units.filter(function (u) { return u.alive && u.side === sd && (E.atOutpost(u) || ((O().units || {})[u.id] || {}).op); }).length;
    return ownBlds(sd).filter(function (b) { return b.left && b.kind === k; }).length + E.queuedSites(g, sd, O()).filter(function (q) { return q.k === k; }).length;
  }
  function buildMark(n, w) { return !w ? haveMark(n) : '<span class="hvw">' + haveMark(n) + '<i class="hvm" role="img" aria-label="' + (w > 1 ? w + " on the way" : "On the way") + '">' + GLASS + (w > 1 ? "<b>×" + w + "</b>" : "") + "</i></span>"; }
  function haveMark(n) { return n ? '<i class="hvm" role="img" aria-label="' + (n > 1 ? "You have " + n : "Built") + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11"/></svg>' + (n > 1 ? "<b>×" + n + "</b>" : "") + "</i>" : ""; }
  /* What this team can build (Captain Russell, 27 Dec 2026): one Build button on its card opens every building in a pop-up
     over the map (buildTiles). A pick there lights up the tiles it can start on today. */
  function buildCost(sd, k) { return k === "outpost" ? E.outpostCost(st(), sd) : B[k].cost; }
  function bldText(sd, k) { return E.perBase(st(), sd, k) === 2 ? B[k].text.replace("One at", "Two at").replace("and one at", "and two at") : B[k].text; }   /* War reserves */
  function oneABase(sd, k) { return !!B[k].one && builtOf(sd, k).length > 0 && !E.siteCells(st(), sd, k).length; }   /* unique, and every base is at its limit */
  /* How many Outposts the side has of what it may have, standing and going up (Captain Russell, 1 Jan 2027: the cap wasn't
     clear): E.OUTPOST_MAX at a time, wherever it likes */
  function opCount(sd) {
    var g = st(), sites = Object.keys(g.bases || {}).map(function (k) { return g.bases[k]; }).filter(function (b) { return b.side === sd && b.kind !== "main"; }).map(function (b) { return [b.x, b.y]; }), up = sites.length;
    sites = sites.concat(g.units.filter(function (t) { return t.alive && t.side === sd && E.atOutpost(t); }).map(function (t) { return [t.x, t.y]; }), E.queuedOutposts(g, sd, O() || {}));
    return {up: up, n: sites.length, max: E.OUTPOST_MAX};
  }
  function opTag(sd) { var c = opCount(sd); return '<i class="uniq">' + c.n + " of " + c.max + "</i>"; }
  function buildHtml(u, sd, o) {
    var g = st(), cur = ui.pick === "site" ? ui.siteK : "", now = o.op ? "outpost" : o.site || "", e = o.to || [u.x, u.y], h = "";
    if (now) {
      var join = o.site && E.joinsSite(g, sd, O(), u.id, o.site, e[0], e[1]), key = E.buildKey(g, u.id, o);
      h += '<p class="mvline"><b>' + (join ? "Helping build the " : now === "outpost" ? "Building an " : "Building the ") + esc(B[now].name) + "</b> at " + sec(e) + (join ? "" : okOf(key) === true ? ", approved" : ", waiting on the A4/A7") + ' <button type="button" class="btn xs" data-act="siteclear">Cancel</button></p>';
    }
    if (cur) {
      var any = Object.keys(siteSpots(u, cur)).length;
      h += '<div class="bpick">' + img(cur === "outpost" ? "base-op-" + sd + ".webp" : itemArt("bld:" + cur, sd), "", "") + "<span><b>" + esc(B[cur].name) + "</b><small" + (any ? "" : ' class="todo"') + ">" +
        (any ? CLK() + " a lit tile to build it there." : oneABase(sd, cur) ? (E.perBase(g, sd, cur) === 2 ? "Your Main Base and every Outpost on your home land already have two." : "Your Main Base and every Outpost on your home land already have one.") : cur === "outpost" ? "No open spot in reach today." : "No open tile in reach today. Move closer to a base.") + '</small></span><button type="button" class="btn xs" data-act="site" data-val="' + cur + '">Cancel</button></div>';
    }
    return h + '<button type="button" class="btn go bbuild" data-act="buildopen"' + (locked() ? " disabled" : "") + ">" + HAMMER + (now || cur ? "Build something else" : "Build") + "</button>";
  }
  var HAMMER = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 9.5L5 18l1.8 1.8L15.3 11.3M11 5.5l3-2 6.5 6.5-2.6 2.6L14 8.7l-1.2.6z"/></svg>';
  /* the pop-up's tiles: picture, name and cost, or what it still needs */
  /* his order, four to a row (Captain Russell, 27 Dec 2026); a building not named here goes at the end */
  var BUILD_ORDER = ["depot", "sqops", "amh", "isr", "maint", "wsa", "fuelfarm", "datalink", "outpost", "adsite", "radar"];
  BUILD_ORDER = BUILD_ORDER.concat(Object.keys(B).filter(function (k) { return BUILD_ORDER.indexOf(k) < 0; }));
  function buildTiles(u, sd) {
    var g = st(), ks = BUILD_ORDER, o = (O().units || {})[u.id] || {}, now = o.op ? "outpost" : o.site || "", left = (g.supply[sd] || 0) - E.validate(g, sd, O()).spend;
    return '<div class="pcards pic bldp">' + ks.map(function (k) {
      var need = B[k].needs && !E.unlocked(g, sd, "bld:" + k) ? B[k].needs : "", op = k === "outpost" ? opCount(sd) : null, n = op ? Math.min(1, op.up) : builtOf(sd, k).length, full = (op ? op.n >= op.max : oneABase(sd, k)) && now !== k, off = !!(need || full || locked()), c = buildCost(sd, k);
      return '<button type="button" class="pcard' + (off || (c > left && now !== k) ? " dimc" : "") + '" data-act="site" data-val="' + k + '" aria-pressed="' + (now === k) + '"' + (off ? ' aria-disabled="true"' : "") + ">" + img(k === "outpost" ? "base-op-" + sd + ".webp" : itemArt("bld:" + k, sd), "", "") + buildMark(n, comingOf(sd, k)) + (op ? opTag(sd) : B[k].one ? UNIQ : "") +
        "<b>" + esc(B[k].name) + "</b><small>" + (need ? LOCK_SVG + " " + esc(B[need].name) : (full ? (op ? "All " + op.max + " in use" : "No room for more") : amt(c))) + "</small></button>";
    }).join("") + "</div>";
  }
  function fixName(u) { var b = st().bases[u.work.fix], q = b ? null : bldById(u.work.fix); return b ? b.name : q ? "the " + B[q.kind].name : "the base"; }
  function workSay(u) { var q = u.work.site ? bldById(u.work.site) : null; return u.work.fix ? "Repairing " + fixName(u) : u.work.site ? "Building the " + (q ? B[q.kind].name : "building") : "Building an Outpost"; }
  function unitOrders(u, sd) {
    var d = U[u.type], o = O().units[u.id] || {}, e = endOf(u), g = st(), can = mine(u), h = "", acts = [];
    if (!can) {
      if (d.seat && d.kind !== "space") h += '<p class="note">' + esc(SEAT_NAME[E.seatOf(u)]) + " orders this unit." + (o.to ? " Planned: to " + sec(o.to) + "." : "") + "</p>";
      else h += '<p class="note">No orders for this unit.</p>';
      return h;
    }
    if (u.aboard) { var cr = unit(u.aboard); return '<p class="mvline">Packed aboard <b>' + esc(cr ? cr.label : "an airlifter") + "</b> until the DIRMOBFOR lands it.</p>"; }
    if (u.work && u.work.fix) return '<p class="mvline"><b>Repairing ' + esc(fixName(u)) + ".</b> Done at the end of day " + Math.max(g.turn, u.work.turn + 1) + ".</p>";
    if (u.work && u.work.site) { var wb = bldById(u.work.site); return '<p class="mvline"><b>Building the ' + esc(wb ? B[wb.kind].name : "building") + ".</b>" + (wb && wb.left ? " Ready at the end of day " + siteDone(wb) + "." : "") + "</p>"; }
    if (u.work) return '<p class="mvline"><b>Building an Outpost here.</b> It opens at the end of day ' + Math.max(g.turn, u.work.turn + 1) + ".</p>";
    if (E.damaged(u)) return '<p class="mvline">' + (u.parked ? "Parked for repair. No orders today." : E.fieldAt(g, sd, e[0], e[1]) ? "Flying home to <b>" + sec(e) + "</b> for repair. No other orders today." : "Heading home for repair. It can't reach a field today, so it ends the day at <b>" + sec(e) + "</b>.") + "</p>";
    if (u.x != null && d.move && !(E.plainDecoy(u) && !o.looks)) {
      var al = E.moveAllowance(g, u, O());
      if (ui.pick !== "site") h += '<p class="mvline">' + (o.to ? "Moving to <b>" + sec(o.to) + "</b>" + (o.drop || o.lift ? ", landing " + [o.drop ? "infantry" : ""].concat(liftNames(o).map(esc)).filter(Boolean).join(" and ") : "") + ' <button type="button" class="btn xs" data-act="hold" title="H">Hold</button>'
        : al && look() ? "Moves up to <b>" + al + "</b> " + (al === 1 ? "tile" : "tiles") + " a day."
        : al ? '<span class="hint-mouse"><b>Right click</b> to move up to ' + al + (al === 1 ? " tile" : " tiles") + '</span><span class="hint-touch"><b>Tap</b> to move up to ' + al + (al === 1 ? " tile" : " tiles") + "</span>" : u.rest === g.turn ? "Sitting out today" : "Can't move today (cratered runway or grounded)") + "</p>";
      if (d.kind === "air" && E.inStorm(g, e[0], e[1])) h += '<p class="warn">Typhoon: it is lost if it ends the day here.</p>';
      var fc = E.fuelCheck(g, u, e);
      var tkr = !d.refuel && plannedTanker(u.id);
      if (fc && !fc.ok) h += '<p class="warn">Past its fuel range: ' + (tkr ? "end within " + E.tankerReach(g, sd) + " tiles of " + esc(tkr.label) + "." : "lost without a tanker within " + E.tankerReach(g, sd) + " tiles.") + "</p>";
      else if (tkr) h += '<p class="note">' + esc(tkr.label) + " plans to refuel it today.</p>";
    }
    var lo = o.loadout || u.loadout || (d.multirole ? "aa" : null);
    /* one choice each, explained in one short line (Captain Russell, 21 Dec 2026, gameplay review): the multirole
       loadout (air-to-air, strike or SEAD) and the fighter task (Sweep or Hunt, shown on the air-to-air loadout) */
    if (d.multirole) acts.push('<div class="fpick">' + picRow("Loadout", "loadout", [["aa", "Air-to-air"], ["strike", "Strike"], ["sead", "SEAD"]], lo, sd) +
      '<small class="fnote">' + esc(LOADOUT_FX[lo] || "") + "</small></div>");
    if (E.taskable(u) && (!d.multirole || lo === "aa" || u.swing)) { var tk = o.task || E.taskOf(u);
      acts.push('<div class="fpick">' + picRow("Task", "task", Object.keys(E.TASKS).map(function (k) { return [k, E.TASKS[k].name]; }), tk, sd) +
        '<small class="fnote">' + esc(TASK_FX[tk] || "") + "</small></div>"); }
    /* the radar plane carries Track and Target, as the satellite carries the photo (Captain Russell, 25 Dec 2026) */
    if (isRadar(u) && (cfg.team || []).indexOf("mark") >= 0) { var tq = actionItems(sd).filter(function (q) { return q.k === "mark"; })[0];
      if (tq) acts.push('<div class="trkp"><div class="uhead sm"><span class="uthumb">' + tq.art + '</span><div class="uht"><b>Track and Target</b><small' + (tq.todo ? ' class="todo"' : "") + ">" + tq.status + "</small></div></div>" + (tq.body ? '<div class="aopts">' + tq.body + "</div>" : "") + "</div>"); }
    /* a plain decoy: pick what it looks like and lock it in for the rest of the match (Captain Russell, 25 Dec 2026) */
    if (E.plainDecoy(u)) { var lk = o.looks;
      acts.push('<div class="fpick"><div class="fld"><span>Looks like</span><div class="pcards pic n4 dlooks" role="group" aria-label="What the enemy sees">' + E.DECOY_LOOKS[sd].map(function (t) {
        return '<button type="button" class="pcard" data-act="dlook" data-val="' + t + '" aria-pressed="' + (lk === t) + '">' + img(unitArt(t, sd), "", "") + "<b>" + esc(U[t].short) + "</b></button>"; }).join("") + "</div></div></div>" +
        '<button type="button" class="btn go sm plock" data-act="dlock"' + (lk ? "" : " disabled") + ">" + (lk ? "Lock in " + esc(U[lk].short) : "Lock in") + '</button><small class="plnote">Lasts the whole match.</small>'); }
    /* the tanker's refuel plan (Captain Russell, 21 Dec 2026): pick the aircraft it means to refuel; they are served
       first if they end the day within reach of it. Anyone left over still gets fuel from the nearest tanker. */
    if (d.refuel && u.x != null) {
      var cap = E.tankCap(g, sd, u), tl = o.tank || [], air = st().units.filter(function (q) { return q.alive && q.side === sd && q.x != null && E.isAir(q) && !U[q.type].refuel; });
      air.sort(function (p, q) { var a = endOf(p), b = endOf(q); return E.dist(e[0], e[1], a[0], a[1]) - E.dist(e[0], e[1], b[0], b[1]) || (p.id < q.id ? -1 : 1); });
      acts.push('<div class="tankp"><p class="gsl">Refuel plan <small>' + tl.length + " of " + cap + "</small></p>" + (air.length ? '<div class="tankl">' + air.map(function (q) {
        var a = endOf(q), dd = E.dist(e[0], e[1], a[0], a[1]), on = tl.indexOf(q.id) >= 0, fc2 = E.fuelCheck(g, q, a), need = fc2 && !fc2.ok, other = !on && plannedTanker(q.id);
        return '<button type="button" class="tankr' + (on ? " on" : "") + (need ? " need" : "") + (!on && !need && dd > E.tankerReach(g, sd) ? " far" : "") + '" data-act="tank" data-val="' + q.id + '" aria-pressed="' + on + '"' + (!on && (tl.length >= cap || other) ? " disabled" : "") + ">" + thumb(q.type, sd) +
          "<span><b>" + esc(q.label) + "</b><small>" + (other ? esc(other.label) + "'s" : (dd <= E.tankerReach(g, sd) ? need ? "Needs fuel" : "In reach" : dd + " tiles away")) + "</small></span>" + (on ? "<i>✓</i>" : "") + "</button>"; }).join("") + "</div>" : '<p class="note">No aircraft to refuel.</p>') +
        '<small class="fnote">These get fuel first, within ' + E.tankerReach(g, sd) + " tiles.</small></div>");
    }
    /* SAM posture, missiles and reloads (A4/A7, Captain Russell, 21 Dec 2026) */
    if (d.sam && u.type !== "decoy") { var pm = E.samMode({mode: o.mode || u.mode}), mag = d.mag || 4, ammo = E.magOf(u), rl = O().reload || [], rOn = rl.indexOf(u.id) >= 0, rMax = E.reloadsFor(g, sd);
      h += '<div class="mags"><span class="gsl">Missiles</span>' + Array.apply(null, Array(mag)).map(function (_, i) { return '<i class="mag' + (i < ammo ? " full" : "") + '"></i>'; }).join("") +
        "<b>" + ammo + " of " + mag + "</b>" + (ammo ? "" : '<em class="warn">Empty: reload it</em>') + "</div>";
      /* locked in like the main effort: it takes effect at once and holds for the day (Captain Russell, 21 Dec 2026) */
      var plk = E.postureLocked(g, u); if (plk) pm = E.samMode(u);
      if (samOff(u, sd)) h += offNote(g);   /* nothing to pick while the enemy's cyber attack has it offline */
      else acts.push('<div class="pcards pic n2" role="group" aria-label="SAM posture">' + E.SAM_MODE_KEYS.map(function (k) { var m = E.SAM_MODES[k];
        return '<button type="button" class="pcard' + (plk && pm !== k ? " dimc" : "") + '" data-act="mode" data-val="' + k + '" aria-pressed="' + (pm === k) + '"' + (plk ? " disabled" : "") + ">" + img(choiceArt(POSTURE_ART[k], sd) || "", "", "") + "<b>" + esc(m.name) + "</b><small>" + esc(plk && pm === k ? "✓ Locked in today" : m.fx) + "</small></button>"; }).join("") + '</div><small class="fnote">' + esc(POSTURE_FX[pm] || "") + "</small>" +
        (plk ? "" : '<button type="button" class="btn go sm plock" data-act="modelock">Lock in ' + esc(E.SAM_MODES[pm].name) + "</button><small class=\"plnote\">Holds until tomorrow.</small>"));
      if (canTeam("reload") && ammo < mag) acts.push('<button type="button" class="btn sm' + (rOn ? " on" : "") + '" data-act="reload" aria-pressed="' + rOn + '"' + (!rOn && rl.length >= rMax ? " disabled" : "") + ">" + (rOn ? "✓ Reloading today" : "Reload today") + " <small>(" + rl.length + " of " + rMax + " used)</small></button>");
    }
    if (d.salvos && canTeam("reload") && u.parked && (u.salvos || 0) < E.salvoCap(g, u)) { var rl2 = O().reload || [], rOn2 = rl2.indexOf(u.id) >= 0, rMax2 = E.reloadsFor(g, sd);
      acts.push('<button type="button" class="btn sm' + (rOn2 ? " on" : "") + '" data-act="reload" aria-pressed="' + rOn2 + '"' + (!rOn2 && rl2.length >= rMax2 ? " disabled" : "") + ">" + (rOn2 ? "✓ Reloading 1 salvo" : "Reload 1 salvo") + " <small>(" + rl2.length + " of " + rMax2 + " used)</small></button>"); }
    if (d.strike && d.kind === "air" && (!d.multirole || lo === "strike"))
      acts.push(cmdBtn("pick-strike", "strike", o.strike ? "Strike " + sec([o.strike.x, o.strike.y]) : "Strike", "clear-strike", !!o.strike));
    if (u.salvos) acts.push(cmdBtn("pick-salvo", "salvo", o.salvo ? "Missiles " + sec([o.salvo.x, o.salvo.y]) : "Cruise missiles", "clear-salvo", !!o.salvo) +
      (o.salvo && u.salvos > 1 ? segRow("Salvos", "n", [[1, "1"], [2, "2"]], o.salvo.n || 1) : ""));
    if (o.strike || o.salvo || o.fire) acts.push(aimRow(o, can));
    if (d.missile) { var rd = !u.ready || u.ready <= g.turn;
      acts.push(rd ? cmdBtn("pick-fire", "fire", o.fire ? "DF-26 " + sec([o.fire.x, o.fire.y]) : "Fire DF-26", "clear-fire", !!o.fire) : '<span class="tag">Reloading, ready day ' + u.ready + "</span>"); }
    if (d.carry) {
      /* the airlifter's cargo slots (Captain Russell, 20 Dec 2026): landing one is a big card to pick, not a checkbox */
      var cap = E.cargoCap(g, u), gAb = E.garrisonUnitsAboard(g, u), left = gAb.length, bigs = E.bigsAboard(g, u), all = E.cargoUnits(g, u), downs = E.loadList(o.lift), raid = E.raidCell(sd, e[0], e[1]);
      var gArt = unitArt("garrison", sd), empty = E.cargoEmpty(g, u), hb = E.baseAt(g, u.x, u.y), onBase = hb && hb.side === sd;
      /* the cargo (Captain Russell, 21 Dec 2026): an empty airlifter picks the infantry (bought in Force
         Development), engineer teams and SAMs in its cell, then locks them in; off a base too (25 Dec 2026). A SAM
         takes two spaces, and shows as one double slot (26 Dec 2026) */
      var room = E.cargoRoom(g, u);
      h += '<div class="gslots"><span class="gsl">Cargo</span>' + all.map(function (gq) {
        var going = downs.indexOf(gq.id) >= 0 || (o.drop && (raid ? gAb.indexOf(gq) >= 0 : gq === gAb[0]));
        return '<span class="gslot full' + (E.spaceOf(gq) > 1 ? " two" : "") + (going ? " going" : "") + '">' + img(unitArt(gq.type, sd), "", "") + "<small>" + (going ? "Landing" : "Aboard") + "</small></span>";
      }).join("") + Array.apply(null, Array(room)).map(function () { return '<span class="gslot empty"><small>Empty</small></span>'; }).join("") + "</div>";
      if (room && !E.damaged(u)) {
        /* a part-loaded airlifter still offers what fits in its open spaces (Captain Russell, 25 Dec 2026) */
        var can = E.loadable(g, u).filter(function (q) { return E.spaceOf(q) <= room; });
        if (!can.length && !empty) { /* nothing else here to add */ }
        else if (!can.length && !onBase) acts.push('<p class="note">Fly to an infantry unit, SAM or engineer team to load it.</p>');
        else if (!can.length) acts.push('<p class="note">Nothing to load here.</p>');
        else {
          var pk = [].concat(o.load || []).filter(function (id) { return !(unit(id) || {}).aboard; }), pkWhy = pk.length ? E.loadWhy(g, sd, u, pk) || (pk.map(unit).some(heldBack) ? E.loadWhy(g, sd, u, pk, O()) : "") : "", pickOk = pk.length && !pkWhy, gN = pk.map(function (id) { return (unit(id) || {}).label; }).filter(Boolean);
          acts.push('<div class="pcards cargo" role="group" aria-label="Load cargo">' +
            can.map(function (q) { var isG = q.type === "garrison", held = heldBack(q), on = pk.indexOf(q.id) >= 0;
              return '<button type="button" class="pcard' + (!pk.length && !look() && !held ? " urgent" : "") + '" data-act="load" data-val="' + esc(q.id) + '" aria-pressed="' + on + '"' + (held && !on ? " disabled" : "") + ">" + img(unitArt(q.type, sd), "", "") + "<b>" + esc(q.label) + "</b><small>" +
                (held ? "Has orders today" : E.spaceOf(q) + (E.spaceOf(q) > 1 ? " spaces" : " space")) + "</small></button>"; }).join("") + "</div>" +
            (pickOk ? '<button type="button" class="btn go sm plock urgent" data-act="loadlock">Lock in ' + esc(gN.join(" and ") || "the cargo") + "</button>" : '<small class="plnote">' + (pkWhy ? esc(pkWhy) : "Pick the cargo, then lock it in.") + '</small>'));
        }
      }
      /* where the airlifter sits now, anything aboard can come off at once (Captain Russell, 25 Dec 2026) */
      var offNow = {}; all.forEach(function (q) { if (!E.setDownWhy(g, sd, q, u.x, u.y)) offNow[q.id] = true; });
      function offCard(q) { return '<button type="button" class="gcard" data-act="unload" data-val="' + esc(q.id) + '">' + img(unitArt(q.type, sd), "", "") + "<span><b>Unload " + esc(q.label) + "</b><small>Off right now</small></span></button>"; }
      /* a load can mix infantry and engineer teams (Strategic airlift), so each kind has its own landing card */
      if (!empty && left) {
        var onIsl = E.islandAt(e[0], e[1]) || raid;   /* or the enemy's coast (28 Dec 2026) */
        var why = !onIsl ? "End the move on an island or the enemy coast to land it." : "";
        if (why && !o.drop && offNow[gAb[0].id]) acts.push(offCard(gAb[0]));
        else acts.push('<button type="button" class="gcard' + (o.drop ? " on" : "") + '" data-act="drop" aria-pressed="' + !!o.drop + '"' + (why && !o.drop ? " disabled" : "") + ">" + img(gArt, "", "") +
          "<span><b>" + (o.drop ? "✓ Landing " : "Land ") + esc(raid ? gAb.map(function (q) { return q.label; }).join(" and ") : gAb[0].label) + "</b>" + (why && !o.drop ? '<em class="gwhy">' + esc(why) + "</em>" : "") + "</span></button>");
      }
      bigs.forEach(function (sAb) {
        var on = downs.indexOf(sAb.id) >= 0, lw = o.drop ? "" : E.setDownWhy(g, sd, sAb, e[0], e[1]);
        if (!on && offNow[sAb.id] && (lw || !o.to)) acts.push(offCard(sAb));
        else acts.push('<button type="button" class="gcard' + (on ? " on" : "") + '" data-act="lift" data-val="' + esc(sAb.id) + '" aria-pressed="' + on + '"' + (lw && !on ? " disabled" : "") + ">" + img(unitArt(sAb.type, sd), "", "") +
          "<span><b>" + (on ? "✓ Landing " : "Land ") + esc(sAb.label) + "</b>" + (lw && !on ? '<em class="gwhy">' + esc(lw) + "</em>" : "") + "</span></button>");
      });
    }
    /* an engineer team repairs what it stands on or drives to, or builds (Captain Russell, 27 Dec 2026: the builder unit) */
    if (d.eng) {
      var fb = E.hurtAt(g, sd, e[0], e[1]);
      if (E.baseHurt(fb)) {
        var fk = E.buildKey(g, u.id, {fix: true, to: o.to}), fw = E.fixWhy(g, sd, u, O(), e), fh = Math.min(E.FIX_HP, (fb.place ? E.BLD_HP : E.BASE_HP[fb.kind]) - fb.hp);
        acts.push('<button type="button" class="gcard' + (o.fix ? " on" : "") + '" data-act="fix" aria-pressed="' + !!o.fix + '"' + ((fw && !o.fix) || okOf(fk) != null ? " disabled" : "") + ">" + img("u-rrr" + (sd === "china" ? "-china" : ""), "", "") +
          "<span><b>" + (o.fix ? "✓ Repairing " : "Repair ") + esc(hurtName(fb)) + "</b><small><span>" + amt(E.fixCost(g, sd, u)) + " " + [fb.runway === "cratered" ? "Runway open" : "", fh > 0 ? "+" + fh + " hit point" + (fh > 1 ? "s" : "") : ""].filter(Boolean).join(", ") + ", end of day " + E.fixDone(g, fb) + "</span></small>" + (fw && !o.fix ? '<em class="gwhy">' + esc(fw) + "</em>" : okNote(fk) ? "<em>" + okNote(fk) + "</em>" : "") + "</span></button>");
      }
      h += buildHtml(u, sd, o);
    }
    if (acts.length) h += '<div class="uacts">' + acts.join("") + "</div>";
    var odds = "";
    if (o.fire) odds += targetOdds(u, sd, [o.fire.x, o.fire.y], "salvo", true);
    if (o.strike && d.strike && (!d.multirole || lo === "strike")) odds += targetOdds(u, sd, [o.strike.x, o.strike.y], "strike");
    if (o.salvo) odds += targetOdds(u, sd, [o.salvo.x, o.salvo.y], "salvo");
    if (d.multirole && lo === "sead") odds += seadOdds(u);
    if (d.aa && (!d.multirole || lo === "aa" || u.swing)) odds += airOdds(u, sd, e);
    if ((d.sam && E.magOf(u) > 0) || E.flakOf(g, u)) odds += samOdds(u, sd);
    if (odds) h += '<div class="oddsbox">' + odds + "</div>";
    if (Object.keys(o).length) h += '<p class="clr"><button type="button" class="lnk" data-act="clear">Clear this unit\'s orders</button> <kbd>Del</kbd></p>';
    return h;
  }
  /* what places a pick: the right button, or a tap where there is none */
  function CLK() { return root.matchMedia && root.matchMedia("(hover: none)").matches ? "Tap" : "Right click"; }
  function cmdBtn(act, pickName, label, clearAct, set) {
    return '<span class="cbtn"><button type="button" class="btn sm' + (ui.pick === pickName ? " on" : set ? " set" : "") + '" data-act="' + act + '">' + (ui.pick === pickName ? CLK() + " a target" : esc(label)) + "</button>" +
      (set ? '<button type="button" class="lnk" data-act="' + clearAct + '" aria-label="Cancel">Cancel</button>' : "") + "</span>";
  }
  /* The middle of the command bar: Orders, Main effort (JFACC), Build, Units, and the day's log. */
  /* The command bar (Captain Russell, 19 Dec 2026: like other RTS games, clean and easy to parse): one tab per
     question a staff member asks. Build = what can I buy with supply; Research = what can my directorate research;
     Units and Buildings = what do we have; Today = what is on today's list and what the staff has done.
     Inside a tab, category chips show one group at a time as one grid of same-size tiles, so nothing is cut off. */
  function cmdArea(sd, sel) {
    var buyable = buildCat(sd).length > 0, n = E.allBuys(O()).filter(function (q) { return (O().approve || {})[q.b.id] !== false; }).length,
      reqs = cfg.requests ? (cfg.requests() || []).length : 0, nt = n + reqs + todayItems(sd).length;
    var tabsL = [].concat(merged() ? [["acts", tabLbl("Actions", "")]] : [], 
      stripOn() ? [] : [["units", tabLbl("Units", "")], ["blds", tabLbl("Buildings", "")]],
      [["today", tabLbl("Today", nt ? String(nt) : "")]],
      hasLog() ? [["log", tabLbl(logName(), "")]] : []);
    /* Units and Buildings are two tabs since 20 Dec 2026 (Captain Russell; they were one Forces tab with chips) */
    var old = {buylist: "today", build: "today", research: "today", focus: merged() ? "acts" : "units"};
    if (ui.ctab === "forces") ui.ctab = ui.ccat.forces === "blds" ? "blds" : "units";
    if (old[ui.ctab]) ui.ctab = old[ui.ctab];
    if (!ui.ctab) ui.ctab = merged() ? "acts" : buyable ? "today" : "units";
    var t = ui.ctab;
    if (!tabsL.some(function (q) { return q[0] === t; })) t = tabsL[0][0];
    ui.tabNow = t;
    /* Force Development (Captain Russell, 19 Dec 2026): the one place to buy, a big button at the head of the bar */
    var h = tabsHtml(tabsL, t, null, "");
    if (t === "log" || t === "acts") return h;
    h += '<div class="cbody">';
    if (t === "focus") h += focusCard(sd);
    else if (t === "today") h += '<div class="today2' + (merged() ? " one" : "") + '"><div>' + '<p class="bgh">Buy list and requests</p>' + buyListCard(sd) + "</div><div>" + todayCard(sd) + "</div></div>";
    else if (t === "blds") h += bldsCard(sd);
    else h += unitList(sd);
    return h + "</div>";
  }
  function tabLbl(t, n, cls) { return esc(t) + (n ? ' <i class="tcount' + (cls ? " " + cls : "") + '">' + esc(n) + "</i>" : ""); }
  /* Category chips: one group of tiles at a time. ui.ccat[tab] keeps the pick. */
  function catBar(tab, cats, legend) {
    var cur = ui.ccat[tab];
    if (!cats.some(function (c) { return c.k === cur; })) { var first = cats.filter(function (c) { return c.ready; })[0] || cats[0]; cur = ui.ccat[tab] = first ? first.k : null; }
    return '<div class="catbar"><div class="cats" role="tablist">' + cats.map(function (c) {
      return '<button type="button" class="cchip' + (c.k === cur ? " on" : "") + '" role="tab" aria-selected="' + (c.k === cur) + '" data-act="ccat" data-tab="' + tab + '" data-val="' + esc(c.k) + '">' + esc(c.name) +
        (c.ready ? ' <i class="cn go">' + c.ready + "</i>" : c.n != null ? ' <i class="cn">' + c.n + "</i>" : "") + "</button>"; }).join("") + "</div>" +
      (legend ? '<div class="clegend">' + legend + "</div>" : "") + "</div>";
  }
  var LEG = {sup: '<span>' + SUP_I + ' supply</span>', rp: '<span>' + RP_I + ' research points</span>', lock: '<span><i class="ctl">' + LOCK_SVG + '</i> needs a building</span>', list: '<span><i class="cts q">Pending</i> waiting for its approver</span><span><i class="cts">Approved</i> arrives at day end</span>', have: '<span><i class="cts">✓</i> have it</span>'};
  /* One tile look for every catalog: picture, cost at the top right, one state badge at the bottom left, the name under it. */
  function ctile(o) {
    var badge = o.state === "lockd" ? '<i class="ctl" aria-label="Locked">' + LOCK_SVG + "</i>" : o.badge ? '<i class="cts' + (o.state === "queued" || o.state === "doing" ? " q" : "") + '">' + esc(o.badge) + "</i>" : "";
    return '<button type="button" class="ct ' + (o.state || "open") + (o.on ? " on" : "") + '" data-act="' + o.act + '" data-val="' + esc(o.val) + '"' + (o.attrs || "") + (o.bare ? ' aria-label="' + esc(o.title || o.name) + '"' : "") + ">" +
      '<span class="ctp">' + (o.art || '<span class="noart">' + (o.ico || "") + "</span>") + (o.cost != null ? '<b class="ctc' + (o.res ? " rp" : "") + '">' + (o.res ? RP_I : SUP_I) + o.cost + "</b>" : "") + badge + (o.uniq === true ? UNIQ : o.uniq || "") + "</span>" +
      (o.bare ? "" : '<span class="ctn">' + esc(o.name) + "</span>") + "</button>";
  }
  var STATE_ORDER = {open: 0, poor: 1, queued: 2, appr: 2, doing: 2, built: 3, done: 3, lockd: 4};
  function byState(a, b) { return (STATE_ORDER[a.state] || 0) - (STATE_ORDER[b.state] || 0); }
  /* Every seat sees all of Force Development (Captain Russell, 19 Dec 2026); since 20 Dec 2026 only its row's seat asks for an item. It goes on the
     item's own row list and waits for its
     approver: buildings the A4/A7, research the A5/A9, units and the rest the JFACC. */
  /* Only the directorate that works a unit asks for it (Captain Russell, 20 Dec 2026). Buildings are never bought: the
     engineer teams put them up. */
  function rowSeat(item) { return E.itemSeat(item); }
  function myBuyField(item) {
    if (String(item).indexOf("unit:") !== 0) return null;
    var own = E.buyField(rowSeat(item));
    return own && canTeam(own) ? own : null;
  }
  function canBuyItem(item) { return !!myBuyField(item); }
  function canBuyAny() { return Object.keys(E.BUY_FIELD).some(function (k) { return canTeam(E.BUY_FIELD[k]); }); }
  function askable() { return !!(cfg.request && !locked() && !canBuyAny() && !canTeam("learn")); }
  /* The seat that approves: JFACC or A4/A7. A screen holds it when it has that seat's own buy list. */
  var HOLD_FIELD = {JFACC: "buyJ", "A4/A7": "buy"};
  function holds(seat) { return (cfg.team || []).indexOf(HOLD_FIELD[seat || "JFACC"]) >= 0; }
  function decides(by) { return !locked() && (holds(by) || !!(cfg.autoApprove && cfg.autoApprove(by || "JFACC"))); }
  function byName(by) { return by === "A5" ? "A5/A9" : by || "JFACC"; }
  function buildName() {
    var a4 = canTeam("buy"), up = Object.keys(E.BUY_FIELD).some(function (k) { return k !== "A4/A7" && canTeam(E.BUY_FIELD[k]); });
    return a4 && up ? "Build" : a4 ? "Build" : "Upgrades";
  }
  function targetOdds(u, sd, cell, kind, df) {
    var v = view(), e = endOf(u), g = st();
    var tg = v.enemies.filter(function (t) { return t.x === cell[0] && t.y === cell[1] && groundTarget(t); });
    var ctx = {mainEffort: meNow(), target: cell, from: e, missile: df ? "DF-26 missile" : null};
    var me = {type: u.type, side: u.side, x: e[0], y: e[1]};
    /* the unit the A2 tracks gets its +1 on its own row, first in the list */
    tg.sort(function (p, q) { return (isTracked(q) ? 1 : 0) - (isTracked(p) ? 1 : 0); });
    var rows = tg.map(function (t) { return oddsLine(E.odds(g, me, t, kind, Object.assign({marked: isTracked(t)}, ctx)), "to hit " + t.label + (isTracked(t) ? " (tracked)" : "")); });
    (v.buildings || []).filter(function (q) { return q.side !== sd && q.x === cell[0] && q.y === cell[1]; })
      .forEach(function (q) { rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to destroy the " + B[q.kind].name)); });
    var b = E.baseAt(g, cell[0], cell[1]);
    var sb = b && v.bases.filter(function (q) { return q.id === b.id; })[0];
    if (sb && b.side !== sd) rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to hit " + b.name + (sb.hp != null ? " (" + sb.hp + " of " + baseMax(b) + " hit points left)" : "")));
    if (kind === "salvo") v.enemies.filter(function (q) { return U[q.type].sam && E.dist(q.x, q.y, cell[0], cell[1]) <= E.samRangeOf(g, q); })
      .forEach(function (q) { var io = E.odds(g, q, me, "intercept", {salvoStealth: U[u.type].salvoStealth}); rows.push('<li class="them"><b>' + io.pct + "%</b> " + esc(q.label) + " intercepts each missile</li>"); });
    var city = E.cityAt(cell[0], cell[1]);
    if (city) rows.unshift('<li class="them">' + esc(city) + " is a city: firing here costs 2 Victory Points.</li>");
    if (!rows.length) rows.push('<li class="none">Nothing in sight there yet.</li>');
    return oddsList(rows);
  }
  function airOdds(u, sd, e) {
    var v = view(), d = U[u.type], g = st(), me = {id: u.id, type: u.type, side: u.side, x: e[0], y: e[1], parked: false};
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(e[0], e[1], t.x, t.y) <= E.aaRangeOf(g, me) + 1; });
    if (!near.length) return "";
    /* Hunt (21 Dec 2026): bombers and support first */
    var o = (O() && O().units[u.id]) || {}, hunt = E.taskable(u) && (o.task || E.taskOf(u)) === "hunt", fgt = function (t) { return !!U[t.type].aa; };
    near.sort(function (p, q) { return (isTracked(q) ? 1 : 0) - (isTracked(p) ? 1 : 0) || (hunt ? (fgt(p) ? 1 : 0) - (fgt(q) ? 1 : 0) : 0); });
    return '<p class="sub">Chance to hit</p>' + oddsList(near.map(function (t) {
      var a = E.odds(g, me, t, "aa", {at: endOf, mainEffort: meNow(), marked: isTracked(t)}), r = U[t.type].aa ? E.odds(g, t, me, "aa", {}) : null;
      return oddsLine(a, t.label + (isTracked(t) ? " (tracked)" : ""), r ? "hits you " + r.pct + "%" : "");
    }), 5);
  }
  /* SEAD (21 Dec 2026): the enemy SAMs in reach of where the jet ends the day; it fires at the first one listed */
  function seadOdds(u) {
    var list = seadTargets(u), ok = list.filter(function (q) { return !q.why; });
    if (!list.length) return '<ul class="odds"><li class="none">No enemy SAM within ' + E.SEAD_RANGE + " tiles of where it ends.</li></ul>";
    return '<p class="sub">Chance to silence, first SAM first</p>' + oddsList(list.map(function (q) {
      if (q.why) return '<li class="none">' + esc(q.t.label) + ": " + esc(q.why) + ".</li>";
      return oddsLine(q.o, q.t.label + (q.mk ? " (tracked)" : ""));
    }), 5);
  }
  function samOdds(u, sd) {
    var v = view(), d = U[u.type], g = st();
    if (samOff(u, sd)) return "";
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(u.x, u.y, t.x, t.y) <= (d.sam ? E.samRangeOf(g, u) : E.flakOf(g, u).range) + 1; });
    if (!near.length) return "";
    return '<p class="sub">Chance to hit' + (E.rapidFire(g, u) ? ", each of 2 missiles" : "") + "</p>" + oddsList(near.map(function (t) { return oddsLine(E.odds(g, u, t, "sam", {mainEffort: meNow(), marked: isTracked(t)}), t.label + (isTracked(t) ? " (tracked)" : "")); }), 5);
  }
  function enemyCard(u) {
    var d = U[u.type], sd = cfg.side(), theirs = sd && u.side !== sd;
    return '<section class="card ucard sel">' + '<div class="uhead">' + thumb(lookOf(u), u.side) + '<div class="uht"><b>' + NAME[u.side] + " " + esc(u.label) +
      (offBoard(d) ? "" : '<span class="hpbar">' + Array.apply(null, Array(d.hp)).map(function (_, i) { return "<i" + (i < u.hp ? ' class="on"' : "") + "></i>"; }).join("") + "</span>") + jobTag(u.type) + "</b>" +
"</div></div>" + whatItDoes(u.type) + (theirs ? markBox(u) : "") + numbers(d, true) + (E.damaged(u) ? '<div class="dmgnote"><b>Damaged</b><span>Heading home for repair. It can\'t shoot or strike.</span></div>' : "") + (theirs && U[u.type].kind !== "sea" ? '<p class="note">To attack it, select a unit and right click here.</p>' : "") + "</section>";
  }
  /* the enemy unit the A2 tracks says so on its card, and any other one can be picked from there */
  function markBox(u) {
    var can = canTrack() && foe(u.id) && canAdd(u), box = function (b, t) { return '<div class="mkbox">' + XHAIR + "<span><b>" + b + "</b> " + t + "</span></div>"; };
    if (isTracked(u)) return box("Tracked", "Attacks on it hit 15% better today. In sight through tomorrow.");
    if (isMarked(u)) return box("Track and Target", "Awaiting JFACC.");
    return (wasTracked(u) ? box("Tracked yesterday", "In sight today, until it moves.") : "") + (can ? '<button type="button" class="btn sm trkb" data-act="track" data-val="' + esc(u.id) + '">' + XHAIR + " Track and Target</button>" : "");
  }
  /* An inject shows only its picture and name; a click explains it in the selection box (Captain Russell, 23 Dec 2026). */
  function injectList() { var v = view(); return (v ? v.injects : st().injects) || []; }
  function injectKey(i) { return i.turn + ":" + i.k + ":" + i.to; }
  function injectCard(sd, part) {
    var g = st(), now = part === "now", wait = injectWait(), day = wait ? ui.before.turn : g.turn;   /* a card that hasn't played yet doesn't show here either */
    /* one that lasts more than a day stays on the list until it ends; the World spotlight has its tag on the island instead */
    var running = function (i) { return i.k !== "spotlight" && (g.effects || []).some(function (q) { return q.k === i.k && q.from === i.turn && q.to >= day; }); };
    var list = (wait ? ui.before.injects || [] : injectList()).filter(function (i) { return i.turn <= day && (i.turn === day || running(i)) === now; });
    if (!now) list = list.slice(-2).reverse();
    if (!list.length) return "";
    var btn = function (i, cls, inner) {
      var on = ui.inj === injectKey(i);
      return '<button type="button" class="' + cls + (on ? " on" : "") + '" data-act="inject" data-val="' + esc(injectKey(i)) + '" aria-pressed="' + on + '">' + inner + "</button>";
    };
    if (!now) return '<p class="injold"><b>Earlier injects</b> ' + list.map(function (i) { return btn(i, "lnk", "Day " + i.turn + ": " + esc(i.name)); }).join("") + "</p>";
    return '<section class="card injects today"><h3>Inject' + (list.length > 1 ? "s" : "") + " today</h3>" + '' + list.map(function (i) { return btn(i, "injb", img(injectArt(i, sd), "ith", "") + "<b>" + esc(i.name) + "</b>"); }).join("") + "</section>";
  }
  function injectDetail(key, sd) {
    var i = injectList().filter(function (q) { return injectKey(q) === key; })[0];
    if (!i) return "";
    var q = i.k === "spotlight" && (st().effects || []).filter(function (z) { return z.k === "spotlight"; })[0], lit = q && SC.islands.filter(function (z) { return z.id === q.island; })[0];   /* the island it shines on */
    return '<section class="card ucard sel bdet injdet"><div class="uhead bigpic"><span class="uthumb">' + img(injectArt(i, sd), "", i.name) + "</span>" +
      '<div class="uht"><i class="trk">Inject · Day ' + i.turn + "</i><b>" + esc(i.name) + "</b></div></div>" +
      '<p class="mefx">' + esc(i.text) + "</p>" + (lit ? '<p class="ist">' + islandPic(lit) + "<span><b>" + esc(lit.name) + "</b></span></p>" + prizeHtml(lit, "it", st()) : "") + (sd ? "" : '<p class="note">Told to ' + (i.to === "both" ? "both sides" : NAME[i.to]) + ".</p>") + "</section>";
  }
  /* Actions available (Captain Russell, 13 Dec 2026: in place of This turn): a picture card for everything this
     player can act on this day: each of their units, the main effort (JFACC), the buys, the satellite,
     and the bases. A card's head opens the matching tab of the command bar or selects the unit. */
  function ordBits(u) {
    var o = (O() && O().units[u.id]) || {}, d = U[u.type], bits = [];
    if (o.to) bits.push("to " + sec(o.to));
    if (o.strike) bits.push("strike " + sec([o.strike.x, o.strike.y])); if (o.salvo) bits.push("missiles " + sec([o.salvo.x, o.salvo.y]));
    if (o.lift) bits.push("land " + (liftNames(o).join(" and ") || "SAM")); if (d.carry && E.cargoEmpty(st(), u)) { if (canLoad(st(), u).length) bits.push(o.load ? "Lock in its cargo" : "Pick its cargo"); } else if (d.carry && !o.drop) { bits.push("Carrying " + E.cargoUnits(st(), u).map(function (q) { return q.label; }).join(" and ")); }
    if (o.drop) bits.push("infantry"); if (o.op) bits.push("builds an Outpost"); if (o.site) bits.push("builds the " + B[o.site].name); if (o.fix) bits.push("makes repairs"); if (o.fire) bits.push("DF-26 " + sec([o.fire.x, o.fire.y]));
    if (d.kind === "decoy") bits.push(u.looks ? "looks like " + U[u.looks].short : "Lock in its look"); if (d.sam && u.type !== "decoy") bits.push(E.SAM_MODES[E.samMode({mode: o.mode || u.mode})].name);
    if (o.loadout && !o.strike) bits.push(o.loadout === "strike" ? "strike loadout" : o.loadout === "sead" ? "SEAD loadout" : "air-to-air");
    if (E.taskable(u) && (o.task || E.taskOf(u)) === "hunt" && (!d.multirole || (o.loadout || u.loadout || "aa") === "aa")) bits.push("Hunt");
    return bits;
  }
  function acard(o) {
    /* o: {art, title, status, done, body, act, val, todo, on} */
    var head = '<span class="aart">' + (o.art || "") + '</span><span class="atxt"><b>' + o.title + "</b>" + (o.status ? "<small" + (o.todo ? ' class="todo"' : "") + ">" + o.status + "</small>" : "") + "</span>";
    return '<div class="acard' + (o.done ? " done" : o.todo ? " todo" : "") + (o.on ? " on" : "") + (o.urgent && !o.on ? " urgent" : "") + '">' + (o.act ? '<button type="button" class="ahead" data-act="' + o.act + '" data-val="' + (o.val || "") + '">' + head + '<i class="ago" aria-hidden="true">›</i></button>' : '<div class="ahead">' + head + "</div>") +
      (o.body ? '<div class="abody">' + o.body + "</div>" : "") + "</div>";
  }
  /* The action cards that pick into the selection box: Approve buys, Satellite, Decoys, Bases. */
  /* What a spend is for, so the JFACC knows what they are approving (Captain Russell, 14 Dec 2026). */
  function spendText(sd, x) {
    var g = st(), o = O(), k = x.key.split(":"), where = "";
    if (x.buy) {
      var q = E.allBuys(o).filter(function (y) { return String(y.b.id) === x.key; })[0]; if (!q) return "";
      var it = q.b.item.split(":"), kind = it[0], kk = it[1];
      if (q.b.at) where = " Goes to " + E.placeName(g, q.b.at) + ".";
      if (q.b.unit && E.unitById(g, q.b.unit)) where = " For " + E.unitById(g, q.b.unit).label + ".";
      return (kind === "bld" ? bldText(sd, kk) : kind === "item" ? E.ITEMS[kk].text : U[kk] ? unitText(kk) : "") + where;
    }
    if (k[0] === "drop") return "The airlifter lands an infantry unit on the island it ends the day on.";
    if (k[0] === "op") { var oc = k[2].split(",").map(Number), oi = E.islandAt(oc[0], oc[1]); return "At " + E.placeOf(oc[0], oc[1]) + ". It opens at the end of day " + (g.turn + (E.has(g, sd, "rapidbase") ? 0 : 1)) + (oi ? " and claims " + oi.name : "") + ". Aircraft refuel and are repaired there."; }
    if (k[0] === "site") { var sc = k[3].split(",").map(Number), sb = B[k[2]]; return sb.text + " At " + E.placeOf(sc[0], sc[1]) + ", ready at the end of day " + (g.turn + sb.days - 1) + "."; }
    if (k[0] === "fix") { var fc = k[2].split(",").map(Number), fb = E.hurtAt(g, sd, fc[0], fc[1]); return (fb && fb.place ? "Back to full hit points" : "Opens " + (fb ? fb.name + "'s" : "the") + " runway and gives back up to " + E.FIX_HP + " hit points") + " at the end of day " + E.fixDone(g, fb) + "."; }
    if (k[0] === "mark") return "It stays in sight through tomorrow. Attacks on it " + BETTER + " today, and every attack that can reach it goes for it first.";
    if (k[0] === "sat") return "Photographs the enemy around that tile the moment you approve it.";
    return "";
  }
  /* The picture on an Approval/Denial row: what is being approved (Captain Russell, 19 Dec 2026). */
  function spendArt(sd, x) {
    if (x.buy) return itemArt(x.item, sd);
    var k = String(x.key).split(":")[0];
    return k === "drop" ? unitArt("garrison", sd) : k === "fix" ? "u-rrr" + (sd === "china" ? "-china" : "") : k === "site" ? itemArt("bld:" + x.key.split(":")[2], sd) : k === "op" ? "base-op-" + sd + ".webp"
      : k === "sat" ? unitArt(sd === "usa" ? "kh11" : "yaogan", sd) : k === "mark" ? "a-track" : "";
  }
  /* What this screen has picked Approve on but not confirmed yet, so two picks can't spend the same supply. */
  function pendCost(g, sd, o, skip) {
    var pend = ui.okPend || {}, e = {sup: 0, rp: 0};
    E.spendsOf(g, sd, o).forEach(function (x) { if (x.key !== skip && pend[x.key] === "ok" && !(o.approve || {})[x.key]) { e.sup += x.cost; } });
    return e;
  }
  function actionItems(sd) {
    var g = st(), o = O(), team = cfg.team || [], has = function (f) { return team.indexOf(f) >= 0; }, lk = locked(), out = [];
    if (!sd || !o) return out;
    /* each approver sees the decisions that are its own: buildings the A4/A7, the rest the JFACC */
    var ap0 = o.approve || {}, needs = E.spendsOf(g, sd, o).filter(function (x) { return holds(x.by) || (cfg.autoApprove && cfg.autoApprove(x.by)); }), waiting = needs.filter(function (x) { return !ap0[x.key]; }), cok = !lk;
    var pend = ui.okPend = ui.okPend || {}, npend = waiting.filter(function (x) { return pend[x.key]; }).length;
    var aSeat = ["JFACC", "A4/A7"].filter(function (q) { return holds(q); })[0] || "JFACC";
    var doneOk = needs.filter(function (x) { return ap0[x.key]; });
    var okRow = function (x) {
      var okd = ap0[x.key], p = pend[x.key], lbl = img(spendArt(sd, x), "okimg", "") + '<span class="okn"><b>' + esc(x.name) + "</b> <small>" + (x.act ? "No cost" : amt(x.cost, x.res)) + " · asked by the " + esc(byName(x.seat)) + "</small>" + "</span>", wt = spendText(sd, x) ? '<span class="okw">' + esc(spendText(sd, x)) + "</span>" : "";
      if (okd) return '<div class="okrow done" title="' + esc(spendText(sd, x)) + '">' + img(spendArt(sd, x), "okimg", "") + '<span class="okn"><b>' + esc(x.name) + '</b></span><span class="okc">' + (x.act ? "" : amt(x.cost, x.res)) + '</span><span class="oktick" role="img" aria-label="Approved">✓</span></div>';
      /* no approving past what is left (Captain Russell, 19 Dec 2026) */
      var blk = p === "ok" ? "" : E.approveBlock(g, sd, o, x, pendCost(g, sd, o, x.key));
      return '<div class="okrow' + (p ? " " + p : "") + (blk ? " short" : "") + '">' + lbl + '<span class="okbtns">' +
        '<button type="button" class="btn xs okyes' + (p === "ok" ? " on" : "") + '" data-act="okpick" data-v="ok" data-id="' + esc(x.key) + '" aria-pressed="' + (p === "ok") + '"' + (cok && !blk ? "" : " disabled") + ">Approve</button>" +
        '<button type="button" class="btn xs okno' + (p === "no" ? " on" : "") + '" data-act="okpick" data-v="no" data-id="' + esc(x.key) + '" aria-pressed="' + (p === "no") + '"' + (cok ? "" : " disabled") + ">Deny</button></span>" + (blk ? '<span class="okshort">' + esc(blk) + "</span>" : "") + wt + "</div>";
    };
    /* always on the approvers' screens (JFACC, A4/A7, A5/A9); it glows only while something waits (Captain Russell, 20 Dec 2026) */
    if (has("approve")) out.push({k: "approve", art: img(seatArt(aSeat), "", ""), title: "Approvals", status: waiting.length ? waiting.length + " waiting for you" : "Nothing waiting", done: !waiting.length, todo: !!waiting.length, urgent: !!waiting.length && cok,
      text: "",
      /* what still waits comes first with Confirm right under it; approved rows fold to one line below (Captain Russell, 23 Dec 2026) */
      body: (waiting.length ? '<div class="oklist">' + waiting.map(okRow).join("") + "</div>" + (cok ? '<button type="button" class="btn go okgo" data-act="okconfirm"' + (npend ? "" : " disabled") + ">Confirm" + (npend ? " " + npend + (npend > 1 ? " decisions" : " decision") : "") + "</button>" : "") : "") +
        (doneOk.length ? '<h4 class="okh">Approved today</h4><div class="oklist">' + doneOk.map(okRow).join("") + "</div>" : "")});
    /* Allied reinforcements (Captain Russell, 25 Dec 2026): the JFACC picks one of three, and it is at the Main Base at once */
    var al = has("ally") && !injectWait() ? E.alliesOf(g, sd) : null;
    if (al) { var got = al.pick, tent = !got && al.opts.indexOf(ui.ally) >= 0 ? ui.ally : null, cal = canTeam("ally") && !lk;
      out.push({k: "ally", seat: "JFACC", art: img(injectArt({k: "allies", to: "both"}, sd), "", ""), title: "Allied reinforcements", status: got ? U[got].short + " arrived at the Main Base" : "Pick one of three", done: !!got, todo: !got && !lk, urgent: !got && cal,
        text: got ? "" : "Free, and at your Main Base right away.", wide: true,
        body: '<div class="allies">' + al.opts.map(function (k) { return '<button type="button" class="gcard' + ((got || tent) === k ? " on" : "") + '" data-act="allypick" data-val="' + k + '" aria-pressed="' + ((got || tent) === k) + '"' + (got || !cal ? " disabled" : "") + ">" + img(unitArt(k, sd), "", "") + "<span><b>" + esc(U[k].short) + "</b><small>" + esc(JOB[k] || U[k].role) + "</small></span></button>"; }).join("") + "</div>" +
          (tent ? '<p class="bdtx">' + esc(unitText(tent)) + "</p>" : "") + (got ? "" : '<button type="button" class="btn go okgo" data-act="allygo"' + (tent && cal ? "" : " disabled") + ">" + (tent ? "Bring in the " + esc(U[tent].short) : "Pick one first") + "</button>")}); }
    /* the USA's Offensive Cyber Team (Captain Russell, 28 Dec 2026): the JFACC uses it once a match. It asks first, since it can't be
       taken back, and it takes effect the moment it is confirmed. */
    if (has("cyber") && E.hasPerk(g, sd, "cyber")) { var cu = g.cyber && g.cyber.by === sd ? g.cyber : null, cyOn = cu && E.samsDown(g, E.OTHER[sd]), cyc = canTeam("cyber") && !lk && !look(), cyL = E.CYBER_DAYS, cyP = E.perkInfo("cyber");
      out.push({k: "cyber", seat: "JFACC", art: img(E.perkArt("cyber", sd), "", ""), title: cyP.name, done: !!cu, todo: false, card: cu ? (cyOn ? "SAMs offline through day " + (cu.turn + cyL - 1) : "Used on day " + cu.turn) : "Ready, once a match",
        status: cu ? (cyOn ? "Every " + ADJ[E.OTHER[sd]] + " SAM is offline through day " + (cu.turn + cyL - 1) : "Used on day " + cu.turn) : "Ready",
        text: "Takes every " + ADJ[E.OTHER[sd]] + " SAM offline for " + cyL + " days, starting now. They can't see, fire or stop missiles.",
        body: cu ? "" : ui.cyask ? '<p class="bdtx"><b>Use it now?</b> You only get it once, and the enemy will know right away.</p><div class="bdrow"><button type="button" class="btn go" data-act="cygo"' + (cyc ? "" : " disabled") + '>Launch the attack</button><button type="button" class="btn" data-act="cyask">Not yet</button></div>'
          : '<button type="button" class="btn go okgo" data-act="cyask"' + (cyc || look() ? "" : " disabled") + ">Use it today</button>"}); }
    if (has("sat") && satUp(sd)) { var satType = sd === "usa" ? "kh11" : "yaogan", took = E.satUsed(g, sd), some = E.satTaken(g, sd), sLeft = E.satLeft(g, sd), over = !!took || E.satTurn(g, sd), aims = took ? [] : E.satAims(o), sAim = aims.length > 0, sFree = !took && aims.length < sLeft, cap = E.satCap(g, sd), cs = canTeam("sat");
      /* one row per photo of the day: taken, waiting on the JFACC, or still to aim */
      var pn = 0, sName = function () { pn++; return '<div class="aimrow satrow"><span class="aiml">Photo' + (cap > 1 ? " " + pn : "") + "</span>"; }, sOn = ui.pick === "sat" ? satOpen() : null;
      var sRow = function (f) {
        var at = o[f], ok = at && okOf(E.spendKey("sat", at)) === true, b = function (act, txt, cls, off) { return '<button type="button" class="' + cls + '" data-act="' + act + '" data-val="' + f + '"' + (off ? " disabled" : "") + ">" + txt + "</button>"; };
        return sName() + (sOn === f ? '<span class="aimst">' + CLK() + " its center</span>" + b("pick-sat", "Cancel", "lnk")
          : at ? '<span class="aimst">' + sec(at) + '</span><span class="tag ' + (ok ? "go" : "wait") + '">' + (ok ? "✓ Approved" : "Awaiting JFACC") + "</span>" + (cs && !lk && !ok ? b("pick-sat", "Change", "lnk") + b("satclear", "Cancel", "lnk") : "")
          : b("pick-sat", "Pick a target on the map", "btn sm", !cs || lk)) + "</div>"; };
      var sBody = !over || took ? "" : '<p class="sub">Taken once the JFACC approves it</p>' +
        E.satShots(some).map(function (q) { return sName() + '<span class="aimst">' + sec(q.at) + '</span><span class="tag go">✓ Taken</span></div>'; }).join("") +
        ["sat", "sat2"].filter(function (f) { return o[f]; }).concat(["sat", "sat2"].filter(function (f) { return !o[f]; })).slice(0, sLeft).sort().map(sRow).join("");
      out.push({k: "sat", seat: "A2", art: img(unitArt(satType, sd), "", ""), title: "Satellite", done: !over || !!took, todo: over && !took && !lk, urgent: over && sFree && !lk && cs,
        card: took ? "Photo" + (E.satShots(some).length > 1 ? "s" : "") + " taken" : over && sFree && (some || sAim) ? "1 photo left" : sAim ? "Pending approval" : over ? "" : "No photo today",
        status: took ? "Photo taken around " + E.placeOf(took.at[0], took.at[1]) : sAim ? "Aimed at " + aims.map(function (q) { return E.placeOf(q.at[0], q.at[1]); }).join(" and ") + ", awaiting JFACC" : some ? "One more photo today: aim it" : over ? "Overhead today: aim it" : "No photo today",
        text: (E.satCap(g, sd) > 1 ? "Two photos a day" : "One photo a day") + " of " + (E.solarStorm(g) ? "a single tile, in today's solar storm" : ({1: "7", 2: "19", 3: "37"}[E.satBox(g, sd, [0, 0])[2]] || "7") + " tiles") + ". It misses stealth aircraft in the air.",
        body: sBody, foot: st().units.filter(function (u) { return u.type === satType; }).slice(0, 1).map(function (u) { return bonusBox(unitBonuses(u, sd)); }).join("")}); }
    /* Track and Target: picked on the map with a right click, in the list here or on the enemy's card (25 Dec 2026) */
    if (has("mark")) {
      var ma = marks(), cap = E.trackCap(g, sd), each = E.trackEach(g, sd), cm = canTrack(), dr = radars(), all = view() ? view().enemies.filter(function (u) { return u.x != null; }) : [];
      var none = !dr.length ? "Needs a radar plane" : !cap ? "Radar plane damaged" : "No enemy in reach", nameOf = function (id) { var f = foe(id); return f ? f.label || U[f.type].short : "One enemy unit"; };
      var fs = all.filter(function (u) { return !isMarked(u) && inTrack(u) && canAdd(u); }).sort(function (p, q) { return (U[q.type].cost || 0) - (U[p.type].cost || 0) || (p.id < q.id ? -1 : 1); });
      var here = function (u) { return ui.mkAt === g.turn + ":" + u.x + "," + u.y; }, some = cm && fs.some(here); if (some) fs = fs.filter(here).concat(fs.filter(function (u) { return !here(u); }));
      var wait = ma.some(function (id) { return !E.markOk(O(), id); }), open = canTeam("mark") && !lk && tracksLeft() > 0 && fs.length > 0;
      out.push({k: "mark", seat: "A2", art: img("a-track", "", ""), title: "Track and Target", card: wait ? "Pending approval" : !ma.length && !fs.length ? none : undefined,
        status: ma.length ? ma.map(nameOf).join(" and ") + (wait ? ", awaiting JFACC" : "") : fs.length ? "Pick an enemy unit" : none, done: !!ma.length && !open, todo: open, urgent: open,
        text: "Each radar plane follows " + (each > 1 ? each + " enemy units" : "one enemy unit") + " a day. " + (each > 1 ? "They stay" : "It stays") + " in sight through tomorrow, and attacks on " + (each > 1 ? "them" : "it") + " hit 15% better today.",
        body: ma.map(function (id) { var mok = E.markOk(O(), id); return '<div class="aimrow satrow"><span class="aimst">' + esc(nameOf(id)) + '</span><span class="tag ' + (mok ? "go" : "wait") + '">' + (mok ? "✓ Approved" : "Awaiting JFACC") + "</span>" + (cm && !mok ? '<button type="button" class="lnk" data-act="markclear" data-val="' + esc(id) + '">Clear</button>' : "") + "</div>"; }).join("") +
          (cm ? fs.length ? '<div class="aimrow satrow"><span class="aimst">' + (some ? "Pick one of the units in that tile" : CLK() + " it on the map, or pick here:") + '</span></div><div class="bunits trk tiles">' + fs.map(function (u) {
            return '<button type="button" class="cp-row ' + u.side + (some && here(u) ? " urgent" : "") + '" data-act="track" data-val="' + esc(u.id) + '">' + thumb(u.type, u.side) + '<span class="cp-t"><b' + ((u.label || U[u.type].short).length > 8 ? ' class="lng"' : "") + ">" + esc(u.label || U[u.type].short) + '</b><small class="cp-s">Tile ' + esc(E.coord(u.x, u.y)) + "</small></span></button>"; }).join("") + "</div>"
            : ma.length ? "" : '<p class="sub">No enemy in sight within ' + E.TRACK_R + " tiles of a radar plane.</p>"
            : canTeam("mark") && !lk && !ma.length ? '<p class="sub">' + (dr.length ? "It can track again once it is repaired." : "Buy a radar plane in Force Development.") + "</p>" : "")});
    }
    /* the A4/A7 sees which bases need its engineers, only while one does (Captain Russell, 24 Dec 2026) */
    var hurtB = has("reload") ? Object.keys(g.bases).map(function (k) { return g.bases[k]; }).concat(E.allBuildings(g, sd)).filter(function (b) { return b.side === sd && E.baseHurt(b); }) : [];
    if (hurtB.length) {
      var rows = hurtB.map(function (b) {
        var t = E.fixTeam(g, b), coming = !t && g.units.filter(function (u) { var q = (o.units || {})[u.id] || {}, c = q.to || [u.x, u.y]; return u.alive !== false && u.side === sd && q.fix && c[0] === b.x && c[1] === b.y; })[0];
        return {b: b, t: t, open: !t && !coming, h: '<div class="brow"><span><b>' + esc(b.place ? B[b.kind].name : b.name.replace(NAME[sd] + " ", "")) + "</b> <small>" + (b.runway === "cratered" ? "Runway cratered" : b.hp + " of " + (b.place ? E.BLD_HP : baseMax(b))) + "</small></span><small" + (t || coming ? "" : ' class="todo"') + ">" +
          (t ? "Done on day " + Math.max(g.turn, t.work.turn + 1) : coming ? (b.place ? "Fixed today" : "Starts today") : "Needs engineers") + "</small></div>"};
      }), need = rows.filter(function (r) { return r.open; }).length;
      out.push({k: "bases", art: img("u-rrr" + (sd === "china" ? "-china" : ""), "", ""), title: "Repairs", status: need ? need + " need" + (need > 1 ? "" : "s") + " engineers" : "Repairs in work", todo: !!need,
        text: "Pick an engineer team, then " + CLK().toLowerCase() + " what needs repair.", body: rows.map(function (r) { return r.h; }).join(""), wide: true});
    }
    /* the bombers are the A3's, but the A4/A7 hands out their reloads, so its seat gets them on a card of its own
       (25 Dec 2026: alone in that seat there was no way to give a bomber one) */
    var bmb = has("reload") ? g.units.filter(function (u) { return u.alive !== false && u.side === sd && U[u.type].salvos && !cfg.can(u) && u.parked && E.fieldAt(g, sd, u.x, u.y) && (u.salvos || 0) < E.salvoCap(g, u); }) : [];
    if (bmb.length) {
      var rl = o.reload || [], rm = E.reloadsFor(g, sd), left = rl.length < rm, open = bmb.filter(function (u) { return rl.indexOf(u.id) < 0; }).length;
      out.push({k: "rearm", art: img("b-wsa", "", ""), title: "Bomber reloads", status: open && left ? open + " short of missiles" : rl.length + " of " + rm + " reloads used", todo: !!open && left, urgent: !!open && left && canTeam("reload"),
        text: "Each reload adds 1 cruise missile salvo. Bombers and SAMs share " + rm + " a day.",
        body: bmb.map(function (u) { var on = rl.indexOf(u.id) >= 0;
          return '<div class="brow"><span><b>' + esc(u.label) + "</b> <small>" + (u.salvos || 0) + " of " + E.salvoCap(g, u) + ' salvos</small></span><button type="button" class="btn sm' + (on ? " on" : "") + '" data-act="reload" data-val="' + esc(u.id) + '" aria-pressed="' + on + '"' + ((!on && !left) || !canTeam("reload") ? " disabled" : "") + ">" + (on ? "✓ Reloading" : "Reload") + "</button></div>"; }).join("") +
          '<p class="note">' + rl.length + " of " + rm + " reloads used today.</p>", wide: true});
    }
    return out;
  }
  function actDetail(q) {
    return '<section class="card ucard sel bdet adet"><div class="uhead">' + (q.seat ? seatPic('<span class="uthumb">' + q.art + "</span>", q.seat) : '<span class="uthumb">' + q.art + "</span>") + '<div class="uht"><b>' + q.title + "</b><small" + (q.todo ? ' class="todo"' : "") + ">" + q.status + "</small></div></div>" +
      (q.text ? '<p class="bdtx">' + (q.thtml ? q.text : esc(q.text)) + "</p>" : "") + (q.body ? '<div class="aopts' + (q.wide ? " wide" : "") + '">' + q.body + "</div>" : "") + (q.foot || "") +
      '<div class="bdrow"><button type="button" class="lnk" data-act="apick" data-val="' + q.k + '">Close</button></div></section>';
  }
  function actionsCard(sd) {
    var g = st(), o = O(), team = cfg.team || [], cards = [], has = function (f) { return team.indexOf(f) >= 0; };
    /* the satellite is a unit you select too, though it isn't on the map (Captain Russell, 19 Dec 2026) */
    var offMap = function (u) { return U[u.type].kind === "space"; };
    var lk = locked(), mineU = st().units.filter(function (u) { return u.alive && u.side === sd && (u.x != null || offMap(u)) && !satHidden(u) && ctl(u) === "mine"; });
    var AI = {}; actionItems(sd).forEach(function (q) { AI[q.k] = q; });
    var aiOf = function (u) { return AI.sat || null; };
    var idle = mineU.filter(function (u) { if (offMap(u) || E.damaged(u) || u.aboard || u.work || waitsLift(u)) return false; var q = O().units[u.id]; return !q || !Object.keys(q).length; });
    var h = '<section class="card acts">' + (merged() ? "" : "<h3>Actions available</h3>");
    var cardsAt = h.length;
    /* a directorate's own units are on its Actions as well as in the strip under the map (Captain Russell, 25 Dec 2026);
       a screen that plays several directorates at once reads them from the strip */
    var oneSeat = E.SEATS.filter(function (s) { return seatUnits(sd, s.id).some(function (u) { return ctl(u) === "mine"; }); }).length === 1;
    var unitCards = mineU.length > 0 && (oneSeat || !stripOn());
    if (unitCards) {
      h += '<p class="agh"><span>Your units</span><small>' + (lk ? "" : idle.length ? idle.length + " without orders" : "every unit has orders") + "</small></p>";
      h += '<div class="ucards">' + mineU.map(function (u) {
        var d = U[u.type], bits = ordBits(u), pend = false, none = !(O().units[u.id] && Object.keys(O().units[u.id]).length), ai = offMap(u) ? aiOf(u) : null, noTxt = g.over ? "&nbsp;" : "No orders";
        if (ai) { none = !ai.done; if (none && !g.over) noTxt = "No photo yet"; bits = [String(ai.card != null ? ai.card : ai.status).replace(/<[^>]*>/g, "")]; if (ai.card === "") none = true; else if (ai.card === "Pending approval") { none = false; pend = true; } }
        if (E.damaged(u)) { none = false; bits = [u.parked ? "Parked for repair" : "Heading home for repair"]; }
        if (u.aboard) { var cr = unit(u.aboard); none = false; bits = ["Aboard " + (cr ? cr.label : "airlift")]; }
        else if (u.work) { none = false; bits = [workSay(u)]; }
        else if (waitsLift(u) && none) { none = false; bits = ["Waiting for airlift"]; }
        /* a SAM waits on its posture until it is locked in (21 Dec 2026) */
        var samWait = d.sam && !samOff(u, sd) && u.type !== "decoy" && !u.aboard && !lk && !E.postureLocked(g, u);
        if (samWait) { ai = {urgent: true}; none = true; bits = ["Lock in its posture"]; }
        var dcWait = E.plainDecoy(u) && !lk;
        if (dcWait) { ai = {urgent: true}; none = true; }
        /* an empty airlifter on its base waits on its cargo, like a SAM on its posture (21 Dec 2026) */
        var hbw = d.carry && !lk && E.cargoEmpty(g, u) && E.padAt(g, u.side, u.x, u.y), cgWait = hbw && canLoad(g, u).length > 0;
        if (cgWait) { ai = {urgent: true}; none = true; bits = ["Lock in its cargo"]; }
        return '<button type="button" class="ucard2 ' + sd + (ui.sel === u.id || (ai && ui.act === ai.k) ? " on" : "") + (none ? " idle" : " has") + (pend ? " pend" : "") + (ai && ai.urgent ? " urgent" : "") + '" data-sel="' + u.id + '">' +
          '<span class="uimg">' + (img(unitArt(lookOf(u), sd), "", "") || icon(u.type, sd)) + (hurtUnit(u) ? CRACK : "") + "</span>" +
          '<b><span class="uic">' + icon(lookOf(u), sd) + "</span>" + esc(u.label) + "</b><small>" + (samWait ? "Lock in its posture" : dcWait ? "Lock in its look" : cgWait ? "Lock in its cargo" : none ? (u.rest === g.turn ? "Sitting out today" : noTxt) : esc(bits.join(", ") || "Orders set")) + "</small></button>";
      }).join("") + "</div>";
    }
    /* once the match is over only what can still be read stays: nothing left to pick, track or approve (2 Jan 2027) */
    if (has("mainEffort") && !g.over) { var fo = E.focusOf(o.mainEffort);
      cards.push(acard({art: img(fo ? focusArt(fo, cfg.side()) : "br-coa" + (cfg.side() === "china" ? "-china" : ""), "", ""), title: "Main effort", act: "mepick", on: !!ui.mePick, done: !!fo && !!o.meLock, todo: !(fo && o.meLock) && !lk, urgent: !(fo && o.meLock) && !lk && canTeam("mainEffort"),
        status: fo ? esc(fo.name) + (o.meLock ? ", locked in" : ": lock it in") : "Pick one and lock it in"})); }
    /* Modernization: the side's talent tree, its own card right under Force Development (Captain Russell, 25 Dec 2026).
       Every seat can look; it glows for the A5/A9 while a point waits. */
    var rpN = E.researchOf(g, sd), opn = learnable(sd).length, mdz = Object.keys(UPG).every(function (k) { return UPG[k].side !== sd || E.has(g, sd, k); }), mdW = !!opn && !lk && canTeam("learn");
    cards.unshift(acard({art: img(sd === "china" ? "tal-tel" : "tal-firstlook", "", ""), title: "Modernization", act: "restree", on: !!(tt && tt.open && tt.tab === "tree"), done: canTeam("learn") && !opn, todo: mdW, urgent: mdW,
      status: mdz ? "Every talent picked" : opn && canTeam("learn") ? rpN + " point" + (rpN === 1 ? "" : "s") + " to spend" : xpBar(E.xpOf(g, sd))}));
    var fdc = fdCard(sd); if (fdc) cards.unshift(fdc);
    /* The rest pick into the selection box, where their options live (Captain Russell, 13 Dec 2026). A screen
       without a selection box (the White Cell console) keeps the options on the card. */
    if (!g.over) actionItems(sd).forEach(function (q) {
      /* The Satellite card shows no line under the title; the gold glow says when they wait (Captain Russell, 14 Dec 2026). */
      var qs = q.k === "sat" ? "" : q.status;
      if (q.k === "sat" && unitCards && mineU.some(function (u) { var a = offMap(u) && aiOf(u); return a && a.k === q.k; })) return;   /* it is a unit card above */
      cards.push(els.sel ? acard({art: q.art, title: q.title, status: qs, done: q.done, todo: q.todo, urgent: q.urgent, act: "apick", val: q.k, on: ui.act === q.k})
        : acard({art: q.art, title: q.title, status: qs, done: q.done, todo: q.todo, urgent: q.urgent, body: q.body}));
    });
    /* the action cards (Main effort, approvals, bases...) sit under Force Development, over Your units, since
       the Your day list left the selection box (Captain Russell, 21 Dec 2026) */
    if (cards.length) h = h.slice(0, cardsAt) + '<div class="acards">' + cards.join("") + "</div>" + h.slice(cardsAt);
    return h + "</section>";
  }
  /* Main effort: the A5/A9 picks one focus area a day from picture tiles (Captain Russell, 13 Dec 2026). The picked
     (or, for the rest of the staff, the tapped) tile explains itself in the selection box at the bottom left, like
     a build tile (Captain Russell, 13 Dec 2026: one place for the detail of whatever is selected). */
  function focusCard(sd) {
    var o = O(), can = canTeam("mainEffort");
    var h = '<div class="build one"><div class="bgrid"><p class="bgh">Main effort' + (can ? "" : " (the A5/A9 picks)") + '</p><div class="tiles ftiles">' + E.FOCUS.map(function (f) {
      var art = focusArt(f, cfg.side());
      return '<button type="button" class="tile' + (o.mainEffort === f.k ? " on" : "") + (o.meLock && o.mainEffort !== f.k ? " dimc" : "") + (!can && ui.fview === f.k ? " view" : "") + '" data-act="focus" data-val="' + f.k + '">' +
        img(art, "", "") + '<span class="tn">' + esc(f.name) + '<em class="tfx">' + fxHtml(f) + "</em></span>" + (o.mainEffort === f.k ? '<b class="tc">' + (o.meLock ? "✓ Locked" : "✓") + "</b>" : "") + "</button>";
    }).join("") + "</div>" + (cfg.focusNote ? cfg.focusNote() : "") + "</div></div>";
    return h;
  }
  /* the main effort's effect in a few words, with the $ or beaker mark where it pays out */
  function fxHtml(f) { return f.k === "show" ? vpAmt("+" + E.SCORE.show, cfg.side()) : f.fxRes ? amt(f.fxRes, true, true) : f.fxSup ? amt(f.fxSup, false, true) : esc(f.fx || ""); }
  function focusDetail(sd, bare) {
    var o = O(), can = canTeam("mainEffort"), k = ui.fview, fo = E.focusOf(k);
    if (!fo) return hintCard(sd);
    var on = o.mainEffort === fo.k;
    /* the effect itself is the headline (Captain Russell, 20 Dec 2026: no "Main effort" or "the A5/A9 picks" lines for the A5/A9) */
    /* under the picker list the picture and name are already on the row (bare) */
    var h = '<section class="card ucard sel bdet">' + (bare ? "" : '<div class="uhead"><span class="uthumb">' + img(focusArt(fo, cfg.side()), "", fo.name) + "</span>" +
      '<div class="uht"><b>' + esc(fo.name) + "</b>" + (can ? "" : "<small>The A5/A9 picks the main effort</small>") + "</div></div>") +
      /* under the list the row already says what it does (Captain Russell, 23 Dec 2026: don't explain it twice) */
      (bare ? "" : '<p class="mefx">' + fxHtml(fo) + "</p>" + '<p class="bdtx">' + esc(fo.text) + "</p>") + (cfg.focusNote ? cfg.focusNote() : "");
    if (on && !meNow()) h += '<p class="warn">Comms are down today: the main effort gives no bonus.</p>';
    /* once locked in, the main effort can't change today (Captain Russell, 19 Dec 2026) */
    if (on && o.meLock && !bare) h += '<p class="melk"><span class="tag go">✓ Locked in</span></p>';
    else if (on && can && !o.meLock && !locked()) h += '<div class="bdrow"><button type="button" class="btn go" data-act="melock">Lock in ' + esc(fo.name) + '</button><button type="button" class="lnk" data-act="focus" data-val="">Clear the main effort</button></div>';
    return bare && /bdet">$/.test(h) ? "" : h + "</section>";
  }
  /* the main efforts as one list in the selection box, the picked one explained under it (Captain Russell, 21 Dec 2026) */
  function mePanel(sd) {
    var o = O(), can = canTeam("mainEffort"), cur = ui.fview || o.mainEffort;
    var list = '<section class="card mepick"><p class="bgh">Main effort' + (can ? "" : " (the A5/A9 picks)") + '</p><div class="melist">' + E.FOCUS.map(function (f) {
      var on = o.mainEffort === f.k, vw = cur === f.k;
      return '<button type="button" class="merow' + (on ? " on" : "") + (vw && !on ? " view" : "") + (o.meLock && !on ? " dimc" : "") + '" data-act="focus" data-val="' + f.k + '" aria-pressed="' + on + '">' +
        '<span class="mart">' + img(focusArt(f, cfg.side()), "", "") + '</span><span class="mtx"><b>' + esc(f.name) + "</b><small>" + fxHtml(f) + "</small></span>" + (on ? '<i class="mck">' + (o.meLock ? "✓ Locked" : "✓") + "</i>" : "") + "</button>";
    }).join("") + "</div></section>";
    return list + (cur ? focusDetail(sd, true) : "");
  }
  function sideType(usaType, sd) { if (sd !== "china") return usaType; var r = SF_ROLES.filter(function (q) { return q[1] === usaType; })[0]; return r ? r[2] : usaType; }
  /* Build: what each seat buys with supply (units, buildings, one-time items), or asks the A4/A7 for. Upgrades are
     on the Research tab. A picked tile explains itself in the selection box, with its Add or Request button. */
  function buildCat(sd) { return shownCatalog(sd); }
  function buildCard(sd) {
    var g = st(), VV = E.validate(g, sd, O()), left = (g.supply[sd] || 0) - VV.spend, p = ui.buy || {};
    var tiles = buildCat(sd).map(function (c) {
      var kind = c.item.split(":")[0], nb = kind === "bld" ? builtOf(sd, c.item.slice(4)).length : 0, nq = listState(c.item);
      var state = c.locked ? "lockd" : nq ? nq[0] : nb ? "built" : !c.ask && c.cost > left ? "poor" : "open";
      var title = c.name + ", " + c.cost + " supply" + (c.locked ? ". Needs " + lockName(c) : "") + (nb ? ". You have " + nb : "") + (state === "poor" ? ". Not enough supply left today" : "");
      return {cat: c.ask ? "ask" : kind, state: state, html: ctile({act: "bpick", val: c.item, art: img(itemArt(c.item, sd), "", ""), ico: kind === "unit" ? icon(c.item.slice(5), sd) : "", name: c.name, cost: c.cost,
        state: state, badge: nq ? nq[1] : nb ? "✓ Built" + (nb > 1 ? " ×" + nb : "") : "", on: p.item === c.item, title: title})};
    });
    if (!tiles.length) return '<p class="note">Nothing for your seat to buy right now.</p>';
    var CATS = [["bld", "Buildings"], ["unit", "Units"], ["item", "One-time items"], ["ask", "Ask the A4/A7"]];
    var cats = CATS.filter(function (c) { return tiles.some(function (q) { return q.cat === c[0]; }); }).map(function (c) {
      var ts = tiles.filter(function (q) { return q.cat === c[0]; }); return {k: c[0], name: c[1], n: ts.length, ready: ts.filter(function (q) { return q.state === "open"; }).length}; });
    var h = catBar("build", cats, LEG.sup + LEG.lock + LEG.list + LEG.have), cur = ui.ccat.build;
    return h + '<div class="cgrid">' + tiles.filter(function (q) { return q.cat === cur; }).sort(byState).map(function (q) { return q.html; }).join("") + "</div>";
  }
  /* The buy list on its own tab (Captain Russell, 14 Dec 2026): every seat's buys, the JFACC's approvals and the requests. */
  function buyListCard(sd) {
    var g = st(), o = O(), h = '<div class="blist">';
    var all = E.allBuys(o).filter(function (q) { return (o.approve || {})[q.b.id] !== false; }), whole = Object.keys(E.BUY_FIELD).filter(function (k) { return canTeam(E.BUY_FIELD[k]); }).length > 1;
    if (all.length) h += '<div class="buylist">' + all.map(function (q) {
      var b = q.b, info = E.buyInfo(g, sd, b), need = info && info.cost > E.APPROVE, okd = (o.approve || {})[b.id];
      var where = b.at ? E.placeName(g, b.at) : b.unit && E.unitById(g, b.unit) ? E.unitById(g, b.unit).label : "";
      return '<div class="brow"><span><b>' + esc(info ? info.name : b.item) + "</b> <small>" + esc([whole || !canTeam(q.f) ? q.seat : "", where].filter(Boolean).join(", ")) + "</small></span><b>" + (info ? amt(info.cost, info.res) : "?") + "</b>" +
        (need ? '<span class="tag' + (okd ? " go" : "") + '">' + (okd ? "✓ Approved" : holds(E.approverOf(b.item)) ? "Awaiting your decision" : "Awaiting " + byName(E.approverOf(b.item))) + "</span>" : "") +
        (canTeam(q.f) && !okd ? '<button type="button" class="lnk" data-act="unbuy" data-id="' + esc(b.id) + '" aria-label="Remove">×</button>' : "") + "</div>";
    }).join("") + "</div>";
    var reqs = cfg.requests ? cfg.requests() || [] : [];
    if (reqs.length) h += '<p class="sub">Requests</p>' + reqs.map(function (q) {
      var info = E.buyInfo(g, sd, q), mineQ = canBuyItem(q.item);
      return '<div class="brow"><span><b>' + esc(info ? info.name : q.item) + "</b> <small>" + esc((q.seat ? q.seat + ", " : "") + q.who) + "</small></span>" +
        (mineQ ? '<button type="button" class="btn xs" data-act="reqbuy" data-id="' + esc(q.id) + '">Add</button><button type="button" class="lnk" data-act="reqdrop" data-id="' + esc(q.id) + '" aria-label="Dismiss">×</button>' : "<small>Waiting</small>") + "</div>";
    }).join("");
    if (!all.length && !reqs.length) h += '<p class="note">Nothing on the buy list yet. Open Force Development to add one.</p>';
    return h + "</div>";
  }
  function shownCatalog(sd) {
    return E.catalog(st(), sd).filter(function (c) { return canBuyItem(c.item); });
  }
  /* Today's key actions (Captain Russell, 19 Dec 2026): a running log of what the staff has done today, built from the
     shared draft so every seat sees the same list: the satellite photo and what it saw, the main effort,
     infantry landings, strikes, repairs and the JFACC's approvals. Each line carries its seat's color. */
  function todayItems(sd) {
    var g = st(), o = O(), v = view(), out = [], add = function (seat, t) { out.push([seat, t]); };
    var fo = E.focusOf(o.mainEffort);
    if (fo) add("A5", o.meLock ? "Main effort locked in: <b>" + esc(fo.name) + "</b>." : "Main effort picked: <b>" + esc(fo.name) + "</b> (not locked in yet).");
    (((g.upgrades || {})[sd] || {}).log || []).forEach(function (q) { if (q.turn === g.turn) add("A5", "New talent: <b>" + esc(UPG[q.k].name) + "</b>."); });
    var took = E.satUsed(g, sd);
    E.satShots(E.satTaken(g, sd)).forEach(function (shot) {
      var en = ((v && v.enemies) || []).filter(function (q) { return q.x != null && E.inZone(shot.area, q.x, q.y); }), cnt = {};
      en.forEach(function (q) { var d = U[q.type]; if (d) cnt[d.short] = (cnt[d.short] || 0) + 1; });
      var ks = Object.keys(cnt);
      add("A2", "Satellite photo around <b>" + sec(shot.at) + "</b>: " + (ks.length ? ks.map(function (k) { return cnt[k] + " " + esc(k); }).join(", ") + " seen." : "no enemy seen."));
    });
    var wt = function (key) { return (o.approve || {})[key] === true ? "" : " <small>(awaiting JFACC)</small>"; };
    if (!took) E.satAims(o).forEach(function (q) { add("A2", "Satellite aimed at <b>" + sec(q.at) + "</b>." + wt(q.key)); });
    Object.keys(o.units || {}).forEach(function (id) {
      var u = unit(id), q = o.units[id]; if (!u || !u.alive) return; var so = E.seatOf(u), e = endOf(u);
      if (q.drop) { var isl = E.islandAt(e[0], e[1]); add(so, "<b>" + esc(u.label) + "</b> lands infantry" + liftNames(q).map(function (n) { return " and " + esc(n); }).join("") + " on " + esc(isl ? isl.name : sec(e)) + "."); }
      else if (liftNames(q).length) add(so, "<b>" + esc(u.label) + "</b> lands " + esc(liftNames(q).join(" and ")) + " at " + esc(E.placeOf(e[0], e[1])) + ".");
      if (q.strike) add(so, esc(u.label) + " strikes " + sec([q.strike.x, q.strike.y]) + ".");
      if (q.salvo) add(so, esc(u.label) + " fires a salvo at " + sec([q.salvo.x, q.salvo.y]) + ".");
      if (q.fire) add(so, esc(u.label) + " fires at " + sec([q.fire.x, q.fire.y]) + ".");
    });
    marks().forEach(function (id) { add("A2", "Tracks and targets <b>" + esc((foe(id) || {label: "one enemy unit"}).label) + "</b>" + (E.markOk(O(), id) ? "" : " (awaiting JFACC)") + "."); });
    var ap = o.approve || {};
    E.spendsOf(g, sd, o).forEach(function (x) { if (ap[x.key] === true) add(x.by, "Approved: " + esc(x.name) + " (asked by the " + esc(byName(x.seat)) + ")."); else if (ap[x.key] === false) add(x.by, "Denied: " + esc(x.name) + " (asked by the " + esc(byName(x.seat)) + ")."); });
    return out;
  }
  function todayCard(sd) {
    var it = todayItems(sd);
    return '<div class="today"><p class="bgh">Day ' + st().turn + ": key actions so far</p>" + (it.length ? '<ol class="tlog">' + it.map(function (q) {
      return '<li style="--st:' + seatTone(q[0]) + '">' + seatDot(q[0]) + '<span class="ts">' + esc(q[0] === "A5" ? "A5/A9" : q[0] || "") + "</span><span>" + q[1] + "</span></li>"; }).join("") + "</ol>"
      : '<p class="note">Nothing yet today.</p>') + "</div>";
  }
  function builtOf(sd, k) { return (st().buildings || []).filter(function (b) { return b.alive !== false && b.side === sd && !b.left && !b.stale && (!k || b.kind === k); }); }
  /* a purchase on today's list reads Pending until its approver has approved it, then Approved (Captain Russell,
     25 Dec 2026); with more than one of an item, Approved only once all of them are */
  function listState(item, o) {
    o = o || O(); var ap = (o || {}).approve || {}, q = o ? E.allBuys(o).filter(function (x) { return x.b.item === item && ap[x.b.id] !== false; }) : [];
    if (!q.length) return null;
    var ok = q.every(function (x) { return ap[x.b.id] === true; });
    return [ok ? "appr" : "queued", (ok ? "Approved" : "Pending") + (q.length > 1 ? " ×" + q.length : "")];
  }
  function queuedOf(item) { return E.allBuys(O()).filter(function (q) { return q.b.item === item && (O().approve || {})[q.b.id] !== false; }).length; }
  /* The side's buildings, sites included (its own tab where the strip under the map has no room) */
  function ownBlds(sd) { return (st().buildings || []).filter(function (b) { return b.alive !== false && b.side === sd && !b.stale; }); }
  function bldsCard(sd) {
    var have = ownBlds(sd); if (!have.length) return '<p class="note">No buildings yet. Pick an engineer team to build one.</p>';
    return '<div class="cgrid">' + have.map(function (b) { var n = (B[b.kind] || {}).name; return ctile({act: "bview", val: b.kind, art: img(itemArt("bld:" + b.kind, sd), "", ""), name: n, state: b.left ? "queued" : "built", badge: b.left ? "Going up" : "✓", on: ui.bview && ui.bview.id === b.id, attrs: ' data-id="' + esc(b.id) + '"', title: n}); }).join("") + "</div>";
  }
  /* What a standing building lets the engineers build next */
  function unlocksOf(sd, k) {
    var g = st(), out = [];
    E.catalog(g, sd).forEach(function (c) { if (c.needs === k && c.item.indexOf("bld:") === 0) out.push(c.name); });
    return out;
  }
  function learnable(sd) { return Object.keys(UPG).filter(function (k) { return !E.learnWhy(st(), sd, k); }); }
  /* The talent in the detail pane, with the A5/A9's one button. */
  function resDetail(sd, k, hov) {
    var g = trSt(), foe = !!cfg.side() && sd !== cfg.side();
    if (k === "perk") { var pk = E.perkInfo(E.perkOf(st(), sd)); return pk ? '<div class="ttdet std"><div class="tdpic">' + img(E.perkArt(pk.k, sd), "", pk.name) + '</div><div class="tdname"><b>' + esc(pk.name) + '</b>' + kindTag("Perk") + '</div><p class="tdtx">' + esc(pk.effect) + "</p></div>" : ""; }
    if (k.indexOf("perk:") === 0) { var fp = E.perkInfo(k.slice(5), sd); return fp ? '<div class="ttdet std"><div class="tdpic">' + img(E.perkArt(fp.k, sd), "", fp.name) + '</div><div class="tdname"><b>' + esc(fp.name) + '</b>' + kindTag("Enemy perk") + '</div><p class="tdtx">' + esc(fp.foe) + "</p></div>" : ""; }
    var q = resState(g, sd, k, foe), h = talentCard(g, sd, k, foe), END = "</div>";
    if (foe || ttLook() || !cfg.side() || q.s === "done" || q.s === "lockd") return h + END;
    if (!canTeam("learn")) return h + '<p class="tdnote">The A5/A9 picks talents.</p>' + END;
    if (hov) return h + (q.s === "open" ? '<p class="tdnote">Click the tile to pick it.</p>' : "") + END;
    return h + '<div class="tdacts"><div class="bdrow"><button type="button" class="btn sm go" data-act="learn" data-val="' + k + '"' + (q.s === "open" && !learnWait() ? "" : " disabled") + ">Unlock" + " " + amt(1, true) + "</button></div></div>" + END;
  }
  /* a pick is on its way to the White Cell laptop */
  function learnWait() { return !!(O() && O().learn && O().learn.length); }
  /* Everything changing a unit today (Captain Russell, 19 Dec 2026: research and bonuses explained on the unit card). */
  /* the side's perk on the unit it brings, with its own picture (Captain Russell, 24 Dec 2026) */
  function perkOn(u, d, pk) {
    var p = E.perkInfo(pk); return !!p && !!p.unit && u.type === p.unit;
  }
  /* each bonus is one chip, and a click says what it does (Captain Russell, 27 Dec 2026: nothing to scroll) */
  function bonusBox(bon) {
    if (!bon.length) return "";
    var cur = bon.filter(function (q) { return q[1] === STAT_OPEN.b; })[0];
    return '<div class="ubon"><p class="blk2">Bonuses</p><div class="ubcs">' + bon.map(function (q) {
      return '<button type="button" class="ubc" data-bk="' + esc(q[1]) + '" data-tx="' + esc(q[2]) + '" aria-pressed="' + (cur === q) + '">' + (q[3] ? img(q[3], "", "") : "") + esc(q[1]) + "</button>"; }).join("") +
      '<p class="sdef"' + (cur ? "" : " hidden") + ">" + esc(cur ? cur[2] : "") + "</p></div></div>";
  }
  var INJ_FX = {tailwind: ["Tailwinds", "Moves 2 tiles farther, with 2 more fuel range, today."], shortage: ["Fuel shortage", "2 less fuel range."]};
  function unitBonuses(u, sd) {
    var g = st(), d = U[u.type], out = [], fo = E.focusOf(meNow()), pk = E.perkInfo(E.perkOf(g, sd));
    if (pk && perkOn(u, d, pk.k)) out.push(["Perk", pk.name, pk.fx + ".", E.perkArt(pk.k, sd)]);
    Object.keys(UPG).forEach(function (k) { if (E.has(g, sd, k) && upgFits(k, d, u.type)) out.push(["Talent", UPG[k].name, k === "pods" || k === "sattgt" ? "Hits 15% more often." : UPG[k].text]); });
    if (fo && ((fo.k === "burn" && d.kind === "air") || (fo.k === "isr" && d.see))) out.push(["Main effort", fo.name, fo.text]);
    if (d.kind === "air") ["tailwind", "shortage"].forEach(function (k) { if (E.active(g, k).length) out.push(["Inject", INJ_FX[k][0], INJ_FX[k][1]]); });
    if (d.kind === "space" && E.solarStorm(g)) out.push(["Inject", "Solar storm", "A photo is a single tile today."]);
    if (d.kind === "air" && u.parked) {
      var pl = E.fieldAt(g, sd, u.x, u.y);
      ["maint", "fuelfarm"].forEach(function (k) { if (pl && B[k] && E.hasB(g, sd, k, pl)) out.push(["Building", B[k].name, B[k].text]); });
    }
    return out;
  }
  /* The selection box for a picked build tile: the picture, what it does, where it goes, and Add or Request. */
  /* ao (actions only): just the buy controls, for Force Development's standard card */
  function buyDetail(sd, ao) {
    var g = st(), p = ui.buy, cat = shownCatalog(sd), c = cat.filter(function (q) { return q.item === p.item; })[0];
    if (!c) { p.item = ""; return hintCard(sd); }
    var kind = p.item.split(":")[0], k = p.item.split(":")[1], places = [], info = E.buyInfo(g, sd, c);
    var art = itemArt(p.item, sd);
    var END = ao ? "</div>" : "</section>", CLOSE = ao ? "" : '<button type="button" class="lnk" data-act="bpick" data-val="' + esc(p.item) + '">Close</button>';
    var h = ao ? '<div class="tdacts">' : ('<section class="card ucard sel bdet"><div class="uhead">' + (art ? '<span class="uthumb">' + img(art, "", c.name) + "</span>" : '<span class="uthumb none">' + (kind === "unit" ? icon(k, sd) : "") + "</span>") +
      '<div class="uht"><b>' + esc(c.name) + "</b><small>" + amt(c.cost, c.res) + (c.approve ? " · " + byName(E.approverOf(c.item)) + " approves" : "") + "</small><small>" +
      esc((kind === "unit" ? "Unit" : kind === "bld" ? "Building" : "One-time item") + ", " + (SEAT_NAME[c.seat] || c.seat).split(" /")[0] + " area") + "</small></div></div>");
    var tx = kind === "bld" ? B[k].text : kind === "upg" ? UPG[k].text : kind === "item" ? E.ITEMS[k].text : U[k] ? unitText(k) : "";
    if (!ao) h += '<p class="bdtx">' + esc(tx) + "</p>";
    /* the tech tree (16 Dec 2026): a locked item names the building it needs, and offers it */
    if (c.locked) {
      if (!ao) h += '<p class="needs">' + LOCK_SVG + "<span>Needs " + esc(lockName(c)) + ".</span></p>";
      if (kind === "unit" && !ao) h += stats(U[k]);
      return h + '<div class="bdrow">' + CLOSE + "</div>" + END;
    }
    if (kind === "unit" && !ao) h += stats(U[k]);
    /* each building makes E.MAKE units a day; with two of a kind, pick where */
    places = E.arrivalsFor(g, sd, k).filter(function (q) { return E.makeLeft(g, sd, k, q, O()) > 0; }).map(function (q) { return {place: q, name: makerName(q)}; });
    var row = "";
    if (places.length) { if (!places.some(function (q) { return q.place === p.at; })) p.at = places[0].place;
      if (places.length > 1) row += '<select data-act="bat" aria-label="Where">' + places.map(function (q) { return '<option value="' + q.place + '"' + (p.at === q.place ? " selected" : "") + ">" + esc(q.name) + "</option>"; }).join("") + "</select>"; }
    else row += '<small class="warn">Full for today: each building makes ' + E.MAKE + " units a day.</small>";
    row += '<button type="button" class="btn sm go" data-act="addbuy"' + (!locked() && places.length ? "" : " disabled") + ">Make one</button>";
    return h + '<div class="bdrow">' + row + CLOSE + "</div>" + END;
  }
  function buyEntry() {
    var p = ui.buy || {}, kind = (p.item || "").split(":")[0], b = {id: newId(), item: p.item};
    if (kind === "unit") b.at = p.at;
    return b;
  }
  /* Units: every unit as a small chip by seat; a chip with orders shows them in its tooltip and a tick. */
  /* Units and buildings sit in one strip under the map, like Your day 1 forces in Mission analysis (Captain Russell,
     23 Dec 2026: the space the one-row header freed). Narrow windows have no room under the map and keep the two tabs.
     Its height never changes: the tiles get narrower as a side grows, and past that the strip scrolls sideways.
     One slot per unit type (Captain Russell, 26 Dec 2026: a large force ran off the end of the bar). A slot with several
     units shows how many and opens them in the same bar (ui.fsub), so nothing covers the map. */
  var stripMq = window.matchMedia && window.matchMedia("(min-width:1000px)");
  if (stripMq && stripMq.addEventListener) stripMq.addEventListener("change", function () { if (stripEl && st()) redraw(); });
  function stripOn() { return !!(stripEl && merged() && stripMq && stripMq.matches); }
  /* a unit loaded on an airlifter, or flying home for repair, has nothing left to do, so it reads as done with a check
     (Captain Russell, 24 Dec 2026) */
  function nothingToDo(u) { return !!u.aboard || !!u.work || E.damaged(u) || waitsLift(u); }
  /* what such a unit is doing, in place of "No orders yet" in a list (Captain Russell, 27 Dec 2026), or "" */
  function busySay(u) {
    return u.aboard ? "Aboard " + ((unit(u.aboard) || {}).label || "an airlifter") : u.work ? workSay(u) : E.damaged(u) ? (u.parked ? "Parked for repair" : "Heading home for repair") : waitsLift(u) && !Object.keys((O() && O().units[u.id]) || {}).length ? "Waiting for airlift" : "";
  }
  /* why a unit can't act today whatever its seat does: the satellite in an outage, an aircraft that can't take off
     (Captain Russell, 24 Dec 2026) */
  function blockedWhy(u) {
    var d = U[u.type], g = st();
    if (d.kind === "space") return E.satTurn(g, u.side) || E.satTaken(g, u.side) ? "" : "no photo today";
    if (d.kind !== "air" || !u.parked || nothingToDo(u) || E.moveAllowance(g, u, O() || {}) > 0) return "";
    return "can't take off, the runway is cratered";
  }
  /* does this unit have its orders for the day (the satellite acts through its photo aims) */
  function ordered(u) {
    var o = O() || {}, k = U[u.type].kind;
    if (nothingToDo(u)) return true;
    if (k === "space") return !!E.satUsed(st(), u.side) || (E.satAims(o).length > 0 && E.satAims(o).length >= E.satLeft(st(), u.side));
    return Object.keys((o.units || {})[u.id] || {}).length > 0;
  }
  /* the satellite stays off the screen until a Data-link stands (Captain Russell, 27 Dec 2026) */
  function satHidden(u) { return U[u.type].kind === "space" && !satUp(u.side); }
  function satUp(sd) { return E.hasB(st(), sd, "datalink") || !!E.satTaken(st(), sd); }
  function seatUnits(sd, id) { return st().units.filter(function (u) { return u.alive && !satHidden(u) && u.side === sd && E.seatOf(u) === id; }); }
  function drawStrip(sd) {
    if (!stripEl) return;
    stripEl.hidden = !(sd && stripOn()); if (stripEl.hidden) { stripEl.innerHTML = ""; return; }
    /* what a unit waits on, as its card on Actions says it: a SAM posture, an airlifter's cargo, a satellite photo */
    var AI = {}; if (O()) actionItems(sd).forEach(function (q) { AI[q.k] = q; });
    var waits = function (u) {
      var d = U[u.type], k = d.kind, g = st(), a = k === "space" ? AI.sat : null, b;
      if (locked()) return "";
      if (a) return a.urgent ? "waits on its task" : "";
      if (d.sam && !samOff(u, u.side) && u.type !== "decoy" && !u.aboard && !E.postureLocked(g, u)) return "lock in its posture";
      if (E.plainDecoy(u)) return "lock in what it looks like";
      if (d.carry && E.cargoEmpty(g, u) && E.padAt(g, u.side, u.x, u.y) && canLoad(g, u).length) return "lock in its cargo";
      if (d.eng && !u.aboard && !u.work && !Object.keys((O().units || {})[u.id] || {}).length && (b = E.hurtAt(g, u.side, u.x, u.y)) && E.baseHurt(b) && !E.fixWhy(g, u.side, u, O())) return "can repair " + (b.name || "the " + B[b.kind].name);
      return ""; };
    /* a screen with no units of its own (the JFACC) shows them all at full strength */
    var fin = !!st().over, some = !fin && myUnits().length > 0, now = Date.now(), turn = st().turn, hold = stripHold(sd), n = {units: 0, blds: 0}, open = 0;
    var bySeat = E.SEATS.map(function (s) {
      var by = {}; seatUnits(sd, s.id).forEach(function (u) { if (hold.unit(u)) return; n.units++; (by[u.type] = by[u.type] || []).push(uState(u)); });
      return {name: s.name.split(" /")[0], by: by};
    });
    var blds = ownBlds(sd).map(function (b) { return {k: b.kind, id: b.id, where: E.placeName(st(), b.place), q: !!b.left, say: bldState(b), hurt: !b.left && b.hp < E.BLD_HP}; });
    n.blds = blds.length;
    var cnt = {units: n.units, blds: n.blds};
    bySeat.forEach(function (s) { Object.keys(s.by).forEach(function (t) { cnt["t:" + t] = s.by[t].length; if (s.by[t].some(function (q) { return q.wt; })) open++; }); });
    /* an open slot closes by itself when it is down to one unit, or a unit of another type is selected */
    var tab = ui.fstab === "blds" ? "blds" : "units", su = ui.sel && unit(ui.sel);
    if (ui.fsub && (!(cnt["t:" + ui.fsub] > 1) || (su && su.id !== ui.fsubSel && su.type !== ui.fsub))) ui.fsub = null;
    ui.fsubSel = ui.sel;
    var sub = tab === "units" && ui.fsub || "", seen1 = tab + sub, cols = stripEl.querySelector(".fscols"), at = cols && cols.dataset.tab === seen1 ? cols.scrollLeft : 0;
    /* a tile that joins or leaves slides in or out (Captain Russell, 25 Dec 2026), and the counts bump with it, so a
       change on the other tab or inside a slot still shows */
    var F = ui.fsFx;
    if (!F || F.sd !== sd || turn < F.turn || turn > F.turn + 1) F = ui.fsFx = {sd: sd, n: cnt, bump: {}, tabs: {}};
    Object.keys(cnt).forEach(function (k) { if (F.n[k] && cnt[k] !== F.n[k] || (k === "units" || k === "blds") && cnt[k] !== F.n[k]) F.bump[k] = now; });
    if (F.tab !== seen1) F.tabs = {};
    F.turn = turn; F.n = cnt; F.tab = seen1;
    var bump = function (k, cls) { var t = now - (F.bump[k] || 0), on = t < 700; return on || cls ? ' class="' + (cls || "") + (on ? (cls ? " " : "") + 'fsbump" style="animation-delay:-' + t + 'ms"' : '"') : ""; };

    var group = function (name, yours, tiles) { return {name: name, yours: yours, tiles: tiles}; };
    var tile = function (key, cls, attrs, label, art, mark, name, why) { return {k: key, h: '<button type="button" class="fst' + cls + (name.length > 7 ? " lng" : "") + '"' + attrs + ' aria-label="' + esc(label) + '"' + (why ? ' title="' + esc(why) + '"' : "") + '><span class="fsp">' + art + mark + "</span><b>" + esc(name) + "</b></button>"}; };
    /* where a unit stands today: wt what it waits on, no why it can't act, has its orders are set */
    function uState(u) {
      var my = !fin && ctl(u) === "mine", wt = my ? waits(u) : "", no = my && !wt ? blockedWhy(u) : "", has = my && !wt && !no && ordered(u);
      return {u: u, my: my, wt: wt, no: no, has: has, say: u.label + (u.x != null ? ", " + sec([u.x, u.y]) : "") + (my ? wt ? ": " + wt : no ? ": " + no : u.aboard ? ": aboard " + ((unit(u.aboard) || {}).label || "an airlifter") : u.work ? ": " + workSay(u).toLowerCase() : E.damaged(u) ? ": heading home for repair" : has ? ": orders set" : waitsLift(u) ? ": waiting for airlift" : ": no orders yet" : "")};
    }
    /* one unit, or a slot of several: it glows while any of them waits, and gets its check once every one is done */
    function uTile(key, qs, name) {
      var any = function (f) { return qs.some(f); }, u = qs[0].u, d = U[u.type], many = qs.length > 1, art = unitArt(lookOf(u), sd);
      var my = any(function (q) { return q.my; }), wt = any(function (q) { return q.wt; }), todo = any(function (q) { return q.my && !q.has && !q.no; });
      var no = !todo && !any(function (q) { return q.has; }) && qs[0].no || "";
      return tile(key, (any(function (q) { return ui.sel === q.u.id; }) ? " on" : "") + (wt ? " urgent" : "") + (no ? " denied" : "") + (my || !some ? "" : " other"), many ? ' data-fsub="' + u.type + '" aria-haspopup="true"' : ' data-sel="' + u.id + '"',
        many ? qs.length + " " + typeName(u.type) + (wt ? ", waiting on you" : todo ? ", some without orders" : "") : qs[0].say,
        art ? img(art, "", "") : '<span class="noart">' + icon(u.type, sd) + "</span>",
        (my ? '<i class="fsm' + (no ? " no" : todo ? "" : " ok") + '" aria-hidden="true">' + (no || todo ? "" : "✓") + "</i>" : "") + (many ? "<i" + bump("t:" + u.type, "fsn") + ">×" + qs.length + "</i>" : "") + (any(function (q) { return hurtUnit(q.u); }) ? CRACK : "") +
        (any(function (q) { return warnOn(q.u.id); }) ? '<svg class="fstrk" viewBox="-12 -12 24 24" style="--st:' + SIDE_TONE[E.OTHER[sd]] + '" aria-hidden="true"><path class="trk" d="' + lockOn(9, 5) + '"/></svg>' : ""), name, no && no.charAt(0).toUpperCase() + no.slice(1));
    }
    function bTile(b) {
      var name = (B[b.k] || {}).name || b.k;
      return tile(b.id, " fbld" + (b.q ? " queued" : "") + (ui.bview && ui.bview.id === b.id ? " on" : ""), ' data-act="bview" data-id="' + esc(b.id) + '"',
        name + ", " + b.where + ": " + b.say, img(itemArt("bld:" + b.k, sd), "", ""), b.hurt ? CRACK : "", name);
    }
    var groups = tab === "blds" ? blds.reduce(function (a, b) { if (a.indexOf(b.where) < 0) a.push(b.where); return a; }, []).map(function (w) { return group(w, true, blds.filter(function (b) { return b.where === w; }).map(bTile)); })
      : bySeat.map(function (s) {
        var ts = Object.keys(s.by), yours = ts.some(function (t) { return s.by[t].some(function (q) { return q.my; }); });
        if (sub) return s.by[sub] ? group(s.name + " · " + typeName(sub), yours, s.by[sub].map(function (q) { return uTile(q.u.id, [q], q.u.label); })) : null;
        return ts.length ? group(s.name, yours, ts.map(function (t) { return uTile("t:" + t, s.by[t], U[t].slot || typeName(t)); })) : null;
      }).filter(Boolean);
    var T = F.tabs[seen1] = F.tabs[seen1] || {}; groups = tileFx(T, groups);
    clearTimeout(ui.fsT); if (T.next) ui.fsT = setTimeout(function () { stripTick(); }, T.next);
    var wide = groups.reduce(function (m, g) { return m + g.tiles.length; }, sub ? 1 : 0);
    var h = groups.map(function (g) { return '<div class="fsg' + (g.yours ? " yours" : "") + '"><p class="fsh">' + esc(g.name) + '</p><div class="fsr">' + g.tiles.map(function (t) { return t.h; }).join("") + "</div></div>"; }).join("") || '<p class="fsnone">No ' + (tab === "blds" ? "buildings" : "units") + " yet</p>";
    var tb = function (k, name, dot) { return '<button type="button" role="tab" data-fstab="' + k + '" aria-selected="' + (tab === k) + '"' + (dot ? ' title="' + esc(dot) + '"' : "") + ">" + name + "<b" + bump(k) + ">" + n[k] + "</b>" + (dot ? '<i class="fsdot" aria-hidden="true"></i>' : "") + "</button>"; };
    stripEl.innerHTML = '<div class="fstabs" role="tablist" aria-label="Under the map">' + tb("units", "Units", tab === "blds" && open ? "Some units wait on you" : "") + tb("blds", "Buildings") + "</div>" +
      '<div class="fscols ' + tab + '" data-tab="' + seen1 + '" style="--n:' + Math.max(1, wide) + ";--g:" + (groups.length + (sub ? 1 : 0)) + '">' +
      (sub ? '<button type="button" class="fsback" data-fsub=""><i aria-hidden="true">&#8249;</i><b>All units</b></button>' : "") + h + "</div>";
    cols = stripEl.querySelector(".fscols"); cols.scrollLeft = at;
    cols.classList.toggle("fsmore", cols.scrollWidth > cols.clientWidth + 2);
  }
  /* A slot of several units, pointed at: where each one is and whether it has its orders */
  function slotCard(sd, t) {
    var g = st(), us = g.units.filter(function (u) { return u.alive && u.side === sd && u.type === t; }), d = U[t], where = function (u) { return u.aboard ? "Aboard " + ((unit(u.aboard) || {}).label || "an airlifter") : u.x == null ? "" : (E.baseAt(g, u.x, u.y) || {name: sec([u.x, u.y])}).name; };
    return '<section class="card ucard sel bdet cellc"><div class="uhead">' + seatPic(thumb(t, sd), d.seat) + '<div class="uht"><b>' + esc(typeName(t)) + jobTag(t) + "</b><small>" + us.length + ' units</small></div></div><div class="bunits">' + us.map(function (u) {
      return '<div class="cp-row ' + sd + '">' + thumb(lookOf(u), sd) + '<span class="cp-t"><b>' + esc(u.label) + '</b><small class="cp-s">' + esc(where(u).replace(/^the /, "The ") + (ctl(u) !== "mine" || u.aboard ? "" : E.damaged(u) ? ", heading home" : ordered(u) ? ", orders set" : ", no orders yet")) + "</small></span></div>"; }).join("") + "</div></section>";
  }
  /* While a day plays back, a new unit or building joins the strip only once its own event has played. */
  function stripHold(sd) {
    var q = lateEvents() && ui.late, was = {}, due = q ? q.all.filter(function (e) { return e.side === sd && (e.k === "arrive" || e.k === "build") && q.done.indexOf(e) < 0; }) : [];
    if (due.length) ui.before.units.forEach(function (u) { was[u.id] = 1; });
    return {
      unit: function (u) { return !was[u.id] && due.some(function (e) { return e.k === "arrive" && (e.text || "").indexOf(" " + u.label + " arrives") >= 0; }); }
    };
  }
  function stripTick() { if (stripEl && stripEl.isConnected) { var sd = cfg.side(); drawStrip(sd && O() ? sd : null); } }
  function unitList(sd) {
    var h = '<div class="ugrps">';
    E.SEATS.forEach(function (s) {
      if (s.id === "JFACC") return;
      var us = seatUnits(sd, s.id);
      if (!us.length) return;
      var yours = us.some(function (u) { return ctl(u) === "mine"; });
      h += '<div class="ugrp' + (yours ? " yours" : "") + '"><p class="cgh">' + esc(s.name.split(" /")[0]) + (yours ? ' <span class="ytag">Yours</span>' : cfg.seatNote ? cfg.seatNote(s.id) : "") + '</p><div class="ugt">' + us.map(function (u) {
        var o = (O() && O().units[u.id]) || {}, d = U[u.type], bits = [];
        if (o.to) bits.push("to " + sec(o.to));
        if (o.strike) bits.push("strike " + sec([o.strike.x, o.strike.y])); if (o.salvo) bits.push("missiles " + sec([o.salvo.x, o.salvo.y]));
        if (o.drop) bits.push("infantry"); if (o.op) bits.push("builds an Outpost"); if (o.site) bits.push("builds the " + B[o.site].name); if (o.fix) bits.push("makes repairs"); if (o.fire) bits.push("DF-26 " + sec([o.fire.x, o.fire.y])); if (d.kind === "decoy") bits.push(u.looks ? "looks like " + U[u.looks].short : "Lock in its look"); if (d.sam && u.type !== "decoy") bits.push(E.SAM_MODES[E.samMode({mode: o.mode || u.mode})].name);
        var has = ordered(u), c2 = ctl(u), art = unitArt(lookOf(u), sd);
        var badge = c2 === "mine" ? (has ? '<i class="cts">✓ Orders</i>' : '<i class="cts q">No orders</i>') : "";
        return '<button type="button" class="ct unit' + (ui.sel === u.id ? " on" : "") + (c2 === "other" ? " other" : "") + '" data-sel="' + u.id + '">' +
          '<span class="ctp">' + (art ? img(art, "", "") : '<span class="noart">' + icon(u.type, sd) + "</span>") + badge + '</span><span class="ctn"><span class="uic ' + sd + '">' + icon(lookOf(u), sd) + "</span>" + esc(u.label) + "</span></button>";
      }).join("") + "</div></div>";
    });
    return h + "</div>";
  }

  /* Every buy waits for its approver (A4/A7 buildings, A5/A9 research, JFACC the rest), even when the approver
     added it: it still confirms it on its Approval/Denial card. */
  function autoOk() {
    /* practice with one seat: a stand-in approver approves what that seat asks for */
    var sd = cfg.side(), o = O(); if (!sd || !o || !(canTeam("approve") || (cfg.autoApprove && ["JFACC", "A4/A7", "A5"].some(function (q) { return cfg.autoApprove(q); })))) return;
    var seen = ui.okSeen = ui.okSeen || {}, ap = o.approve = o.approve || {}, add = false;
    E.spendsOf(st(), sd, o).forEach(function (x) {
      if (seen[x.key]) return; seen[x.key] = true;
      /* what the approver adds itself still waits on its own Approval/Denial card (Captain Russell, 19 Dec 2026);
         only a stand-in for a seat nobody plays approves by itself */
      if (!(cfg.autoApprove && cfg.autoApprove(x.by))) return;
      var own = x.buy ? E.allBuys(o).some(function (q) { return q.b.id === x.key && canTeam(q.f); })
        : /^(drop|op|site|fix):/.test(x.key) ? mine(unit(x.key.split(":")[1])) : /^(sat|mark):/.test(x.key) ? canTeam(x.act) : false;
      if (own && !ap[x.key]) { if (E.approveBlock(st(), sd, o, x)) { seen[x.key] = false; return; } ap[x.key] = true; add = true; }
    });
    if (add) changedTeam("approve");
  }
  /* The JFACC's answer on a spend: true approved (locked in), false denied, undefined waiting. */
  function okOf(key) { var ap = (O() || {}).approve || {}; return ap[key]; }
  function okNote(key) { var v = okOf(key); return v === true ? " <small class=\"okk\">" + "approved" + ", locked in</small>" : v === false ? " <small class=\"okd\">JFACC denied</small>" : ""; }
  /* Denied spends are removed from the screens that own them (Captain Russell, 14 Dec 2026). */
  function dropDenied() {
    var o = O(), ap = o && o.approve; if (!ap || locked()) return;
    Object.keys(E.BUY_FIELD).forEach(function (k) { var f = E.BUY_FIELD[k]; if (!canTeam(f) || !o[f] || !o[f].length) return;
      var keep = o[f].filter(function (b) { return ap[b.id] !== false; }); if (keep.length !== o[f].length) { o[f] = keep; changedTeam(f); } });
    Object.keys(o.units || {}).forEach(function (id) { var c = o.units[id], u = unit(id), ch = false; if (!c || !mine(u)) return;
      ["drop", "op", "site", "fix"].forEach(function (k) { if (c[k] && ap[k !== "drop" ? E.buildKey(st(), id, c) : E.spendKey(k, id)] === false) { delete c[k]; ch = true; } }); if (ch) changedUnit(id); });
    if (canTeam("mark") && marks().some(function (id) { return ap[E.spendKey("mark", id)] === false; })) { o.mark = marks().filter(function (id) { return ap[E.spendKey("mark", id)] !== false; }); changedTeam("mark"); }
    if (canTeam("sat") && !E.satUsed(st(), cfg.side())) E.satAims(o).forEach(function (q) { if (ap[q.key] === false) { o[q.f] = null; changedTeam(q.f); } });
  }
  function redraw() { prevKey = ""; hideTip(); autoOk(); dropDenied(); satFire(); drawMap(); drawPanel(); if (tt && tt.open) ttDraw(); if (cfg.after) cfg.after(); }

  /* Map pins (Captain Russell, 19 Dec 2026): anyone on the staff drops a pin in their seat color (Drop pin or
     the P key, then a right click; or Alt + right click), every screen on the side shows it at once, and it fades after
     a few seconds. A left click puts the pin away, like any other pick (Captain Russell, 25 Dec 2026). Drawing only. */
  var pinMode = false, pinBtn = null;
  function pinCell(x, y) { return els.map.querySelector('.cell[data-x="' + x + '"][data-y="' + y + '"]'); }
  function setPinMode(on) { pinMode = !!on; els.map.classList.toggle("pinning", pinMode); if (pinBtn) { pinBtn.setAttribute("aria-pressed", String(pinMode)); pinBtn.classList.toggle("on", pinMode); } hideTip(); if (pinMode) { satPreview(null); rangeAim(null); } }
  function dropPin(x, y) { setPinMode(false); if (!E.inBoard || E.inBoard(x, y)) { ui.showPin(x, y, cfg.pinSeat ? cfg.pinSeat() : "JFACC", cfg.pinName ? cfg.pinName() : ""); cfg.pin(x, y); } }
  ui.showPin = function (x, y, seat, name) {
    var c = pinCell(x, y), host = els.map.closest(".mapcol") || els.map.parentNode; if (!c || !host) return;
    var p = placePin(makePin(x, y, seat, name), host, c);
    setTimeout(function () { p.classList.add("out"); }, PIN_MS);
    setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, PIN_MS + 1200);
  };
  if (cfg.pin) {
    var mc = els.map.closest(".mapcol") || els.map.parentNode;
    if (mc) { pinBtn = document.createElement("button"); pinBtn.type = "button"; pinBtn.className = "btn sm pinbtn"; pinBtn.setAttribute("aria-pressed", "false");
      pinBtn.title = "P, or Alt + right click a tile"; pinBtn.innerHTML = "&#128205; Drop pin";
      pinBtn.addEventListener("click", function () { setPinMode(!pinMode); });
      if (getComputedStyle(mc).position === "static") mc.style.position = "relative";
      mc.appendChild(pinBtn); }
  }
  els.map.addEventListener("click", function (e) {
    /* a base's tag is only a label: a click on its cell opens the base card (Captain Russell, 21 Dec 2026) */
    var c = e.target.closest(".cell");
    /* a left click cancels the pin; a tap or the keyboard, with no right click, still drops it */
    if (cfg.pin && pinMode) { e.preventDefault(); if (c && (lastTouch || e.detail === 0)) dropPin(+c.dataset.x, +c.dataset.y); else setPinMode(false); return; }
    /* a click on the map off every cell deselects (Captain Russell, 21 Dec 2026) */
    if (!c) { if (!ui.pick && somethingPicked()) { closePicker(); only(""); redraw(); } return; }
    onCell(+c.dataset.x, +c.dataset.y, [e.clientX, e.clientY], lastTouch || e.detail === 0); });
  els.map.addEventListener("contextmenu", function (e) {
    var c = e.target.closest(".cell"); if (!c) return;
    e.preventDefault(); lastTouch = false; closePicker();
    if (cfg.pin && (pinMode || e.altKey)) return dropPin(+c.dataset.x, +c.dataset.y);
    if (look()) return lookNo();
    var pk = ui.pick || rePick();
    if (pk && cfg.side()) { ui.pick = pk; hideTip(); return onCell(+c.dataset.x, +c.dataset.y, null, true); }
    if (locked()) return;
    command(+c.dataset.x, +c.dataset.y, e.shiftKey);
  });
  els.map.addEventListener("pointerdown", function (e) { lastTouch = e.pointerType === "touch" || e.pointerType === "pen"; });
  /* While the A2 aims the satellite, the 7 (or 19) cells it would photograph follow the pointer
     (Captain Russell, 13 Dec 2026). */
  var prevKey = "";
  /* what a right click would aim: the pick in hand, or the satellite or Track and Target simply selected, exactly as the
     cursor tip says it (Captain Russell, 25 Dec 2026: the tip offered to aim with no area shown) */
  function aimKind() { return ui.pick || rePick(); }
  function pickBox(x, y) {
    var sd = cfg.side(), k = sd && aimKind(); if (k !== "sat" && k !== "mark") return null;
    /* already aimed there: the map shows that area itself */
    if (k === "mark") { var tf = trackAt(x, y); return tf ? [tf.id] : null; }
    if (E.satAims(O()).map(function (q) { return q.at; }).some(function (q) { return q[0] === x && q[1] === y; })) return null;
    return E.satBox(st(), sd, [x, y]);
  }
  function satPreview(c) {
    var box = c ? pickBox(+c.dataset.x, +c.dataset.y) : null, k = box ? aimKind() + box.join() : "";
    var g = els.map.querySelector(".ov .satp"); if (!g || (k === prevKey && !g.innerHTML === !box)) return; prevKey = k;   /* a redraw empties it */
    g.innerHTML = !box ? "" : aimKind() === "mark" ? markSvg(box[0]) : satSvg(box);
  }
  els.map.addEventListener("mousemove", function (e) { if (lastTouch) return; var c = e.target.closest(".cell"); if (!pinMode) { satPreview(c); rangeAim(c, e.shiftKey); } showTip(c, e); hoverRead(c); coordHover(c); });
  els.map.addEventListener("mouseleave", function () { satPreview(null); hideTip(); rangeAim(null); coordHover(null); });
  function onClick(e) {
    var tm = e.target.closest && e.target.closest("abbr.term");
    if (tm && root.SFGuide) { var sd0 = cfg.side(); root.SFGuide.open(cfg.guideSeats ? cfg.guideSeats() : [], sd0 || "usa"); return; }
    var t = e.target.closest("[data-act],[data-sel]"); if (!t || t.tagName === "SELECT" || t.type === "checkbox" || t.disabled) return;
    if (t.dataset.sel && ui.sel === t.dataset.sel && t.classList.contains("fst")) { only(""); return redraw(); }
    if (t.dataset.sel) { if (unitAction(t.dataset.sel)) return selectUnit(t.dataset.sel); only("unit"); ui.sel = t.dataset.sel; ui.pick = null; ui.ground = null; return redraw(); }
    var act = t.dataset.act, val = t.dataset.val, u = ui.sel ? unit(ui.sel) : null;
    if (act === "baseclose") { only(""); ui.pick = null; return redraw(); }
    if (look() && LOOK_ACTS.indexOf(act) >= 0) return lookNo();
    if (act === "ctab") {
      /* Picking the Upgrades / Build / Main effort action (its card or its tab) lights the card and the bottom box
         together (Captain Russell, 14 Dec 2026: a visible sign of what is selected); the card again puts it down. */
      var fromCard = !!t.closest(".acard"), act2 = val === "build" || val === "focus";
      if (fromCard && ui.atab === val) { ui.atab = null; return drawPanel(); }
      if (act2) { only("atab"); ui.atab = val; } else ui.atab = null;
      ui.ctab = val; return redraw(); }
    if (act === "mepick") { var mw = !!ui.mePick; only("me"); ui.mePick = !mw; ui.fview = mw ? null : (O().mainEffort || null); return redraw(); }
    if (act === "melock") { if (canTeam("meLock") && O().mainEffort && !locked()) { O().meLock = true; changedTeam("meLock"); } return redraw(); }
    if (act === "focus") {
      only("focus"); ui.fview = val || null; if (els.sel) ui.mePick = true;
      if (look() || !canTeam("mainEffort") || O().meLock) return drawPanel();
      O().mainEffort = val || null; changedTeam("mainEffort"); return redraw();
    }
    if (act === "fdopen") { ttToggle(!(tt.open && ttDock() && tt.tab !== "tree"), null, "buy"); return; }
    if (act === "inject" && val) { var iw = ui.inj === val; ui.pick = null; only("inj"); ui.inj = iw ? null : val; return redraw(); }   /* with no card named it is the White Cell's Release button, which the page answers */
    if (act === "apick") { var was = ui.act === val; only("act"); ui.act = was ? null : val;
      if (ui.act === "mark" && canTrack() && tracksLeft() > 0 && !look() && view().enemies.some(canAdd)) ui.pick = "mark";   /* a track to spare: straight to the map */
      return redraw(); }
    if (act === "bpick") { var bw = ui.buy && ui.buy.item === val; only("buy"); ui.buy = {item: bw ? "" : val, at: "", unit: ""}; ui.ctab = "build"; return drawPanel(); }
    if (act === "drop" && u && mine(u) && !locked()) { if (okOf(E.spendKey("drop", u.id)) != null) return redraw(); var od = ord(u.id); if (od.drop) delete od.drop; else od.drop = true; fitOrders(u, od);
      changedUnit(u.id); return redraw(); }
    /* pick a building on the team's card, then right click a lit tile */
    if (act === "buildopen" && u && mine(u) && !locked()) return ttToggle(true, null, "site");
    if (act === "site" && u && mine(u) && !locked()) { var sw = ui.pick === "site" && ui.siteK === val; ui.pick = sw ? null : "site"; ui.siteK = sw ? null : val; return redraw(); }
    if (act === "siteclear" && u && mine(u) && !locked()) { var oe = ord(u.id); delete oe.op; delete oe.site; delete oe.to; ui.pick = null; changedUnit(u.id); return redraw(); }
    if (act === "makebuy" && !locked()) { var mi = "unit:" + val, mf = myBuyField(mi); if (!mf || E.makeLeft(st(), cfg.side(), val, t.dataset.id, O()) < 1) return redraw();
      O()[mf] = (O()[mf] || []).concat([{id: newId(), item: mi, at: t.dataset.id}]); if (root.SFSound) SFSound.play("order", {}); changedTeam(mf); return redraw(); }
    if (act === "fix" && u && mine(u) && !locked()) { var of2 = ord(u.id); if (okOf(E.buildKey(st(), u.id, {fix: true, to: of2.to})) != null) return redraw(); if (of2.fix) delete of2.fix; else { of2.fix = true; delete of2.op; delete of2.site; } changedUnit(u.id); return redraw(); }
    if (act === "modelock" && u && mine(u) && !locked() && !E.postureLocked(st(), u)) { var om = ord(u.id); om.mode = om.mode || E.samMode(u); om.modeLock = true; changedUnit(u.id); return redraw(); }
    if (act === "lift" && u && mine(u) && !locked()) { var ol = ord(u.id), ls = E.loadList(ol.lift), li = ls.indexOf(val); if (li >= 0) ls.splice(li, 1); else ls.push(val); setLift(ol, ls); changedUnit(u.id); return redraw(); }
    if (act === "load" && u && mine(u) && !locked() && E.cargoRoom(st(), u)) {
      /* picks toggle up to the airlifter's spaces; the oldest ones make way when a new pick needs the room */
      var oc = ord(u.id), lq = unit(val), cur = E.loadList(oc.load).filter(function (id) { var q = unit(id); return q && !q.aboard; });
      if (!lq || lq.aboard) return;
      delete oc.loadLock;   /* an earlier load is locked in; this pick waits for its own */
      var at = cur.indexOf(val); if (at >= 0) cur.splice(at, 1); else {
        if (mine(lq) && O().units[val] && Object.keys(O().units[val]).length) { O().units[val] = {}; changedUnit(val); }   /* boarding replaces its own orders */
        cur.push(val); while (cur.length > 1 && E.spacesOf(cur.map(unit)) > E.cargoRoom(st(), u)) cur.shift(); }
      if (cur.length) oc.load = cur; else delete oc.load;
      changedUnit(u.id); return redraw(); }
    if (act === "loadlock" && u && mine(u) && !locked() && E.cargoRoom(st(), u) && ord(u.id).load) { var ok2 = ord(u.id); ok2.loadLock = true; changedUnit(u.id); return redraw(); }
    if (act === "unload" && u && mine(u) && !locked()) { var oU = ord(u.id); delete oU.load; delete oU.loadLock; delete oU.lift; delete oU.drop; oU.unload = val; changedUnit(u.id); return redraw(); }
    if (act === "tank" && u && mine(u) && !locked() && U[u.type].refuel) { var ot = ord(u.id), tl = (ot.tank || []).slice(), ti = tl.indexOf(val);
      if (ti >= 0) tl.splice(ti, 1); else if (tl.length < E.tankCap(st(), u.side, u) && !plannedTanker(val)) tl.push(val);
      if (tl.length) ot.tank = tl; else delete ot.tank; changedUnit(u.id); return redraw(); }
    if (act === "reload" && val) u = unit(val);   /* the A4/A7's bomber card names the bomber */
    if (act === "reload" && u && canTeam("reload")) { var rl = (O().reload || []).slice(), ri = rl.indexOf(u.id); if (ri >= 0) rl.splice(ri, 1); else if (rl.length < E.reloadsFor(st(), u.side)) rl.push(u.id); O().reload = rl; changedTeam("reload"); return redraw(); }
    var unitActs = ["hold", "loadout", "task", "mode", "n", "clear-strike", "clear-salvo", "clear-fire", "clear"];
    if (unitActs.indexOf(act) >= 0 && mine(u)) {
      var o = ord(u.id);
      if (act === "hold") { delete o.to; fitOrders(u, o); }
      if (act === "loadout") { o.loadout = val; if (val !== "strike") delete o.strike; }
      if (act === "task" && E.TASKS[val]) o.task = val;
      if (act === "mode") { if (E.postureLocked(st(), u)) return redraw(); o.mode = val; }
      if (act === "n") o.salvo.n = +val;
      if (act === "clear-strike") delete o.strike;
      if (act === "clear-salvo") delete o.salvo;
      if (act === "clear-fire") delete o.fire;
      if (act === "clear") delete O().units[u.id];
      changedUnit(u.id); return redraw();
    }
    if (act === "dlook" && mine(u) && E.plainDecoy(u)) { ord(u.id).looks = val; changedUnit(u.id); return redraw(); }
    if (act === "dlock" && mine(u) && E.plainDecoy(u) && ord(u.id).looks) { ord(u.id).looksLock = true; changedUnit(u.id); return redraw(); }
    if (act === "aimat" && mine(u)) { var oq = ord(u.id), kq = oq.strike ? "strike" : oq.salvo ? "salvo" : "fire"; if (oq[kq]) { oq[kq].target = val; changedUnit(u.id); } return redraw(); }
    if (act === "pick-strike" || act === "pick-salvo" || act === "pick-fire") { if (mine(u)) ui.pick = ui.pick === act.slice(5) ? null : act.slice(5); return redraw(); }
    if (act === "track" && canTrack() && foe(val) && canAdd(foe(val))) { ui.pick = null; addMark(val); return redraw(); }
    if (act === "markclear" && canTeam("mark") && !locked() && !E.markOk(O(), val)) { ui.pick = null; ui.mkAt = null; O().mark = marks().filter(function (id) { return id !== val; }); changedTeam("mark"); return redraw(); }
    if (act === "addbuy" && ui.buy && canBuyItem(ui.buy.item)) { var bf = myBuyField(ui.buy.item); O()[bf] = (O()[bf] || []).concat([buyEntry()]); ui.buy = {item: "", at: "", unit: ""}; changedTeam(bf); return redraw(); }
    if (act === "unbuy" && (O().approve || {})[t.dataset.id]) return redraw();   /* approved: locked in */
    if (act === "unbuy") { var uq = E.allBuys(O()).filter(function (q) { return q.b.id === t.dataset.id; })[0];
      if (uq && canTeam(uq.f)) { O()[uq.f] = O()[uq.f].filter(function (b) { return b.id !== t.dataset.id; }); changedTeam(uq.f); } return redraw(); }
    /* Approve / Deny is a choice first, then Confirm: approved is locked in, denied is removed (Captain Russell, 14 Dec 2026) */
    if (act === "okpick" && canTeam("approve") && !locked()) { var pp = ui.okPend = ui.okPend || {}, k0 = t.dataset.id, x0 = E.spendsOf(st(), cfg.side(), O()).filter(function (x) { return x.key === k0; })[0]; if (!x0 || !decides(x0.by) || (O().approve || {})[k0] != null) return redraw(); if (t.dataset.v === "ok" && pp[k0] !== "ok" && E.approveBlock(st(), cfg.side(), O(), x0, pendCost(st(), cfg.side(), O(), k0))) return redraw(); pp[k0] = pp[k0] === t.dataset.v ? undefined : t.dataset.v; if (!pp[k0]) delete pp[k0]; return redraw(); }
    if (act === "okconfirm" && canTeam("approve") && !locked()) { var ap = O().approve = O().approve || {}, pq = ui.okPend || {}, n0 = 0;
      E.spendsOf(st(), cfg.side(), O()).forEach(function (x) { if (ap[x.key] != null || !pq[x.key] || !decides(x.by)) return; if (pq[x.key] === "ok" && E.approveBlock(st(), cfg.side(), O(), x)) return; ap[x.key] = pq[x.key] === "ok"; n0++; });
      ui.okPend = {}; if (n0) { changedTeam("approve"); dropDenied(); } return redraw(); }
    if (act === "bview") { var same = ui.bview && ui.bview.id === t.dataset.id; ui.pick = null; only("bview"); ui.bview = same ? null : {id: t.dataset.id}; return redraw(); }
    /* the A5/A9 picks a talent: at once and for good (Captain Russell, 25 Dec 2026) */
    if (act === "learn" && canTeam("learn") && !learnWait() && !E.learnWhy(st(), cfg.side(), val)) { O().learn = [val]; changedTeam("learn"); redraw(); return ttDraw(); }
    if (act === "cyask") { ui.cyask = !ui.cyask; return redraw(); }
    if (act === "cygo" && canTeam("cyber") && !locked() && ui.cyask && E.cyberReady(st(), cfg.side())) { ui.cyask = false; O().cyber = true; changedTeam("cyber"); return redraw(); }
    if (act === "allypick") { ui.ally = ui.ally === val ? null : val; return redraw(); }
    if (act === "allygo" && canTeam("ally") && !locked() && ui.ally) { O().ally = ui.ally; ui.ally = null; changedTeam("ally"); return redraw(); }
    if (act === "restree") return ttToggle(!(tt.open && tt.tab === "tree"), null, "tree");
    if (act === "ccat") { ui.ccat[t.dataset.tab] = val; if (t.dataset.tab === "build") ui.buy = {item: "", at: "", unit: ""}; return drawPanel(); }
    if (act === "askbuy" && cfg.request) { cfg.request(buyEntry()); ui.buy = {item: "", at: "", unit: ""}; return redraw(); }
    if ((act === "reqbuy" || act === "reqdrop") && cfg.requestDone) {
      var q = (cfg.requests() || []).filter(function (r) { return r.id === t.dataset.id; })[0];
      if (!q || !canBuyItem(q.item)) return;
      if (act === "reqbuy") { var rf = myBuyField(q.item), e2 = {id: newId(), item: q.item}; if (q.at) e2.at = q.at; if (q.unit) e2.unit = q.unit; O()[rf] = (O()[rf] || []).concat([e2]); changedTeam(rf); }
      cfg.requestDone(t.dataset.id); return redraw();
    }
    if (act === "pick-sat" && canTeam("sat") && !satLocked()) { ui.aim = null; var pf = val === "sat2" ? "sat2" : "sat"; if (ui.pick === "sat" && satOpen() === pf) { ui.pick = null; ui.satF = null; } else { ui.pick = "sat"; ui.satF = O()[pf] ? pf : null; } return redraw(); }
    if (act === "aimdrop") { ui.aim = null; return redraw(); }
    if (act === "satclear" && canTeam("sat") && !locked()) { var sf = val === "sat2" ? "sat2" : "sat", so = O()[sf]; if (so && okOf(E.spendKey("sat", so)) !== true && !E.satUsed(st(), cfg.side())) { O()[sf] = null; ui.satF = null; changedTeam(sf); } return redraw(); }
    if (act === "posture" && canTeam("posture")) { O().posture = O().posture || {}; O().posture[t.dataset.base] = val; changedTeam("posture"); return redraw(); }
    /* the COA button draws the locked-in COA over the live map, its steps in the selection box (22 Dec 2026) */
    if (act === "p-read" && cfg.coaCard) { cfg.onPanel(act, t); var cv = cfg.coaOn(); if (cv || ui.coav) only(""); ui.coav = cv; return redraw(); }
    if (cfg.onPanel) cfg.onPanel(act, t);
  }
  function onChange(e) {
    if (look() && ["drop", "bat", "bunit"].indexOf(e.target.dataset.act) >= 0) { lookNo(); return redraw(); }
    var t = e.target, act = t.dataset.act, u = ui.sel ? unit(ui.sel) : null;
    if (act === "drop" && u && okOf(E.spendKey(act, u.id)) != null) return redraw();   /* decided by the JFACC */
    if (act === "drop" && mine(u)) { if (t.checked) ord(u.id).drop = true; else delete ord(u.id).drop; changedUnit(u.id); }
    else if (act === "bat") { ui.buy.at = t.value; }
    else if (act === "bunit") { ui.buy.unit = t.value; }
    else if (cfg.onPanel) { cfg.onPanel(act, t); return; }
    redraw();
  }
  [els.panel, els.sel, els.cmd, stripEl].forEach(function (el) { if (el) { el.addEventListener("click", onClick); el.addEventListener("change", onChange); } });
  /* the locked-in COA badge left of the Victory Points draws the COA over the live map (Captain Russell, 22 Dec 2026) */
  var coaTopEl = document.getElementById("coaTop"); if (coaTopEl && !coaTopEl._wired) { coaTopEl._wired = true; coaTopEl.addEventListener("click", onClick); }
  document.addEventListener("toggle", function (e) { if (e.target.classList && e.target.classList.contains("afold")) ui.basesOpen = e.target.open; }, true);
  document.addEventListener("keydown", function (e) {
    var tg = e.target, typing = tg && (tg.tagName === "INPUT" || tg.tagName === "SELECT" || tg.tagName === "TEXTAREA" || tg.isContentEditable);
    if (e.key === "Escape" && tt.open && ttLook()) { e.preventDefault(); e.stopImmediatePropagation(); return ttToggle(false); }
    if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && ttLook() && (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "t" || e.key.toLowerCase() === "m")) { e.preventDefault(); return ttToggle(null, null, e.key.toLowerCase() === "m" ? "tree" : "buy"); }
    if (!els.map.offsetParent || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && tt.open) { ttToggle(false); var fb = document.querySelector(tt.tab === "tree" ? "[data-act='restree']" : "[data-act='fdopen']"); if (fb) fb.focus(); return; }
    if (!typing && (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "t")) { e.preventDefault(); return ttToggle(!(tt.open && tt.tab !== "tree"), null, "buy"); }
    if (!typing && !ttLook() && e.key.toLowerCase() === "m") { e.preventDefault(); return ttToggle(!(tt.open && tt.tab === "tree"), null, "tree"); }
    if (e.key === "Escape" && pickEl) { closePicker(); return; }
    if (e.key === "Escape" && pinMode) { setPinMode(false); return; }
    if (e.key === "Escape") { if (ui.pick) ui.pick = null; else if (somethingPicked()) only(""); else if (ui.fsub) ui.fsub = null; else return; hideTip(); return redraw(); }
    if (!typing && e.key.toLowerCase() === "p" && cfg.pin) { e.preventDefault(); return setPinMode(!pinMode); }
    if (typing || locked()) return;
    var k = e.key.toLowerCase(), u = ui.sel ? unit(ui.sel) : null;
    if (k === "n") { e.preventDefault(); return nextUnit(e.shiftKey ? -1 : 1); }
    if (look()) return;
    if (k === "h" && mine(u) && O().units[u.id]) { delete O().units[u.id].to; fitOrders(u, O().units[u.id]); changedUnit(u.id); return redraw(); }
    if ((e.key === "Delete" || e.key === "Backspace") && mine(u) && O().units[u.id]) { e.preventDefault(); delete O().units[u.id]; changedUnit(u.id); return redraw(); }
  });

  /* On the desktop game screen the window covers only the map, and the picked item is explained in the selection box at
     the left like everything else (Captain Russell, 22 Dec 2026). In the planning room, on the White Cell console and on
     a phone it is still a pop-up with its own detail pane, since the selection box isn't on screen there.
     Force Development (Captain Russell, 19 Dec 2026; first called the Tech tree): every building and unit in one window over
     the map, one row per seat's building: the buildings at the left, the units each one makes at the right. Units are
     asked for here or on their building's own card; engineers put up the buildings (27 Dec 2026), so a building's tile only
     shows its card. A tap picks a tile, outlines what it needs and what it unlocks (dashed gold), and the detail box
     explains it. Opened by its action card or the F key (T too). The same window shows Modernization (tt.tab "tree") and
     the engineers' Build window (tt.tab "site"). */
  var tt = {open: false, side: null, pick: null, el: null, btn: null};
  var TT_ROOTS = ["main", "amh", "isr", "sqops", "adsite"];   /* the Main Base, then DIRMOBFOR, A2, A3, A4/A7 (27 Dec 2026) */
  /* the column heads: name, approver, picture (the old munitions resupply and surge sortie photos, 19 Dec 2026) */
  var TT_HEAD = [["Buildings", "A4/A7"], ["Units", "JFACC"]];
  function ttSide() { return cfg.side() || tt.side || "usa"; }
  /* the tree on show: this side's, or the enemy's (its picks stay hidden) */
  /* in the planning room the tree reads the plan, so the first talent shows as soon as it is locked in */
  function trSt() { return document.querySelector("dialog[open] .planroom") && cfg.tree && cfg.tree() || st(); }
  function trSide() { return cfg.side() && tt.foe ? E.OTHER[cfg.side()] : ttSide(); }
  /* who holds a seat: the cadet's face when one is signed in, a robot when the computer plays it, else the seat's own icon (Captain Russell, 20 Dec 2026) */
  function seatWho(sd, id, px) {
    var f = cfg.seatFace ? cfg.seatFace(sd, id, px) : "";
    return '<span class="swho" style="--sz:' + px + 'px">' + (f || img(seatArt(id), "", "")) + "</span>";
  }
  function seatLong(id) { return SEAT_NAME[id] || id; }
  function ttOrders() { try { return O() || null; } catch (e) { return null; } }
  function ttLeft(sd) {
    if (!cfg.side() || !ttOrders()) return null;
    var V = E.validate(st(), sd, O()); return {sup: (st().supply[sd] || 0) - V.spend};
  }
  function ttState(sd, c, left) {
    var kind = c.item.split(":")[0], k = c.item.slice(c.item.indexOf(":") + 1);
    var ls = listState(c.item, ttOrders()); if (ls) return ls;
    if (kind === "bld") { var nb = builtOf(sd, k).length; if (nb) return ["built", "✓ Built" + (nb > 1 ? " ×" + nb : "")];
      if (ownBlds(sd).some(function (b) { return b.kind === k; })) return ["doing", "Going up"]; }
    if (c.locked) return ["lockd", ""];
    var have = "";
    if (kind === "unit") { var nu = st().units.filter(function (u) { return u.alive && u.side === sd && u.type === k; }).length; if (nu) have = "Have " + nu; }
    if (left && c.cost > left.sup) return ["poor", have];
    return ["open", have];
  }
  /* the starting building a tile's row belongs to */
  function ttRoot(c) { var k = c.item.indexOf("bld:") === 0 ? c.item.slice(4) : c.needs, n = 0; if (k === "outpost") return "main"; if (k === "datalink" || k === "radar") return "isr";   /* the A2's row, though they need nothing first (27 Dec 2026) */ if (!k && c.item.indexOf("unit:") === 0 && U[c.item.slice(5)].needs === "main") return "main"; while (k && B[k] && B[k].needs && n++ < 9) k = B[k].needs; return k || ""; }
  function ofMain(c) { return c.item.indexOf("unit:") === 0 && U[c.item.slice(5)].needs === "main"; }
  function ttRel(cat) {
    var p = cat.filter(function (q) { return q.item === tt.pick; })[0], rel = {};
    if (tt.pick === "base:main") cat.forEach(function (q) { if (ofMain(q)) rel[q.item] = "opens"; });
    if (!p) return rel;
    var k = p.needs, n = 0; while (k && n++ < 9) { rel["bld:" + k] = "need"; k = B[k] && B[k].needs; }
    if (p.also) rel["bld:" + p.also] = "need";
    if (p.item.indexOf("bld:") === 0) { var kk = p.item.slice(4); cat.forEach(function (q) { if (q.needs === kk || q.also === kk) rel[q.item] = "opens"; }); }
    return rel;
  }
  /* what still locks an item: a talent (the DF-26) or a building */
  function lockName(c) { if (c.needs === "main") return ""; var tl = E.talentOf(c.item); return tl && !E.has(st(), ttSide(), tl) ? "the " + UPG[tl].name + " talent in Modernization" : E.an((B[E.missingOf(st(), ttSide(), c.item) || c.needs] || {}).name || ""); }
  function ttTile(sd, c, left, rel) {
    var s2 = ttState(sd, c, left), kind = c.item.split(":")[0], r = rel[c.item];
    return ctile({act: "ttpick", val: c.item, art: img(itemArt(c.item, sd), "", ""), ico: kind === "unit" ? icon(c.item.slice(5), sd) : "", name: c.name, bare: true, uniq: c.item === "bld:outpost" ? opTag(sd) : kind === "bld" && !!B[c.item.slice(4)].one, cost: c.cost,   /* cost at the bottom right (Captain Russell, 22 Dec 2026) */
      state: s2[0], badge: s2[1].replace(/^✓.*/, "✓").replace("Have ", "×"), on: tt.pick === c.item, attrs: r ? ' data-rel="' + r + '"' : "",
      title: c.name + (kind === "bld" && B[c.item.slice(4)].one ? ", unique" : "") + ", " + c.cost + " supply" + (s2[0] === "lockd" ? " (needs " + lockName(c) + ")" : s2[0] === "poor" ? " (not enough supply left today)" : "")});
  }
  /* what this screen can do with the picked tile: buy it, research it, or ask the A4/A7 for it */
  /* opened from the planning room it is only there to look at: nothing is bought or asked for before day 1 (Captain
     Russell, 23 Dec 2026) */
  function ttLook() { return !!document.querySelector("dialog[open] .planroom") || look() || locked(); }
  function ttBuyable(sd, item) { return !ttLook() && !!cfg.side() && !!ttOrders() && shownCatalog(sd).some(function (q) { return q.item === item; }); }
  /* One standard card for every building, unit and research (Captain Russell, 20 Dec 2026): a big picture that fills the
     pane, the name, the cost in supply or research, who buys and who approves, then what it does in plain words, its
     numbers, what it needs and unlocks, and the buy controls last. */
  function ttDetail(sd, cat) {
    /* pointing at a tile reads it here; a click keeps it and adds the buy controls (Captain Russell, 23 Dec 2026) */
    var hov = tt.hov && tt.hov !== tt.pick ? tt.hov : null;
    if (tt.tab === "tree") { var rk = String(hov || tt.pick || ""); return rk.indexOf("upg:") === 0 ? resDetail(trSide(), rk.slice(4), !!hov) : '<div class="ttdet"><p class="tthint">Point at a talent to read it.' + (!cfg.side() || tt.foe || ttLook() ? "" : canTeam("learn") ? " Click it to pick it." : " The A5/A9 picks them.") + "</p></div>"; }
    if ((hov || tt.pick) === "base:main") return mainDetail(sd, cat, !!hov);
    var c = cat.filter(function (q) { return q.item === (hov || tt.pick); })[0];
    /* keep the picked tile in the shared buy box, so Add, Request and the place picker work on it */
    if (c && !hov && ttBuyable(sd, tt.pick) && (!ui.buy || ui.buy.item !== tt.pick)) ui.buy = {item: tt.pick, at: "", unit: ""};
    if (!c) return '<div class="ttdet"><p class="tthint">Point at a tile to read it.' + (ttLook() ? " Building opens on day 1." : cat.some(function (q) { return ttBuyable(sd, q.item); }) ? " Click a unit to make one." : "") + "</p>" +
      '<div class="clegend ttleg">' + LEG.sup + LEG.lock + LEG.list + LEG.have + "</div></div>";
    var kind = c.item.split(":")[0], k = c.item.slice(c.item.indexOf(":") + 1), s2 = ttState(sd, c, ttLeft(sd));
    var seat = rowSeat(c.item), appr = E.approverOf ? E.approverOf(c.item) : "JFACC";
    var pic = img(itemArt(c.item, sd), "", c.name) || (kind === "unit" ? '<span class="noart">' + icon(k, sd) + "</span>" : "");
    var STATE = {queued: s2[1], appr: s2[1], built: s2[1], lockd: "Locked", poor: "Not enough supply left today", open: "Available"}[s2[0]] || s2[1];
    var tx = kind === "bld" ? bldText(sd, k) : kind === "item" ? E.ITEMS[k].text : unitText(k);
    var who = function (id) { return '<span class="tdwho">' + seatWho(sd, id, 22) + esc((SEAT_NAME[id] || id).split(" /")[0]) + "</span>"; };
    var h = '<div class="ttdet std"><div class="tdpic">' + pic + "</div>" +
      '<div class="tdname"><b>' + esc(c.name) + "</b>" + (kind === "unit" ? jobTag(k) : kind === "bld" && B[k].one ? kindTag("Unique") : "") + '<span class="tdst ' + s2[0] + '">' + esc(STATE) + "</span></div>" +
      lead(tx) +
      '<div class="tdfacts"><span><small>Cost</small><em class="tdcost">' + amt(c.cost, c.res) + "</em></span>" +
      "<span><small>" + (kind === "bld" ? "For the" : "Asked by") + "</small>" + who(seat) + "</span><span><small>Approved by</small>" + who(appr) + "</span></div>";
    if (kind === "bld") h += '<div class="stiles">' + stat("Hit points", k === "outpost" ? E.BASE_HP.forward : E.BLD_HP) + "</div>" + (k === "outpost" ? '<p class="tdnote">' + opCount(sd).n + " of the " + E.OUTPOST_MAX + " you can have at a time.</p>" : "") + '<p class="tdnote">' + (builtOf(sd, k).length && !hov && ttDock() ? '<button type="button" class="btn sm go" data-act="ttgo" data-val="' + k + '">Open it</button>' : "An engineer team builds it in " + (B[k].days || 1) + (B[k].days > 1 ? " days." : " day.")) + "</p>";
    if (kind === "unit" && U[k]) h += numbers(U[k]);
    var tl = E.talentOf(c.item);
    if (tl) { var tok = E.has(st(), sd, tl); h += '<p class="blk2">Needs</p><p class="ttneed ' + (tok ? "ok" : "no") + '">' + (tok ? "✓ " : LOCK_SVG) + esc(UPG[tl].name) + " talent" + (tok ? "" : " (Modernization)") + "</p>"; }
    [c.needs, c.also].forEach(function (nk, i) { if (!nk || !B[nk]) return; var ok = builtOf(sd, nk).length; h += (tl || i ? "" : '<p class="blk2">Needs</p>') + '<p class="ttneed ' + (ok ? "ok" : "no") + '">' + (ok ? "✓ " : LOCK_SVG) + esc(B[nk].name) + (ok ? " (standing)" : " (not built yet)") + "</p>"; });
    if (kind === "bld") { var un = cat.filter(function (q) { return q.needs === k || q.also === k; });
      if (un.length) h += '<p class="blk2">Opens up</p><p class="tdtx">' + esc(un.map(function (q) { return q.name; }).join(", ")) + "</p>"; }
    if (hov) { if (ttBuyable(sd, c.item) && s2[0] === "open") h += '<p class="tdnote">Click the tile to make one.</p>'; }
    else if (ttBuyable(sd, c.item)) h += buyDetail(sd, true);
    else if (kind === "unit" && !ttLook() && cfg.side() && (s2[0] === "open" || s2[0] === "poor")) h += '<p class="tdnote">Only the ' + esc(byName(rowSeat(c.item))) + " can ask for this.</p>";
    return h + "</div>";
  }
  /* the Main Base heads the tree: every side starts with it */
  function mainTile(sd) { return ctile({act: "ttpick", val: "base:main", art: img("base-main-" + sd + ".webp", "", ""), name: "Main Base", bare: true, state: "built", badge: "✓", on: tt.pick === "base:main"}); }
  /* its card reads like every other tile's (Captain Russell, 27 Dec 2026) */
  function stat(n, v) { return '<span class="stile"><span class="sk">' + n + "</span><b>" + v + "</b></span>"; }
  function mainDetail(sd, cat, hov) {
    return '<div class="ttdet std"><div class="tdpic">' + img("base-main-" + sd + ".webp", "", "Main Base") + "</div>" +
      '<div class="tdname"><b>Main Base</b><span class="tdst built">✓ Built</span></div>' +
      lead("Makes infantry and engineer teams. If the enemy destroys it, you lose the match.") +
      '<div class="stiles">' + stat("Hit points", E.BASE_HP.main) + stat("Supply a day", SC.income.main) + stat("Build range", E.REACH.main) + "</div>" +
      '<p class="blk2">Opens up</p><p class="tdtx">' + esc(cat.filter(ofMain).map(function (q) { return q.name; }).join(", ")) + "</p>" +
      (!hov && ttDock() && !ttLook() ? '<p class="tdnote"><button type="button" class="btn sm go" data-act="ttgo" data-val="main">Open it</button></p>' : "") + "</div>";
  }
  /* on the last day a purchase arrives after the match is over, so both windows say it (full game review, 2 Jan 2027) */
  function lastDay() { var g = st(); return !g.over && g.turn >= g.turns; }
  function ttDraw() {
    if (!tt.open || !tt.el) return;
    tt.el.classList.toggle("site", tt.tab === "site");
    if (tt.tab === "site") {
      var bs = ttSide(), bu = unit(tt.unit); if (!bu) return;
      tt.el.setAttribute("aria-label", "Build");
      tt.el.innerHTML = ecx('<div class="tthead"><span class="tti">' + HAMMER + "</span><b>Build</b>" + (lastDay() ? '<span class="ttsub">Last day: ' + (E.has(st(), bs, "rapidbase") ? "only an Outpost still pays" : "nothing built now opens in time") + ".</span>" : "") + '<span class="ttleft"><span>' + amt(ttLeft(bs).sup) + '<small>supply left</small></span></span><button type="button" class="ttx" data-act="ttclose" aria-label="Close Build" title="Esc">×</button></div><div class="ttmain"><div class="ttbody">' + buildTiles(bu, bs) + "</div></div>");
      return;
    }
    var sd = ttSide(), cat = E.catalog(st(), sd), left = ttLeft(sd), rel = ttRel(cat);
    var body = tt.el.querySelector(".ttbody"), det = tt.el.querySelector(".ttdet"), keep = body ? body.scrollTop : 0, dkeep = det ? det.scrollTop : 0;
    var rows = TT_ROOTS.concat([""]).map(function (r) {
      var mine = cat.filter(function (c) { var q = ttRoot(c); return (q === "depot" ? "adsite" : q) === r; });
      var cell = function (f, label) { var ts = mine.filter(f);
        return ts.length ? (label ? '<p class="ttgl">' + label + "</p>" : "") + '<div class="ttrow">' + ts.map(function (c) { return ttTile(sd, c, left, rel); }).join("") + "</div>" : ""; };
      var isK = function (p) { return function (c) { return c.item.indexOf(p) === 0; }; };
      var bl = mine.filter(isK("bld:")).sort(function (a, b) { return (a.item === "bld:" + r ? -1 : 0) - (b.item === "bld:" + r ? -1 : 0); });
      var seat = r === "main" ? "" : r && B[r] ? E.itemSeat("bld:" + r) : "";
      var bh = r === "main" ? '<div class="ttrow">' + mainTile(sd) + bl.map(function (c) { return ttTile(sd, c, left, rel); }).join("") + "</div>" : r ? '<div class="ttrow">' + bl.map(function (c) { return ttTile(sd, c, left, rel); }).join("") + "</div>" : "";
      var uh = cell(isK("unit:")) + cell(isK("item:"), "One-time items");
      if (!r && !uh && !bh) return "";
      /* each directorate gets a clear band with its name and the face of whoever holds it (Captain Russell, 20 Dec 2026) */
      var band = '<div class="ttband">' + (seat ? seatWho(sd, seat, 38) + "<b>" + esc(seatLong(seat).split(" /")[0]) + "</b>" : "<b>" + (r === "main" ? "Start" : "Any") + "</b>") + "</div>";
      return '<div class="ttr">' + band + '<div class="ttc">' + (bh || "") + '</div><div class="ttc">' + (uh || "") + "</div></div>";
    }).join("");
    var tree = tt.tab === "tree", tsd = trSide(), own = !tt.foe || !cfg.side(), pk = tree && own ? E.perkInfo(E.perkOf(st(), tsd)) : null, ttl = tree ? "Modernization" : "Force Development";
    tt.el.setAttribute("aria-label", ttl);
    var h = '<div class="tthead"><span class="tti">' + (tree ? MOD_SVG : TREE_SVG) + "</span><b>" + ttl + "</b>" +
      (tree ? "" : lastDay() ? '<span class="ttsub">Last day: a unit made now arrives too late.</span>' : ttLook() ? '<span class="ttsub">Look only until day 1.</span>' : "") +
      (tree && cfg.side() ? '<span class="seg ttsw">' + [false, true].map(function (f) { return '<button type="button" class="' + (!!tt.foe === f ? "on" : "") + '" data-act="ttfoe" data-val="' + (f ? 1 : "") + '">' + (f ? "Enemy" : "You") + "</button>"; }).join("") + "</span>" : "") +
      (tree && own ? modXp(trSt(), tsd) : "") +
      /* the perk sits here since the Traits tab went (Captain Russell, 25 Dec 2026) */
      (pk ? '<button type="button" class="ttperk' + (tt.pick === "upg:perk" ? " on" : "") + '" data-act="ttpick" data-val="upg:perk">' + img(E.perkArt(pk.k, tsd), "", "") + "<span>" + esc(pk.name) + "</span></button>" : "") +
      /* the enemy's list of perks, never which one they picked (Captain Russell, 25 Dec 2026) */
      (tree && !own ? E.perksFor(tsd).map(function (q) { var k = "upg:perk:" + q.k;
        return '<button type="button" class="ttperk' + (tt.pick === k ? " on" : "") + '" data-act="ttpick" data-val="' + k + '" aria-label="Enemy perk: ' + esc(q.name) + '">' + img(E.perkArt(q.k, tsd), "", "") + "<span>" + esc(q.name) + "</span></button>"; }).join("") : "") +
      (left && !tree ? '<span class="ttleft"><span>' + amt(left.sup) + "<small>supply left</small></span></span>" : "") +
      (cfg.side() ? "" : '<span class="seg ttsw">' + E.SIDES.map(function (q) { return '<button type="button" class="' + (q === sd ? "on" : "") + '" data-act="ttside" data-val="' + q + '">' + esc(NAME[q]) + "</button>"; }).join("") + "</span>") +
      '<button type="button" class="ttx" data-act="ttclose"  aria-label="Close ' + ttl + '" title="' + (tree ? "M" : "F") + ' or Esc">×</button></div>' +
      '<div class="ttmain"><div class="ttbody' + (tree ? ' tree">' + talentTree(trSt(), tsd, {foe: !own, pick: String(tt.pick || "").slice(4)}) : '"><div class="ttr tthd"><div class="ttband"></div>' + TT_HEAD.map(function (q) {
        /* each column names who approves it (Captain Russell, 19 Dec 2026) */
        var ap = esc((SEAT_NAME[q[1]] || q[1]).split(" /")[0]); return '<div class="ttc"><b>' + q[0] + "</b><small>" + seatWho(sd, q[1], 26) + "✓ " + ap + "</small></div>"; }).join("") + "</div>" + rows) + "</div>" +
      (ttDock() || ttPlan() ? "" : ttDetail(sd, cat)) + "</div>";
    tt.el.innerHTML = ecx(h);
    body = tt.el.querySelector(".ttbody"); if (body) body.scrollTop = keep;
    det = tt.el.querySelector(".ttdet"); if (det) det.scrollTop = dkeep;
    ttPane();
  }
  /* docked: over the map, with the selection box at the left as its detail pane */
  var ttMq = window.matchMedia ? window.matchMedia("(min-width:1000px)") : null;
  function ttDock() {
    return !!(els.sel && merged() && ttMq && ttMq.matches && !document.querySelector("dialog[open]") && !(cfg.panelOnly && cfg.panelOnly() != null));
  }
  /* In the planning room it works the same way (Captain Russell, 24 Dec 2026): over the planning map, read in the
     planning detail pane at the left. ttPlan is that map (the talent tree on the Modernization step), or null (a phone, or no planning room on screen). */
  function ttPlan() { return ttMq && ttMq.matches && document.querySelector("dialog[open] .planroom .pmapc :is(.pmap.big,.modtree)") || null; }
  function ttPane() {
    var box = document.querySelector("dialog[open] .planroom .tpanel"); if (!box) return;
    var on = tt.open && !!ttPlan(), p = box.querySelector(".ttpane");
    box.classList.toggle("fd", on);
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("div"); p.className = "ttpane"; box.appendChild(p); }
    p.innerHTML = ecx(ttDetail(ttSide(), E.catalog(st(), ttSide()))); termify(p);
  }
  /* something else on the game screen was picked, so the selection box and the map belong to that */
  function ttElse() {
    if (tt.tab === "site") return !!(ui.pick || ui.sel !== tt.unit || ui.stat || ui.inj || ui.coav || ui.mePick || ui.base || ui.cellv || ui.ground || ui.act || ui.fview || ui.bview);
    return !!(ui.pick || ui.stat || ui.inj || ui.coav || ui.mePick || ui.sel || ui.base || ui.cellv || ui.ground || ui.act || ui.fview || ui.bview);
  }
  function ttSync() {
    if (!tt.wrap) return;
    /* opened in the planning room, it closes with that room (day 1) */
    if (tt.open && tt.room && !ttLook()) tt.open = false;
    if (tt.open && tt.tab === "site") { var bu = tt.unit && unit(tt.unit); if (!bu || !bu.alive || bu.work || locked()) tt.open = false; }
    var dock = ttDock(); if (tt.open && dock && ttElse()) tt.open = false;
    /* over an open modal (the planning room) the pop-up must sit inside it to show on top (21 Dec 2026) */
    var pm = tt.open && !dock ? ttPlan() : null;
    var home = pm || tt.open && dock ? pm || els.map.parentNode : (tt.open && document.querySelector("dialog[open]")) || document.body;
    if (tt.wrap.parentNode !== home) home.appendChild(tt.wrap);
    tt.wrap.classList.toggle("dock", tt.open && (dock || !!pm)); tt.el.setAttribute("aria-modal", String(!dock && !pm));
    tt.wrap.hidden = !tt.open; document.documentElement.classList.toggle("ttopen", tt.open);
    if (!tt.open && tt.pick && ui.buy && ui.buy.item === tt.pick) ui.buy = {item: "", at: "", unit: ""};
    var fb = document.querySelectorAll("[data-act='fdopen'],.fdplan"); for (var i = 0; i < fb.length; i++) (fb[i].closest(".acard") || fb[i]).classList.toggle("on", tt.open && tt.tab !== "site" && (tt.tab === "tree") === fb[i].classList.contains("mod"));
    ttPane();
  }
  function ttToggle(on, pick, tab) {
    if (!tab) tab = pick && String(pick).indexOf("upg:") === 0 ? "tree" : "buy";
    /* on = null switches it: off when this window is the one open, else to this one */
    if (on == null) on = !(tt.open && tt.tab === tab);
    if (tt.tab !== tab) tt.pick = null; tt.tab = tab; if (tab === "tree") tt.foe = false;
    /* on the Modernization planning step that window is already on the page */
    if (on && tab === "tree" && document.querySelector("dialog[open] .modtree")) on = false;
    var was = tt.open; tt.hov = null; tt.open = !!on; tt.room = ttLook();
    if (tt.open && pick) tt.pick = pick;
    if (tab === "site") { tt.unit = ui.sel; ui.pick = null; closePicker(); }   /* the engineer team stays selected */
    else if (tt.open && ttDock()) { only(""); ui.pick = null; closePicker(); }
    ttSync();
    if (ttDock() ? was || tt.open : was && !tt.open) redraw(); else ttDraw();
    if (tt.open) { var x = tt.el && tt.el.querySelector(".ttx"); if (x) x.focus({preventScroll: true}); }
  }
  /* a pick inside the window or its detail box; true when it was handled here */
  function ttClick(e) {
    var b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
    var a = b.dataset.act, v = b.dataset.val, sd = ttSide();
    /* the Build pop-up: a pick closes it and the shared onClick lights up the tiles */
    if (a === "site") { if (b.getAttribute("aria-disabled") === "true") { e.stopImmediatePropagation(); return; } ui.pick = null; return ttToggle(false); }
    var pick = function (it) {
      tt.pick = it; ui.buy = {item: it && ttBuyable(sd, it) ? it : "", at: "", unit: ""}; e.stopImmediatePropagation();
      if (ttDock()) { drawPanel(); els.sel.scrollTop = 0; }
      ttDraw(); };
    /* a building that stands opens on the map, where its units are made */
    if (a === "ttgo") {
      e.stopImmediatePropagation(); if (!ttDock()) return;
      var gb = v === "main" ? Object.keys(st().bases).filter(function (q) { var b = st().bases[q]; return b.side === sd && b.kind === "main"; })[0] : (builtOf(sd, v)[0] || {}).id; if (!gb) return;
      ttToggle(false); only(v === "main" ? "base" : "bview"); if (v === "main") ui.base = gb; else ui.bview = {id: gb}; return redraw();
    }
    if (a === "ttclose") { e.stopImmediatePropagation(); return ttToggle(false); }
    if (a === "ttside") { tt.side = v; return pick(null); }
    if (a === "ttfoe") { tt.foe = !!v; return pick(null); }
    /* the buy box's "Show the building" button moves the pick inside the tree */
    if (a === "ttpick" || a === "bpick") return pick(tt.pick === v ? null : v);
    /* Add, Research it and Request run the shared onClick */
  }
  /* pointing at a tile fills the detail pane, docked or in the pop-up */
  function ttHover(e) {
    var t = e.type === "mouseleave" ? null : e.target.closest && e.target.closest("[data-act='ttpick'],[data-act='site']"), k = t ? (t.dataset.act === "site" ? "bld:" : "") + t.dataset.val : null;
    if ((tt.hov || null) === k || !tt.open) return;
    tt.hov = k;
    if (ttPlan()) return ttPane();
    if (tt.tab === "site" && (!k || !ttDock())) return ttDock() ? drawPanel() : undefined;
    var h = ttDetail(ttSide(), E.catalog(st(), ttSide()));
    if (ttDock()) setSel(h, "tt" + (k || tt.pick)); else { var d = tt.el.querySelector(".ttdet"); if (d) d.outerHTML = ecx(h); }
  }
  /* the strip under the map reads the same way while nothing is picked */
  function tileHover(e) {
    if (!els.sel || lastTouch || somethingPicked() || ui.pick || (tt && tt.open)) return;
    var t = e.type === "mouseleave" ? null : e.target.closest && e.target.closest(".fst"), sd = cfg.side(), h = "";
    if (!t) { if (!ui.thov) return; ui.thov = null; h = ui.hov ? hoverCard(ui.hov) : hintCard(sd); }
    else {
      var d = t.dataset, k = d.act + (d.sel || d.val || d.fsub || "") + (d.id || ""); if (ui.thov === k) return; ui.thov = k;
      var u = d.sel ? seen(d.sel) : null;
      h = d.act === "bview" ? bldCard(d.id, true) : d.fsub ? slotCard(sd, d.fsub) : u ? unitSel(u, sd, "") : "";
      if (!h) return;
    }
    setSel(h, "th" + (ui.thov || ""));
  }
  [els.cmd, stripEl].forEach(function (el) { if (el) { el.addEventListener("mouseover", tileHover); el.addEventListener("mouseleave", tileHover); } });
  ui.techTree = ttToggle;
  if (root.SFSound && SFSound.picked) SFSound.picked(function () { return [ui.sel || null, !!somethingPicked()]; });
  /* the planning room was redrawn, so the window goes back over its new map */
  ui.ttRoom = function () { if (tt.open && tt.wrap && ttPlan()) { ttSync(); ttDraw(); } };
  ui.ttClose = function () { if (tt && tt.open) ttToggle(false); };
  (function () {
    var mc = els.map.closest(".mapcol") || els.map.parentNode; if (!mc) return;
    if (getComputedStyle(mc).position === "static") mc.style.position = "relative";
    var bar = document.createElement("div"); bar.className = "mapbtns";
    if (pinBtn) bar.appendChild(pinBtn);
    /* Threats: shade where the enemy units your side sees could shoot (deep dive, 21 Dec 2026) */
    if (cfg.side && cfg.view) { var thb = document.createElement("button"); thb.type = "button"; thb.className = "btn sm thrbtn"; thb.setAttribute("aria-pressed", "false");
      thb.title = "Shade where the enemy SAMs and fighters you see could shoot today"; thb.innerHTML = THR_SVG + "Threats";
      thb.addEventListener("click", function () { ui.threat = !ui.threat; thb.setAttribute("aria-pressed", String(ui.threat)); thb.classList.toggle("on", ui.threat); redraw(); });
      ui.thrBtn = thb; bar.appendChild(thb); }
    /* on the desktop Drop pin sits inside the map frame at the bottom left, across from the Map key (21 Dec 2026,
       usability pass); on a phone the map scrolls sideways, so it stays on the map column */
    var bmq = window.matchMedia ? window.matchMedia("(min-width:1000px)") : null;
    var placeBar = function () { var t = bmq && bmq.matches ? els.map.parentNode : mc; if (bar.parentNode !== t) t.appendChild(bar); };
    placeBar(); if (bmq && bmq.addEventListener) bmq.addEventListener("change", placeBar);
    tt.el = document.createElement("div"); tt.el.className = "ttpop"; tt.el.hidden = true;
    tt.el.setAttribute("aria-modal", "true");
    tt.el.setAttribute("role", "dialog"); tt.el.setAttribute("aria-label", "Force Development");
    tt.el.addEventListener("click", ttClick);
    tt.el.addEventListener("mouseover", ttHover); tt.el.addEventListener("mouseleave", ttHover);
    if (els.sel) els.sel.addEventListener("click", function (e) { if (tt.open && ttDock()) ttClick(e); }, true);
    /* the planning room it sits in was closed */
    document.addEventListener("close", function (e) { if (tt.open && e.target.contains && e.target.contains(tt.wrap)) { tt.open = false; ttSync(); } }, true);
    /* the window can't cover the day's playback */
    document.addEventListener("sf-playback", function () { if (tt.open && ttDock()) ttToggle(false); });
    if (ttMq && ttMq.addEventListener) ttMq.addEventListener("change", function () { if (tt.open) redraw(); });
    tt.el.addEventListener("click", onClick); tt.el.addEventListener("change", onChange);
    tt.wrap = document.createElement("div"); tt.wrap.className = "ttwrap"; tt.wrap.hidden = true; tt.wrap.appendChild(tt.el);
    tt.wrap.addEventListener("click", function (e) { if (e.target === tt.wrap) ttToggle(false); });
    document.body.appendChild(tt.wrap); tt.el.hidden = false;
  })();

  ui.drawMap = drawMap; ui.drawPanel = drawPanel; ui.redraw = redraw;
  /* a team order set from outside the panel  */
  ui.setTeam = function (f, v) { if (!canTeam(f)) return false; O()[f] = v; changedTeam(f); redraw(); return true; };
  ui.released = released;
  ui.showLog = function () { if (hasLog()) { ui.ctab = "log"; drawPanel(); } };
  ui.highlight = function (at) { ui.hl = at; drawMap(); };
  ui.command = command; ui.commandAt = function (id, x, y, moveOnly) { var u = unit(id); return u ? commandAt(u, x, y, moveOnly) : null; };
  ui.next = nextUnit;
  return ui;
}

function legTok(t, side, cls, extra) { return '<span class="chip mt air ' + side + (cls || "") + '">' + icon(t, side) + "<b>" + U[t].short + (extra || "") + "</b></span>"; }
function legendHtml() {
  return "<span>" + legTok("f22", "usa") + " USA (rounded name)</span><span>" + legTok("j20", "china") + " China (square name)</span>" +
    '<span><i class="lg thrk"></i> Threats on: enemy SAM reach (dense) and fighter missile reach (light)</span>' +
    '<span>' + legTok("j20", "china", " ghost", '<i class="age">D2</i>') + ' Last seen (day)</span><span>' + legTok("b2", "usa", " parked") + ' On the ramp</span><span><i class="lgk">' + CRACK + '</i> Damaged</span>' +
    '<span><i class="lg fog"></i> Your side can\'t see it</span><span><i class="lg reach"></i> How far the picked unit can move</span><span><i class="lg rbk"></i> What it can reach: faint from where it is, bright from where it is going</span><span><i class="lg dryk"></i> Past its fuel range: needs a tanker</span><span><i class="lg land"></i> Land</span><span><i class="lg island"></i> Island</span>' +
    '<span><i class="lg t-hills"></i> High ground: +1 Vision and SAM reach</span>' +
    '<span><i class="lg t-jungle"></i> Jungle: ground units hidden</span><span><i class="lg t-beach"></i> Beach</span><span><i class="lg t-city"></i> City: firing here costs 2 Victory Points</span>' +
    '<span><span class="bldg usa">' + SFShape.svg("sqops") + '</span> Building</span><span><i class="lg storm"></i> Typhoon (dashed: the days after)</span>' +
    '<span><i class="lg seafog"></i> Sea fog</span><span><i class="lg fish"></i> Fishing season</span><span><i class="lg spot"></i> World spotlight</span>';
}

/* What an island gives its holder, made obvious (Captain Russell, 20 Dec 2026: the island bonuses are significant and
   were an afterthought in tiny type). One icon per kind, used on the map label, the ground card, the planning maps
   and the Mission analysis strip. */
var PRIZE_I = {
  port: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 3zM12 7.4V21M7 11h10M4 14c0 4 3.6 7 8 7s8-3 8-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  radar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19a9 9 0 0 1 0-12.7M8.5 15.5a4 4 0 0 1 0-5.7M12 12l7-7M12 12v9M8 21h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>',
  listen: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v6H5.5A1.5 1.5 0 0 1 4 18.5zM20 14h-3v6h1.5a1.5 1.5 0 0 0 1.5-1.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  fuel: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  lab: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 14h9" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  capital: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9l9-5 9 5M5 9v9M9.7 9v9M14.3 9v9M19 9v9M3 21h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></svg>',
  ground: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 13a6 6 0 0 0 9.5 4.9L7.1 9.5A6 6 0 0 0 6 13zM11.3 13.7L15 10M9 21h6M12 18v3" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/><path d="M16 4a4 4 0 0 1 4 4M16 7a1 1 0 0 1 1 1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  stockpile: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9l8-4 8 4v9l-8 4-8-4zM4 9l8 4 8-4M12 13v9M8 7l8 4" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  none: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 8v8M9.5 10h4a1.5 1.5 0 0 1 0 3h-3a1.5 1.5 0 0 0 0 3h4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>'};
/* Where a side's flag goes: its home land's outer edge, on the line from the map's middle through the home land, so it
   stays clear of the islands and the fight (Captain Russell, 20 Dec 2026: the flags were a bit in the way). Map units. */
var FLAG_AT = {};
function flagSpot(side) {
  var E = SFEngine, SC = E.SCENARIO, k = (E.mapKey ? E.mapKey() : "classic") + ":" + side;
  if (FLAG_AT[k]) return FLAG_AT[k];
  var sx = 0, sy = 0, n = 0, x, y;
  for (y = 0; y < SC.h; y++) for (x = 0; x < SC.w; x++) if (E.homeCell(side, x, y)) { var p = E.hexMid(x, y); sx += p[0]; sy += p[1]; n++; }
  var W = E.mapW(), H = E.mapH(), mx = W / 2, my = H / 2, dx = n ? sx / n - mx : (side === "usa" ? -1 : 1), dy = n ? sy / n - my : 0;
  var ix = 1.05, iy = .95, t = Math.min(dx ? (W / 2 - ix) / Math.abs(dx) : 1e9, dy ? (H / 2 - iy) / Math.abs(dy) : 1e9);
  return (FLAG_AT[k] = [mx + dx * t, my + dy * t, dx, dy]);
}
/* the spot on a side's home land that is clear of its bases and buildings, as near the map's edge as it can be. It keeps
   farther from the Main Base, where the engineers will build (full game review, 2 Jan 2027) */
function flagClear(side, bases) {
  var f = flagSpot(side), E = SFEngine, SC = E.SCENARIO, W = E.mapW(), H = E.mapH(), best = f, bs = -1e9;
  var pts = (bases || []).map(function (b) { return E.hexMid(b[0], b[1]).concat(b[2] ? 3.1 : 1.6); });
  var tryAt = function (q) {
    q = [Math.max(1, Math.min(W - 1, q[0])), Math.max(.9, Math.min(H - 1.05, q[1]))];
    var d = pts.length ? Math.min.apply(null, pts.map(function (p) { return Math.max(Math.abs(p[0] - q[0]) / 1.4, Math.abs(p[1] - q[1]) / 1.2) / p[2]; })) : 9;
    var sc = Math.min(d, 1) * 16 - Math.sqrt(Math.pow(q[0] - f[0], 2) + Math.pow(q[1] - f[1], 2)) * .3; if (sc > bs + 1e-6) { bs = sc; best = q; }
  };
  tryAt(f);
  for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (E.homeCell(side, x, y)) tryAt(E.hexMid(x, y));
  return best;
}
function flagArt(side) { return "flag-" + side + ".webp"; }
/* the small flag at the head of a side's heading (Captain Russell, 26 Dec 2026: the flag, never a colored dot) */
function flag(side) { return side ? img(flagArt(side), "kflag", "") : ""; }
/* The sea's name, which the mission names, sits on the open water farthest from any land (Captain Russell, 20 Dec 2026). */
var SEA_AT = {};
function seaSpot() {
  var E = SFEngine, SC = E.SCENARIO || root.SF_DATA.SCENARIO, k = E.mapKey ? E.mapKey() : "classic";
  if (SEA_AT[k]) return SEA_AT[k];
  var land = [], sea = [], x, y;
  for (y = 0; y < SC.h; y++) for (x = 0; x < SC.w; x++) (E.tileAt(x, y) === "sea" ? sea : land).push([x, y]);
  var cx = (SC.w - 1) / 2, cy = (SC.h - 1) / 2, best = null, bs = -1e9, T = SC.terrain || {}, rose = T.hex ? T.rose : E.hexMid(11, 1);
  /* where the island names sit, so the two never touch */
  var names = SC.islands.map(function (i) {
    var top = Math.min.apply(null, i.cells.map(function (c) { return c[1]; })), xs = i.cells.filter(function (c) { return c[1] === top; }).map(function (c) { return E.hexMid(c[0], top)[0]; });
    return [(Math.min.apply(null, xs) + Math.max.apply(null, xs)) / 2, E.hexTop(0, top) - .25]; });
  /* a run of three sea cells in a row, so the name has room */
  sea.forEach(function (c) {
    if (c[0] < 1 || c[0] > SC.w - 2) return;
    if (E.tileAt(c[0] - 1, c[1]) !== "sea" || E.tileAt(c[0] + 1, c[1]) !== "sea") return;
    var mm = E.hexMid(c[0], c[1]); if (rose && Math.abs(mm[0] - rose[0]) < 3.4 && Math.abs(mm[1] - rose[1]) < 1.8) return;   /* clear of the compass rose */
    if (names.some(function (n) { return Math.abs(n[0] - mm[0]) < 4 && Math.abs(n[1] - mm[1]) < .9; })) return;
    var d = 99; land.forEach(function (l) { var q = E.dist(c[0], c[1], l[0], l[1]); if (q < d) d = q; });
    var sc = Math.min(d, 3) * 10 - Math.abs(c[0] - cx) * 1.5 - Math.abs(c[1] - cy) * .15;
    if (sc > bs) { bs = sc; best = c; }
  });
  if (!best) best = [Math.round(cx), 0];
  var m = E.hexMid(best[0], best[1]);
  return (SEA_AT[k] = {x: m[0], y: m[1], name: SC.seaName || "Halvara Sea"});
}
function seaLabel() { var p = seaSpot(); return '<span class="seaname" style="--ix:' + p.x.toFixed(3) + ";--iy:" + p.y.toFixed(3) + '">' + esc(p.name) + "</span>"; }
/* Each island has its own photo (Captain Russell sent ten, 27 Dec 2026). The three Classic islands keep theirs; on a random
   map the island names pick, atolls from the sandy ones first, and no two islands in a match share one. */
var ISL_PIC = {north: 3, center: 1, south: 9}, ISL_SAND = [9, 6, 2], ISL_REST = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
function islandArt(id) {
  var used = {}, out = null;
  SFEngine.SCENARIO.islands.forEach(function (i) {
    var n = ISL_PIC[i.id], h = 0, from;
    if (!n) {
      for (var c = 0; c < i.name.length; c++) h = (h * 31 + i.name.charCodeAt(c)) % 9973;
      from = (i.atoll ? ISL_SAND : []).filter(function (q) { return !used[q]; });
      if (!from.length) from = ISL_REST.filter(function (q) { return !used[q]; });
      n = from[h % from.length];
    }
    used[n] = 1; if (i.id === id) out = "isl-" + n;
  });
  return out;
}
function islandPic(isl) { return img(islandArt(isl.id), "", ""); }
function prizeIcon(isl) { return '<i class="prz-i b-' + esc((isl && isl.bonus) || "none") + '">' + (PRIZE_I[isl && isl.bonus] || PRIZE_I.none) + "</i>"; }
/* one row of what it pays each day, then its special effect (Captain Russell, 23 Dec 2026: the full sentences and the end
   of match points were too wordy); the Victory Points card and the packet keep the rest */
/* Every island pays the same normal amount, and whatever this one pays above it is a green "extra" tag; the name of what
   it is shows on the Mission analysis list and in the detail pane alike (Captain Russell, 24 Dec 2026).
   hold: the detail pane's heading, "Claim <island> to get" */
/* st (a state or view, optional): the World spotlight doubles its island */
function prizeHtml(isl, hold, st) {
  if (!isl) return "";
  var E = SFEngine, d = E.ISL_BONUS[isl.bonus], vp = E.SCORE.island, xvp = E.islandVp(isl) - vp, xs = isl.income || 0, m = E.spotOf(st, isl);
  var extra = xvp > 0 ? "+" + vpAmt(xvp * m) : xs > 0 ? "+" + ecx(xs * m + " supply") : isl.bonus === "lab" ? "+" + 5 * m + " XP" : "", card = d && (m > 1 ? d.card2 || d.card : d.card);
  return '<div class="prize b-' + esc(isl.bonus || "none") + '">' + prizeIcon(isl) + '<span><small>' + (hold === "it" ? "Claim it to get" : hold ? "Claim " + esc(isl.name) + " to get" : esc(isl.name)) + '</small><b class="pvp">' +
    vpAmt(vp * m) + " " + ecx(E.SCENARIO.income.island * m + " supply") + " a day" + (extra ? '<em class="pxt">' + extra + " extra</em>" : "") + "</b>" + (d ? "<b>" + esc(d.name) + "</b>" : "") + (card ? '<b class="pfx">' + ecx(esc(card)) + "</b>" : "") + (m > 1 ? '<b class="pspot">World spotlight: everything doubled</b>' : "") + "</span></div>";
}
/* The screen wears its side's color, a light blue for the USA and a light red for China, from planning to the debrief;
   the White Cell's own view stays neutral (Captain Russell, 26 Dec 2026). The colors are in style.css, html[data-side]. */
function tint(side) {
  var h = document.documentElement;
  if (side) { if (h.dataset.side !== side) h.dataset.side = side; } else delete h.dataset.side;
}
/* During a match the Storm HQ bar and the footer step aside, as on Practicum Adventure's game screen, and a small arrow in
   the toolbar leads back (Captain Russell, 21 Dec 2026: the game gets the whole window) */
function inGame(on) {
  var h = document.documentElement;
  if (h.classList.contains("ingame") === !!on) return;
  h.classList.toggle("ingame", !!on);
  window.dispatchEvent(new Event("resize"));
}
/* Tiles that join or leave a list (Captain Russell, 25 Dec 2026), used by the strip under the map and by Your day 1
   forces in planning. mem remembers what was there; groups are [{name, tiles: [{k, h}]}] with h starting on a button's
   class. A new tile gets .fsin, one that is gone stays as .fsout until it has slid away, and a redraw halfway carries on
   where the animation was. mem.next is when to draw again, 0 when nothing is leaving. */
var FX_IN = 900, FX_OUT = 600;
function tileFx(mem, groups) {
  var now = Date.now(), fx = mem.fx = mem.fx || {}, was = mem.was, cur = {}, still = root.matchMedia && root.matchMedia("(prefers-reduced-motion:reduce)").matches;
  groups.forEach(function (g, gi) { g.tiles.forEach(function (t, i) { cur[t.k] = {g: g.name, gi: gi, yours: g.yours, i: i, h: t.h}; }); });
  if (was && !still) {
    Object.keys(cur).forEach(function (k) { if (!was[k]) fx[k] = {t: now}; });
    Object.keys(was).forEach(function (k) { if (!cur[k]) fx[k] = {t: now, out: was[k]}; });
  }
  mem.was = cur; mem.next = 0;
  var put = function (h, c, t) { return h.replace('class="', 'style="animation-delay:-' + (now - t) + 'ms" class="' + c + " "); };
  Object.keys(fx).forEach(function (k) {
    var f = fx[k], left = f.t + (f.out ? FX_OUT : FX_IN) - now;
    if (left <= 0 || (f.out ? cur[k] : !cur[k])) { delete fx[k]; return; }
    var name = (f.out || cur[k]).g, g = groups.filter(function (q) { return q.name === name; })[0];
    if (!f.out) { g.tiles.forEach(function (t) { if (t.k === k) t.h = put(t.h, "fsin", f.t); }); return; }
    if (!g) { g = {name: name, yours: f.out.yours, tiles: []}; groups.splice(Math.min(f.out.gi, groups.length), 0, g); }
    g.tiles.splice(Math.min(f.out.i, g.tiles.length), 0, {k: k, h: put(f.out.h.replace(/ data-(sel|act|tip)="[^"]*"/g, "").replace("<button", '<button tabindex="-1" aria-hidden="true"'), "fsout", f.t)});
    mem.next = Math.max(mem.next, left + 20);
  });
  return groups;
}
root.SFUI = {coordFrame: coordFrame, coordAt: coordAt, islandArt: islandArt, islandPic: islandPic, lockOn: lockOn, tileFx: tileFx, daysRow: daysRow, makePin: makePin, placePin: placePin, PIN_MS: PIN_MS, jobTag: jobTag, isLand: isLand, logUpTo: logUpTo, make: make, headAngle: headAngle, inGame: inGame, tint: tint, focusArt: focusArt, logHtml: logHtml, legendHtml: legendHtml, esc: esc, chip: chip, SEAT_NAME: SEAT_NAME, img: img, seatArt: seatArt, robot: robot, itemArt: itemArt, injectArt: injectArt, unitArt: unitArt, icon: icon, terrainSvg: terrainSvg, faceAngle: faceAngle, landPath: landPath, CELL: CELL, amt: amt, vpi: vpi, vpAmt: vpAmt, vpx: vpx, VP_PATHS: VP_PATHS, CARGO_G: CARGO_G, CRACK: CRACK, CRACK_G: CRACK_G, ecx: ecx, SUP_I: SUP_I, RP_I: RP_I, xpBar: xpBar, talentTree: talentTree, modHead: modHead, modXp: modXp, talentCard: talentCard, upgArt: upgArt, resState: resState, MOD_SVG: MOD_SVG, TREE_SVG: TREE_SVG, MOD_SVG: MOD_SVG, prizeHtml: prizeHtml, prizeIcon: prizeIcon, seaLabel: seaLabel, flagSpot: flagSpot, flagArt: flagArt, flag: flag, stats: stats, unitText: unitText, roleOf: roleOf, JOB: JOB, TREACH: TREACH, CHOICE_ART: CHOICE_ART, POSTURE_ART: POSTURE_ART, LOADOUT_FX: LOADOUT_FX, choiceArt: choiceArt};
})(window);
