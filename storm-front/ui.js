/* Storm Front: the shared map and order panels, used by the one-screen test mode (test/), the White
   Cell console (host/) and every seat's screen (play/), so all three draw the game the same way.

   SFUI.make(cfg) -> {drawMap(), drawPanel(), sel, pick, hl, clearPick()}
   cfg.els        {map, panel, sel, cmd, log}: the map, Actions available, the selection box, the command bar's tabs,
                  and the turn log (shown under the command bar's last tab)
   cfg.state()    a game state: the whole game (test mode, host) or E.stateFromView(view) on a seat
   cfg.view()     that side's view (fog), or null for the White Cell's whole truth
   cfg.side()     "usa" | "china" | null
   cfg.orders()   the side's orders being edited (the same shape as SFEngine.validate takes)
   cfg.allOrders() optional, White Cell only: {usa, china} drafts, so the map shows both sides' planned moves
   cfg.can(u)     may this screen order unit u
   cfg.team       team order fields this screen may set: mainEffort, approve, sat, posture, repair, and the
                  buy lists (buy for the A4/A7, buyA2, buyA3, buyMob: SFEngine.BUY_FIELD)
   cfg.requests() purchase requests from the staff (seat screens), cfg.request(entry) to ask for one,
   cfg.requestDone(id) once A4/A7 has bought or dismissed one (week 3)
   cfg.locked()   true when orders can't change (committed, replay, game over)
   cfg.changed(p) called after an edit with what changed: {units:{id:order|null}} or {team:{field:value}}
   cfg.panelTop() / cfg.panelEnd() extra panel html; cfg.onPanel(act, el) for its buttons
   cfg.panelOnly() html that replaces the whole panel (the planning screens), or null; cfg.mapClick(x, y) true when it took the tap
   (drawing COAs); cfg.overlayExtra(cell) an extra svg over the map (COA arrows) (week 4)
   cfg.events()   events to mark on the map (destroyed units)
   cfg.picked     a unit id to start selected */
(function (root) {
"use strict";
var E = root.SFEngine, U = E.UNITS, SC = E.SCENARIO, NAME = E.SIDE_NAME;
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
function vpi(s, quiet) { return '<i class="ico-vp ' + vpSide(s) + '"' + (quiet ? ' aria-hidden="true"' : ' role="img" aria-label="Victory Points" title="Victory Points"') + '><svg viewBox="0 0 24 24" aria-hidden="true">' + VP_PATHS + "</svg></i>"; }
function vpAmt(n, s) { return '<span class="amt vpa">' + vpi(s) + "<b>" + n + "</b></span>"; }
function vpx(html, s) {
  return ecx(html).replace(/([+\-\u2212]?\d+) (?:VP|Victory Points)\b/g, function (m, n) { return vpAmt(n, s); }).replace(/\bVP\b/g, function () { return vpi(s); });
}
/* Supply and research points read the same way (Captain Russell, 22 Dec 2026: the icon instead of the words): ecx() swaps
   "+2 supply", "3 research points" and "4 RP" in finished markup for the coin or beaker and the number. Tags, and text a
   person can edit or pick from a list, are left alone. */
var ECX = /<(textarea|option|title)\b[\s\S]*?<\/\1>|<[^>]*>|([+\-\u2212]?\d+)( (?:more|extra|less))? (?:(supply)(?! (?:cache|stockpile|depot))|research points?|RP|research(?= a day))\b/g;
function ecx(html) {
  return String(html).replace(ECX, function (m, tag, n, w, sup) { return n == null ? m : '<span class="amt eca' + (sup ? "" : " rp") + '" title="' + (sup ? "Supply" : "Research points") + '">' + (sup ? SUP_I : RP_I) + "<b>" + n + "</b></span>" + (w || ""); });
}
function amt(n, res, sign) { return '<span class="amt' + (res ? " rp" : "") + '" aria-label="' + (sign && n > 0 ? "plus " : "") + n + (res ? " research point" + (Math.abs(n) === 1 ? "" : "s") : " supply") + '">' + (res ? RP_I : SUP_I) + "<b>" + (sign && n > 0 ? "+" : "") + n + "</b></span>"; }
/* Force Development's mark: a branching tech tree (Captain Russell, 20 Dec 2026) */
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
  if (info.kind === "upg") return pick((ART.upgrades || {})[info.k], side);
  return null;
}
var TRAITS = (root.SF_DATA && root.SF_DATA.TRAITS) || {usa: [], china: []};
function traitArt(side, k) { var q = (TRAITS[side] || []).filter(function (t) { return t.k === k; })[0]; return q ? (U[q.art] ? unitArt(q.art, side) : q.art) : null; }
function seatArt(id) { return (ART.seats || {})[id]; }
/* One color per staff seat (the same tones as the seat icons), so every arrow and target ring on the map shows
   whose order it is (Captain Russell, 19 Dec 2026). */
var SEAT_TONE = {JFACC: "#f1be48", A2: "#3fc1ae", A3: "#a984f0", DIRMOBFOR: "#7bcf6a", "A4/A7": "#d9a15a", A5: "#b9d45a"};
var SEAT_KEY = {JFACC: "jf", A2: "a2", A3: "a3", DIRMOBFOR: "mob", "A4/A7": "a4", A5: "a5"};
function seatTone(id) { return SEAT_TONE[id] || "#f1be48"; }
/* A map pin in a seat's color, shared by the game map and the planning maps (plan.js): three pulses (3.6 s; the last
   fades out), then the pin fades away (Captain Russell, 20 Dec 2026: it froze). */
var PIN_MS = 3800;
function makePin(x, y, seat, name) {
  var el = document.createElement("div"); el.className = "mpin"; el.style.setProperty("--st", seatTone(seat));
  el.innerHTML = '<svg viewBox="0 0 24 32" aria-hidden="true"><path d="M12 31C12 31 2 18.5 2 11a10 10 0 0 1 20 0c0 7.5-10 20-10 20z"/><circle cx="12" cy="11" r="4"/></svg>' +
    '<span>' + esc((SEAT_NAME[seat] || seat || "").split(" /")[0] + (name ? " · " + name : "")) + "</span>";
  el.setAttribute("role", "status"); el.setAttribute("aria-label", "Pin from " + (SEAT_NAME[seat] || seat) + " at cell " + x + ", " + y);
  return el;
}
function placePin(el, host, cell) {
  if (getComputedStyle(host).position === "static") host.style.position = "relative";
  var r = cell.getBoundingClientRect(), h = host.getBoundingClientRect();
  el.style.left = (r.left - h.left + host.scrollLeft + r.width / 2) + "px"; el.style.top = (r.top - h.top + host.scrollTop + r.height / 2) + "px";
  host.appendChild(el); return el;
}
function seatDot(id) { return '<i class="sdot" style="--st:' + seatTone(id) + '" aria-hidden="true"></i>'; }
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
/* ctl (Captain Russell, 13 Dec 2026: what this player can order must stand out): "mine" for a unit this screen
   orders, "other" for a unit of its own side that another seat orders. */
/* the A2's crosshair on a designated enemy target (Captain Russell, 21 Dec 2026, gameplay review); on a map chip it
   takes the place of the unit's icon, so the chip keeps its size */
/* the threat overlay's button icon: a radar warning wedge */
/* pictures for SAM postures, loadouts and fighter tasks; China has its own set, <name>-china.webp, for every one
   but the strike loadout (Captain Russell, 24 Dec 2026: each side sees its own systems, and the other side's as targets) */
var POSTURE_ART = {sensors: "sam-sensors.webp", stealth: "sam-stealth.webp", scoot: "sam-hitrun.webp"};
var CHOICE_ART = {aa: "lo-aa.webp", strike: "lo-strike.webp", sead: "lo-sead.webp", sweep: "task-sweep.webp", hunt: "task-hunt.webp"};
function choiceArt(f, side) { return f && side === "china" && !/^(lo-strike|task-)/.test(f) ? f.replace(".webp", "-china.webp") : f; }
/* picture cards for a one-of choice (loadout, fighter task), the look of the SAM posture cards */
function picRow(label, act, opts, cur, side) {
  return '<div class="fld"><span>' + label + '</span><div class="pcards pic n' + opts.length + '" role="group" aria-label="' + esc(label) + '">' + opts.map(function (q) {
    return '<button type="button" class="pcard" data-act="' + act + '" data-val="' + q[0] + '"' + (q[2] ? ' title="' + esc(q[2]) + '"' : "") + ' aria-pressed="' + String(String(cur) === String(q[0])) + '">' + img(choiceArt(CHOICE_ART[q[0]], side) || "", "", "") + "<b>" + esc(q[1]) + "</b></button>"; }).join("") + "</div></div>";
}
var THR_SVG = '<svg class="thri" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M8 14L2.5 4.5a8 8 0 0 1 11 0z"/><path d="M8 14L5.6 6.4M8 14l2.4-7.6"/></svg>';
var XHAIR = '<svg class="mkx" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><circle cx="8" cy="8" r="4.6"/><path d="M8 .8v4M8 11.2v4M.8 8h4M11.2 8h4"/></svg>';
/* the ace's gold star (the Aces perk, Captain Russell, 22 Dec 2026) */
var ACE_SVG = '<svg class="aces" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9L10 14.9l-5.2 2.8 1-5.9L1.5 7.7l5.9-.8z" fill="#f1be48" stroke="#1b1b1d" stroke-width="1.4" stroke-linejoin="round"/></svg>';
/* what one bonus is worth, always with a reference point (Captain Russell, 22 Dec 2026: a flat +1 means little to a cadet) */
var BETTER = "hit 15% better (55% becomes 70%)";
/* the chance to hit a unit starts from before anything is added or taken away */
function startPct(n) { return Math.min(95, 10 + 15 * Math.max(0, n)); }
function chip(u, side, ghost, picked, ctl, cg, head) {
  var d = U[u.type], s = u.side || side, dmg = !ghost && E.damaged(u), mk = !ghost && / marked\b/.test(" " + (ctl || ""));
  var hp = !ghost && u.hp < d.hp ? '<i class="hp">' + u.hp + "</i>" : "";
  var t = (ghost ? "Last seen day " + u.turn + ": " : "") + NAME[s] + " " + (u.label || d.short) + (u.parked ? ", on the ramp" : "") + (d.sam && u.mode ? ", " + E.SAM_MODES[E.samMode(u)].name : "") + (u.ace ? ", ace" : "") + (cg ? ", " + cg.what : "");
  if (mk) t += ", A2/A6 designated target: fighters and SAMs shoot at it first; strikes, missiles and SEAD on it hit 15% better (55% becomes 70%)";
  if (!ghost && / seadt\b/.test(" " + (ctl || ""))) t += ", in reach of your SEAD jet";
  /* a unit on the map is its shaded shape over a small name plate (Captain Russell, 22 Dec 2026; it was a boxed chip) */
  return '<span' + (u.id ? ' data-u="' + esc(u.id) + '"' : "") + ' class="chip mt ' + (d.kind === "air" ? "air " : "gnd ") + s + (ghost ? " ghost" : "") + (picked ? " picked" : "") + (ctl ? " " + ctl : "") + (u.parked ? " parked" : "") + (u.type === "decoy" ? " dcy" : "") + (dmg ? " dmg" : "") +
    '" title="' + esc(t + (dmg ? ", damaged: heading home for repair" : "")) + '">' + icon(u.type === "decoy" && u.looks ? u.looks : u.type, s, head) + (mk ? XHAIR : "") + (u.ace && !ghost ? ACE_SVG : "") + cargoBadge(cg) + "<b>" + esc(d.tag || d.short) + hp + (ghost ? '<i class="age">D' + u.turn + "</i>" : "") + "</b></span>";
}
/* Cargo (Captain Russell, 22 Dec 2026: no tent flying around): a garrison or SAM aboard an airlifter is not drawn on the
   map until it lands; the airlifter wears a small badge instead, a helmet for troops, a missile for a SAM battery,
   a bulldozer for engineers or a crate for supplies,
   with the count when it carries more than one. */
var CARGO_G = {supply: '<path fill-rule="evenodd" d="M3 6.5L12 2l9 4.5v11L12 22l-9-4.5zM12 4.6L6.6 7.3 12 10l5.4-2.7zM5.2 9.2v7l5.7 2.9v-7zM18.8 9.2l-5.7 2.9v7l5.7-2.9z"/>', garrison: '<path d="M2.6 13C2.6 7.3 6.9 3.4 12.5 3.4c6 0 9.5 4 9.5 10v4.4c0 .7-.5 1.2-1.2 1.2h-3.6c-.7 0-1.2-.5-1.4-1.2-.5-1.9-1.7-2.8-3.6-2.8H2.6a1 1 0 0 1 0-2z"/><path d="M17.4 19.2c-.8 1.9-3.9 2.9-6.6 1.4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  sam: '<path d="M12 1.5c2 1.9 2.9 4.2 2.9 6.8v7.2l3.3 3.3v3.2l-4.3-1.5h-3.8L5.8 22v-3.2l3.3-3.3V8.3c0-2.6.9-4.9 2.9-6.8z"/>',
  eng: '<path d="M5 4h7l1.6 6H18v5H3v-5h2zm2 2v4h4.4l-1-4z" fill-rule="evenodd"/><rect x="2" y="16" width="16" height="5" rx="2.5"/><path d="M19.5 9.5c2.2 3.4 2.2 8 .4 11.5H23c1.2-4 1.2-8-.6-11.5z"/>'};
function cargoOf(g, u) {
  if (!u || !U[u.type] || !U[u.type].carry) return null;
  if (u.stores) return {n: 1, k: "supply", what: "Supplies aboard"};
  if (!u.cargo || !u.cargo.length) return null;
  var sam = E.aboardSam(g, u), n = sam ? 1 : E.garrisonUnitsAboard(g, u).length;
  return sam || n ? {n: n, k: sam ? (U[sam.type].eng ? "eng" : "sam") : "garrison", what: sam ? sam.label + " aboard" : n === 1 ? "1 garrison aboard" : n + " garrisons aboard"} : null;
}
function cargoBadge(q) { return q ? '<i class="cgo" title="' + esc(q.what) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + CARGO_G[q.k] + "</svg>" + (q.n > 1 ? "<em>" + q.n + "</em>" : "") + "</i>" : ""; }
/* One attack's chance as a bar that starts at the unit's own chance, then grows green or shrinks amber with each thing
   that changes it (Captain Russell, 22 Dec 2026: percents with a starting point, never a flat +1). */
function oddsLine(o, label) {
  var s = o.steps || [], base = s.length ? s[0][1] : o.pct, lo = Math.min(base, o.pct), hi = Math.max(base, o.pct);
  return "<li><b>" + o.pct + "%</b> " + esc(label) + '<span class="obar" aria-hidden="true"><i class="ob" style="width:' + lo + '%"></i>' + (hi > lo ? '<i class="' + (o.pct > base ? "up" : "dn") + '" style="width:' + (hi - lo) + '%"></i>' : "") + "</span>" +
    (s.length > 1 ? '<small class="osteps"><span>Starts at ' + base + "%</span>" + stepChips(s) + "</small>" : "") + "</li>";
}
function stepChips(s) {
  return s.slice(1).filter(function (p) { return p[1]; }).map(function (p) { return '<span class="' + (p[1] > 0 ? "up" : "dn") + '">' + esc(p[0]) + " " + (p[1] > 0 ? "+" : "\u2212") + Math.abs(p[1]) + "%</span>"; }).join("");
}
/* a tanker refuels aircraft this close (3 since 21 Dec 2026) */
var TREACH = E.TANKER_REACH || 3;
/* What each unit does, in a sentence (Captain Russell, 20 Dec 2026: one clear description for every item). */
var SAT_TXT = "Photographs a patch of the map each day and shows the enemy there. It is never on the map, so nothing can hit it.";
var WRENCH = '<svg class="opi wr" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.5 3.5a5 5 0 0 0-5.3 6.6L3.5 16.8l3.7 3.7 6.7-6.7a5 5 0 0 0 6.6-5.3l-3 3-3.4-.6-.6-3.4z"/></svg>';
var ENG_TXT = "Builds Outposts and repairs bases. Drive it to a site on your own coast, or airlift it to an island your garrison holds, and keep it there until the end of the next day. A repair opens a cratered runway and gives back up to " + E.FIX_HP + " hit points.";
var UNIT_TEXT = {
  f22: "The best dogfighter in the sky and very hard to see. Wins air superiority and protects your other aircraft.",
  j20: "A stealth fighter with long-range missiles that shoots from 2 cells away. Wins air superiority.",
  f35: "A stealth fighter with the best sensors. Fights in the air or strikes ground targets.",
  j35: "A stealth fighter that fights in the air or strikes ground targets, at a lower cost.",
  b2: "A stealth bomber. Strikes bases, SAMs and garrisons, and fires 2 cruise missile salvos from far away.",
  h6k: "A long-range bomber. Fires cruise missile salvos from far away, but the enemy sees it coming.",
  kc46: "An air refueling tanker. Refuels up to 2 aircraft a day that end within " + TREACH + " cells of it. Aircraft on its refuel plan can also fly " + E.TANK_MOVE + " cells farther that day.",
  yy20: "An air refueling tanker. Refuels up to 2 aircraft a day that end within " + TREACH + " cells of it. Aircraft on its refuel plan can also fly " + E.TANK_MOVE + " cells farther that day.",
  c17: "A strategic airlifter. Carries garrisons, a SAM battery or an engineer team to islands, or flies supplies from the Main Base to an Outpost or an island you hold.",
  y20: "A strategic airlifter. Carries garrisons, a SAM battery or an engineer team to islands, or flies supplies from the Main Base to an Outpost or an island you hold.",
  e3: "A flying radar. Sees 4 cells, stealth aircraft too, and shares what it sees.",
  kj500: "A flying radar. Sees 4 cells, stealth aircraft too, and shares what it sees.",
  rq4: "An unarmed high-altitude drone. Scouts far ahead to lift the fog of war.",
  wz7: "An unarmed high-altitude drone. Scouts far ahead to lift the fog of war.",
  patriot: "A surface-to-air missile battery with 4 missiles. Shoots enemy aircraft and missiles in reach, and takes one shot at each enemy aircraft its radar sees fly through its reach. The A4/A7 sets its posture each day (Enhanced Sensors, Stealth or Hit and Run) and reloads it; the DIRMOBFOR can airlift it to a held island.",
  hq9: "A surface-to-air missile battery with 4 missiles. Shoots enemy aircraft and missiles in reach, and takes one shot at each enemy aircraft its radar sees fly through its reach. The A4/A7 sets its posture each day (Enhanced Sensors, Stealth or Hit and Run) and reloads it; the DIRMOBFOR can airlift it to a held island.",
  cca: "An unmanned drone wingman. Flies with a US fighter and takes a hit meant for it.",
  df26: "A land-based ballistic missile battery. Hits a target cell far across the sea every few days.",
  kh11: SAT_TXT, yaogan: SAT_TXT,
  decoy: "A fake unit. The enemy sees whatever you make it look like, all match, until it is hit. It drives over your own land and islands you hold.",
  redhorse: ENG_TXT, cneng: ENG_TXT,
  garrison: "Troops that seize and hold an island. It waits on a base until an airlifter loads it and lands it on an island."
};
/* the multirole loadout and the fighter task in one short line each (Captain Russell, 21 Dec 2026, gameplay review) */
var LOADOUT_FX = {aa: "Shoots enemy aircraft in range.", strike: "Hits a ground target next to where it ends the day.",
  sead: "Fires at an enemy SAM within " + (E.SEAD_RANGE || 2) + " cells; a hit silences it today."};
var TASK_FX = {sweep: "Fights enemy fighters first.", hunt: "Bombers and support first; harder (55% becomes 40%) when enemy fighters are close."};
function unitText(k) { var d = U[k]; return UNIT_TEXT[k] || (d ? d.role + "." : ""); }
/* Unit stats (Captain Russell, 20 Dec 2026): one row per attribute; a click on a row opens what it does in the game,
   from COMBAT.md, under the row. Open rows stay open across redraws (STAT_OPEN). */
var ODDS_LINE = "Every attack is one roll of 1 to 100. Each bonus or penalty is worth 15%, never below 10% or above 95%.";
/* a fighter's missiles (Captain Russell, 24 Dec 2026): on every fighter's card, and in Force Development */
["f22", "j20", "f35", "j35"].forEach(function (k) { UNIT_TEXT[k] += " Carries 2 missiles; the A4/A7 reloads it on a base."; });
/* Game terms explain themselves where they appear in the side panels (deep dive, 21 Dec 2026: terms become tooltips that
   lead to the rules): a dotted underline, a hover or focus tip, and a click opens the seat guide and reference. */
var GLOSSARY = [
  ["Fuel range", "How far from a friendly field an aircraft may end the day. Past it, a tanker must refuel it or it is lost."],
  ["Vision", "How far a unit's sensors see enemy units. What any unit sees, the whole side sees."],
  ["SEAD", "Suppression of Enemy Air Defenses: an anti-radiation missile at an enemy SAM within 2 cells. A hit silences it for the day."],
  ["posture", "A SAM's stance for the day, locked in by the A4/A7: Enhanced Sensors, Stealth or Hit and Run."],
  ["Main effort", "The JFACC's one focus area for the day, locked in for the whole staff."],
  ["datalink", "The A2/A6 ties one sensor aircraft to one fighter for the day. The fighter can shoot 1 cell farther at anything that sensor sees."],
  ["Decisive point", "A sub-objective the A5/A9 picks for the whole staff. Reach it in time and your side gains an advantage."],
  ["advantage", "The reward for reaching a decisive point. The A5/A9 picks one of three, and it works at once."],
  ["Victory Points", "The score: islands held each day and at the end, and enemy units destroyed."],
  ["research points", "Pay for upgrades. The bases bring them in each day."],
  ["Hunt", "A fighter task: go for bombers, tankers, radar planes and drones first."],
  ["Sweep", "A fighter task: go for armed enemy fighters first."],
  ["designated", "The A2/A6 marked this target: fighters and SAMs shoot at it first; strikes, missiles and SEAD on it hit 15% better."],
  ["Outpost", "A small base your engineer team builds on your coast or an island you hold: a runway, 2 supply a day and radar. The enemy can destroy it."],
  ["ace", "A fighter that shot down an enemy aircraft. With the Aces perk it hits 15% better from then on."],
  ["garrison", "Troops that hold an island. An airlifter carries them from a base and lands them on a beach."],
  ["decoy", "A fake unit that looks real to the enemy until it is hit."]
];
var STAT_DEF = {
  move: "How many cells it can travel in one day. All units move at the same time and don't fight along the way. A fuel farm adds 1; the Afterburners main effort adds 1 to every aircraft. A garrison moves 1 cell a day on its own island. SAMs and engineer teams (2 cells) and decoys (3) drive only over land your side holds.",
  reach: "How far from a friendly field (a base, or an Outpost, an ACE strip, or an island you hold with Forward refueling points) an aircraft may end the day. Past that, a friendly tanker within " + TREACH + " cells must refuel it, or it is lost (and the enemy scores nothing for it).",
  see: "How far its sensors see enemy units. What any unit sees, the whole side sees. Stealth aircraft are seen only from the smaller stealth number (usually next to it). A ground unit on high ground sees 1 farther.",
  stealth: "Enemy sensors see it only from close in: most units spot a stealth aircraft only from the next cell. Very low observable (the F-22) is seen 1 cell closer still, so most units spot it only in the same cell.",
  evade: "How much it takes off the chance of any fighter or SAM shooting at it, so it is harder to hit.",
  aa: "Its chance to hit another aircraft, before that aircraft's evade comes off. Each fighter armed for air-to-air fires once a day at an enemy aircraft its side can see in range. Each shot uses one of its missiles, and an empty fighter can't shoot until the A4/A7 reloads it on a base. Fighters that can reach the same aircraft all shoot at it until it is down, then go for the next: armed enemy fighters first on Sweep, bombers and support first on Hunt (15% less likely to hit when enemy fighters are close). " + ODDS_LINE,
  strike: "Its chance to hit a ground target. It must end its move on the target cell or next to it, and hits what the player picked if the side sees it, or the most expensive thing seen there. A building falls to one hit; a hit does 1 damage, 2 from a bomber. An Outpost takes 3 damage, a Main Base 8. Targeting pods add 15%, GPS jamming takes 15% off. " + ODDS_LINE,
  salvo: "How far its cruise missile salvo flies. Each salvo hits 70% of the time and does 2 damage if it gets through; every enemy SAM within its reach of the target gets one try to intercept it first. A parked bomber reloads from its base's spare salvos (Munitions storage), or fully with Deep magazines.",
  refuel: "How many aircraft it refuels a day. An aircraft past its fuel range ending within " + TREACH + " cells of this tanker is refueled instead of lost. An aircraft on its refuel plan can fly " + E.TANK_MOVE + " cells farther that day. A volcanic ash cloud stops it.",
  carry: "How many garrisons it carries. It lands one on an island beach (not jungle or high ground) for supply, with the JFACC's approval, then must end a day on one of its own bases to load the next. Or it loads supplies at the Main Base and delivers them to an Outpost or an island its side holds.",
  missile: "A ballistic missile from a Chinese base at any cell in range, then it reloads. It is intercepted like a salvo (the Patriot is 15% better against it), hits 70% of the time and does 2 damage.",
  mag: "How many missiles it carries. Each shot uses one. The A4/A7 has " + E.RELOADS + " reloads a day to hand out, one unit each; aircraft must be parked on a base.",
  sam: "Its chance to hit and its reach against enemy aircraft. It fires at enemy aircraft that end the day in reach and tries to intercept enemy missiles, then takes one shot at each enemy aircraft its radar sees fly through its reach. Each shot or intercept uses one of its 4 missiles. The A4/A7 sets its posture each day. On high ground it reaches 1 farther.",
  hp: "Hits it can take before it is destroyed. A destroyed enemy unit scores a quarter of its cost in Victory Points, rounded up."
};
var STAT_OPEN = {};
if (typeof document !== "undefined") document.addEventListener("click", function (e) {
  var t = e.target && e.target.closest && e.target.closest(".stile"); if (!t) return;
  var box = t.closest(".stiles"), k = t.dataset.k, on = STAT_OPEN.k !== k;
  STAT_OPEN.k = on ? k : "";
  box.querySelectorAll(".stile").forEach(function (b) { b.setAttribute("aria-pressed", String(on && b === t)); });
  var p = box.querySelector(".sdef"); p.hidden = !on; p.textContent = on ? STAT_DEF[k] || "" : "";
});
/* An aircraft token is a squadron, not one jet (Captain Russell, 21 Dec 2026, gameplay review). */
/* what a unit is for, in a word or two, beside its name in every detail pane (Captain Russell, 24 Dec 2026) */
var JOB = {f22: "Fighter", j20: "Fighter", f35: "Multirole fighter", j35: "Multirole fighter", b2: "Bomber", h6k: "Bomber", kc46: "Refueler", yy20: "Refueler", c17: "Airlift", y20: "Airlift",
  e3: "Radar plane", kj500: "Radar plane", rq4: "Scout drone", wz7: "Scout drone", cca: "Drone wingman", patriot: "SAM", hq9: "SAM", df26: "Missile battery", garrison: "Ground troops", redhorse: "Engineers", cneng: "Engineers", kh11: "Satellite", yaogan: "Satellite", decoy: "Decoy"};
function jobTag(k) { return JOB[k] && JOB[k] !== (U[k] || {}).name ? '<span class="jobt">' + JOB[k] + "</span>" : ""; }
/* the "What it does" block of the selected unit, the same as in Force Development; a SAM's is shorter there because its
   posture and reloads are explained by its own cards */
var CARD_TEXT = {patriot: "A surface-to-air missile battery with 4 missiles. Shoots enemy aircraft and missiles in reach, even aircraft that only fly past."};
CARD_TEXT.hq9 = CARD_TEXT.patriot;
function whatItDoes(k) { return '<p class="blk2">What it does</p><p class="tdtx">' + esc(CARD_TEXT[k] || unitText(k)) + "</p>"; }
function roleOf(d) { return d.kind === "air" && !d.wingman ? d.role + " squadron" : d.role; }
/* the satellite acts from off the map */
function offBoard(d) { return d.kind === "space"; }
/* bar: the health bar beside the name already shows the hit points */
function stats(d, bar) {
  var s = [];
  if (d.move != null && d.kind !== "space") s.push(["move", "Move", d.move]);
  if (d.reach) s.push(["reach", "Fuel range", d.reach]);
  if (d.see) s.push(["see", "Vision", d.see + (d.seeStealth > 1 ? " (stealth " + d.seeStealth + ")" : "")]);
  if (d.stealth) s.push(["stealth", "Stealth", d.stealth === 2 ? "Very low" : "Yes"]);
  if (d.evade) s.push(["evade", "Evade", "\u2212" + 15 * d.evade + "%"]);
  if (d.aa) s.push(["aa", "Air-to-air", startPct(d.aa) + "%" + (d.aaRange > 1 ? ", " + d.aaRange + " cells" : "")]);
  if (d.mag && !d.sam) s.push(["mag", "Missiles", d.mag]);
  if (d.strike) s.push(["strike", "Strike", startPct(d.strike) + "%" + (d.dmg > 1 ? ", " + d.dmg + " damage" : "")]);
  if (d.salvos) s.push(["salvo", "Salvo range", d.salvoRange]);
  if (d.refuel) s.push(["refuel", "Refuels", d.refuel]);
  if (d.carry) s.push(["carry", "Carries", d.carry]);
  if (d.missile) s.push(["missile", "Missile", d.missile.range + " cells, every " + d.missile.every + " days"]);
  if (d.sam) s.push(["sam", "SAM", startPct(d.sam) + "%, " + d.samRange + " cells" + (d.vsMissile ? ", " + startPct(d.sam + d.vsMissile) + "% vs missiles" : "")]);
  /* the satellite is never on the map, so nothing can hit it (Captain Russell, 23 Dec 2026) */
  if (d.hp && !bar && !offBoard(d)) s.push(["hp", "Hit points", d.hp]);
  if (!s.length) return "";
  /* condensed (Captain Russell, 21 Dec 2026: the rows took too much room): a grid of small tiles; a click shows what
     that number does in one line under the grid */
  var k = s.some(function (q) { return q[0] === STAT_OPEN.k; }) ? STAT_OPEN.k : "";
  return '<div class="stiles">' + s.map(function (q) {
    return '<button type="button" class="stile' + (String(q[2]).length > 4 ? " wide" : "") + '" data-k="' + q[0] + '" aria-pressed="' + String(q[0] === k) + '" title="' + esc(STAT_DEF[q[0]] || "") + '"><span class="sk">' + q[1] + '</span><b>' + q[2] + "</b></button>";
  }).join("") + '<p class="sdef"' + (k ? "" : " hidden") + ">" + esc(k ? STAT_DEF[k] || "" : "") + "</p></div>";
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
function bldTag(list) {
  var t = list.map(function (b) { return NAME[b.side] + " " + B[b.kind].name; }).join(", ");
  return '<span class="bld ' + list[0].side + '" title="' + esc(t) + '">' + esc(B[list[0].kind].short) + (list.length > 1 ? "+" + (list.length - 1) : "") + "</span>";
}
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
    return '<li data-i="' + idx(e) + '" class="' + cls + '"' + (e.at ? ' data-at="' + e.at.join(",") + '" tabindex="0"' : "") + ">" + (e.roll ? '<span class="roll" title="The d100 roll: a hit needs a roll at or under the odds">Roll ' + e.roll + "</span>" : "") + vpx(esc(e.text), e.side) + "</li>";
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
      stripEl.addEventListener("click", function (e) { var t = e.target.closest("[data-fstab]"); if (!t) return; e.stopPropagation(); ui.fstab = t.dataset.fstab; drawStrip(cfg.side()); var b = stripEl.querySelector('[data-fstab="' + ui.fstab + '"]'); if (b) b.focus(); }); }
  }
  /* Each note is its own gold tag, as many side by side as fit on the row; only the ones that don't fit go behind
     "+N more", which opens the whole list over the map (Captain Russell, 22 Dec 2026). */
  var notesKey = "[]";
  /* what is happening (the day is over, a request went out) comes first in green, then the gold order notes
     (Captain Russell, 23 Dec 2026: key notifications go under the map, not in the right panel): cfg.mapNotes() */
  function drawNotes(notes) {
    if (!notesEl) return;
    var info = (cfg.mapNotes ? cfg.mapNotes() || [] : []).filter(Boolean), list = info.concat(notes);
    var key = JSON.stringify([info, notes]); if (key === notesKey) return;
    var was = notesEl.querySelector("details"), open = !!(was && was.open); notesKey = key;
    notesEl.innerHTML = list.map(function (e, i) { return '<p class="mnote' + (i < info.length ? " info" : "") + '"' + (i < info.length ? ' role="status"' : "") + ' title="' + esc(e) + '">' + vpx(esc(e)) + "</p>"; }).join("") +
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
    if (n === 1) notesEl.classList.add("full");
  }
  /* The row above the map (COA, Victory Points, supply, research points, main effort) grows into the room the window has to
     spare (Captain Russell, 22 Dec 2026): the height a map as wide as it can be leaves over, and the width between the
     toolbar's own controls. It is one row for a side and one row per side for the White Cell (23 Dec 2026). The size
     follows the window, not the numbers, so a new number never resizes it. It sits over the middle of the map, or slides
     clear of the controls in a narrow window. */
  var HEAD = null;
  function fitHead(lay, col, w, pad) {
    var tb = lay.parentNode.querySelector(".toolbar"), sw = tb && tb.querySelector(".scorewrap"); if (!sw || !tb.offsetWidth) return;
    var both = sw.querySelectorAll(".sup").length > 1, rows = both ? 2 : 1, wide = innerWidth >= 1600;
    var key = innerWidth + "x" + innerHeight + (both ? "b" : ""); if (lay.classList.contains("wide") && HEAD) return;
    var box = tb.getBoundingClientRect(), cb = col.getBoundingClientRect(), c = (cb.left + cb.right) / 2, l = box.left, r = box.right;
    /* the widest the row gets at its normal size: every badge, spending waiting on the day's end, the longest main effort */
    var need = both ? 470 : wide ? 790 : 690, stack = getComputedStyle(sw).position !== "absolute";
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
    var half = need * a / 2, x = Math.max(l + 12 + half, Math.min(r - 12 - half, c));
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
  function st() { var x = cfg.state(); if (x && E.useMap) E.useMap(x.map || null, x.perks || null); return lateState(x); }
  function view() { return isrView(fogView(lateView(cfg.view()))); }
  /* No spoilers (Captain Russell, 24 Dec 2026: the results showed before their animations). While a day plays back,
     everything on screen reads the day as far as it has played: a unit about to be shot down is still in the strip, a
     hit shows no damage and no way home, and a base or building still stands, each until its own event has played.
     ui.before is the state the day started from; the playback says which events are still to come. Drawing only. */
  var LATE = {kill: 1, lost: 1, damaged: 1, repair: 1, crater: 1, basehit: 1, basefall: 1, ace: 1};
  function workEv(e) { return (e.k === "build" && (e.what === "opwork" || e.what === "outpost")) || (e.k === "repair" && !!e.team); }   /* an engineer team starts or finishes */
  function lateWorthy(e) { return !!(LATE[e.k] || workEv(e) || (e.hit && e.target)); }
  function remember(x) {
    if (!x || !x.units) return;
    var k = x.turn + (x.over ? "over" : "");
    if (ui.nowKey != null && ui.nowKey !== k) { ui.before = ui.nowRaw && ui.nowRaw.turn <= x.turn ? ui.nowRaw : null; ui.beforeIsr = ui.isrOn; ui.late = null; }
    ui.nowKey = k; ui.nowRaw = x;
  }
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
  function lateUnit(u, was, evs) {
    var air = E.isAir(u), about = function (e) { return (e.unit || e.team) === u.id && (e.k === "kill" || e.k === "lost" || e.k === "damaged" || e.k === "repair" || e.k === "ace" || workEv(e)) || (!air && e.hit && e.target === u.id); };
    if (!evs.some(about)) return u;
    var took = ui.late.done.filter(function (e) { return air ? e.k === "damaged" && e.unit === u.id : e.hit && e.target === u.id; }).length;
    var c = Object.assign({}, u), full = was ? was.hp : U[u.type].hp;
    c.hp = Math.max(1, full - took);
    if (was && evs.some(function (e) { return workEv(e) && (e.unit || e.team) === u.id; })) c.work = was.work;
    if (was && evs.some(function (e) { return e.k === "ace" && e.unit === u.id; })) c.ace = was.ace;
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
  function lateBlds(list, evs) {
    var falls = evs.filter(function (e) { return (e.k === "kill" && !e.unit) || e.k === "basefall"; }); if (!falls.length) return list;
    var up = {}; list.forEach(function (b) { if (b.alive !== false) up[b.id] = 1; });
    return list.filter(function (b) { return b.alive !== false; }).concat((ui.before.buildings || []).filter(function (b) { return b.alive !== false && !up[b.id] && falls.some(function (e) { return sameAt(e, b.x, b.y); }); }));
  }
  function lateBusy() { return !!(root.SFFX && root.SFFX.busy && root.SFFX.busy()); }
  /* the decisive point as it stood when the day began: how it went, its advantage and tomorrow's list wait for the playback */
  function waitDp(x, s) { return Object.assign({}, E.dpNow(x, s), {now: ui.before ? E.dpNow(ui.before, s).now : null, board: [], wait: []}); }
  function lateState(x) {
    remember(x); var evs = x && lateEvents(); if (!evs) return x;
    if (ui.lateOf && ui.lateOf.x === x && ui.lateOf.q === ui.late && ui.lateOf.n === ui.late.done.length) return ui.lateOf.s;
    var bases = {}, was = ui.before.bases || {};
    Object.keys(x.bases).forEach(function (k) { bases[k] = lateBase(x.bases[k], was[k], evs); });
    Object.keys(was).forEach(function (k) { if (!bases[k] && evs.some(function (e) { return e.k === "basefall" && sameAt(e, was[k].x, was[k].y); })) bases[k] = was[k]; });
    var s = Object.assign({}, x, {units: lateUnits(x.units, null, evs), bases: bases, buildings: lateBlds(x.buildings || [], evs), vp: evs.length ? ui.before.vp || x.vp : x.vp,
      dp: {usa: waitDp(x, "usa"), china: waitDp(x, "china")}});
    ui.lateOf = {x: x, q: ui.late, n: ui.late.done.length, s: s};
    return s;
  }
  function lateView(v) {
    var evs = v && ui.before && lateEvents(); if (!evs || !evs.length) return v;
    var was = ui.before.bases || {}, have = {}, wu = {}; ui.before.units.forEach(function (u) { wu[u.id] = u; });
    var bases = v.bases.map(function (b) { have[b.id] = 1; return lateBase(b, was[b.id], evs); });
    Object.keys(was).forEach(function (k) { var b = was[k]; if (!have[k] && (b.side === v.side || v.cells[b.x + "," + b.y]) && evs.some(function (e) { return e.k === "basefall" && sameAt(e, b.x, b.y); })) bases.push(Object.assign({id: k}, b)); });
    return Object.assign({}, v, {units: lateUnits(v.units, v.side, evs), enemies: v.enemies.map(function (u) { return lateUnit(u, wu[u.id], evs); }), bases: bases, vp: ui.before.vp || v.vp,
      buildings: lateBlds(v.buildings || [], evs).filter(function (b) { return b.side === v.side || v.cells[b.x + "," + b.y]; })});
  }
  /* the playback calls these: a new run starts from the day's beginning, and each event shows its result once it has played */
  function lateStart(events) { ui.late = {all: events || [], done: []}; if (ui.before) { if (els.map && els.map.isConnected) drawMap(); if (events.length) lateDraw(); } }
  function latePlayed(e, quiet) { if (!ui.late || ui.late.done.indexOf(e) >= 0) return; ui.late.done.push(e); if (!quiet && ui.before && (lateWorthy(e) || e.k === "inject")) lateDraw(); else if (e.k === "arrive" || e.scoot) fogTick(); }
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
      var due = q.all.filter(function (e) { return e.k === "arrive" && e.side === sd && q.done.indexOf(e) < 0; }), old = {};
      ui.before.units.forEach(function (u) { old[u.id] = 1; });
      now = Object.assign({}, g, {units: g.units.filter(function (u) {
        /* a new unit sees nothing until it arrives */
        return u.side !== sd || old[u.id] || !due.some(function (e) { return sameAt(e, u.x, u.y) && (e.text || "").indexOf(" " + u.label + " arrives") >= 0; });
      }).map(function (u) { var p = u.side === sd && q.pos[u.id]; return p && (p[0] !== u.x || p[1] !== u.y) ? Object.assign({}, u, {x: p[0], y: p[1]}) : u; })});
    }
    var end = E.sightOf(cfg.state(), sd), cur = seesWithout(now, sd, shut, isl, q && ui.beforeIsr === sd), vc = Object.assign({}, cur.cells);
    Object.keys(v.cells).forEach(function (k) { if (!end.cells[k]) vc[k] = true; });   /* what no sensor explains, a satellite photo, stays */
    var bases = (ui.mem && ui.mem.bases) || {}, noB = {};
    shut.forEach(function (e) { if (e.what === "outpost") Object.keys(g.bases).forEach(function (k) { if (g.bases[k].side === sd && atXY(g.bases[k], e)) noB[k] = 1; }); });
    return Object.assign({}, v, {cells: vc, enemies: v.enemies.filter(function (u) { return cur.units[u.id] || !end.units[u.id]; }),
      buildings: v.buildings.filter(function (b) { return b.side === sd || vc[b.x + "," + b.y]; }),
      bases: v.bases.filter(function (b) { var k = b.x + "," + b.y; return !noB[b.id] && (b.side === sd || vc[k] || !v.cells[k] || bases[b.id]); })});
  }
  /* Locking in the Intelligence main effort opens the extra sight one unit at a time (Captain Russell, 24 Dec 2026): ui.isr
     holds the steps, nearest the Main Base first, and what a step adds stays under the fog until its turn. */
  function isrSteps(v, fog) {
    var g = st(), sd = v.side, by = {}, main = Object.keys(g.bases).map(function (k) { return g.bases[k]; }).filter(function (b) { return b.side === sd && b.kind === "main"; })[0];
    var add = function (x, y, see, name) { var k = x + "," + y; if (see > 0 && !(by[k] && by[k].r >= see)) by[k] = {at: [x, y], r: see, name: name, cells: [], units: []}; };
    g.units.forEach(function (u) { if (u.side === sd && u.alive !== false && !u.aboard && u.x != null && U[u.type].see) add(u.x, u.y, E.sensorOf(g, u, 2).see, u.label); });
    Object.keys(g.bases).forEach(function (k) { var b = g.bases[k]; if (b.side === sd && !b.out) add(b.x, b.y, E.inEffect(g, "seafog", b.x, b.y) ? 0 : 4, b.kind === "main" ? "Main Base" : "Outpost"); });
    var steps = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return main ? E.dist(main.x, main.y, a.at[0], a.at[1]) - E.dist(main.x, main.y, b.at[0], b.at[1]) : 0; });
    var first = function (x, y) { return steps.filter(function (s) { return E.dist(s.at[0], s.at[1], x, y) <= s.r; })[0]; };
    Object.keys(v.cells).forEach(function (k) { var c = xyOf(k), s = fog[k] && first(c[0], c[1]); if (s) s.cells.push(c); });
    var plain = E.sightOf(g, sd, false).units;
    v.enemies.forEach(function (u) { var s = !plain[u.id] && first(u.x, u.y); if (s) s.units.push(u.id); });
    return steps.filter(function (s) { return s.cells.length || s.units.length; });
  }
  function isrView(v) {
    var q = ui.isr; if (!v || !q || q.side !== v.side || q.turn !== v.turn || busyFx()) return v;
    var vc = Object.assign({}, v.cells), hide = {};
    q.steps.forEach(function (s) { s.cells.forEach(function (c) { delete vc[c[0] + "," + c[1]]; }); s.units.forEach(function (id) { hide[id] = 1; }); });
    return Object.assign({}, v, {cells: vc, enemies: v.enemies.filter(function (u) { return !hide[u.id]; }),
      buildings: v.buildings.filter(function (b) { return b.side === v.side || vc[b.x + "," + b.y]; }),
      bases: v.bases.filter(function (b) { var k = b.x + "," + b.y; return b.side === v.side || vc[k] || !v.cells[k] || (ui.mem && ui.mem.bases && ui.mem.bases[b.id]); })});
  }
  function isrPlay(q) {
    var gap = Math.max(600, Math.min(1000, 9000 / q.steps.length));
    (function next() {
      if (ui.isr !== q) return;
      var s = q.steps[0], here = s && els.map && els.map.isConnected && cfg.side() === q.side && !busyFx() && st().turn === q.turn;
      if (!here) { ui.isr = null; if (s && els.map && els.map.isConnected) drawMap(); return; }
      root.SFFX.intelReveal(els.map, s.cells, [s.at], {r: s.r, quick: true, label: s.name.toUpperCase() + ": VISION " + s.r});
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
  /* a bought garrison waits on its base until an airlifter loads it (21 Dec 2026) */
  function waitsLift(u) { return !!u && u.type === "garrison" && !u.aboard && u.x != null && !E.islandAt(u.x, u.y); }
  /* A unit as this screen may know it: an enemy comes from the side's view, so a decoy keeps looking like what it
     imitates (test and practice mode hold the whole game). */
  function seen(id) {
    var u = unit(id), v = view(); if (!u || !v || u.side === v.side) return u;
    var e = v.enemies.filter(function (q) { return q.id === id; })[0];
    if (!e) return null; var c = {}; Object.keys(e).forEach(function (k) { c[k] = e[k]; }); c.alive = true; return c;
  }
  function O() { return cfg.orders(); }
  /* A2 target designation (Captain Russell, 21 Dec 2026, gameplay review): up to E.marksFor enemy targets a day */
  function marks() { var o = O(); return (o && o.mark) || []; }
  function isMarked(id) { return !!id && marks().indexOf(id) >= 0; }
  /* every designation the map should show: the side's own, or both sides' on the White Cell map */
  function markSet() { var m = {}; orderSets().forEach(function (set) { (set.o.mark || []).forEach(function (id) { m[id] = set.s; }); }); return m; }
  /* may this side designate that enemy unit or building right now (seen now, as its screen shows it) */
  function markOk(id) {
    var v = view(), sd = cfg.side(); if (!sd || !O()) return false;
    if (v) return v.enemies.some(function (q) { return q.id === id && q.x != null; }) ||
      (v.buildings || []).some(function (b) { return b.id === id && b.side !== sd && v.cells[b.x + "," + b.y]; });
    return E.markable(st(), sd, id, O());
  }
  /* SEAD (Captain Russell, 21 Dec 2026, gameplay review): the enemy SAMs a multirole jet on its SEAD loadout could fire
     its anti-radiation missile at from where it ends the day, designated first; why is set for one it may not hit */
  function loOf(u) { var o = (O() && O().units[u.id]) || {}; return o.loadout || u.loadout || "aa"; }
  function seadOn(u) { return !!(u && U[u.type] && U[u.type].multirole && u.side === cfg.side() && loOf(u) === "sead" && !E.damaged(u)); }
  function seadTargets(u, from) {
    var v = view(), g = st(), sd = u.side; if (!v) return [];
    var e = from || endOf(u), me = {type: u.type, side: sd, x: e[0], y: e[1]};
    return v.enemies.filter(function (t) { return t.x != null && U[t.type] && U[t.type].sam && E.dist(e[0], e[1], t.x, t.y) <= E.SEAD_RANGE; }).map(function (t) {
      var why = E.noStrikeAt(g, t.x, t.y) ? "In a no-strike area today" : E.cityAt(t.x, t.y) ? "In a city: off limits" :
        (g.shipping || []).some(function (c) { return c[0] === t.x && c[1] === t.y; }) ? "In a shipping lane: off limits" : "";
      return {t: t, why: why, mk: isMarked(t.id), d: E.dist(e[0], e[1], t.x, t.y), o: why ? null : E.odds(g, me, t, "sead", {marked: isMarked(t.id)})};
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
  function locked() { return cfg.locked ? cfg.locked() : false; }
  function canTeam(f) { return !locked() && (cfg.team || []).indexOf(f) >= 0; }
  function mine(u) { return !locked() && u && u.alive && cfg.side() === u.side && cfg.can(u); }
  function changedUnit(id) { var o = O().units[id]; if (o && !Object.keys(o).length) { delete O().units[id]; o = null; } var p = {units: {}}; p.units[id] = o || null; cfg.changed(p); }
  function meNow() { var sd = cfg.side(); return sd === "china" && E.active(st(), "comms", "china").length ? null : O().mainEffort; }
  function changedTeam(f) { var p = {team: {}}; p.team[f] = O()[f]; cfg.changed(p); }
  /* The A2/A6's pick goes to the JFACC at once (Captain Russell, 20 Dec 2026: no Lock in target step). The A2/A6 may pick
     again until the JFACC approves; the approval locks it in (and takes the photo). */
  /* With the Second look perk the A2/A6 aims both photos in a row and both wait on the JFACC together (Captain Russell,
     23 Dec 2026): sat and sat2 in the draft. satFree is the next empty one, or null when every photo left is aimed;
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
     played: a Radar site's and an Outpost's sight, the Outpost itself, Sensor fusion and Signals intelligence, and a
     radar island's sight when the island changes hands. Drawing only: the engine already counts them. */
  var OPENS = {radar: 1, outpost: 1, sensor: 1, sigint: 1};
  function openKey(e) { return [e.turn, e.side, e.what, e.at || ""].join("|"); }
  function dayOpens() { return (cfg.events ? cfg.events() : []).filter(function (e) { return (e.k === "build" || e.k === "upgrade") && OPENS[e.what]; }); }
  function stillShut() { var op = ui.opened || {}; return dayOpens().filter(function (e) { return !op[openKey(e)]; }); }
  function atXY(b, e) { return e.at && b.x === e.at[0] && b.y === e.at[1]; }
  function seesWithout(g, s, evs, isl, isr) {
    var q = Object.assign({}, g), mine = evs.filter(function (e) { return e.side === s; });
    q.buildings = (g.buildings || []).filter(function (b) { return !mine.some(function (e) { return b.side === s && b.kind === e.what && atXY(b, e); }); });
    q.bases = {}; Object.keys(g.bases || {}).forEach(function (k) { var b = g.bases[k]; if (!mine.some(function (e) { return e.what === "outpost" && b.side === s && atXY(b, e); })) q.bases[k] = b; });
    var up = {}; Object.keys(g.upgrades || {}).forEach(function (k) { up[k] = g.upgrades[k]; });
    if (up[s]) { up[s] = Object.assign({}, up[s], {done: Object.assign({}, up[s].done)}); mine.forEach(function (e) { delete up[s].done[e.what]; }); }
    q.upgrades = up;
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
    var isl = h && SC.islands.filter(function (i) { return (e.text || "").indexOf(" holds " + i.name) >= 0 && g.islands[i.id].holder === e.side && h[i.id] != null && h[i.id] !== e.side; })[0];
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
    if (e.what === "radar") return {cells: cells, origins: [e.at], r: 4, label: "RADAR SITE: VISION 4"};
    if (e.what === "outpost") return {cells: cells, origins: [e.at], r: 2, label: "OUTPOST: VISION 2"};
    var us = (v ? v.units.concat(v.enemies) : g.units.filter(function (u) { return u.alive; })).filter(function (u) { return u.x != null; });
    if (e.what === "sensor") return cells.length ? {cells: cells, origins: us.filter(function (u) { return u.side === e.side && /ISR drone|Early warning/.test(U[u.type].role || ""); }).map(function (u) { return [u.x, u.y]; }), r: 4, label: "SENSOR FUSION: VISION 1 FARTHER"} : null;
    var found = us.filter(function (u) { return n.units.indexOf(u.id) >= 0; }).map(function (u) { return [u.x, u.y]; });
    return found.length ? {cells: found, origins: [], label: "SIGNALS INTELLIGENCE: SAM FOUND"} : null;
  }
  function drawMap() {
    if (!ui._open && els.map && root.SFFX && root.SFFX.onOpen) {
      ui._open = true;
      root.SFFX.onOpen({map: els.map, open: openedBy, played: latePlayed, flown: flown, landed: landed, lit: function (c) { var v = view(); return !v || !!v.cells[c[0] + "," + c[1]]; }, start: function (events) { lateStart(events || []); if (dayOpens().length) { ui.opened = {}; drawMap(); } }});
    }
    if (!ui._idle && root.SFFX && root.SFFX.onIdle) { ui._idle = true; root.SFFX.onIdle(function () { ui.late = null; if (els.map && els.map.isConnected) { drawMap(); drawPanel(); } }); }
    var g = st(), sd = cfg.side(), v = view(), sel = ui.sel ? unit(ui.sel) : null;
    var shut = busyFx() ? stillShut().filter(function (e) { return !sd || e.side === sd; }) : [], oldIsl = oldHolders(g), noBase = {};
    shut.forEach(function (e) { if (e.what === "outpost") Object.keys(g.bases).forEach(function (k) { if (g.bases[k].side === e.side && atXY(g.bases[k], e)) noBase[k] = 1; }); });
    var reach = {}, pickable = {}, satAll = sd ? E.satAreas(st(), sd) : [], satMore = sd && !E.satUsed(st(), sd);
    /* a satellite aim the A2/A6 picked or locked in, not yet approved: its photo area gets a dashed bubble (satSvg) */
    var satAimAreas = satMore && O() ? E.satAims(O()).map(function (q) { return E.satBox(g, sd, q.at); }) : [];
    /* the cells where the selected aircraft would run dry without a tanker in reach (Captain Russell, 20 Dec 2026); moveLines draws both */
    var dry = {};
    if (sel && mine(sel) && !ui.pick && !goesHome(sel)) E.moveCells(g, sel, O()).forEach(function (c) { reach[c[0] + "," + c[1]] = true; var f = E.fuelCheck(g, sel, c, O()); if (f && !f.ok) dry[c[0] + "," + c[1]] = f; });
    ui.zone = {move: Object.keys(reach), dry: Object.keys(dry)};
    if ((ui.pick === "strike" || ui.pick === "salvo" || ui.pick === "fire") && sel) {
      var e = ui.pick === "fire" ? [sel.x, sel.y] : endOf(sel), r = ui.pick === "strike" ? 1 : ui.pick === "fire" ? U[sel.type].missile.range : (U[sel.type].salvoRange || 0);
      for (var x = 0; x < SC.w; x++) for (var y = 0; y < SC.h; y++) if (E.dist(e[0], e[1], x, y) <= r) pickable[x + "," + y] = true;
    }
    /* the picked engineer team lights up the cells it can reach today where an Outpost may go (24 Dec 2026) */
    var et = ui.sel && sd && O() ? unit(ui.sel) : null;
    if (et && U[et.type].eng && mine(et) && !et.aboard && !et.work) { var ec = {}; E.moveCells(g, et, O()).concat([[et.x, et.y]]).forEach(function (c) { ec[c[0] + "," + c[1]] = 1; });
      E.outpostCells(g, sd, E.queuedOutposts(g, sd, O(), et.id)).forEach(function (c) { if (ec[c[0] + "," + c[1]]) pickable[c[0] + "," + c[1]] = true; }); }
    var fxDay = g.turn - (injectWait() ? 1 : 0), fx = {}, effs = (v ? v.effects : g.effects || []).filter(function (q) { return fxDay >= q.from && fxDay <= q.to; });
    function fxAdd(x, y, c, t) { var k = x + "," + y; (fx[k] = fx[k] || {c: [], t: []}); if (fx[k].c.indexOf(c) < 0) { fx[k].c.push(c); fx[k].t.push(t); } }
    /* each inject names itself on the map, at the centre of its area or its island (20 Dec 2026) */
    var fxLabs = "", FXNAME = {typhoon: "Typhoon", quake: "Earthquake", ash: "Ash cloud", gps: "GPS jamming", fishing: "Fishing fleet", seafog: "Sea fog",
      nostrike: "No strikes", monsoon: "Monsoon", depotfire: "Depot fire", cache: "Supply cache", wave: "Rogue wave", shipping: "Shipping lane"};
    var labAt = {};
    function fxLab(q, c, edge) { if (!c || !FXNAME[q.k]) return; var m = E.hexMid(c[0], c[1]), lk = c[0] + "," + c[1], n = labAt[lk] = (labAt[lk] || 0) + 1;
      fxLabs += '<span class="fxname ' + q.k + (edge ? " " + edge : "") + '" style="--ix:' + m[0] + ";--iy:" + m[1] + ";--n:" + (n - 1) + '">' + (q.k === "nostrike" && q.evac ? "Evacuation" : FXNAME[q.k]) + "</span>"; }
    effs.forEach(function (q) {
      var xx, yy;
      if (q.island) { var li = SC.islands.filter(function (i) { return i.id === q.island; })[0]; if (li) { var ly = Math.max.apply(null, li.cells.map(function (c) { return c[1]; })); fxLab(q, li.cells.filter(function (c) { return c[1] === ly; })[0]); } }
      else if (q.k === "shipping" && q.cells && q.cells.length) fxLab(q, q.cells[Math.floor(q.cells.length / 2)]);
      /* a hex area names itself at its bottom edge, not its middle, so the label stays off the island names and the
         units inside it (21 Dec 2026, usability pass); at the foot of the map it goes to the top edge */
      else { var lc = E.effectArea(q, fxDay); if (lc && (q.path || q.area)) {
        if (lc[3] === "hex" || q.path) { var lr = lc[2] || 1, ly2 = lc[1] + lr < SC.h ? lc[1] + lr : lc[1] - lr; fxLab(q, [lc[0], Math.max(0, ly2)], ly2 > lc[1] ? "low" : "high"); }
        else fxLab(q, [lc[0] + 1, lc[1] + 1]); } }
      var za = E.effectArea(q, fxDay), zc = function (cls, tip, area) { E.zoneCells(area || za).forEach(function (c) { fxAdd(c[0], c[1], cls, tip); }); };
      var islC = function (cls, tip) { var isl = SC.islands.filter(function (i) { return i.id === q.island; })[0]; if (isl) isl.cells.forEach(function (c) { fxAdd(c[0], c[1], cls, tip); }); };
      if (q.k === "typhoon") {
        if (q.path) { zc("storm", "Typhoon: no aircraft may end the day here or launch from here");
          var nxt = fxDay + 1 <= q.to ? E.effectArea(q, fxDay + 1) : null; if (nxt) zc("stormnext", "Typhoon tomorrow", nxt); }
        else for (xx = q.area[0]; xx < q.area[0] + 3; xx++) for (yy = q.area[1]; yy < q.area[1] + 3; yy++) fxAdd(xx, yy, "storm", "Typhoon: closed to aircraft");
      }
      if (q.k === "windfall") for (xx = q.area[0]; xx < q.area[0] + 4; xx++) for (yy = q.area[1]; yy < q.area[1] + 4; yy++) fxAdd(xx, yy, "wind", "Intel windfall");
      if (q.k === "shipping") q.cells.forEach(function (c) { fxAdd(c[0], c[1], "ship", "Shipping lane: a strike here costs 5 VP"); });
      if (q.k === "gps" && za) zc("gps", "GPS jamming: strikes and missiles here hit 15% less (55% becomes 40%)");
      if (q.k === "nostrike" && za) zc("nostrike", q.evac ? "Civilian evacuation: no strikes or missiles here" : "No-strike area (ROE)");
      if (q.k === "quake" && za) zc("quake", "Earthquake: runways here closed until engineers repair them");
      if (q.k === "ash" && za) zc("ash", "Volcanic ash: tankers can't refuel here, aircraft lose 1 fuel range");
      if (q.k === "fishing" && za) zc("fish", "Fishing fleet: every unit here is seen by both sides");
      if (q.k === "seafog" && za) zc("seafog", "Sea fog: units here are seen only from their own cell");
      if (q.k === "monsoon") islC("monsoon", "Monsoon: no airlift landings");
      if (q.k === "depotfire") islC("fire", "Fuel depot fire: no income, no refuel");
      if (q.k === "cache") islC("cache", "Supply cache: the first garrison here gets 5 supply");
      if (q.k === "wave") islC("wave", "Rogue wave: beach garrisons lost 1 hit point");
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
    /* the A2's designated targets wear a crosshair on every screen of the side; the enemy SAMs the selected SEAD jet
       could fire at get a dashed ring (Captain Russell, 21 Dec 2026, gameplay review) */
    var mkd = markSet(), sdT = {};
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
      var ex = (mkd[u.id] && mkd[u.id] !== u.side ? " marked" : "") + (sdT[u.id] ? " seadt" : "");
      put(u.x, u.y, chip(u, sd, false, (sel && sel.id === u.id) || (ui.group || []).indexOf(u.id) >= 0, ctl(u) + (go ? " going" : "") + ex, !sd || u.side === sd ? cargoOf(g, u) : null, heads[u.id]));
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
    var fogNow = {}, mem = ui.mem || (ui.mem = {}), fogKey = (sd || "white") + ":" + g.turn + (intelOn ? ":isr" : "");
    var unfog = mem.fog && mem.fogSide === (sd || "white") && (mem.fogKey !== fogKey || busyFx() || ui.isr) ? mem.fog : null;
    if (unfog && intelOn && v && !busyFx() && mem.fogKey === sd + ":" + g.turn && root.SFFX && root.SFFX.intelReveal && !(root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches)) {
      var isr = {side: sd, turn: g.turn, steps: isrSteps(v, mem.fog)};
      if (isr.steps.length) { ui.isr = isr; mem.fogKey = fogKey; setTimeout(function () { isrPlay(isr); }, 30); return drawMap(); }
    }
    var fresh = mem.sel !== ui.sel; mem.sel = ui.sel;
    var holdPrev = mem.hold || null; mem.hold = {};
    var html = "", inames = "", tops = "", thr = ui.threat && v && sd ? threatCells(g, v, sd) : null;
    if (ui.thrBtn) ui.thrBtn.hidden = !sd || !v;
    drawDp(sd);
    for (var yy = 0; yy < SC.h; yy++) for (var xx = 0; xx < SC.w; xx++) {
      var k = xx + "," + yy, cls = ["cell"], b = E.baseAt(g, xx, yy), isl = E.islandAt(xx, yy), inner = "";
      if (b && noBase[b.id]) b = null;   /* an Outpost appears as its opening plays */
      var tile = E.tileAt(xx, yy), tipsX = [];
      if (isLand(g, xx, yy)) cls.push("land");
      if (isl) cls.push("island");
      if (v && !v.cells[k]) { cls.push("fog"); if (mem.fog && mem.fogSide === sd && !mem.fog[k]) cls.push("refog"); fogNow[k] = 1; } else if (unfog && unfog[k]) cls.push("unfog");
      if (reach[k]) cls.push("reach");
      if (pickable[k]) cls.push("pickable");
      if (thr && thr[k]) { cls.push("thr", "thr-" + thr[k].k, E.OTHER ? E.OTHER[sd] : sd === "usa" ? "china" : "usa"); tipsX.push("Enemy threat: " + thr[k].t.join(", ")); }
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
        inner += '<span class="btag' + (bv.out ? " out" : bv.runway === "cratered" ? " crater" : "") + (ui.base === b.id ? " on" : "") + '" title="' + esc(b.name + baseState(bv)) + '">' + (b.kind === "main" ? "MAIN" : "OP " + (/(\d+)$/.exec(b.name) || ["", "1"])[1]) + (bv.out ? "" : baseBar(bv)) + "</span>";
        if (b.kind !== "main") inner += img("base-op-" + b.side + ".svg", "opb", "");
        if (b.kind === "main") inner += '<span class="bflag' + (yy === 0 ? " low" : "") + '">' + img(flagArt(b.side), "", NAME[b.side] + " flag") + "</span>";
      }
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
      var mkB = (bat[k] || []).filter(function (q) { return mkd[q.id] && mkd[q.id] !== q.side; });
      if (mkB.length) inner += '<span class="mkb" title="' + esc("A2/A6 designated target: " + mkB.map(function (q) { return NAME[q.side] + " " + (B[q.kind] ? B[q.kind].name : q.kind); }).join(", ") + ". Strikes and missiles on it " + BETTER + " today") + '">' + XHAIR + "</span>";
      if (dry[k]) { tipsX.push("Out of fuel range (" + dry[k].near + " cells from a base, fuel range " + dry[k].reach + "): it needs a tanker within " + TREACH + " cells or it is lost"); }
      /* in a stack, the units this player orders come first so they stay on the map */
      var rank = function (c) { return (c.indexOf(" picked") >= 0 ? 2 : 0) + (c.indexOf(" mine") >= 0 ? 1 : 0) + (c.indexOf(" marked") >= 0 || c.indexOf(" seadt") >= 0 ? .5 : 0); };
      var list = (at[k] || []).slice().sort(function (a, b) { return rank(b) - rank(a); });
      var hidMine = list.slice(1).some(function (c) { return c.indexOf(" mine") >= 0; });
      inner += '<span class="chips n' + Math.min(3, list.length) + '">' + list.slice(0, list.length > 2 ? 1 : 2).join("") + (list.length > 2 ? '<span class="more' + (hidMine ? " mine" : "") + '" title="' + (hidMine ? "More of your units here: click" : "Click to see them all") + '">+' + (list.length - 1) + "</span>" : "") + "</span>";
      var tips = [groundName(xx, yy)].concat(fx[k] ? fx[k].t : [], tipsX);
      /* hex grid (Captain Russell, 13 Dec 2026): the button is the hex itself (its shape, colour and click area) and
         what stands on it (units, base and building tags) sits in a layer above that the hex shape doesn't clip */
      var pos = "--hx:" + E.hexLeft(xx, yy) + ";--hy:" + E.hexTop(xx, yy);
      html += '<button type="button" class="' + cls.join(" ") + '" style="' + pos + '" data-x="' + xx + '" data-y="' + yy + '" aria-label="' + cellLabel(xx, yy, b, isl, list.length) + ", " + esc(tips.join(", ")) + '"' + (ui.pick === "sat" ? "" : ' title="' + esc(tips.join(". ")) + '"') + '><i class="hx"></i></button>';
      if (list.length || b || bat[k] || hit[k]) tops += '<div class="cl' + (cls.indexOf("fog") >= 0 ? " fog" : "") + '" data-k="' + k + '" style="' + pos + '">' + inner + "</div>";
    }
    /* a radar island that changed hands widens the view as its name takes the new color */
    var islNew = v && mem.goneIsl && !oldIsl && mem.goneIsl.side === sd && mem.goneIsl.turn === g.turn ? mem.goneIsl : null;
    mem.goneIsl = v && oldIsl ? {side: sd, turn: g.turn, cells: gained(seesWithout(g, sd, []), seesWithout(g, sd, [], oldIsl)).cells,
      at: SC.islands.filter(function (i) { return i.bonus === "radar" && oldIsl[i.id] !== g.islands[i.id] && g.islands[i.id].holder === sd; }).map(function (i) { return i.cells[0]; })} : null;
    if (islNew && islNew.at.length && root.SFFX.intelReveal) setTimeout(function () { root.SFFX.intelReveal(els.map, islNew.cells.map(xyOf), islNew.at, {r: 3, label: "RADAR ISLAND: VISION 3"}); }, 30);
    if (v) { mem.bases = {}; v.bases.forEach(function (b) { mem.bases[b.id] = 1; }); mem.shown = shownKey(v); }
    if (v) { mem.fog = fogNow; mem.fogSide = sd || "white"; mem.fogKey = fogKey; }
    /* the photo plays on the map the moment it is taken, not only as shaded cells (Captain Russell, 20 Dec 2026) */
    if (mem.satSide !== sd) { mem.satKey = null; mem.satSide = sd; }   /* a view switch is not a new photo */
    /* two photos approved together play one after the other */
    var satN = satAll.length;
    if (mem.satKey != null && mem.satTurn === g.turn && satN > mem.satKey && root.SFFX && root.SFFX.satPhoto) satAll.slice(mem.satKey).forEach(function (sa, i) {
      var hits = (v ? v.enemies : []).filter(function (q) { return q.x != null && E.inZone(sa, q.x, q.y); }).map(function (q) { return [q.x, q.y]; });
      setTimeout(function () { root.SFFX.satPhoto(els.map, sa, hits); }, 30 + i * 900);
    });
    mem.satKey = satN; mem.satTurn = g.turn;
    els.map.classList.toggle("fresh", fresh);
    els.map.classList.toggle("aiming", ui.pick === "sat");
    var mfo = O() ? E.focusOf(O().mainEffort) : null, mlk = !!(O() && O().meLock);
    /* the main effort sits beside the Victory Points for the whole staff, off the map (Captain Russell, 19 Dec 2026),
       as soon as the JFACC picks it (20 Dec 2026): dashed until it is locked in */
    var meEl = document.getElementById("meTop");
    if (meEl) { var meH = mfo && !st().over ? '<button type="button" class="mebadge' + (mlk ? "" : " pend") + (ui.meTop ? " on" : "") + '" title="What ' + esc(mfo.name) + ' does. ' + (mlk ? "Locked in for today" : "Not locked in yet") + '">' + img(focusArt(mfo, cfg.side()), "", "") + "<span><small>Main effort</small><b>" + esc(mfo.name) + "</b></span></button>" : ""; if (meEl.innerHTML !== meH) meEl.innerHTML = meH;
      /* a click on it explains the main effort in the selection box at the left (Captain Russell, 20 Dec 2026) */
      if (!meEl._wired) { meEl._wired = true; meEl.addEventListener("click", function () { var f = O() && O().mainEffort; if (!f) return; var was = ui.meTop && ui.fview === f; only(was ? "" : "focus"); if (!was) { ui.fview = f; ui.meTop = true; if (els.sel) ui.mePick = true; } redraw(); }); } }
    var wfl = !sd ? '<div class="wflags" aria-hidden="true">' + E.SIDES.map(function (q) { var p = flagClear(q, Object.keys(g.bases || {}).map(function (id) { return g.bases[id]; }).filter(function (b) { return b.side === q; }).map(function (b) { return [b.x, b.y]; }));
      return '<span class="wflag ' + q + '" style="--ix:' + p[0].toFixed(3) + ";--iy:" + p[1].toFixed(3) + '">' + img(flagArt(q), "", "") + "<b>" + esc(NAME[q]) + "</b></span>"; }).join("") + "</div>" : "";
    els.map.innerHTML = terrainSvg() + html + wfl + '<div class="cls" aria-hidden="true">' + tops + '</div><div class="inames" aria-hidden="true">' + seaLabel() + inames + fxLabs + "</div>" + (cfg.overlayExtra ? cfg.overlayExtra(CELL) : "") + overlay() + plans();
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
        var p = to.split(","), a = E.hexMid(u.x, u.y), b = E.hexMid(+p[0], +p[1]);
        var h0 = ui.headsWas[id], h1 = headAngle([u.x, u.y], [+p[0], +p[1]]), tw = 0;
        if (U[u.looks || u.type].kind === "air" && h1 != null) { tw = ((h0 == null ? faceAngle(u.side) : h0) - h1) % 360; if (tw > 180) tw -= 360; if (tw < -180) tw += 360; }
        var hasLn = !!els.map.querySelector('.ov line.mv[data-mv="' + id + '"]'), far = E.dist(u.x, u.y, +p[0], +p[1]);
        fl[id] = {to: to, t0: t, tw: tw, line: hasLn ? Math.min(480, 200 + 60 * far) : 0, turn: Math.abs(tw) < 4 ? 0 : 160 + 1.6 * Math.abs(tw), ms: Math.min(1000, 380 + 110 * far), dx: a[0] - b[0], dy: a[1] - b[1]};
      }
      var f = fl[id]; if (!f || f.to !== to || t - f.t0 >= f.turn + f.line + f.ms || !el.animate) { delete fl[id]; return; }
      el.classList.add("fly");
      /* 1. the unit turns, by the short way */
      var chip = els.map.querySelector('.chip[data-u="' + id + '"]:not(.ghost)'), pic = f.turn && chip && chip.querySelector("svg.ushape");
      if (pic) pic.animate([{transform: "rotate(" + f.tw + "deg)"}, {transform: "rotate(0deg)"}], {duration: f.turn, easing: "ease-in-out"}).currentTime = t - f.t0;
      /* 2. the arrow grows from the unit, then what starts at its end fades in */
      if (f.line) {
        growLine(els.map.querySelector('.ov line.mv[data-mv="' + id + '"]'), f.t0 + f.turn, f.line);
        els.map.querySelectorAll('.ov [data-af="' + id + '"]').forEach(function (n) { n.classList.remove("new"); n.animate([{opacity: 0}, {opacity: 1}], {duration: 200, delay: f.turn + f.line, fill: "backwards"}).currentTime = t - f.t0; });
      }
      /* 3. the ghost flies along it */
      var an = el.animate([{transform: "translate(calc(-50% + var(--c) * " + f.dx.toFixed(3) + "), calc(var(--c) * " + f.dy.toFixed(3) + "))", opacity: 0}, {opacity: 1, offset: .15}, {transform: "translate(-50%, 0)", opacity: 1}], {duration: f.ms, delay: f.turn + f.line, fill: "backwards", easing: "cubic-bezier(.35,.05,.3,1)"});
      an.currentTime = t - f.t0;
      an.onfinish = function () { el.classList.remove("fly"); };
    });
    Object.keys(fl).forEach(function (id) { if (!now[id]) delete fl[id]; });
    ui.flyFor = who; ui.flyEnds = now; ui.flights = fl;
  }
  /* an order arrow drawn from its start to its end, arrowhead at the tip; a redraw replaces the line and picks up here */
  function growLine(ln, t0, ms) {
    if (!ln) return;
    var at = function (k) { return +ln.getAttribute(k); }, x1 = at("x1"), y1 = at("y1"), x2 = at("x2"), y2 = at("y2");
    ln.classList.remove("new");
    (function step() {
      if (!ln.isConnected) return;
      var k = Math.max(0, Math.min(1, (Date.now() - t0) / ms)), q = 1 - (1 - k) * (1 - k);
      ln.style.display = k > 0 ? "" : "none";
      ln.setAttribute("x2", x1 + (x2 - x1) * q); ln.setAttribute("y2", y1 + (y2 - y1) * q);
      if (k < 1) root.requestAnimationFrame(step);
    })();
  }
  /* The threat overlay (deep dive, 21 Dec 2026): where the enemy units this side sees could shoot today, SAM reach
     and fighter missile reach from where they are now. Drawing only, from the side's own view. */
  function threatCells(g, v, sd) {
    var out = {};
    v.enemies.forEach(function (q) {
      if (q.x == null) return; var d = U[q.type] || {}, kind = d.sam ? "sam" : d.aa && d.kind === "air" ? "air" : null; if (!kind) return;
      var r = kind === "sam" ? E.samRangeOf(g, q) : E.aaRangeOf(g, q);
      for (var y = 0; y < SC.h; y++) for (var x = 0; x < SC.w; x++) if (E.dist(q.x, q.y, x, y) <= r) {
        var k = x + "," + y, o = out[k] || (out[k] = {k: kind, t: []});
        if (kind === "sam") o.k = "sam";
        var nm = (d.short || q.type) + (kind === "sam" ? " SAM reach" : " missile reach");
        if (o.t.indexOf(nm) < 0) o.t.push(nm);
      }
    });
    return out;
  }
  /* a base's health: a short bar on its tag once it is hurt, and the same words in its tooltip */
  function baseMax(b) { return E.BASE_HP[b.kind] || 1; }
  function baseBar(b) { return b.hp == null || b.hp >= baseMax(b) ? "" : '<i class="bhp"><i style="width:' + Math.round(100 * b.hp / baseMax(b)) + '%"></i></i>'; }
  function baseState(b) { return b.out ? ", destroyed" : b.hp != null && b.hp < baseMax(b) ? ", " + b.hp + " of " + baseMax(b) + " hit points" : ""; }
  function cellLabel(x, y, b, isl, n) {
    return "Cell (" + x + ", " + y + "), " + E.placeOf(x, y) + (b ? ", " + b.name : "") + (isl ? ", " + isl.name : "") + (n ? ", " + n + " units" : "");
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
  /* The A2/A6's datalink today (Captain Russell, 24 Dec 2026): {s: sensor, f: fighter} as units, or null */
  function linkNow(o) { var l = o && o.link, a = l && unit(l.s), b = l && unit(l.f); return a && b && E.linkSensor(st(), a.side, a) && E.linkFighter(st(), b.side, b) ? {s: a, f: b} : null; }
  function linkOf(u) { var set = orderSets().filter(function (q) { return q.s === u.side; })[0], l = set && linkNow(set.o); return l && l.f.id === u.id ? l.s : null; }
  function linkSees(u, t) { var s = linkOf(u); if (!s) return false; var e = endOf(s), g = st(), me = Object.assign({}, s, {x: e[0], y: e[1]}); return E.sees(E.sensorOf(g, me, meNow() === "isr" ? 2 : 0), t); }
  /* what a unit can do from a cell, as [{k, r, name}], its main job first */
  function rangesOf(u, p) {
    var d = U[u.type] || {}, g = st(), sd = cfg.side(), own = !sd || u.side === sd, lo = own ? loOf(u) : u.loadout || "aa", me = Object.assign({}, u, {x: p[0], y: p[1]}), out = [];
    if (u.type === "decoy" && !own) d = U[u.looks] || {};
    if (E.damaged(u) || d.kind === "space") return out;
    if (d.aa && (!d.multirole || lo === "aa") && E.magOf(u) !== 0) {
      var ar = E.aaRangeOf(g, me); out.push({k: "aa", r: ar, name: "Air-to-air"});
      if (own && linkOf(u)) out.push({k: "link", r: ar + E.LINK_REACH, name: "Datalink"});
    }
    if (d.multirole && lo === "sead") out.push({k: "sead", r: E.SEAD_RANGE, name: "SEAD"});
    if (d.sam) out.push({k: "sam", r: E.samRangeOf(g, me), name: "SAM"});
    if (d.missile) out.push({k: "fire", r: d.missile.range, name: "Missile"});
    if (d.salvoRange && (u.salvos || !own)) out.push({k: "salvo", r: d.salvoRange, name: "Cruise missile"});
    if (d.strike && d.kind === "air" && (!d.multirole || lo === "strike")) out.push({k: "strike", r: 1, name: "Strike"});
    if (d.refuel) out.push({k: "refuel", r: TREACH, name: "Refuel"});
    if (own && (d.seat === "A2" || (d.seeStealth || 1) > 1)) {
      var set = orderSets().filter(function (q) { return q.s === u.side; })[0], isr = set && set.o.meLock && set.o.mainEffort === "isr";
      var s = E.sensorOf(g, me, isr ? 2 : 0), stl = Math.min(s.see, s.seeStealth);
      if (d.seat === "A2") out.push({k: "see", r: s.see, name: stl === s.see && stl > 1 && d.seeStealth > 1 ? "Stealth Vision" : "Vision"});
      if (d.seeStealth > 1 && (d.seat !== "A2" || stl < s.see)) out.push({k: "stealth", r: stl, name: "Stealth Vision"});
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
    var me = Object.assign({}, u, {x: p[0], y: p[1], parked: false}), fgt = function (t) { return !!U[t.type].aa && !U[t.type].wingman; };
    var put = function (x, y, n) { var k = x + "," + y; if (out[k] == null || n > out[k]) out[k] = n; };
    list.forEach(function (q) {
      var hot = function (t) { return t.x != null && E.dist(p[0], p[1], t.x, t.y) <= q.r; };
      if (q.k === "aa" || q.k === "link" || (q.k === "sam" && E.magOf(u) > 0)) {
        /* through the datalink, only what its sensor sees from where that ends the day */
        var air = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && hot(t) && (q.k !== "link" || linkSees(u, t)); });
        var o = (O() && O().units[u.id]) || {}, past = q.k !== "sam" && E.taskable(u) && (o.task || E.taskOf(u)) === "hunt" && air.some(fgt);
        air.forEach(function (t) { put(t.x, t.y, E.odds(g, me, t, q.k === "link" ? "aa" : q.k, {mainEffort: meNow(), hunt: past && !fgt(t)}).pct); });
      }
      if (q.k === "sead") seadTargets(u, p).forEach(function (t) { if (!t.why) put(t.t.x, t.t.y, t.o.pct); });
      if (q.k === "strike" || q.k === "salvo" || (q.k === "fire" && (!u.ready || u.ready <= g.turn))) near(p, q.r).forEach(function (k) {
        var c = k.split(","), x = +c[0], y = +c[1]; if (!targetAt(x, y) || E.noStrikeAt(g, x, y)) return;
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
    if (y > E.mapH() - .3) y = Math.max(.3, m[1] - 1);
    var x = Math.max(w / 2 / CELL + .1, Math.min(E.mapW() - w / 2 / CELL - .1, m[0]));
    return '<g class="rb ' + cls + (i ? " more" : "") + '" style="--st:' + tone + '"><path transform="translate(' + (m[0] * CELL * .04).toFixed(2) + " " + (m[1] * CELL * .04).toFixed(2) + ') scale(.96)" d="' + zonePath(near(p, q.r)) + '"/>' +   /* a touch small, so it never hides the move line at the same reach */
      (cls === "now" ? "" : '<g transform="translate(' + (x * CELL).toFixed(1) + " " + (y * CELL).toFixed(1) + ')"><rect x="' + -w / 2 + '" y="-8" width="' + w + '" height="16" rx="8"/><text y="3.8">' + q.name + "</text></g>") + "</g>";
  }
  /* aim: the cell the pointer would send the unit to, null to show what is ordered */
  function rangeSvg(aim) {
    var u = ui.sel ? seen(ui.sel) : null; if (!u || u.x == null || u.aboard || u._gone || ui.pick || busyFx() || st().over) return "";
    var sd = cfg.side(), own = !sd || u.side === sd, set = orderSets().filter(function (q) { return q.s === u.side; })[0];
    var here = [u.x, u.y], e = aim || (own && set ? endOf(u, set.o) : here), tone = !own ? SIDE_TONE[u.side] : seatTone(E.seatOfType(u.type)), h = "";
    var z = ui.zone || {move: [], dry: []};
    if (z.move.length) h += '<path class="mvz" d="' + zonePath(z.move.concat(here.join()), true) + '"/>';
    if (z.dry.length) {
      /* past its fuel range: one dashed amber patch with one fuel pump, near its middle */
      var pts = z.dry.map(function (k) { var c = k.split(","); return E.hexMid(+c[0], +c[1]); }), av = [0, 1].map(function (i) { return pts.reduce(function (a, q) { return a + q[i]; }, 0) / pts.length; });
      var at = pts.slice().sort(function (a, b) { return Math.hypot(a[0] - av[0], a[1] - av[1]) - Math.hypot(b[0] - av[0], b[1] - av[1]); })[0];
      h += '<path class="dryz" d="' + zonePath(z.dry) + '"/><g class="dryi" transform="translate(' + (at[0] * CELL - 9).toFixed(1) + " " + (at[1] * CELL - 9).toFixed(1) + ')"><circle cx="9" cy="9" r="12"/>' + FUEL_SVG.replace("<svg", '<svg width="18" height="18"') + "</g>";
    }
    var moved = e[0] !== here[0] || e[1] !== here[1], list = rangesOf(u, e), rings = oneEach(list);
    if (moved) rangesOf(u, here).slice(0, 1).forEach(function (q) { h += bubble(here, q, tone, "now", 0); });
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
     has yet to approve, and the one under the pointer (at) while the A2/A6 aims */
  function satSvg(at) {
    var sd = cfg.side(), g = st(), o = O(); if (!sd || g.over) return "";
    var tone = seatTone("A2"), had = E.satAreas(g, sd), aims = o && !E.satUsed(g, sd) ? E.satAims(o) : [], many = had.length + E.satLeft(g, sd) > 1;
    var name = function (n) { return many ? "Photo " + n : "Photo"; }, slot = function (f) { return had.length || f === "sat2" ? 2 : 1; }, one = function (box, n, cls, dash) { return bubble(box, {r: box[2], name: n}, tone, cls, dash); };
    if (at) return one(at, name(slot(satOpen())), "end", 0);
    return had.map(function (b, i) { return one(b, name(i + 1) + " taken", "took", 0); }).join("") +
      aims.map(function (q) { return one(E.satBox(g, sd, q.at), name(slot(q.f)) + " waiting", "end", 1); }).join("");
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
  /* the island of the decisive point, outlined for the whole staff */
  function goalMarks(set) {
    var g = st(), q = g.over ? null : E.dpPlan(g, set.s, set.o), isl = q && q.k === "take" && SC.islands.filter(function (i) { return i.id === q.id; })[0]; if (!isl) return [];
    return [{at: isl.cells[0], low: isl.cells.reduce(function (a, c) { return c[1] > a[1] ? c : a; }), cells: isl.cells, text: "Decisive point"}];
  }
  function overlay() {
    var sets = orderSets(), rng = rangeSvg(null), sat = satSvg(); prevKey = ""; if (!sets.length && !rng && !sat) return "";
    var lines = "", c = CELL, mid = function (p) { var m = E.hexMid(p[0], p[1]); return [m[0] * c, m[1] * c]; };
    /* Lines and reticles that weren't there last draw get class "new" and draw in (week 7). */
    var prev = ui.ovPrev || {}, now = {};
    function nw(key) { now[key] = 1; return prev[key] ? "" : " new"; }
    sets.forEach(function (set) { var ORD = set.o;
    Object.keys(ORD.units).forEach(function (id) {
      var u = unit(id), o = ORD.units[id]; if (!u || !u.alive || u.x == null || goesHome(u)) return;
      var a = mid([u.x, u.y]), e = endOf(u, ORD), b = mid(e), so = E.seatOfType(u.type), tone = ' style="--st:' + (set.white ? SIDE_TONE[set.s] : seatTone(so)) + '"';
      if (o.to && (e[0] !== u.x || e[1] !== u.y)) lines += '<line pathLength="1" data-mv="' + id + '" class="mv' + nw(id + ":mv:" + e) + '"' + tone + ' x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" marker-end="url(#arr-' + (set.white ? set.s : SEAT_KEY[so] || "jf") + ')"/>';
      /* a garrison drop: an Island Takeover marker on the landing cell, so the whole staff sees it (Captain Russell, 19 Dec 2026) */
      if (o.drop) { var ik = nw(id + ":it:" + e); lines += '<g data-af="' + id + '" class="itk' + ik + '" transform="translate(' + b[0] + " " + b[1] + ')"><circle r="' + (c * .46) + '"/><path d="M-4 9V-10M-4 -10L9 -5L-4 0" /></g>'; }
      if (o.strike) { var t = mid([o.strike.x, o.strike.y]); var ks = nw(id + ":st:" + o.strike.x + "," + o.strike.y + ":" + e); lines += '<line data-af="' + id + '" class="st' + ks + '"' + tone + ' x1="' + b[0] + '" y1="' + b[1] + '" x2="' + t[0] + '" y2="' + t[1] + '"/><circle data-af="' + id + '" class="st' + ks + '"' + tone + ' cx="' + t[0] + '" cy="' + t[1] + '" r="13"/>'; }
      if (o.fire) { var f = mid([o.fire.x, o.fire.y]); var kf = nw(id + ":fi:" + o.fire.x + "," + o.fire.y); lines += '<line class="sv' + kf + '"' + tone + ' x1="' + a[0] + '" y1="' + a[1] + '" x2="' + f[0] + '" y2="' + f[1] + '"/><circle class="sv' + kf + '"' + tone + ' cx="' + f[0] + '" cy="' + f[1] + '" r="15"/>'; }
      if (o.salvo) { var s = mid([o.salvo.x, o.salvo.y]); var kv = nw(id + ":sv:" + o.salvo.x + "," + o.salvo.y + ":" + e); lines += '<line data-af="' + id + '" class="sv' + kv + '"' + tone + ' x1="' + b[0] + '" y1="' + b[1] + '" x2="' + s[0] + '" y2="' + s[1] + '"/><circle data-af="' + id + '" class="sv' + kv + '"' + tone + ' cx="' + s[0] + '" cy="' + s[1] + '" r="15"/>'; }
    });
    /* the way home of every damaged aircraft: a solid arrow to where it ends today, dashed on to the field when that is farther */
    if (!st().over) st().units.forEach(function (u) {
      if (!u.alive || u._gone || u.side !== set.s || u.parked || !goesHome(u)) return;
      var e = endOf(u, ORD), a = mid([u.x, u.y]), b = mid(e), f = E.fieldAt(st(), u.side, e[0], e[1]) ? null : nearField(u.side, e);
      if (f) { f = mid(f); lines += '<line class="home far" x1="' + b[0] + '" y1="' + b[1] + '" x2="' + f[0] + '" y2="' + f[1] + '"/>'; }
      if (e[0] !== u.x || e[1] !== u.y) lines += '<line pathLength="1" data-mv="' + u.id + '" class="mv home' + nw(u.id + ":mv:" + e) + '" x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '" marker-end="url(#arr-home)"/>';
    });
    });
    /* the new jobs, seen by the whole staff before the day ends (Captain Russell, 24 Dec 2026): the datalink as a dashed
       line in the A2/A6's color, supplies landing as a crate ring, the decisive point's island outlined */
    sets.forEach(function (set) {
      var l = linkNow(set.o), tn = function (s) { return ' style="--st:' + (set.white ? SIDE_TONE[set.s] : seatTone(s)) + '"'; };
      if (l && l.s.x != null && l.f.x != null) { var a = mid(endOf(l.s, set.o)), b = mid(endOf(l.f, set.o)); lines += '<line class="lnk2' + nw("lk:" + l.s.id + l.f.id) + '"' + tn("A2") + ' x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/><circle class="lnk2"' + tn("A2") + ' cx="' + a[0] + '" cy="' + a[1] + '" r="' + (c * .4).toFixed(1) + '"/><circle class="lnk2"' + tn("A2") + ' cx="' + b[0] + '" cy="' + b[1] + '" r="' + (c * .4).toFixed(1) + '"/>'; }
      Object.keys(set.o.units).forEach(function (id) { var u = unit(id); if (!u || !u.alive || !u.stores || !set.o.units[id].deliver) return;
        var p = mid(endOf(u, set.o)); lines += '<g class="itk sup' + nw(id + ":dl:" + p) + '" transform="translate(' + p[0] + " " + p[1] + ')"><circle r="' + (c * .46) + '"/></g>'; });
      goalMarks(set).forEach(function (q) { var p = mid(q.at), lo = mid(q.low), w = q.text.length * 6.2 + 14;
        lines += '<g class="gmk' + (q.next ? " next" : "") + '"' + tn("A5") + ' ><path class="gz" d="' + zonePath(q.cells.map(function (c) { return c[0] + "," + c[1]; })) + '"/><g transform="translate(' + lo[0].toFixed(1) + " " + Math.min(lo[1] + c * .72, E.mapH() * c - 10).toFixed(1) + ')"><rect x="' + -w / 2 + '" y="-8" width="' + w + '" height="16" rx="8"/><text y="3.8">' + q.text + "</text></g></g>"; });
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
        out += '<span class="plan ' + s + (on ? " on" : "") + (dr ? " drop" : "") + (rtb ? " rtb" : "") + (right ? " right" : "") + (up ? " up" : "") + (lone ? " lone" : "") + '" data-u="' + esc(u.id) + '" data-to="' + k + '" style="--px:' + E.hexLeft(+p[0], +p[1]) + ";--py:" +  (E.hexTop(+p[0], +p[1]) + E.HEX_H * .75 - 1) + ";--pi:" + i + ";--st:" + (white ? SIDE_TONE[u.side] : seatTone(E.seatOfType(u.type))) + ";--rx:" + (E.mapW() - 1 - E.hexLeft(+p[0], +p[1])) + '" title="' + esc(u.label + " is moving here") + '">' +
          icon(u.looks || u.type, s, headAngle([u.x, u.y], [+p[0], +p[1]])) + cargoBadge(cargoOf(st(), u)) + "<b>" + (dr ? "Island Takeover" : ordOf[u.id].units[u.id] && ordOf[u.id].units[u.id].deliver ? "Supplies" : rtb ? "Home for repair" : esc((d.tag || d.short) + " " + String(u.label).split(" ").pop())) + "</b></span>";
      });
    });
    /* an Outpost shows where an engineer team builds it: pulsing until the A4/A7 approves it, steady while the work goes on (24 Dec 2026) */
    sets.forEach(function (set) {
      st().units.forEach(function (t) {
        if (!t.alive || t._gone || t.side !== set.s || !U[t.type].eng || t.aboard) return;
        var to = (set.o.units || {})[t.id] || {}, fix = !!(t.work ? t.work.fix : to.fix), op = !!(to.op || to.fix), key = E.spendKey(fix ? "fix" : "op", t.id); if (!t.work && (!op || (set.o.approve || {})[key] === false)) return;
        var c = [t.x, t.y], wait = !t.work && (set.o.approve || {})[key] !== true;
        var k = c.join(","), i = (by[k] = by[k] || []).length; by[k].push(null);
        out += '<span class="plan dplan oplan ' + set.s + (wait ? " wait" : "") + (c[0] >= SC.w - 1 ? " right" : "") + (c[1] + i + 1 > SC.h - 1 ? " up" : "") + '" style="--px:' + E.hexLeft(c[0], c[1]) + ";--py:" + (E.hexTop(c[0], c[1]) + E.HEX_H * .75 - 1) + ";--pi:" + i + ";--st:" + (white ? SIDE_TONE[set.s] : seatTone("A4/A7")) + ";--rx:" + (E.mapW() - 1 - E.hexLeft(c[0], c[1])) + '" title="' + (fix ? wait ? "Repair planned here, awaiting the JFACC" : "Repairs in work here" : wait ? "Outpost planned here, awaiting the A4/A7" : t.work ? "Outpost in work, opens at the end of the day" : "Work on an Outpost starts here today") + '">' +
          (fix ? WRENCH + "<b>Repair</b>" : img("base-op-" + set.s + ".svg", "opi", "") + "<b>Outpost</b>") + "</span>";
      });
    });
    return out ? '<div class="plans" aria-hidden="true">' + out + "</div>" : "";
  }
  function firstTarget(x, y) {
    var v = view(); if (!v) return null;
    /* a target the A2 designated in that cell comes first (21 Dec 2026) */
    var mk = v.enemies.filter(function (u) { return u.x === x && u.y === y && (U[u.type].kind !== "air" || u.parked); })
      .concat((v.buildings || []).filter(function (b) { return b.side !== v.side && b.x === x && b.y === y; })).filter(function (q) { return isMarked(q.id); })[0];
    if (mk) return mk.id;
    var t = v.enemies.filter(function (u) { return u.x === x && u.y === y && (U[u.type].kind !== "air" || u.parked); })
      .sort(function (a, b) { return U[b.type].cost - U[a.type].cost; })[0];
    if (t) return t.id;
    var bl = (v.buildings || []).filter(function (b) { return b.side !== v.side && b.x === x && b.y === y; })[0];
    if (bl) return bl.id;
    var eb = seenBaseAt(x, y); return eb && eb.side !== v.side ? eb.id : null;   /* nothing else there: the base itself */
  }
  /* everything of the enemy's a strike on this cell could be sent at: units on the ground, buildings and the base */
  function targetsIn(x, y) {
    var v = view(); if (!v) return [];
    var eb = seenBaseAt(x, y), out = v.enemies.filter(function (u) { return u.x === x && u.y === y && (U[u.type].kind !== "air" || u.parked); }).map(function (u) { return {id: u.id, name: u.label || U[u.type].short}; });
    (v.buildings || []).forEach(function (b) { if (b.side !== v.side && b.x === x && b.y === y) out.push({id: b.id, name: (B[b.kind] || {}).name || b.kind}); });
    if (eb && eb.side !== v.side) out.push({id: eb.id, name: eb.kind === "main" ? "The base itself" : "The Outpost itself"});
    return out;
  }
  /* pick what the strike, salvo or DF-26 goes for when a cell holds more than one target */
  function aimRow(o, can) {
    var k = o.strike ? "strike" : o.salvo ? "salvo" : o.fire ? "fire" : null; if (!k) return "";
    var t = targetsIn(o[k].x, o[k].y); if (t.length < 2) return "";
    var cur = o[k].target || firstTarget(o[k].x, o[k].y);
    return '<div class="aimrow"><p class="gsl">Aim at</p><div>' + t.map(function (q) { return '<button type="button" class="btn xs' + (q.id === cur ? " on" : "") + '" data-act="aimat" data-val="' + esc(q.id) + '" aria-pressed="' + (q.id === cur) + '"' + (can ? "" : " disabled") + ">" + (isMarked(q.id) ? XHAIR : "") + esc(q.name) + "</button>"; }).join("") + "</div></div>";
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
  function reachable(u, x, y) { return E.moveCells(st(), u, O()).some(function (c) { return c[0] === x && c[1] === y; }); }
  /* What a right click on (x, y) does with unit u. */
  function commandAt(u, x, y, moveOnly) {
    var g = st(), d = U[u.type], o = O().units[u.id] || {}, e = endOf(u), lo = o.loadout || u.loadout;
    if (E.damaged(u)) return {k: "no", why: u.parked ? "Damaged: parked for repair today" : "Damaged: flying home for repair"};
    if (u.x === x && u.y === y) return {k: "hold", label: o.to ? "Stay here" : "Already here"};
    if (!moveOnly && targetAt(x, y)) {
      if (d.strike && d.kind === "air") {
        var from = null;
        if (E.dist(e[0], e[1], x, y) <= 1) from = e;
        else {
          var best = null;
          E.moveCells(g, u, O()).forEach(function (c) { if (E.dist(c[0], c[1], x, y) <= 1) { var dd = E.dist(u.x, u.y, c[0], c[1]); if (!best || dd < best.d) best = {c: c, d: dd}; } });
          if (best) from = best.c;
        }
        if (from) return {k: "strike", label: "Strike", from: from, to: from === e ? null : from, loadout: d.multirole && lo !== "strike" ? "strike" : null};
      }
      if (u.salvos && E.dist(e[0], e[1], x, y) <= d.salvoRange) return {k: "salvo", label: "Fire a cruise missile salvo", from: e};
      if (d.missile && (!u.ready || u.ready <= g.turn) && E.dist(u.x, u.y, x, y) <= d.missile.range) return {k: "fire", label: "Fire the DF-26", from: [u.x, u.y]};
    }
    if (d.move && reachable(u, x, y)) {
      var isl = E.islandAt(x, y), drop = !!(!moveOnly && d.carry && E.garrisonUnitsAboard(g, u).length && isl && E.landingOk(x, y, g) && !(g.islands[isl.id] || {}).holder);
      var give = !moveOnly && u.stores ? E.deliverWorth(g, u.side, x, y) : 0;
      return {k: "move", label: drop ? "Move and land a garrison" : give ? "Deliver supplies here (+" + give + " supply)" : "Move here", drop: drop, deliver: give > 0};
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
      {mainEffort: meNow(), target: [x, y], from: c.from, missile: c.k === "fire" ? "DF-26 missile" : null, marked: isMarked(id)});
  }
  /* after a new move or a hold: orders the unit can't carry out from where it now ends the day come off */
  function fitOrders(u, o) {
    var d = U[u.type], e = o.to || [u.x, u.y], g = st(), isl = E.islandAt(e[0], e[1]), flat = isl && E.landingOk(e[0], e[1], g);
    if (o.drop && !flat) delete o.drop;
    if (o.deliver && !(u.stores && E.deliverWorth(g, u.side, e[0], e[1]))) delete o.deliver;
    if (o.lift && !(flat && E.friendlyLand(g, u.side, e[0], e[1]))) delete o.lift;
    if (o.strike && E.dist(e[0], e[1], o.strike.x, o.strike.y) > 1) delete o.strike;
    if (o.salvo && E.dist(e[0], e[1], o.salvo.x, o.salvo.y) > (d.salvoRange || 0)) delete o.salvo;
  }
  function command(x, y, moveOnly) {
    if (ui.group) return groupCommand(x, y, moveOnly);
    var sd = cfg.side(), sel = ui.sel ? unit(ui.sel) : null;
    if (!mine(sel)) return false;
    var c = commandAt(sel, x, y, moveOnly), o = ord(sel.id), d = U[sel.type];
    if (c.k === "no") { nope(x, y); return true; }
    if (c.k === "hold") { delete o.to; fitOrders(sel, o); }
    if (c.k === "move") {
      o.to = [x, y];
      if (c.drop) o.drop = true;
      if (c.deliver) o.deliver = true;
      delete o.op; delete o.fix;     /* an engineer team works only while it stays put */
      if (o.ace) delete o.ace;   /* a garrison builds its ACE strip only while it stays put */
      fitOrders(sel, o);
    }
    if (c.k === "strike") { if (c.loadout) o.loadout = c.loadout; if (c.to) o.to = c.to; o.strike = {x: x, y: y, target: firstTarget(x, y)}; }
    if (c.k === "salvo") o.salvo = {x: x, y: y, target: firstTarget(x, y), n: (o.salvo && o.salvo.n) || 1};
    if (c.k === "fire") o.fire = {x: x, y: y, target: firstTarget(x, y)};
    if (d.refuel) longMoves(sel);
    ui.pick = null; hideTip(); changedUnit(sel.id); redraw(); return true;
  }
  /* a tanker that moves or changes its plan can leave a planned aircraft's longer flight out of reach: that move comes off */
  function longMoves(tk) {
    var g = st(); Object.keys(O().units).forEach(function (id) {
      var u = unit(id), o = O().units[id]; if (!u || u.id === tk.id || !o.to || !E.isAir(u) || E.dist(u.x, u.y, o.to[0], o.to[1]) <= E.moveAllowance(g, u, O())) return;
      if (E.moveCells(g, u, O()).some(function (c) { return c[0] === o.to[0] && c[1] === o.to[1]; })) return;
      delete o.to; fitOrders(u, o); if (cfg.can(u)) changedUnit(id);
    });
  }
  /* ---------- group orders (Captain Russell, 24 Dec 2026) ----------
     Shift + click adds or removes one of your aircraft (on the map, or in the strip under it), and one right click sends
     the whole group: strikers and bombers attack what is there, everyone else flies to the closest open cell to it. */
  function groupMates(u) { var s = u && U[u.type].seat; return myUnits().filter(function (q) { return canGroup(q) && U[q.type].seat === s; }); }
  function groupUnits() { return (ui.group || []).map(unit).filter(function (u) { return u && canGroup(u); }); }
  function canGroup(u) { return !!(u && mine(u) && E.isAir(u) && u.x != null && !E.damaged(u)); }
  function toggleGroup(ids) {
    var cur = ui.group ? ui.group.slice() : ui.sel && canGroup(unit(ui.sel)) ? [ui.sel] : [];
    ids = ids.filter(function (id) { return canGroup(unit(id)); }); if (!ids.length) return false;
    if (ids.every(function (id) { return cur.indexOf(id) >= 0; })) cur = cur.filter(function (id) { return ids.indexOf(id) < 0; });
    else ids.forEach(function (id) { if (cur.indexOf(id) < 0) cur.push(id); });
    setGroup(cur); return true;
  }
  function setGroup(ids) {
    closePicker(); hideTip(); ui.pick = null;
    if (ids.length > 1) { only("group"); ui.group = ids; } else { only("unit"); ui.sel = ids[0] || null; }
    redraw();
  }
  /* the open cell closest to (x, y) this aircraft can reach, one it can end the day on with its own fuel first */
  function groupCell(u, x, y) {
    var g = st(), best = null;
    E.moveCells(g, u, O()).forEach(function (c) { var f = E.fuelCheck(g, u, c, O()), s = E.dist(c[0], c[1], x, y) * 100 + (f && !f.ok ? 150 : 0) + E.dist(c[0], c[1], u.x, u.y); if (!best || s < best.s) best = {c: c, s: s}; });
    return best && best.c;
  }
  function groupCommand(x, y, moveOnly) {
    var us = groupUnits(); if (!us.length) return false;
    us.forEach(function (u) { delete ord(u.id).to; });   /* their old cells are free again before anyone picks a new one */
    us.sort(function (p, q) { return (U[q.type].strike ? 1 : 0) - (U[p.type].strike ? 1 : 0) || E.dist(p.x, p.y, x, y) - E.dist(q.x, q.y, x, y); });
    us.forEach(function (u) {
      var c = commandAt(u, x, y, moveOnly), o = ord(u.id);
      if (c.k === "strike" || c.k === "salvo") { if (c.loadout) o.loadout = c.loadout; if (c.to) o.to = c.to; o[c.k] = {x: x, y: y, target: firstTarget(x, y)}; if (c.k === "salvo") o.salvo.n = 1; return; }
      var to = groupCell(u, x, y); if (to && (to[0] !== u.x || to[1] !== u.y)) o.to = to;
      fitOrders(u, o); if (o.deliver == null && u.stores && o.to && E.deliverWorth(st(), u.side, o.to[0], o.to[1])) o.deliver = true;
    });
    us.forEach(function (u) { if (U[u.type].refuel) longMoves(u); });
    us.forEach(function (u) { changedUnit(u.id); });
    hideTip(); redraw(); return true;
  }
  function groupCard(sd) {
    var g = st(), us = groupUnits(), dry = 0;
    var h = '<section class="card ucard sel bdet grpc"><div class="uht"><b>' + us.length + " aircraft selected</b></div>" +
      '<p class="note"><span class="hint-mouse">Right click a cell to send them all. Shift + click adds or removes one.</span><span class="hint-touch">Tap a cell to send them all.</span></p><div class="tankl">' + us.map(function (u) {
        var e = endOf(u), o = O().units[u.id] || {}, f = E.fuelCheck(g, u, e, O()), bad = f && !f.ok; if (bad) dry++;
        return '<div class="tankr' + (bad ? " need" : "") + '">' + thumb(u.type, sd) + "<span><b>" + esc(u.label) + "</b><small>" + (o.strike ? "Strikes " + sec([o.strike.x, o.strike.y]) : o.salvo ? "Salvo at " + sec([o.salvo.x, o.salvo.y]) : o.to ? "To " + sec(o.to) : "Stays put") + (bad ? " · needs a tanker" : "") + '</small></span><button type="button" class="lnk" data-act="gdrop" data-val="' + u.id + '" aria-label="Take ' + esc(u.label) + ' out of the group">×</button></div>'; }).join("") + "</div>";
    if (dry) h += '<p class="warn">' + dry + (dry > 1 ? " end" : " ends") + " the day past fuel range. Without a tanker in reach, " + (dry > 1 ? "they are" : "it is") + " lost.</p>";
    return h + '<div class="bdrow"><button type="button" class="btn sm" data-act="ghold">All hold</button><button type="button" class="lnk" data-act="baseclose">Close</button></div></section>';
  }
  function nope(x, y) {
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
    if (k !== "act") { ui.act = null; ui.aim = null; }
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
    if (k !== "rview") ui.rview = null;
    if (k !== "trait") ui.trait = null;
    if (k !== "stat") ui.stat = null;
    if (k !== "inj") ui.inj = null;
    if (k !== "cell") ui.cellv = null;
    ui.group = null;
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
      /* the A2/A6 picks a target and it goes to the JFACC at once (Captain Russell, 20 Dec 2026) */
      if (ui.pick === "sat") { ui.pick = null; aimAt("sat", {at: [x, y]}); return redraw(); }
      if (ui.pick === "fire") { if (E.dist(sel.x, sel.y, x, y) <= U[sel.type].missile.range) ord(sel.id).fire = {x: x, y: y, target: firstTarget(x, y)}; ui.pick = null; changedUnit(sel.id); return redraw(); }
      var e = endOf(sel), o = ord(sel.id);
      if (ui.pick === "strike" && E.dist(e[0], e[1], x, y) <= 1) o.strike = {x: x, y: y, target: firstTarget(x, y)};
      if (ui.pick === "salvo" && E.dist(e[0], e[1], x, y) <= U[sel.type].salvoRange) o.salvo = {x: x, y: y, target: firstTarget(x, y), n: (o.salvo && o.salvo.n) || 1};
      ui.pick = null; changedUnit(sel.id); return redraw();
    }
    var here = unitsAt(x, y);
    if (lastTouch && ui.group && !here.some(mine)) return groupCommand(x, y);
    if (lastTouch && mine(sel) && !here.some(mine)) { var c = commandAt(sel, x, y); if (c.k !== "no" && c.k !== "hold") return command(x, y); }
    /* One way to select on the map (Captain Russell, 21 Dec 2026, from the base card): a click shows what is there in
       the selection box at the left, the base card on a base, the list of units when a cell holds more than one, the
       unit itself when it holds one. A second click on the same thing, or a click on empty ground while something is
       selected, deselects it. */
    closePicker();
    var same = function (c) { return c && c[0] === x && c[1] === y; }, hb = seenBaseAt(x, y);
    var picked = (sel && sel.x === x && sel.y === y) || (ui.base && hb && ui.base === hb.id) || same(ui.cellv) || same(ui.ground);
    if (picked) { only(""); return redraw(); }
    if (!here.length && !hb && somethingPicked()) { only(""); return redraw(); }
    if (hb) { only("base"); ui.base = hb.id; return redraw(); }
    if (!here.length) { only("ground"); ui.ground = [x, y]; return redraw(); }
    if (here.length > 1) { only("cell"); ui.cellv = [x, y]; return redraw(); }
    selectUnit(here[0].id);
  }
  /* With the satellite selected and its target not yet approved, another right click moves the target,
     as a second right click gives a unit a new order. */
  function rePick() {
    var sd = cfg.side(), o = sd && O(); if (!o || locked()) return null;
    if (ui.act === "sat") return canTeam("sat") && !satLocked() && E.satTurn(st(), sd) ? "sat" : null;
    return null;
  }
  function somethingPicked() { return !!(ui.group || ui.stat || ui.inj || ui.coav || ui.mePick || ui.sel || ui.base || ui.cellv || ui.ground || ui.act || ui.fview || ui.bview || ui.rview || ui.trait || (ui.buy && ui.buy.item)); }
  /* With nothing selected, the selection box reads the cell under the pointer, as the planning maps do (Captain Russell,
     22 Dec 2026): the base, the units there or the ground, exactly what a click on it would show. It stays on the last cell
     when the pointer leaves the map, so its list can be read and clicked; a click on the map keeps a cell selected. */
  function hoverCard(c) {
    var b = seenBaseAt(c[0], c[1]);
    return (b ? baseCard(b.id) : cellCard(c)).replace(/<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close<\/button><\/div>/, "") + hintCard(cfg.side(), true);
  }
  function hoverRead(c) {
    if (!c || !els.sel || somethingPicked() || ui.pick || (tt && tt.open) || (cfg.panelOnly && cfg.panelOnly() != null) || (root.SFFX && SFFX.busy && SFFX.busy())) return;
    var x = +c.dataset.x, y = +c.dataset.y;
    if (ui.hov && ui.hov[0] === x && ui.hov[1] === y) return;
    ui.hov = [x, y]; els.sel.innerHTML = ecx(hoverCard(ui.hov)); els.sel.scrollTop = 0; termify(els.sel);
  }
  /* the units in one cell, in the selection box: tap one to select it */
  function cellCard(c) {
    var x = c[0], y = c[1], sd = cfg.side(), list = unitsAt(x, y);
    if (!list.length) return groundCard(c);
    return '<section class="card ucard sel bdet cellc"><div class="uht"><b>' + esc(groundName(x, y)) + "</b><small>" + list.length + (list.length === 1 ? " unit here · " : " units here · ") + sec(c) + "</small></div>" +
      '<div class="bunits">' + list.map(function (u) {
        var d = U[u.type], o = O() && O().units[u.id], own = sd && u.side === sd, looks = d.kind === "decoy" && own ? u.looks : u.type;
        var state = !own ? (sd ? "Enemy" : NAME[u.side]) : !mine(u) ? (d.seat ? SEAT_NAME[d.seat] || d.seat : "") : o && Object.keys(o).length ? "Has orders" : "No orders yet";
        return '<button type="button" class="cp-row ' + u.side + '" data-sel="' + u.id + '">' + thumb(looks, u.side) +
          '<span class="cp-t"><b>' + esc((own || !sd ? "" : NAME[u.side] + " ") + (u.label || d.short)) + " <small>" + esc(U[looks] ? U[looks].name : d.name) + "</small></b><small class=\"cp-s" + (own && mine(u) && !(o && Object.keys(o).length) ? " todo" : "") + '">' + esc(state + (u.parked ? " · on the ramp" : "")) + "</small></span></button>";
      }).join("") + "</div>" + groundCard(c).replace('<section class="card ground">', '<div class="cellgr">').replace(/<\/section>$/, "</div>") +
      '<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close</button></div></section>';
  }
  /* Picking your own satellite opens its action in the selection box
     (Captain Russell, 14 Dec 2026), so the A2/A6 uses it straight from the unit. */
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
      var d = U[u.type], o = O() && O().units[u.id], own = sd && u.side === sd, looks = d.kind === "decoy" && own ? u.looks : u.type;
      var state = !own ? (sd ? "Enemy" : NAME[u.side]) : !mine(u) ? (d.seat ? SEAT_NAME[d.seat] || d.seat : "") : o && Object.keys(o).length ? "Has orders" : "No orders yet";
      return '<button type="button" class="cp-row ' + u.side + (ui.sel === u.id ? " on" : "") + '" data-cp="' + u.id + '">' + thumb(looks, u.side) +
        '<span class="cp-t"><b>' + esc((own || !sd ? "" : NAME[u.side] + " ") + (u.label || d.short)) + " <small>" + esc(d.name) + "</small></b><small class=\"cp-s" + (own && mine(u) && !(o && Object.keys(o).length) ? " todo" : "") + '">' + esc(state + (u.parked ? " · on the ramp" : "")) + "</small></span>" +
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
    if (ui.pick) return {k: "pick", t: "Right click: " + ({strike: "strike this cell", salvo: "fire the salvo here", fire: "fire here", sat: ui.satF || E.satLeft(st(), cfg.side()) < 2 ? "take the photo here" : "take photo " + (O().sat && O().sat2 == null ? 2 : 1) + " here"}[ui.pick] || "pick this cell") + " · left click cancels"};
    if (ui.group) return {k: "move", t: "Right click: " + (targetAt(x, y) && !shift ? "send " + groupUnits().length + " aircraft at this target" : "send " + groupUnits().length + " aircraft here")};
    var rp = rePick(); if (rp) return {k: "pick", t: "Right click: " + {sat: "aim the photo here"}[rp]};
    if (!mine(sel)) return null;
    var c = commandAt(sel, x, y, shift);
    if (c.k === "no") return {k: "no", t: c.why};
    if (c.k === "hold") return {k: "move", t: c.label};
    var t = c.label, od = c.k === "move" ? null : attackPct(sel, c, x, y);
    if (od) t += ", " + od.pct + "% to hit" + (function (l) { return l.length ? " " + l[0].name.replace(/^The /, "the ") : ""; })(targetsIn(x, y).filter(function (q) { return q.id === firstTarget(x, y); }));
    if (c.k === "move") { var fl = E.fuelCheck(st(), sel, [x, y], O()); if (fl && !fl.ok) t += ", but it needs a tanker"; }
    if (c.k !== "move" && !shift && reachable(sel, x, y)) t += " · Shift: move only";
    /* the odds, part by part (deep dive, 21 Dec 2026: every bonus and penalty, not only the final percent) */
    var why = od && od.steps.length > 1 ? "<span>Starts at " + od.steps[0][1] + "%</span>" + stepChips(od.steps) + '<span class="eq">= ' + od.pct + "%</span>" : "";
    return {k: c.k === "move" ? "move" : "attack", t: "Right click: " + t.charAt(0).toLowerCase() + t.slice(1), why: why};
  }
  function showTip(cell, ev) {
    if (!cell || locked() && !ui.pick) return hideTip();
    var key = cell.dataset.x + "," + cell.dataset.y + ":" + (ev.shiftKey ? 1 : 0) + ":" + ui.sel + ":" + ui.pick + ":" + (ui.group || "");
    if (key !== tipKey) { tipKey = key; tipVal = tipFor(+cell.dataset.x, +cell.dataset.y, ev.shiftKey); }
    if (!tipVal) { if (tipEl) tipEl.hidden = true; els.map.style.cursor = ""; return; }
    if (!tipEl) { tipEl = document.createElement("div"); tipEl.className = "maptip"; tipEl.setAttribute("aria-hidden", "true"); document.body.appendChild(tipEl); }
    tipEl.className = "maptip " + tipVal.k; tipEl.innerHTML = esc(tipVal.t) + (tipVal.why ? '<span class="tipwhy">' + tipVal.why + "</span>" : ""); tipEl.hidden = false;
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
    }
    drawNotes(notes);
    drawStrip(sd && O() ? sd : null);
    h += injectCard(sd, "now");
    var cmdH = sd && O() ? cmdArea(sd, sel) : hasLog() ? tabsHtml([["log", logName()]], "log") : "";
    if (!(sd && O())) ui.tabNow = hasLog() ? "log" : "acts";
    /* a picked build tile explains itself in the selection box (Captain Russell, 13 Dec 2026) */
    var buyOn = sd && O() && ui.tabNow === "build" && ui.buy && ui.buy.item;
    var focusOn = sd && O() && (ui.tabNow === "focus" || ui.meTop) && ui.fview;
    /* the Main effort card on Actions lists the options in the selection box (Captain Russell, 21 Dec 2026) */
    var mePickOn = sd && O() && els.sel && ui.mePick;
    var actOn = sd && O() && els.sel && ui.act && actionItems(sd).filter(function (q) { return q.k === ui.act; })[0];
    if (sd && O() && ui.act && !actOn) ui.act = null;
    var bviewOn = sd && O() && (ui.tabNow === "blds" || stripOn()) && ui.bview, rviewOn = sd && O() && ui.tabNow === "research" && ui.rview;
    var baseOn = ui.base && st().bases && st().bases[ui.base];
    var traitOn = ui.tabNow === "traits" && ui.trait;
    var coaH = ui.coav && cfg.coaCard ? cfg.coaCard() : "", statH = ui.stat ? statCard(ui.stat) : ui.inj ? injectDetail(ui.inj, sd) : "";
    ["score", "supply"].forEach(function (id) { var e = document.getElementById(id); if (e) e.dataset.on = ui.stat || ""; });
    var selH = tt && tt.open && ttDock() ? ttDetail(ttSide(), E.catalog(g, ttSide())) : ui.group && sd && O() && groupUnits().length ? groupCard(sd) : coaH ? coaH : statH ? statH : baseOn ? baseCard(ui.base) : bviewOn ? bldDetail(sd, ui.bview) : rviewOn ? resDetail(sd, ui.rview) : buyOn ? buyDetail(sd) : mePickOn ? mePanel(sd) : focusOn ? focusDetail(sd) : actOn ? actDetail(actOn) : sel && sel.alive && sd && sel.side === sd ? unitSel(sel, sd, els.sel ? unitOrders(sel, sd) : "") : sel && sel.alive ? enemyCard(sel) : ui.cellv ? cellCard(ui.cellv) : ui.ground ? groundCard(ui.ground) : traitOn ? traitDetail(traitOn) : ui.hov ? hoverCard(ui.hov) : hintCard(sd);
    if (els.sel) els.sel.innerHTML = ecx(selH); else if (sel || ui.ground || baseOn || coaH || statH) h += selH;
    if (els.cmd) { els.cmd.innerHTML = ecx(cmdH); var box = els.cmd.closest(".cb") || els.cmd; box.classList.toggle("apicked", !!ui.atab && ui.tabNow === ui.atab); }
    else if (sd && O()) h += (sel && sel.alive && sel.side === sd ? '<section class="card">' + unitOrders(sel, sd) + "</section>" : "") + unitList(sd);
    if (els.log) els.log.hidden = ui.tabNow !== "log";
    els.panel.hidden = merged() && ui.tabNow !== "acts";
    if (sd && O()) h += actionsCard(sd);
    /* today's inject sits over Actions available; older ones, the plan and the Analysis Window under it (21 Dec 2026) */
    h += injectCard(sd, "old");
    h += cfg.panelEnd ? cfg.panelEnd() : "";
    els.panel.innerHTML = ecx(h);
    if (els.sel) termify(els.sel);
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
      return '<button type="button" role="tab" data-act="ctab" data-val="' + q[0] + '" aria-selected="' + (cur === q[0]) + '"' + (off && off[q[0]] ? " disabled" : "") + ">" + q[1] + "</button>"; }).join("") + "</div></div>";
  }
  /* The Force Development button: what this screen can buy or research right now, with supply and RP left. */
  function fdBtn(sd, resOpen) {
    if (!sd || !O() || !(canBuyAny() || askable())) return "";
    var V = E.validate(st(), sd, O()), left = (st().supply[sd] || 0) - V.spend, rl = E.researchOf(st(), sd) - V.research;
    var ready = shownCatalog(sd).filter(function (c) { return !c.locked && !c.ask && (c.res ? c.cost <= rl : c.cost <= left) && !(c.item.indexOf("bld:") === 0 && builtOf(sd, c.item.slice(4)).length); }).length;
    return '<button type="button" class="fdbtn' + (tt && tt.open ? " on" : "") + '" data-act="fdopen" title="Buy buildings, units and research (F)"><span class="fdi">' + TREE_SVG + "</span>" +
      '<span class="fdt"><b>' + "Force Development" + "</b><span class=\"fdl\">" + amt(left) + amt(rl, true) + "</span></span>" +
      (ready ? '<i class="fdn" title="' + ready + ' you can buy now">' + ready + "</i>" : "") + "</button>";
  }
  function hintCard(sd, inner) {
    if (inner) return '<div class="hintc in"><p class="hint-mouse"><b>Left click</b> a unit to select it. <b>Right click</b> to move or attack.</p>' +
      '<p class="hint-touch"><b>Tap</b> a unit, then <b>tap</b> where it goes.</p>' +
      '<p class="keys"><kbd>N</kbd> next unit <kbd>H</kbd> hold <kbd>Del</kbd> clear <kbd>Esc</kbd> cancel <kbd>F</kbd> Force Development <kbd>P</kbd> pin</p></div>';
    return '<section class="card hintc"><p class="hint-mouse"><b>Left click</b> a unit to select it. <b>Right click</b> to move or attack.</p>' +
      '<p class="hint-touch"><b>Tap</b> a unit to select it, then <b>tap</b> where it should go or what it should hit.</p>' +
      '<p class="keys"><kbd>N</kbd> next unit <kbd>H</kbd> hold <kbd>Del</kbd> clear orders <kbd>Esc</kbd> cancel</p>' +
      (sd ? '<p class="note">Point at any cell to read it. Click it to keep it here.</p>' : "") + "</section>";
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
      name = "Victory Points"; art = flagArt(s); n = vpi(s, true) + "<b>" + g.vp[s] + "</b>"; fx = "The most Victory Points after day " + g.turns + " wins. Destroying the enemy Main Base wins at once.";
      if (!g.over) h += list("Islands you hold now", held.length ? held.map(function (i) { return row(i.name, "+" + (i.bonus === "capital" ? K.capital : K.island) + " a day"); }) : [row("None yet", "0", "Land a garrison on one.")]);
      var ks = Object.keys(U).filter(function (t) { return U[t].cost && U[t].kind !== "decoy"; }).map(E.killPts);
      h += list("How you gain them", [
        row("Hold an island at the end of a day", "+" + K.island, "Your garrison alone on it, and enemy fighters nearby only if yours are there too." + (perk("capital") ? " The regional capital pays " + K.capital + "." : "")),
        row("Hold an island when the game ends", "+" + K.end, "For each island, on top of that day's points."),
        row("Destroy an enemy unit", "+" + Math.min.apply(null, ks) + " to +" + Math.max.apply(null, ks), "The costlier the unit, the more it pays. Decoys pay nothing."),
        row("Destroy an enemy Outpost", "+" + K.outpost, "Plus everything built there."),
        row(F.show + " main effort", "+" + K.show, "The moment the JFACC locks it in.")]);
      h += list("How you lose them", [row("Strike into a city", "\u22122", "", true), row("Strike in a civilian shipping lane", "\u22125", "", true)]);
    } else if (k === "sup") {
      var ps = o ? E.approvedSpend(g, s, o) : 0;
      name = "Supply"; art = focusArt({k: "logistics"}, s); n = SUP_I + "<b>" + Math.max(0, g.supply[s] - ps) + "</b>"; fx = "Buys units, buildings, Outposts and base repairs.";
      if (P) h += list("Coming at the end of today: +" + P.sup, parts(P.supParts));
      h += list("How you gain more", [
        row("Main Base", "+" + SC.income.main + " a day"),
        row("Each Outpost you build", "+" + SC.income.forward + " a day", "From the day after it opens, while its runway is open."),
        row("Each island you hold", "+" + SC.income.island + " a day", perk("port") ? "The deep-water port pays 2 more." : ""),
        perk("stockpile") ? row("Supply stockpile island", "+6 once", "To the first side to hold it.") : "",
        row(F.logistics + " main effort", "+4", "The moment the JFACC locks it in."),
        row("Agile logistics", "+2 a day", "An A4/A7 upgrade in Force Development.")]);
      h += list("How you spend it", [row("Buildings", "A4/A7 approves"), row("Everything else", "JFACC approves")]).replace(/class="up"/g, "");
    } else {
      var pr = o ? E.approvedResearch(g, s, o) : 0;
      name = "Research points"; art = focusArt({k: "research"}, s); n = RP_I + "<b>" + Math.max(0, E.researchOf(g, s) - pr) + "</b>"; fx = "Buys upgrades, 2 or 4 points each.";
      if (P) h += list("Coming at the end of today: +" + P.rp, parts(P.rpParts));
      h += list("How you gain more", [
        row("Main Base", "+" + SC.researchFrom.main + " a day"),
        perk("lab") ? row("Research station island", "+1 a day", "While you hold it.") : "",
        row(F.research + " main effort", "+2", "The moment the JFACC locks it in.")]);
      h += list("How you spend it", [row("Upgrades in Force Development", "A5/A9 approves", "They work " + (s === "usa" ? "the day you buy them." : "the day after you buy them.")) ]).replace(/class="up"/g, "");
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
    var blds = (v ? v.buildings : (g.buildings || []).filter(function (q) { return q.alive; })).filter(function (q) { return q.x === b.x && q.y === b.y && q.side === b.side; });
    var main = b.kind === "main", art = "base-" + (main ? "main" : "op") + "-" + b.side + ".webp";
    var h = '<section class="card ucard sel bdet basec ' + b.side + '"><div class="uhead"><span class="uthumb">' + img(art, "", (main ? "Main Base" : "Outpost")) + "</span>" +
      '<div class="uht"><b>' + esc(b.name) + "</b><small>" + esc(main ? "Main Base" : "Outpost") + " · " + esc(NAME[b.side]) + "</small><small" + (bv.out || bv.runway === "cratered" ? ' class="todo"' : "") + ">" +
      (bv.out ? "Destroyed" : bv.runway === "cratered" ? "Runway cratered: no launches or landings" : bv.runway === "unknown" ? "Runway: not seen" : "Runway open") + "</small></div></div>";
    var bmax = baseMax(b), K = E.SCORE;
    if (!bv.out) h += '<div class="bhealth"><span>Hit points</span><i class="bhp big"><i style="width:' + Math.round(100 * (bv.hp == null ? bmax : bv.hp) / bmax) + '%"></i></i><b>' + (bv.hp == null ? "?" : bv.hp) + " of " + bmax + "</b></div>";
    h += '<p class="note">' + (main ? (own ? "If it is destroyed, you lose the match at once." : "Destroy it and you win the match at once.") : (own ? "The enemy scores " : "Destroying it scores ") + vpAmt(K.outpost, E.OTHER[b.side]) + (own ? " for destroying it" : "") + ", plus everything built there.") + "</p>";
    if (own) h += '<p class="bdtx">Each day: +' + (main ? SC.income.main + " supply and +" + SC.researchFrom.main + " research points" : SC.income.forward + " supply while the runway is open") + "." + (bv.stock ? " Spare salvos here: " + bv.stock + "." : "") + "</p>";
    h += '<p class="blk2">Units here <small>' + units.length + "</small></p>";
    h += units.length ? '<div class="bunits">' + units.map(function (u) {
      var d = U[u.type], looks = d.kind === "decoy" && own ? u.looks : u.type;
      return '<button type="button" class="cp-row ' + u.side + '" data-sel="' + u.id + '">' + thumb(looks, u.side) + '<span class="cp-t"><b>' + esc(own ? u.label || d.short : d.short) + " <small>" + esc(U[looks] ? U[looks].name : d.name) + "</small></b><small class=\"cp-s\">" +
        esc(d.kind === "air" ? (u.parked ? "On the ramp" : "Airborne overhead") : d.kind === "decoy" ? (own ? "Decoy" : "Seen") : d.role) + "</small></span></button>";
    }).join("") + "</div>" : '<p class="note">' + (own ? "No units here right now." : "No units seen here.") + "</p>";
    h += '<p class="blk2">Buildings <small>' + blds.length + "</small></p>";
    h += blds.length ? '<div class="bunits">' + blds.map(function (q) { var d = B[q.kind] || {}, a = itemArt("bld:" + q.kind, q.side);
      return '<div class="cp-row ' + q.side + '">' + (a ? '<span class="uthumb">' + img(a, "", d.name) + "</span>" : "") + '<span class="cp-t"><b>' + esc(d.name || q.kind) + '</b><small class="cp-s">' + esc(d.text || "") + "</small></span>" + (own ? "" : markMini(q.id)) + "</div>"; }).join("") + "</div>"
      : '<p class="note">' + (own ? "No buildings here yet. Build them in Force Development." : "No buildings seen here.") + "</p>";
    return h + '<div class="bdrow"><button type="button" class="lnk" data-act="baseclose">Close</button></div></section>';
  }
  function groundCard(c) {
    var t = E.tileAt(c[0], c[1]), info = E.TILES[t], isl = E.islandAt(c[0], c[1]), b = E.baseAt(st(), c[0], c[1]);
    return '<section class="card ground"><h3><i class="lg t-' + t + '"></i> ' + esc(groundName(c[0], c[1])) + ' <small>' + sec(c) + "</small></h3><p>" + esc(info.text) + "</p>" +
      (isl ? fightHtml(isl) + prizeHtml(isl, true) + islBlds(c) : b ? '<p class="note">' + esc(b.name) + "</p>" : "") + "</section>";
  }
  /* Ground fight (Captain Russell, 21 Dec 2026, gameplay review): with both sides' garrisons on an island, each side's
     garrison fights once a day, and strike aircraft next to the island add close air support. The card shows the odds. */
  function fightHtml(isl) {
    var g = st(), sd = cfg.side(), v = view(), gar = {usa: [], china: []};
    var all = v ? v.units.concat(v.enemies) : g.units.filter(function (q) { return q.alive; });
    all.forEach(function (q) { if (q.type === "garrison" && q.x != null && !q.aboard && gar[q.side] && E.islandAt(q.x, q.y) === isl) gar[q.side].push(q); });
    if (!gar.usa.length || !gar.china.length) return "";
    var weak = function (l) { return l.slice().sort(function (p, q) { return p.hp - q.hp; })[0]; };
    var row = function (s) {
      var a = weak(gar[s]), t = weak(gar[s === "usa" ? "china" : "usa"]), own = !sd || s === sd, cas = 0;
      if (own) g.units.forEach(function (q) { if (!q.alive || q.side !== s || !E.isAir(q) || q.x == null || E.damaged(q)) return;
        var d = U[q.type], o = (O() && s === sd ? O().units[q.id] : null) || {}, lo = o.loadout || q.loadout, e = s === sd ? endOf(q) : [q.x, q.y];
        if ((d.strike || 0) < 2 || (d.multirole && lo !== "strike") || (q.parked && !o.to)) return;
        if (isl.cells.some(function (c) { return E.dist(c[0], c[1], e[0], e[1]) <= 1; })) cas++; });
      var pct = E.odds(g, a, t, "ground", {cas: cas}).pct;
      return '<p class="gfr ' + s + '"><b>' + esc(NAME[s]) + "</b> " + (own ? pct + "% to hit" + (cas ? ", " + Math.min(2, cas) + " in close air support" : "") : "fights back") + "</p>";
    };
    return '<div class="gfight"><b>Ground fight</b><span>Both sides have garrisons here, so nobody holds it. Each day each side\'s garrison fights once; a hit does 1 damage. Strike aircraft ending the day next to the island add close air support (up to 2).</span>' +
      (sd ? row(sd) : row("usa") + row("china")) + "</div>";
  }
  /* Buildings on an island (no names on the map since 21 Dec 2026): listed on its ground card. */
  function islBlds(c) {
    var v = view(), g = st(), isl = E.islandAt(c[0], c[1]);
    var list = (v ? v.buildings : (g.buildings || []).filter(function (q) { return q.alive; })).filter(function (q) { return E.islandAt(q.x, q.y) === isl; });
    return list.length ? '<p class="blk2">Buildings on this island</p><ul class="bprov">' + list.map(function (q) { return "<li>" + esc(NAME[q.side] + " " + (B[q.kind] ? B[q.kind].name : q.kind)) + (q.side !== cfg.side() ? markMini(q.id) : "") + "</li>"; }).join("") + "</ul>" : "";
  }
  /* the owning seat's icon on the corner of a unit's picture */
  function seatPic(th, seat, role) {
    var a = seat && seatArt(seat);
    return a ? th.replace(/<\/span>$/, '<span class="useat" title="' + esc((role ? role + ", " : "") + "ordered by the " + (SEAT_NAME[seat] || seat)) + '">' + img(a, "", SEAT_NAME[seat] || seat) + "</span></span>") : th;
  }
  function thumb(type, side) {
    var n = unitArt(type, side);
    return n ? '<span class="uthumb' + ((ART.emblem || {})[type] ? " emblem" : "") + '">' + img(n, "", U[type] ? U[type].name : "") + "</span>" : '<span class="uthumb none">' + icon(type, side) + "</span>";
  }
  /* The selection box: picture, name, health and the numbers that matter. */
  function unitSel(u, sd, orders) {
    var d = U[u.type], g = st(), e = endOf(u), h = '<section class="card ucard sel">';
    /* (Captain Russell, 21 Dec 2026) no repeated type, owner or place lines: the owning seat's icon sits on the picture,
       the map shows where it is, and the orders come before the numbers */
    h += '<div class="uhead">' + seatPic(thumb(d.kind === "decoy" ? u.looks : u.type, sd), d.seat, roleOf(d)) + '<div class="uht"><b>' + esc(u.label) +
      (offBoard(d) ? "" : '<span class="hpbar" title="' + u.hp + " of " + d.hp + ' hits left">' + Array.apply(null, Array(d.hp)).map(function (_, i) { return "<i" + (i < u.hp ? ' class="on"' : "") + "></i>"; }).join("") + "</span>") + jobTag(u.type) + "</b>" +
      (u.salvos != null ? "<small>" + u.salvos + " salvo" + (u.salvos === 1 ? "" : "s") + " aboard</small>" : "") + "</div></div>";
    if (orders) h += '<div class="uord"><p class="uordh">Orders</p>' + orders + "</div>";
    var bon = unitBonuses(u, sd);
    h += bonusBox(bon);
    var notes = [];
    if (u.x != null && d.kind !== "air" && d.kind !== "space") notes.push("On " + groundName(u.x, u.y) + (E.tileAt(u.x, u.y) === "hills" ? ": sees 1 farther" + (d.sam ? ", SAM reaches 1 farther" : "") : E.tileAt(u.x, u.y) === "jungle" ? ": hidden except from the next cell" : "") + ".");
    if (d.kind === "space") notes.push("The A2/A6 aims it.");
    if (d.kind === "decoy") notes.push(u.exposed ? "The enemy knows it's a decoy." : "The enemy sees a " + U[u.looks].short + ".");
    if (d.wingman) notes.push("End the day in the same cell as one of your fighters and it flies as its wingman: the fighter hits 15% better (55% becomes 70%).");

    if (u.type === "garrison") notes.push("Holds the island " + (E.hasPerk(g, u.side, "seize") ? "" : "from the day after it lands and ") + "while it stands, unless enemy fighters are within 1 cell and none of yours are. With an enemy garrison on the island it fights each day.");
    if (u.ace) notes.push("Ace: it shot down an enemy aircraft, so its air-to-air chance now starts at " + startPct(d.aa + 1) + "%, not " + startPct(d.aa) + "%.");
    if (u.rest === g.turn) notes.push("Sitting out today after a surge sortie.");
    if (notes.length) h += '<p class="note">' + notes.map(esc).join(" ") + "</p>";
    /* a damaged squadron flies home on its own (Captain Russell, 21 Dec 2026, gameplay review) */
    if (E.damaged(u)) h += '<div class="dmgnote">' + img("dmg.svg", "dmgi", "") + '<b>Damaged</b><span>' + (u.parked ? "Parked for repair: it can't launch today." : "It flies home on its own today for repair.") + " It can't shoot, strike, refuel or carry until it is repaired: after a full day parked on its own field, or the day it lands at a field with a Maintenance hangar. One more hit destroys it.</span></div>";
    return h + whatItDoes(d.kind === "decoy" ? "decoy" : u.type) + numbers(d, true) + "</section>";
  }
  /* The command card: everything the selected unit can be told to do today. */
  /* the tanker that plans to refuel this aircraft today, if any */
  function plannedTanker(id) {
    var us = O() && O().units || {};
    for (var k in us) if (us[k] && us[k].tank && us[k].tank.indexOf(id) >= 0) return unit(k);
    return null;
  }
  /* missiles left, for every fighter and SAM (fighters since 24 Dec 2026): the whole staff sees who is running dry */
  function magRow(u) {
    var g = st(), n = E.magOf(u), max = E.magMax(g, u), on = ((O() || {}).reload || []).indexOf(u.id) >= 0;
    return '<div class="mags"><span class="gsl">Missiles</span>' + Array.apply(null, Array(max)).map(function (_, i) { return '<i class="mag' + (i < n ? " full" : "") + '"></i>'; }).join("") +
      "<b>" + n + " of " + max + "</b>" + (on ? '<span class="tag go">✓ Reloading today</span>' : n ? "" : '<em class="warn">Empty: ' + (E.isAir(u) && !u.parked ? "land it at a base so the A4/A7 can reload it" : "it can't fire until the A4/A7 reloads it") + "</em>") + "</div>";
  }
  function reloadBtn(u, name) {
    var rl = O().reload || [], on = rl.indexOf(u.id) >= 0, max = E.reloadsFor(st(), u.side);
    return '<button type="button" class="btn sm' + (on ? " on" : "") + '" data-act="reload" data-val="' + u.id + '" aria-pressed="' + on + '"' + (!on && rl.length >= max ? " disabled" : "") + ">" + (on ? "✓ Reloading today" : name) + " <small>(" + rl.length + " of " + max + " used)</small></button>";
  }
  function canStock(u) { return U[u.type].carry && !E.loadWhy(st(), u.side, u, ["supply"]); }
  function canLoad(u) { return E.loadable(st(), u).length > 0 || canStock(u); }
  function unitOrders(u, sd) {
    var d = U[u.type], o = O().units[u.id] || {}, e = endOf(u), g = st(), can = mine(u), h = "", acts = [];
    if (!can) {
      if (E.magMax(g, u)) h += magRow(u) + (canTeam("reload") && !E.reloadWhy(g, sd, u) ? reloadBtn(u, "Reload today") : "");
      if (d.seat && d.kind !== "space") h += '<p class="note">' + esc(SEAT_NAME[d.seat]) + " orders this unit." + (o.to ? " Planned: to " + sec(o.to) + "." : "") + "</p>";
      else h += '<p class="note">No orders for this unit.</p>';
      return h;
    }
    if (u.aboard) { var cr = unit(u.aboard); return '<p class="mvline">Packed aboard <b>' + esc(cr ? cr.label : "an airlifter") + "</b>. It rides along, can't fire and is hidden until the DIRMOBFOR lands it.</p>"; }
    if (waitsLift(u)) return '<p class="mvline">Waiting on this base for airlift. Select an airlifter here and pick this garrison as its cargo.</p>';
    if (u.work && u.work.fix) return '<p class="mvline"><b>Repairing ' + esc((g.bases[u.work.fix] || {name: "the base"}).name) + ".</b> Done at the end of day " + Math.max(g.turn, u.work.turn + 1) + ". The team stays put until then, and a new hit sets it back a day.</p>";
    if (u.work) return '<p class="mvline"><b>Building an Outpost here.</b> It opens at the end of day ' + Math.max(g.turn, u.work.turn + 1) + ". The team stays put until then.</p>";
    if (E.damaged(u)) return '<p class="mvline">' + (u.parked ? "Parked for repair. No orders today." : E.fieldAt(g, sd, e[0], e[1]) ? "Flying home to <b>" + sec(e) + "</b> for repair. No other orders today." : "Heading home for repair. It can't reach a field today, so it ends the day at <b>" + sec(e) + "</b>.") + "</p>";
    if (u.x != null && d.move) {
      var al = E.moveAllowance(g, u, O());
      h += '<p class="mvline">' + (o.to ? "Moving to <b>" + sec(o.to) + "</b>" + (o.drop ? ", landing a garrison" : "") + ' <button type="button" class="btn xs" data-act="hold" title="H">Hold</button>'
        : al ? '<span class="hint-mouse">Right click inside the white line to move (up to ' + al + ")</span><span class=\"hint-touch\">Tap inside the white line to move (up to " + al + ")</span>" : u.rest === g.turn ? "Sitting out today" : "Can't move today (cratered runway or grounded)") + "</p>";
      var fc = E.fuelCheck(g, u, e);
      var tkr = !d.refuel && plannedTanker(u.id);
      if (fc && !fc.ok) h += '<p class="warn">Fuel: ends ' + fc.near + " cells from your nearest base (fuel range " + fc.reach + "). " + (tkr ? esc(tkr.label) + " plans to refuel it; it must end within " + TREACH + " cells of it." : "Needs a tanker within " + TREACH + " cells, or it is lost.") + "</p>";
      if (tkr) h += '<p class="note">' + esc(tkr.label) + " is on its way with fuel: up to " + E.TANK_MOVE + " cells farther today, inside the white line.</p>";
    }
    var lo = o.loadout || u.loadout || (d.multirole ? "aa" : null);
    /* one choice each, explained in one short line (Captain Russell, 21 Dec 2026, gameplay review): the multirole
       loadout (air-to-air, strike or SEAD) and the fighter task (Sweep or Hunt, shown on the air-to-air loadout) */
    if (d.multirole) acts.push('<div class="fpick">' + picRow("Loadout", "loadout", [["aa", "Air-to-air"], ["strike", "Strike"], ["sead", "SEAD"]], lo, sd) +
      '<small class="fnote">' + esc(LOADOUT_FX[lo] || "") + "</small></div>");
    if (E.taskable(u) && (!d.multirole || lo === "aa")) { var tk = o.task || E.taskOf(u), tko = E.TASKS[tk] || {};
      acts.push('<div class="fpick">' + picRow("Task", "task", Object.keys(E.TASKS).map(function (k) { return [k, E.TASKS[k].name, E.TASKS[k].text]; }), tk, sd) +
        '<small class="fnote">' + esc(TASK_FX[tk] || tko.fx || "") + "</small></div>"); }
    /* a decoy's look (the A2 picks it on the unit since 23 Dec 2026, when decoys became units) */
    if (d.kind === "decoy") { var lk = o.looks || u.looks;
      acts.push('<div class="fpick"><div class="fld"><span>Looks like</span><div class="pcards pic n4 dlooks" role="group" aria-label="What the enemy sees">' + E.DECOY_LOOKS[sd].map(function (t) {
        return '<button type="button" class="pcard" data-act="dlook" data-val="' + t + '" aria-pressed="' + (lk === t) + '">' + img(unitArt(t, sd), "", "") + "<b>" + esc(U[t].short) + "</b></button>"; }).join("") + "</div></div></div>"); }
    /* the tanker's refuel plan (Captain Russell, 21 Dec 2026): pick the aircraft it means to refuel; they are served
       first if they end the day within reach of it. Anyone left over still gets fuel from the nearest tanker. */
    if (d.refuel && u.x != null) {
      var cap = E.tankCap(g, sd, u), tl = o.tank || [], air = st().units.filter(function (q) { return q.alive && q.side === sd && q.x != null && E.isAir(q) && !U[q.type].refuel; });
      air.sort(function (p, q) { var a = endOf(p), b = endOf(q); return E.dist(e[0], e[1], a[0], a[1]) - E.dist(e[0], e[1], b[0], b[1]) || (p.id < q.id ? -1 : 1); });
      acts.push('<div class="tankp"><p class="gsl">Refuel plan <small>' + tl.length + " of " + cap + "</small></p>" + (air.length ? '<div class="tankl">' + air.map(function (q) {
        var a = endOf(q), dd = E.dist(e[0], e[1], a[0], a[1]), on = tl.indexOf(q.id) >= 0, fc2 = E.fuelCheck(g, q, a), need = fc2 && !fc2.ok, other = !on && plannedTanker(q.id);
        return '<button type="button" class="tankr' + (on ? " on" : "") + (need ? " need" : "") + '" data-act="tank" data-val="' + q.id + '" aria-pressed="' + on + '"' + (!on && (tl.length >= cap || other) ? " disabled" : "") + ">" + thumb(q.type, sd) +
          "<span><b>" + esc(q.label) + "</b><small>" + (other ? "Planned by " + esc(other.label) : (need ? "Needs fuel · " : "") + (dd <= TREACH ? (dd ? "In reach (" + dd + (dd === 1 ? " cell)" : " cells)") : "In reach (same cell)") : dd + " cells away, out of reach")) + "</small></span>" + (on ? "<i>✓</i>" : "") + "</button>"; }).join("") + "</div>" : '<p class="note">No aircraft to refuel.</p>') +
        '<small class="fnote">Planned aircraft can fly ' + E.TANK_MOVE + " cells farther today, if they end within " + TREACH + " cells of this tanker. They get fuel first.</small></div>");
    }
    /* SAM posture, missiles and reloads (A4/A7, Captain Russell, 21 Dec 2026) */
    if (E.magMax(g, u) && u.type !== "decoy") h += magRow(u);
    if (d.sam && u.type !== "decoy") { var pm = E.samMode({mode: o.mode || u.mode});
      /* locked in like the main effort: it takes effect at once and holds for the day (Captain Russell, 21 Dec 2026) */
      var plk = E.postureLocked(g, u); if (plk) pm = E.samMode(u);
      acts.push('<div class="pcards pic" role="group" aria-label="SAM posture">' + E.SAM_MODE_KEYS.map(function (k) { var m = E.SAM_MODES[k];
        return '<button type="button" class="pcard' + (plk && pm !== k ? " dimc" : "") + '" data-act="mode" data-val="' + k + '" aria-pressed="' + (pm === k) + '" title="' + esc(m.text + (k === "sensors" ? " Radar on: an enemy SEAD shot hits it 70% of the time, not 55%." : "")) + '"' + (plk ? " disabled" : "") + ">" + img(choiceArt(POSTURE_ART[k], sd) || "", "", "") + "<b>" + esc(m.name) + "</b><small>" + esc(plk && pm === k ? "✓ Locked in today" : m.fx) + "</small></button>"; }).join("") + "</div>" +
        (plk ? "" : '<button type="button" class="btn go sm plock" data-act="modelock">Lock in ' + esc(E.SAM_MODES[pm].name) + "</button><small class=\"plnote\">Takes effect now and holds until tomorrow.</small>"));
    }
    if (E.magMax(g, u) && canTeam("reload") && !E.reloadWhy(g, sd, u)) acts.push(reloadBtn(u, "Reload today"));
    if (d.salvos && canTeam("reload") && !E.reloadWhy(g, sd, u)) acts.push(reloadBtn(u, "Reload 1 salvo"));
    if (d.strike && d.kind === "air" && (!d.multirole || lo === "strike"))
      acts.push(cmdBtn("pick-strike", "strike", o.strike ? "Strike " + sec([o.strike.x, o.strike.y]) : "Strike", "clear-strike", !!o.strike, "Right click a target, or press this first"));
    if (u.salvos) acts.push(cmdBtn("pick-salvo", "salvo", o.salvo ? "Salvo " + sec([o.salvo.x, o.salvo.y]) : "Missile salvo", "clear-salvo", !!o.salvo, "Range " + d.salvoRange) +
      (o.salvo && u.salvos > 1 ? segRow("Salvos", "n", [[1, "1"], [2, "2"]], o.salvo.n || 1) : ""));
    if (o.strike || o.salvo || o.fire) acts.push(aimRow(o, can));
    if (d.missile) { var rd = !u.ready || u.ready <= g.turn;
      acts.push(rd ? cmdBtn("pick-fire", "fire", o.fire ? "DF-26 " + sec([o.fire.x, o.fire.y]) : "Fire DF-26", "clear-fire", !!o.fire, "Range " + d.missile.range) : '<span class="tag">Reloading, ready day ' + u.ready + "</span>"); }
    if (d.carry) {
      /* the airlifter's cargo slots (Captain Russell, 20 Dec 2026): landing one is a big card to pick, not a checkbox */
      var cap = E.cargoCap(g, u), gAb = E.garrisonUnitsAboard(g, u), left = gAb.length, sAb = E.aboardSam(g, u);
      var gArt = unitArt("garrison", sd), empty = E.cargoEmpty(g, u), hb = E.baseAt(g, u.x, u.y), onBase = hb && hb.side === sd;
      /* the cargo (Captain Russell, 21 Dec 2026): an empty airlifter on a base picks the garrisons (bought in Force
         Development, waiting on this base) OR one SAM there, then locks it in */
      h += '<div class="gslots"><span class="gsl">Cargo</span>' + (u.stores ? '<span class="gslot full sup' + (o.deliver ? " going" : "") + '" title="Supplies aboard">' + img("b-depot", "", "") + "<small>" + (o.deliver ? "Delivering" : "Supplies") + "</small></span>" : sAb && sAb.alive
        ? '<span class="gslot full sam' + (o.lift ? " going" : "") + '" title="' + esc(sAb.label) + ' packed aboard">' + img(unitArt(sAb.type, sd), "", "") + "<small>" + esc(U[sAb.type].short) + "</small></span>"
        : Array.apply(null, Array(cap)).map(function (_, i) {
          var gq = gAb[i], going = gq && o.drop && i === 0;
          return '<span class="gslot' + (gq ? " full" : " empty") + (going ? " going" : "") + '" title="' + (gq ? esc(gq.label) + (going ? ", landing today" : " aboard") : "Empty") + '">' +
            (gq ? img(gArt, "", "") + "<small>" + (going ? "Landing" : "Aboard") + "</small>" : "<small>Empty</small>") + "</span>"; }).join("")) + "</div>";
      if (empty) {
        var can = onBase ? E.loadable(g, u) : [], stock = canStock(u);
        if (!onBase) acts.push('<p class="note">Empty. Fly to one of your bases to load garrisons, a SAM or an engineer team, or to the Main Base for supplies.</p>');
        else if (!can.length && !stock) acts.push('<p class="note">Nothing to load here. Buy a garrison in Force Development (DIRMOBFOR row); it waits at a base with an Air Mobility Hangar.</p>');
        else {
          var pk = [].concat(o.load || []), pickOk = pk.length && !E.loadWhy(g, sd, u, pk), gN = pk.filter(function (id) { return (unit(id) || {}).type === "garrison"; }).length, sup = pk[0] === "supply";
          acts.push('<div class="pcards cargo" role="group" aria-label="Load cargo">' +
            can.map(function (q) { var isG = q.type === "garrison";
              return '<button type="button" class="pcard" data-act="load" data-val="' + esc(q.id) + '" aria-pressed="' + (pk.indexOf(q.id) >= 0) + '">' + img(unitArt(q.type, sd), "", "") + "<b>" + esc(q.label) + "</b><small>" +
                (isG ? "Seizes an island" + (cap > 1 ? " · up to " + cap + " aboard" : "") : "Fills the airlifter · to an island your side holds") + "</small></button>"; }).join("") +
            /* the supply run (Captain Russell, 24 Dec 2026) */
            (stock ? '<button type="button" class="pcard" data-act="load" data-val="supply" aria-pressed="' + sup + '">' + img("b-depot", "", "") + "<b>Supplies</b><small>" + amt(E.SUPPLY_RUN.island, false, true) + " at an island you hold · " + amt(E.SUPPLY_RUN.home, false, true) + " at an Outpost</small></button>" : "") + "</div>" +
            (pickOk ? '<button type="button" class="btn go sm plock" data-act="loadlock">Lock in ' + esc(sup ? "supplies" : gN > 1 ? gN + " garrisons" : (unit(pk[0]) || {}).label || "the cargo") + "</button><small class=\"plnote\">Loads now and stays aboard until it lands.</small>" : '<small class="plnote">Pick the cargo, then lock it in.</small>'));
        }
      } else if (u.stores) {
        var dw = E.deliverWorth(g, sd, e[0], e[1]);
        acts.push('<button type="button" class="gcard dlv' + (o.deliver ? " on" : "") + '" data-act="deliver" aria-pressed="' + !!o.deliver + '"' + (dw || o.deliver ? "" : " disabled") + ">" + img("b-depot", "", "") +
          "<span><b>" + (o.deliver ? "✓ Delivering supplies" : "Deliver supplies") + "</b><small>" + (dw ? amt(dw, false, true) + " at the end of today" : amt(E.SUPPLY_RUN.island, false, true) + " at an island you hold<br>" + amt(E.SUPPLY_RUN.home, false, true) + " at an Outpost") + "</small>" + (dw || o.deliver ? "" : '<em class="gwhy">Right click an Outpost or an island you hold.</em>') + "</span></button>");
      } else if (left) {
        var onIsl = E.islandAt(e[0], e[1]), flat = E.landingOk(e[0], e[1], g);
        var why = !onIsl ? "End the move on an island to land it." : !flat ? "Not in jungle or on high ground: pick a beach cell." : "";
        acts.push('<button type="button" class="gcard' + (o.drop ? " on" : "") + '" data-act="drop" aria-pressed="' + !!o.drop + '"' + (why && !o.drop ? " disabled" : "") + ">" + img(gArt, "", "") +
          "<span><b>" + (o.drop ? "✓ Landing " : "Land ") + esc(gAb[0].label) + "</b><small>Already paid for · seizes the island at day end</small>" + (why && !o.drop ? '<em class="gwhy">' + esc(why) + "</em>" : "") + "</span></button>");
      } else if (sAb) {
        var li = E.islandAt(e[0], e[1]), heldIsl = li && E.friendlyLand(g, sd, e[0], e[1]), on = o.lift === sAb.id;
        var lw = !li ? "End the move on an island your side holds." : !heldIsl ? "Your side must hold " + li.name + " first." : !E.landingOk(e[0], e[1], g) ? "Pick a beach cell." : "";
        acts.push('<button type="button" class="gcard' + (on ? " on" : "") + '" data-act="lift" data-val="' + esc(sAb.id) + '" aria-pressed="' + on + '"' + (lw && !on ? " disabled" : "") + ">" + img(unitArt(sAb.type, sd), "", "") +
          "<span><b>" + (on ? "✓ Landing " : "Land ") + esc(sAb.label) + "</b><small>" + (U[sAb.type].eng ? "Free · can start an Outpost there tomorrow" : "Free · sets up on the island at day end") + "</small>" + (lw && !on ? '<em class="gwhy">' + esc(lw) + "</em>" : "") + "</span></button>");
      }
    }
    /* ACE strip (USA, Captain Russell, 21 Dec 2026): a garrison on an island its side holds builds one, 3 supply, JFACC approves */
    if (u.type === "garrison" && sd === "usa") {
      var ai = E.islandAt(u.x, u.y), ak = E.spendKey("ace", u.id), aOk = okOf(ak), hasStrip = ai && (E.hasB(g, sd, "ace", "isl:" + ai.id) || E.hasB(g, sd, "airstrip", "isl:" + ai.id) || ai.cells.some(function (c) { return E.baseAt(g, c[0], c[1]); }));
      var aw = !ai || E.islandOwner(g, ai) !== sd ? "Your side must hold the island first." : hasStrip ? ai.name + " already has a runway." : o.to ? "Stay put to build it (no move today)." : "";
      acts.push('<button type="button" class="gcard' + (o.ace ? " on" : "") + '" data-act="ace" aria-pressed="' + !!o.ace + '"' + ((aw && !o.ace) || aOk != null ? " disabled" : "") + ">" + img("b-ace", "", "") +
        "<span><b>" + (o.ace ? "✓ Building an ACE strip" : "Build an ACE strip") + "</b><small>" + amt(BLD_ACE_COST()) + " · JFACC approves · US aircraft refuel and park here</small>" + (aw && !o.ace ? '<em class="gwhy">' + esc(aw) + "</em>" : okNote(ak) ? "<em>" + okNote(ak) + "</em>" : "") + "</span></button>");
    }
    /* an engineer team builds an Outpost where it stands (Captain Russell, 24 Dec 2026): 5 supply, the A4/A7 approves */
    if (d.eng && E.baseHurt(E.baseAt(g, u.x, u.y))) {
      var fk = E.spendKey("fix", u.id), fOk = okOf(fk), fw = o.to ? "Stay put to repair it (no move today)." : E.fixWhy(g, sd, u, O()), fb = E.baseAt(g, u.x, u.y), fh = Math.min(E.FIX_HP, E.BASE_HP[fb.kind] - fb.hp);
      acts.push('<button type="button" class="gcard' + (o.fix ? " on" : "") + '" data-act="fix" aria-pressed="' + !!o.fix + '"' + ((fw && !o.fix) || fOk != null ? " disabled" : "") + ">" + img(itemArt("upg:rrr", sd), "", "") +
        "<span><b>" + (o.fix ? "✓ Repairing " : "Repair ") + esc(fb.kind === "main" ? "the Main Base" : "the Outpost") + "</b><small>" + amt(E.fixCost(g, sd)) + "<span>" + [fb.runway === "cratered" ? "Runway open" : "", fh > 0 ? "+" + fh + " hit point" + (fh > 1 ? "s" : "") : ""].filter(Boolean).join(", ") + (E.has(g, sd, "rrr") ? " today" : ", end of day " + (g.turn + 1)) + "</span></small>" + (fw && !o.fix ? '<em class="gwhy">' + esc(fw) + "</em>" : okNote(fk) ? "<em>" + okNote(fk) + "</em>" : "") + "</span></button>");
    } else if (d.eng) {
      var pk2 = E.spendKey("op", u.id), pOk = okOf(pk2), pw = o.to ? "Stay put to build it (no move today)." : E.outpostWhy(g, sd, u.x, u.y, E.queuedOutposts(g, sd, O(), u.id), u.id);
      acts.push('<button type="button" class="gcard' + (o.op ? " on" : "") + '" data-act="op" aria-pressed="' + !!o.op + '"' + ((pw && !o.op) || pOk != null ? " disabled" : "") + ">" + img("base-op-" + sd + ".webp", "", "") +
        "<span><b>" + (o.op ? "✓ Building an Outpost" : "Build an Outpost here") + "</b><small>" + amt(E.outpostCost(g, sd)) + "<span>Opens at the end of day " + (g.turn + 1) + "</span></small>" + (pw && !o.op ? '<em class="gwhy">' + esc(pw) + "</em>" : okNote(pk2) ? "<em>" + okNote(pk2) + "</em>" : "") + "</span></button>");
    }
    /* send several at once (24 Dec 2026) */
    if (d.seat === "A3" && canGroup(u) && groupMates(u).length > 1) h += '<p class="note gmore"><button type="button" class="lnk" data-act="gall">Select all ' + groupMates(u).length + " aircraft</button> or Shift + click to add one.</p>";
    if (acts.length) h += '<div class="uacts">' + acts.join("") + "</div>";
    var odds = "";
    if (o.fire) odds += targetOdds(u, sd, [o.fire.x, o.fire.y], "salvo", true);
    if (o.strike && d.strike && (!d.multirole || lo === "strike")) odds += targetOdds(u, sd, [o.strike.x, o.strike.y], "strike");
    if (o.salvo) odds += targetOdds(u, sd, [o.salvo.x, o.salvo.y], "salvo");
    if (d.multirole && lo === "sead") odds += seadOdds(u);
    if (d.aa && (!d.multirole || lo === "aa")) odds += airOdds(u, sd, e);
    if (d.sam && E.magOf(u) > 0) odds += samOdds(u, sd);
    if (odds) h += '<div class="oddsbox">' + odds + "</div>";
    if (Object.keys(o).length) h += '<p class="clr"><button type="button" class="lnk" data-act="clear">Clear this unit\'s orders</button> <kbd>Del</kbd></p>';
    return h;
  }
  /* what places a pick: the right button, or a tap where there is none */
  function CLK() { return root.matchMedia && root.matchMedia("(hover: none)").matches ? "Tap" : "Right click"; }
  function cmdBtn(act, pickName, label, clearAct, set, title) {
    return '<span class="cbtn"><button type="button" class="btn sm' + (ui.pick === pickName ? " on" : set ? " set" : "") + '" data-act="' + act + '" title="' + esc(title || "") + '">' + (ui.pick === pickName ? CLK() + " a target" : esc(label)) + "</button>" +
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
    var resOpen = Object.keys(UPG).filter(function (k) { return resState(sd, k)[0] === "open" && canBuyItem("upg:" + k); }).length;
    var tabsL = [].concat(merged() ? [["acts", tabLbl("Actions", "")]] : [], 
      stripOn() ? [] : [["units", tabLbl("Units", "")], ["blds", tabLbl("Buildings", "")]],
      [["today", tabLbl("Today", nt ? String(nt) : "")]],
      [["traits", tabLbl(merged() ? "Traits" : (sd === "china" ? "China" : "USA") + " Traits", "")]],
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
    else if (t === "traits") h += traitsCard(sd);
    else h += unitList(sd);
    return h + "</div>";
  }
  /* Traits tab (Captain Russell, 21 Dec 2026): each side's traits and unique pieces, the effects a player could not
     otherwise know existed. Your side first; a chip shows the other side's. */
  /* One large picture card per row (Captain Russell, 22 Dec 2026), sized so all of them fit the tab: a tap opens the trait in the selection box at the left,
     like every other tile. */
  function traitsCard(sd) {
    var own = sd === "china" ? "china" : "usa", sides = [own, own === "usa" ? "china" : "usa"], nm = {usa: "USA", china: "China"};
    var h = catBar("traits", sides.map(function (k) { return {k: k, name: k === own ? nm[k] + " (you)" : nm[k] + " (enemy)"}; }));
    var cur = ui.ccat.traits || own;
    var L = traitList(cur);
    return h + '<div class="trow1" style="--n:' + L.length + '">' + L.map(function (q) {
      var on = ui.trait === cur + ":" + q.k;
      return '<button type="button" class="trc ' + cur + (on ? " on" : "") + '" data-act="trait" data-val="' + cur + ":" + q.k + '" aria-pressed="' + on + '">' +
        '<span class="trp">' + img(traitPic(cur, q), "", "") + '</span><span class="trt"><i class="trk">' + esc(q.kind) + "</i><b>" + esc(q.name) + "</b></span></button>"; }).join("") + "</div>";
  }
  /* a side's traits with the perk it picked on top (Captain Russell, 23 Dec 2026); an enemy's perk never shows */
  function traitList(sd) {
    var own = cfg.side(), pk = !own || own === sd ? E.perkInfo(E.perkOf(st(), sd)) : null;
    return (pk ? [{k: "perk", kind: "Perk", name: pk.name, text: pk.effect, pic: E.perkArt(pk.k, sd)}] : []).concat(TRAITS[sd] || []);
  }
  function traitPic(sd, q) { return q.pic || traitArt(sd, q.k); }
  function traitDetail(key) {
    var p = String(key).split(":"), sd = p[0], q = traitList(sd).filter(function (t) { return t.k === p[1]; })[0];
    if (!q) return hintCard(cfg.side());
    return '<section class="card ucard sel bdet trdet ' + sd + '"><div class="uhead bigpic"><span class="uthumb">' + img(traitPic(sd, q), "", q.name) + "</span>" +
      '<div class="uht"><i class="trk">' + esc(q.kind) + " · " + (sd === cfg.side() || !cfg.side() ? NAME[sd] : NAME[sd] + " (enemy)") + "</i><b>" + esc(q.name) + "</b></div></div>" +
      '<p class="mefx">' + esc(q.text) + "</p>" +
      '<div class="bdrow"><button type="button" class="lnk" data-act="trait" data-val="' + esc(key) + '">Close</button></div></section>';
  }
  function tabLbl(t, n, cls) { return esc(t) + (n ? ' <i class="tcount' + (cls ? " " + cls : "") + '">' + esc(n) + "</i>" : ""); }
  /* Category chips: one group of tiles at a time. ui.ccat[tab] keeps the pick. */
  function catBar(tab, cats, legend) {
    var cur = ui.ccat[tab];
    if (!cats.some(function (c) { return c.k === cur; })) { var first = cats.filter(function (c) { return c.ready; })[0] || cats[0]; cur = ui.ccat[tab] = first ? first.k : null; }
    return '<div class="catbar"><div class="cats" role="tablist">' + cats.map(function (c) {
      return '<button type="button" class="cchip' + (c.k === cur ? " on" : "") + '" role="tab" aria-selected="' + (c.k === cur) + '" data-act="ccat" data-tab="' + tab + '" data-val="' + esc(c.k) + '">' + esc(c.name) +
        (c.ready ? ' <i class="cn go" title="' + c.ready + ' ready now">' + c.ready + "</i>" : c.n != null ? ' <i class="cn">' + c.n + "</i>" : "") + "</button>"; }).join("") + "</div>" +
      (legend ? '<div class="clegend">' + legend + "</div>" : "") + "</div>";
  }
  var LEG = {sup: '<span>' + SUP_I + ' supply</span>', rp: '<span>' + RP_I + ' research points</span>', lock: '<span><i class="ctl">' + LOCK_SVG + '</i> needs a building</span>', list: '<span><i class="cts q">On list</i> on today\'s list</span>', have: '<span><i class="cts">✓</i> have it</span>'};
  /* One tile look for every catalog: picture, cost at the top right, one state badge at the bottom left, the name under it. */
  function ctile(o) {
    var badge = o.state === "lockd" ? '<i class="ctl" aria-label="Locked">' + LOCK_SVG + "</i>" : o.badge ? '<i class="cts' + (o.state === "queued" || o.state === "doing" ? " q" : "") + '">' + esc(o.badge) + "</i>" : "";
    return '<button type="button" class="ct ' + (o.state || "open") + (o.on ? " on" : "") + '" data-act="' + o.act + '" data-val="' + esc(o.val) + '"' + (o.attrs || "") + (o.bare ? ' aria-label="' : ' title="') + esc(o.title || o.name) + '">' +
      '<span class="ctp">' + (o.art || '<span class="noart">' + (o.ico || "") + "</span>") + (o.cost != null ? '<b class="ctc' + (o.res ? " rp" : "") + '">' + (o.res ? RP_I : SUP_I) + o.cost + "</b>" : "") + badge + "</span>" +
      (o.bare ? "" : '<span class="ctn">' + esc(o.name) + "</span>") + "</button>";
  }
  var STATE_ORDER = {open: 0, poor: 1, queued: 2, doing: 2, built: 3, done: 3, lockd: 4};
  function byState(a, b) { return (STATE_ORDER[a.state] || 0) - (STATE_ORDER[b.state] || 0); }
  /* Every seat sees all of Force Development (Captain Russell, 19 Dec 2026); since 20 Dec 2026 only its row's seat asks for an item. It goes on the
     item's own row list and waits for its
     approver: buildings the A4/A7, research the A5/A9, units and the rest the JFACC. */
  /* Only the directorate whose Force Development row holds an item may ask for it (Captain Russell, 20 Dec 2026):
     the row is the item's root building (Squadron Operations = A3, and so on); an item that needs no building goes by
     its own seat. */
  function rowSeat(item) {
    var sd = cfg.side(), c = sd ? E.catalog(st(), sd).filter(function (q) { return q.item === item; })[0] : null;
    var r = c ? ttRoot(c) : "";
    return r && B[r] ? E.itemSeat("bld:" + r) : E.itemSeat(item);
  }
  function myBuyField(item) {
    var own = E.buyField(rowSeat(item));
    return own && canTeam(own) ? own : null;
  }
  function canBuyItem(item) { return !!myBuyField(item); }
  function canBuyAny() { return Object.keys(E.BUY_FIELD).some(function (k) { return canTeam(E.BUY_FIELD[k]); }); }
  function askable() { return !!(cfg.request && !locked() && !canBuyAny()); }
  /* The seat that approves: JFACC, A4/A7 or A5. A screen holds it when it has that seat's own buy list. */
  var HOLD_FIELD = {JFACC: "buyJ", "A4/A7": "buy", A5: "buyA5"};
  function holds(seat) { return (cfg.team || []).indexOf(HOLD_FIELD[seat || "JFACC"]) >= 0; }
  function decides(by) { return !locked() && (holds(by) || !!(cfg.autoApprove && cfg.autoApprove(by || "JFACC"))); }
  function byName(by) { return by === "A5" ? "A5/A9" : by || "JFACC"; }
  function buildName() {
    var a4 = canTeam("buy"), up = Object.keys(E.BUY_FIELD).some(function (k) { return k !== "A4/A7" && canTeam(E.BUY_FIELD[k]); });
    return a4 && up ? "Build" : a4 ? "Build" : "Upgrades";
  }
  function targetOdds(u, sd, cell, kind, df) {
    var v = view(), e = df ? [u.x, u.y] : endOf(u), g = st();
    var tg = v.enemies.filter(function (t) { return t.x === cell[0] && t.y === cell[1] && (U[t.type].kind !== "air" || t.parked); });
    var ctx = {mainEffort: meNow(), target: cell, from: e, missile: df ? "DF-26 missile" : null};
    var me = {type: u.type, side: u.side, x: e[0], y: e[1]};
    /* a target the A2 designated gets +1 (21 Dec 2026): each row passes it, so the cadet sees it before committing */
    var cx = function (id) { var c = {}; Object.keys(ctx).forEach(function (k) { c[k] = ctx[k]; }); c.marked = isMarked(id); return c; };
    var rows = tg.map(function (t) { return oddsLine(E.odds(g, me, t, kind, cx(t.id)), "to hit " + t.label + (isMarked(t.id) ? " (designated)" : "")); });
    (v.buildings || []).filter(function (q) { return q.side !== sd && q.x === cell[0] && q.y === cell[1]; })
      .forEach(function (q) { rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, cx(q.id)), "to destroy the " + B[q.kind].name + (isMarked(q.id) ? " (designated)" : ""))); });
    var b = E.baseAt(g, cell[0], cell[1]);
    var sb = b && v.bases.filter(function (q) { return q.id === b.id; })[0];
    if (sb && b.side !== sd) rows.push(oddsLine(E.odds(g, me, {x: cell[0], y: cell[1], type: "garrison"}, kind, ctx), "to hit " + b.name + (sb.hp != null ? " (" + sb.hp + " of " + baseMax(b) + " hit points left)" : "")));
    if (kind === "salvo") v.enemies.filter(function (q) { return U[q.type].sam && E.dist(q.x, q.y, cell[0], cell[1]) <= E.samRangeOf(g, q); })
      .forEach(function (q) { var io = E.odds(g, q, me, "intercept", {salvoStealth: U[u.type].salvoStealth}); rows.push('<li class="them"><b>' + io.pct + "%</b> " + esc(q.label) + " intercepts each missile</li>"); });
    if (E.noStrikeAt(g, cell[0], cell[1])) rows.unshift('<li class="none">Inside the no-strike area today (ROE inject).</li>');
    var city = E.cityAt(cell[0], cell[1]);
    if (city) rows.unshift('<li class="them">' + esc(city) + " is a city: firing here costs your side 2 points, hit or miss.</li>");
    if (!rows.length) rows.push('<li class="none">Nothing your side can see there yet. Strikes need a target your side can see.</li>');
    return '<ul class="odds">' + rows.join("") + "</ul>";
  }
  function airOdds(u, sd, e) {
    var v = view(), d = U[u.type], g = st(), me = {type: u.type, side: u.side, x: e[0], y: e[1], parked: false};
    if (E.magOf(u) === 0) return "";
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(e[0], e[1], t.x, t.y) <= E.aaRangeOf(g, me) + 1; });
    if (!near.length) return "";
    /* Hunt (21 Dec 2026): bombers and support first, at -1 when enemy fighters are in its air-to-air range too */
    var o = (O() && O().units[u.id]) || {}, hunt = E.taskable(u) && (o.task || E.taskOf(u)) === "hunt", fgt = function (t) { return !!U[t.type].aa && !U[t.type].wingman; };
    var past = hunt && near.some(function (t) { return fgt(t) && E.dist(e[0], e[1], t.x, t.y) <= E.aaRangeOf(g, me); });
    if (hunt) near.sort(function (p, q) { return (fgt(p) ? 1 : 0) - (fgt(q) ? 1 : 0); });
    return '<p class="sub">Air-to-air against what you can see near where it ends (they may move too):</p><ul class="odds">' + near.map(function (t) {
      var a = E.odds(g, me, t, "aa", {mainEffort: meNow(), hunt: past && !fgt(t)}), r = U[t.type].aa ? E.odds(g, t, me, "aa", {}) : null;
      return oddsLine(a, "you hit " + t.label) + (r ? '<li class="them"><b>' + r.pct + "%</b> " + esc(t.label) + " hits you, if it can see you</li>" : "");
    }).join("") + "</ul>";
  }
  /* SEAD (21 Dec 2026): the enemy SAMs in reach of where the jet ends the day; it fires at the first one listed */
  function seadOdds(u) {
    var list = seadTargets(u), ok = list.filter(function (q) { return !q.why; });
    if (!list.length) return '<p class="sub">SEAD shot:</p><ul class="odds"><li class="none">No enemy SAM in reach (' + E.SEAD_RANGE + " cells from where it ends).</li></ul>";
    return '<p class="sub">SEAD shot, at the first SAM listed:</p><ul class="odds">' + list.map(function (q, i) {
      if (q.why) return '<li class="none">' + esc(q.t.label) + ": " + esc(q.why) + ".</li>";
      return oddsLine(q.o, (i === 0 ? "to silence " : "or ") + q.t.label + (q.mk ? " (designated)" : "") + " for the day");
    }).join("") + (ok.length ? "" : '<li class="none">Nothing it may fire at here.</li>') + "</ul>";
  }
  function samOdds(u, sd) {
    var v = view(), d = U[u.type], g = st();
    var near = v.enemies.filter(function (t) { return U[t.type].kind === "air" && !t.parked && E.dist(u.x, u.y, t.x, t.y) <= E.samRangeOf(g, u) + 1; });
    if (!near.length) return "";
    return '<p class="sub">If they stay in range:</p><ul class="odds">' + near.map(function (t) { return oddsLine(E.odds(g, u, t, "sam", {mainEffort: meNow()}), "to hit " + t.label); }).join("") + "</ul>";
  }
  function enemyCard(u) {
    var d = U[u.type], sd = cfg.side(), theirs = sd && u.side !== sd;
    return '<section class="card ucard sel">' + '<div class="uhead">' + thumb(u.type === "decoy" ? u.looks : u.type, u.side) + '<div class="uht"><b>' + NAME[u.side] + " " + esc(u.label) +
      (offBoard(d) ? "" : '<span class="hpbar">' + Array.apply(null, Array(d.hp)).map(function (_, i) { return "<i" + (i < u.hp ? ' class="on"' : "") + "></i>"; }).join("") + "</span>") + jobTag(u.type) + "</b>" +
"</div></div>" + (theirs ? markBox(u.id) : "") + whatItDoes(u.type) + numbers(d, true) + (E.damaged(u) ? '<div class="dmgnote"><b>Damaged</b><span>It is heading home for repair and can\'t shoot or strike until then.</span></div>' : "") + (theirs ? '<p class="note">Select one of your units, then right click here to attack it.</p>' : "") + "</section>";
  }
  /* the compact version for an enemy building row (base and island cards) */
  function markMini(id) {
    var sd = cfg.side(); if (!sd || !O()) return "";
    var on = isMarked(id), can = canTeam("mark"), n = marks().length, max = E.marksFor(st(), cfg.side());
    if (!can) return on ? '<span class="tag mktag">' + XHAIR + "Designated</span>" : "";
    var why = on ? "" : n >= max ? max + " of " + max + " used: remove one first" : !markOk(id) ? "Not seen right now" : "";
    return '<button type="button" class="btn xs mkbtn' + (on ? " on" : "") + '" data-act="mark" data-val="' + esc(id) + '" aria-pressed="' + on + '"' + (why ? " disabled" : "") +
      ' title="' + esc(why || (on ? "Designated: click to remove" : "Strikes and missiles on it " + BETTER + " today. " + n + " of " + max + " used.")) + '">' + XHAIR + (on ? "Designated" : "Designate") + "</button>";
  }
  /* A2 target designation on an enemy unit or building (Captain Russell, 21 Dec 2026, gameplay review): the A2 marks
     up to E.marksFor targets its side sees now; the rest of the staff sees the mark. One short line explains it. */
  function markBox(id, small) {
    var sd = cfg.side(); if (!sd || !O()) return "";
    var on = isMarked(id), can = canTeam("mark"), n = marks().length, max = E.marksFor(st(), cfg.side());
    if (!can && !on) return "";
    if (!can) return '<div class="mkbox on ro">' + XHAIR + "<span><b>A2/A6 designated target</b> Fighters and SAMs shoot at it first. Strikes, missiles and SEAD on it hit 15% better today (55% becomes 70%).</span></div>";
    var why = on ? "" : n >= max ? max + " of " + max + " used: remove one first." : !markOk(id) ? "Not seen right now." : "";
    return '<div class="mkbox' + (on ? " on" : "") + (small ? " sm" : "") + '"><button type="button" class="btn sm mkbtn' + (on ? " on" : "") + '" data-act="mark" data-val="' + esc(id) + '" aria-pressed="' + on + '"' + (why ? " disabled" : "") + ">" + XHAIR +
      (on ? "Remove designation" : "Designate target") + "</button><small>" + (why ? esc(why) : "Fighters and SAMs shoot at it first. Strikes, missiles and SEAD on it " + BETTER + " today. " + n + " of " + max + " used.") + "</small></div>";
  }
  function BLD_ACE_COST() { return (B.ace || {}).cost || 3; }
  function aceOk(sd, at) {
    var g = st(), isl = E.islandAt(at[0], at[1]);
    if (sd !== "usa" || E.baseAt(g, at[0], at[1]) || !E.landingOk(at[0], at[1])) return false;
    return isl ? E.islandOwner(g, isl) === sd : E.isCoast(sd, at[0], at[1]);
  }
  /* An inject shows only its picture and name; a click explains it in the selection box (Captain Russell, 23 Dec 2026). */
  function injectList() { var v = view(); return (v ? v.injects : st().injects) || []; }
  function injectKey(i) { return i.turn + ":" + i.k + ":" + i.to; }
  function injectArt(i, sd) { return pick((ART.injects || {})[i.k], i.to === "both" ? sd || "usa" : i.to); }
  function injectCard(sd, part) {
    var g = st(), now = part === "now", day = g.turn - (injectWait() ? 1 : 0);
    var list = injectList().filter(function (i) { return i.turn <= day && (i.turn === day) === now; });
    if (!now) list = list.slice(-2).reverse();
    if (!list.length) return "";
    var btn = function (i, cls, inner) {
      var on = ui.inj === injectKey(i);
      return '<button type="button" class="' + cls + (on ? " on" : "") + '" data-act="inject" data-val="' + esc(injectKey(i)) + '" aria-pressed="' + on + '">' + inner + "</button>";
    };
    if (!now) return '<p class="injold"><b>Earlier injects</b> ' + list.map(function (i) { return btn(i, "lnk", "Day " + i.turn + ": " + esc(i.name)); }).join("") + "</p>";
    return '<section class="card injects today"><h3>Inject today</h3>' + list.map(function (i) { return btn(i, "injb", img(injectArt(i, sd), "ith", "") + "<b>" + esc(i.name) + "</b>"); }).join("") + "</section>";
  }
  function injectDetail(key, sd) {
    var i = injectList().filter(function (q) { return injectKey(q) === key; })[0];
    if (!i) return "";
    return '<section class="card ucard sel bdet injdet"><div class="uhead bigpic"><span class="uthumb">' + img(injectArt(i, sd), "", i.name) + "</span>" +
      '<div class="uht"><i class="trk">Inject · Day ' + i.turn + "</i><b>" + esc(i.name) + "</b></div></div>" +
      '<p class="mefx">' + esc(i.text) + "</p>" + (sd ? "" : '<p class="note">Told to ' + (i.to === "both" ? "both sides" : NAME[i.to]) + ".</p>") + "</section>";
  }
  /* Actions available (Captain Russell, 13 Dec 2026: in place of This turn): a picture card for everything this
     player can act on this day: each of their units, the main effort (JFACC), the buys, the satellite,
     and the bases. A card's head opens the matching tab of the command bar or selects the unit. */
  function ordBits(u) {
    var o = (O() && O().units[u.id]) || {}, d = U[u.type], bits = [];
    if (o.to) bits.push("to " + sec(o.to));
    if (o.strike) bits.push("strike " + sec([o.strike.x, o.strike.y])); if (o.salvo) bits.push("salvo " + sec([o.salvo.x, o.salvo.y]));
    if (o.lift) bits.push("land " + ((unit(o.lift) || {}).label || "SAM")); if (d.carry && E.cargoEmpty(st(), u)) { var hb2 = E.baseAt(st(), u.x, u.y); if (hb2 && hb2.side === u.side && canLoad(u)) bits.push(o.load ? "Lock in its cargo" : "Pick its cargo"); } else if (u.stores) bits.push(o.deliver ? "delivers supplies" : "supplies aboard"); else if (d.carry) { var sa = E.aboardSam(st(), u); bits.push(sa ? "Carrying " + sa.label : E.garrisonsAboard(st(), u) + " garrison" + (E.garrisonsAboard(st(), u) > 1 ? "s" : "") + " aboard"); }
    if (o.drop) bits.push("garrison"); if (o.ace) bits.push("ACE strip"); if (o.op) bits.push("starts an Outpost"); if (o.fix) bits.push("repairs the base"); if (o.fire) bits.push("DF-26 " + sec([o.fire.x, o.fire.y]));
    if (d.kind === "decoy") bits.push("looks like " + U[u.looks].short); if (d.sam && u.type !== "decoy") bits.push(E.SAM_MODES[E.samMode({mode: o.mode || u.mode})].name);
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
      return (kind === "bld" ? B[kk].text : kind === "upg" ? UPG[kk].text : kind === "item" ? E.ITEMS[kk].text : U[kk] ? U[kk].role + "." : "") + where;
    }
    if (k[0] === "drop") return "The airlifter lands a garrison on the island it ends the day on, so your side can take and hold that island.";
    if (k[0] === "op") { var ot = E.unitById(g, k[1]); return "The team starts work" + (ot ? " at " + E.placeOf(ot.x, ot.y) : "") + ". It opens at the end of day " + (g.turn + 1) + ": +2 supply a day, a runway and radar."; }
    if (k[0] === "ace") return B.ace ? B.ace.text : "";
    if (k[0] === "fix") { var ft = E.unitById(g, k[1]), fb = ft && E.baseAt(g, ft.x, ft.y); return "Opens " + (fb ? fb.name + "'s" : "the") + " runway and gives back up to " + E.FIX_HP + " hit points" + (E.has(g, sd, "rrr") ? " today." : " at the end of day " + (g.turn + 1) + "."); }
    if (k[0] === "sat") return "Photographs the enemy around that cell the moment you approve it.";
    return "";
  }
  /* The picture on an Approval/Denial row: what is being approved (Captain Russell, 19 Dec 2026). */
  function spendArt(sd, x) {
    if (x.buy) return itemArt(x.item, sd);
    var k = String(x.key).split(":")[0];
    return k === "drop" ? unitArt("garrison", sd) : k === "fix" ? itemArt("upg:rrr", sd) : k === "ace" ? "b-ace" : k === "op" ? "base-op-" + sd + ".webp"
      : k === "sat" ? unitArt(sd === "usa" ? "kh11" : "yaogan", sd) : "";
  }
  /* What this screen has picked Approve on but not confirmed yet, so two picks can't spend the same supply. */
  function pendCost(g, sd, o, skip) {
    var pend = ui.okPend || {}, e = {sup: 0, rp: 0};
    E.spendsOf(g, sd, o).forEach(function (x) { if (x.key !== skip && pend[x.key] === "ok" && !(o.approve || {})[x.key]) { if (x.res) e.rp += x.cost; else e.sup += x.cost; } });
    return e;
  }
  function actionItems(sd) {
    var g = st(), o = O(), team = cfg.team || [], has = function (f) { return team.indexOf(f) >= 0; }, lk = locked(), out = [];
    if (!sd || !o) return out;
    /* each approver sees the decisions that are its own: buildings the A4/A7, research the A5/A9, the rest the JFACC */
    var ap0 = o.approve || {}, needs = E.spendsOf(g, sd, o).filter(function (x) { return holds(x.by) || (cfg.autoApprove && cfg.autoApprove(x.by)); }), waiting = needs.filter(function (x) { return !ap0[x.key]; }), cok = !lk;
    var pend = ui.okPend = ui.okPend || {}, npend = waiting.filter(function (x) { return pend[x.key]; }).length;
    var aSeat = ["JFACC", "A4/A7", "A5"].filter(function (q) { return holds(q); })[0] || "JFACC";
    var doneOk = needs.filter(function (x) { return ap0[x.key]; });
    var okRow = function (x) {
      var okd = ap0[x.key], p = pend[x.key], lbl = img(spendArt(sd, x), "okimg", "") + '<span class="okn"><b>' + esc(x.name) + "</b> <small>" + (x.act ? "No cost" : amt(x.cost, x.res)) + " · asked by the " + esc(byName(x.seat)) + "</small>" + "</span>", wt = spendText(sd, x) ? '<span class="okw">' + esc(spendText(sd, x)) + "</span>" : "";
      if (okd) return '<div class="okrow done" title="' + esc(spendText(sd, x)) + '">' + img(spendArt(sd, x), "okimg", "") + '<span class="okn"><b>' + esc(x.name) + '</b></span><span class="okc">' + (x.act ? "" : amt(x.cost, x.res)) + '</span><span class="oktick" role="img" aria-label="Approved">✓</span></div>';
      /* no approving past what is left (Captain Russell, 19 Dec 2026) */
      var blk = p === "ok" ? "" : E.approveBlock(g, sd, o, x, pendCost(g, sd, o, x.key));
      return '<div class="okrow' + (p ? " " + p : "") + (blk ? " short" : "") + '">' + lbl + '<span class="okbtns">' +
        '<button type="button" class="btn xs okyes' + (p === "ok" ? " on" : "") + '" data-act="okpick" data-v="ok" data-id="' + esc(x.key) + '" aria-pressed="' + (p === "ok") + '"' + (cok && !blk ? "" : " disabled") + (blk ? ' title="' + esc(blk) + '"' : "") + ">Approve</button>" +
        '<button type="button" class="btn xs okno' + (p === "no" ? " on" : "") + '" data-act="okpick" data-v="no" data-id="' + esc(x.key) + '" aria-pressed="' + (p === "no") + '"' + (cok ? "" : " disabled") + ">Deny</button></span>" + (blk ? '<span class="okshort">' + esc(blk) + "</span>" : "") + wt + "</div>";
    };
    /* always on the approvers' screens (JFACC, A4/A7, A5/A9); it glows only while something waits (Captain Russell, 20 Dec 2026) */
    if (has("approve")) out.push({k: "approve", art: img(seatArt(aSeat), "", ""), title: "Awaiting Approval/Denial", status: waiting.length ? waiting.length + " waiting for you" : needs.length ? "All approved" : "Nothing waiting", done: !waiting.length, todo: !!waiting.length, urgent: !!waiting.length && cok,
      text: "",
      /* what still waits comes first with Confirm right under it; approved rows fold to one line below (Captain Russell, 23 Dec 2026) */
      body: (waiting.length ? '<div class="oklist">' + waiting.map(okRow).join("") + "</div>" + (cok ? '<button type="button" class="btn go okgo" data-act="okconfirm"' + (npend ? "" : " disabled") + ">Confirm" + (npend ? " " + npend + (npend > 1 ? " decisions" : " decision") : "") + "</button>" : "") : "") +
        (doneOk.length ? '<h4 class="okh">Approved today</h4><div class="oklist">' + doneOk.map(okRow).join("") + "</div>" : "")});
    if (has("sat")) { var satType = sd === "usa" ? "kh11" : "yaogan", took = E.satUsed(g, sd), some = E.satTaken(g, sd), sLeft = E.satLeft(g, sd), over = !!took || E.satTurn(g, sd), aims = took ? [] : E.satAims(o), sAim = aims.length > 0, sFree = !took && aims.length < sLeft, cap = E.satCap(g, sd), cs = canTeam("sat");
      /* one row per photo of the day: taken, waiting on the JFACC, or still to aim */
      var pn = 0, sName = function () { pn++; return '<div class="aimrow satrow"><span class="aiml">Photo' + (cap > 1 ? " " + pn : "") + "</span>"; }, sOn = ui.pick === "sat" ? satOpen() : null;
      var sRow = function (f) {
        var at = o[f], ok = at && okOf(E.spendKey("sat", at)) === true, b = function (act, txt, cls, off) { return '<button type="button" class="' + cls + '" data-act="' + act + '" data-val="' + f + '"' + (off ? " disabled" : "") + ">" + txt + "</button>"; };
        return sName() + (sOn === f ? '<span class="aimst">' + CLK() + " its center</span>" + b("pick-sat", "Cancel", "lnk")
          : at ? '<span class="aimst">' + sec(at) + '</span><span class="tag ' + (ok ? "go" : "wait") + '">' + (ok ? "✓ Approved" : "Awaiting JFACC") + "</span>" + (cs && !lk && !ok ? b("pick-sat", "Change", "lnk") + b("satclear", "Cancel", "lnk") : "")
          : b("pick-sat", "Pick a target on the map", "btn sm", !cs || lk)) + "</div>"; };
      var sBody = !over || took ? "" : '<ol class="aimsteps"><li>A2/A6 picks a target: it goes to the JFACC</li><li>JFACC approves: the photo is taken</li></ol>' +
        E.satShots(some).map(function (q) { return sName() + '<span class="aimst">' + sec(q.at) + '</span><span class="tag go">✓ Taken</span></div>'; }).join("") +
        ["sat", "sat2"].filter(function (f) { return o[f]; }).concat(["sat", "sat2"].filter(function (f) { return !o[f]; })).slice(0, sLeft).sort().map(sRow).join("");
      out.push({k: "sat", seat: "A2", art: img(unitArt(satType, sd), "", ""), title: "Satellite", done: !over || !!took, todo: over && !took && !lk, urgent: over && sFree && !lk && cs,
        card: took ? "Photo" + (E.satShots(some).length > 1 ? "s" : "") + " taken" : over && sFree && (some || sAim) ? "1 photo left" : sAim ? "Pending approval" : over ? "" : "No photo today",
        status: took ? "Photo taken around " + E.placeOf(took.at[0], took.at[1]) : sAim ? "Aimed at " + aims.map(function (q) { return E.placeOf(q.at[0], q.at[1]); }).join(" and ") + ", awaiting JFACC" : some ? "One more photo today: aim it" : over ? "Overhead today: aim it" : "No photo today (satellite outage)",
        text: (E.satCap(g, sd) > 1 ? "Two photos a day" + (over ? " (" + sLeft + " left today)" : "") + "." : "One photo a day.") + " The cell and " + ({1: "the ring around it (7 cells)", 2: "the two rings around it (19 cells)", 3: "the three rings around it (37 cells)"}[E.satBox(g, sd, [0, 0])[2]] || "the ring around it (7 cells)") + " show where the enemy is right then, except stealth aircraft in the air.",
        body: sBody, foot: st().units.filter(function (u) { return u.type === satType; }).slice(0, 1).map(function (u) { return bonusBox(unitBonuses(u, sd)); }).join("")}); }
    /* A2 target designation (Captain Russell, 21 Dec 2026, gameplay review) */
    if (has("mark")) { var ml = (o.mark || []).slice(), cm = canTeam("mark"), mmax = E.marksFor(st(), cfg.side());
      var mName = function (id) { var t = ((view() || {}).enemies || []).filter(function (q) { return q.id === id; })[0] || unit(id);
        if (t) return esc((t.label || (U[t.type] || {}).short || id)) + (t.x != null ? " <small>" + sec([t.x, t.y]) + "</small>" : "");
        var b = (st().buildings || []).filter(function (q) { return q.id === id; })[0]; return b ? esc(B[b.kind] ? B[b.kind].name : b.kind) + " <small>" + sec([b.x, b.y]) + "</small>" : esc(id); };
      out.push({k: "mark", art: img("a-mark", "", ""), title: "Target designation", status: ml.length + " of " + mmax + " marked", done: ml.length > 0,
        text: "Click an enemy unit or building your side sees, then press Designate target. Fighters and SAMs shoot at it first. Strikes, missiles and SEAD on it " + BETTER + " today.",
        body: ml.length ? ml.map(function (id) { return '<span class="dec mkrow">' + XHAIR + mName(id) + (cm ? '<button type="button" class="lnk" data-act="mark" data-val="' + esc(id) + '" aria-label="Remove designation">×</button>' : "") + "</span>"; }).join("")
          : '<p class="note">No target designated today.</p>'}); }
    /* The jobs added with the six-seat rework (Captain Russell, 24 Dec 2026): one picture card per job, glowing until it
       is done. The A2/A6's datalink. */
    var rowBtn = function (q) { return '<button type="button" class="tankr' + (q.on ? " on" : "") + '" data-act="' + q.act + '"' + (q.k ? ' data-k="' + q.k + '"' : "") + ' data-val="' + esc(q.val) + '" aria-pressed="' + !!q.on + '"' + (q.off ? " disabled" : "") + ">" + (q.art || "") + "<span><b>" + esc(q.name) + "</b><small>" + q.sub + "</small></span>" + (q.on ? "<i>✓</i>" : "") + "</button>"; };
    if (has("link")) {
      var lkc = canTeam("link"), lp = lkPick(), ss = g.units.filter(function (u) { return u.x != null && E.linkSensor(g, sd, u); }), fs = g.units.filter(function (u) { return u.x != null && E.linkFighter(g, sd, u); }), ln = linkNow(o);
      var dd = function (u) { var e = endOf(u), a = lp.s && unit(lp.s); if (!a) return sec(e); var s = endOf(a), n = E.dist(e[0], e[1], s[0], s[1]); return n + (n === 1 ? " cell" : " cells") + " from the sensor"; };
      out.push({k: "link", seat: "A2", art: img("u-sensor", "", ""), title: "Datalink", status: ln ? esc(ln.s.label) + " to " + esc(ln.f.label) : ss.length && fs.length ? "Pick a sensor and a fighter" : !ss.length ? "No sensor aircraft to link" : "No fighter to link", done: !!ln || !ss.length || !fs.length, todo: !ln && ss.length > 0 && fs.length > 0 && !lk, urgent: !ln && ss.length > 0 && fs.length > 0 && lkc, wide: true,
        text: "The fighter shoots " + E.LINK_REACH + " cell farther today at any aircraft the sensor sees.",
        body: '<p class="gsl">Sensor</p><div class="tankl">' + ss.map(function (u) { var e = endOf(u); return rowBtn({act: "linkpick", k: "s", val: u.id, on: lp.s === u.id, off: !lkc, art: thumb(u.type, sd), name: u.label, sub: "Vision " + E.sensorOf(g, u, 0).see + " · " + sec(e)}); }).join("") +
          '</div><p class="gsl">Fighter</p><div class="tankl">' + fs.map(function (u) { return rowBtn({act: "linkpick", k: "f", val: u.id, on: lp.f === u.id, off: !lkc, art: thumb(u.type, sd), name: u.label, sub: dd(u)}); }).join("") + "</div>"});
    }
    /* the A4/A7's reloads, for fighters, SAMs and bombers */
    if (has("reload")) {
      var rl = o.reload || [], rMax = E.reloadsFor(g, sd), low = g.units.filter(function (u) { if (!u.alive || u.side !== sd || u.x == null || u.aboard || u.type === "decoy") return false; var m = E.magMax(g, u); return m ? E.magOf(u) < m : U[u.type].salvos && (u.salvos || 0) < U[u.type].salvos; });
      low.sort(function (p, q) { return (E.reloadWhy(g, sd, p) ? 1 : 0) - (E.reloadWhy(g, sd, q) ? 1 : 0) || (E.magOf(p) || 0) - (E.magOf(q) || 0); });
      var open = low.filter(function (u) { return !E.reloadWhy(g, sd, u) && rl.indexOf(u.id) < 0; }), rFree = rl.length < rMax;
      out.push({k: "reload", seat: "A4/A7", art: img("it-resupply", "", ""), title: "Reload missiles", status: rl.length + " of " + rMax + " used" + (open.length && rFree ? ", " + open.length + (open.length > 1 ? " need missiles" : " needs missiles") : low.length ? "" : ", everyone is full"), done: !open.length || !rFree, todo: open.length > 0 && rFree && !lk, urgent: open.length > 0 && rFree && canTeam("reload"), wide: true,
        text: "Each reload fills one fighter or SAM, or gives a bomber 1 salvo. Aircraft must be parked on a base.",
        body: low.length ? '<div class="tankl">' + low.map(function (u) { var on = rl.indexOf(u.id) >= 0, m = E.magMax(g, u), why = E.reloadWhy(g, sd, u), n = m ? E.magOf(u) : u.salvos || 0, mx = m || U[u.type].salvos;
          return rowBtn({act: "reload", val: u.id, on: on, off: !canTeam("reload") || (!on && (!!why || !rFree)), art: thumb(u.type, sd), name: u.label, sub: n + " of " + mx + (m ? " missiles" : " salvos") + (why ? " · must land at a base" : "")}); }).join("") + "</div>" : '<p class="note">Every fighter, SAM and bomber is full.</p>'});
    }
    /* the A5/A9's decisive point and its advantage. Every seat can open it from the map; only the A5/A9 has the card. */
    out.push(dpItem(sd, has("dp"), lk));
    /* the A4/A7 sees which bases need its engineers, only while one does (Captain Russell, 24 Dec 2026) */
    var hurtB = has("reload") ? Object.keys(g.bases).map(function (k) { return g.bases[k]; }).filter(function (b) { return b.side === sd && E.baseHurt(b); }) : [];
    if (hurtB.length) {
      var rows = hurtB.map(function (b) {
        var t = E.fixTeam(g, b), coming = !t && g.units.filter(function (u) { return u.alive !== false && u.side === sd && u.x === b.x && u.y === b.y && ((o.units || {})[u.id] || {}).fix; })[0];
        return {b: b, t: t, open: !t && !coming, h: '<div class="brow"><span><b>' + esc(b.name.replace(NAME[sd] + " ", "")) + "</b> <small>" + (b.runway === "cratered" ? "cratered, " : "") + b.hp + " of " + baseMax(b) + " hit points</small></span><small>" +
          (t ? "Repaired at the end of day " + Math.max(g.turn, t.work.turn + 1) : coming ? "Repairs start today" : "Needs an engineer team") + "</small></div>"};
      }), need = rows.filter(function (r) { return r.open; }).length;
      out.push({k: "bases", art: img(itemArt("upg:rrr", sd), "", ""), title: "Damaged bases", status: need ? need + " need" + (need > 1 ? "" : "s") + " engineers" : "Repairs in work", todo: !!need,
        text: "Move an engineer team onto the base, then pick Repair on the team. Nothing launches from a cratered runway.", body: rows.map(function (r) { return r.h; }).join(""), wide: true});
    }
    return out;
  }
  /* the A2/A6's half-made datalink pick stays on this screen until both ends are picked */
  function lkPick() { var o = O() || {}, l = o.link || (ui.lk && ui.lkDay === st().turn ? ui.lk : null) || {}, ok = function (id, f) { var u = id && unit(id); return u && u.side === cfg.side() && f(st(), u.side, u) ? id : null; }; ui.lkDay = st().turn; return {s: ok(l.s, E.linkSensor), f: ok(l.f, E.linkFighter)}; }
  /* Decisive points (Captain Russell, 25 Dec 2026): a sub-objective for the whole staff, then an advantage for reaching it. */
  function dpArt(q, sd) {
    var k = q && q.k, two = function (f) { return f + (sd === "china" ? "-china.webp" : ".webp"); };
    if (k === "take") return "garrison-" + sd;
    return {sky: two("lo-aa"), home: two("b-amh"), lift: sd === "china" ? "y20" : "c17", fuel: two("u-boom"), mark: "a-mark", look: two("f-isr"), build: two("b-ces"), outpost: sd === "china" ? "cneng" : "redhorse", hold2: "coa-hop", air4: "task-sweep.webp", sam: two("lo-sead"), base: "coa-base"}[k] || "br-coa";
  }
  function dpPips(q) { var h = "", i; for (i = 0; i < q.n; i++) h += '<i class="' + (i < q.have ? "on" : "") + '"></i>'; return '<span class="dpp" role="img" aria-label="' + Math.min(q.have, q.n) + " of " + q.n + '">' + h + "</span>"; }
  function dpLeft(q) { var n = Math.max(1, q.until - st().turn + 1); return n === 1 ? "Last day" : n + " days left"; }
  function dpSeats(p) { return p.seats.map(function (s) { return s === "A2" ? "A2/A6" : byName(s); }).join(" and "); }
  function dpItem(sd, mine, lk) {
    var g = st(), o = O(), D = E.dpNow(g, sd), can = canTeam("dp"), q = E.dpPlan(g, sd, o), w = D.wait[0], last = !D.board.length && !lateBusy(), body = "";
    var row = function (p, id, sub) { var on = !!q && q.k === p.k && (q.id || null) === (id || null) && !(D.now === q);
      return '<button type="button" class="tankr' + (on ? " on" : "") + '" data-act="dp" data-k="' + p.k + '"' + (id ? ' data-val="' + esc(id) + '"' : "") + ' aria-pressed="' + on + '"' + (can ? "" : " disabled") + '><span class="uthumb">' + img(dpArt(p, sd), "", "") + "</span><span><b>" + esc(id ? E.dpName({k: p.k, id: id}) : p.name) + "</b><small>" + esc(sub || p.text) + "</small><small class=\"dpd\">" + p.days + " days · " + dpSeats(p) + "</small></span>" + (on ? "<i>✓</i>" : "") + "</button>"; };
    if (w) body += '<p class="gsl">Reached: ' + esc(w.name) + '. ' + (can ? "Pick one advantage" : "One of these") + '</p><div class="tankl lsl">' + w.offer.map(function (k) { var a = E.advOf(k), on = ui.advv === k; return '<button type="button" class="tankr' + (on ? " on" : "") + '" data-act="adv" data-val="' + k + '" aria-pressed="' + on + '"' + (can ? "" : " disabled") + "><span><b>" + esc(a.name) + "</b><small><strong>" + esc(a.fx) + "</strong></small></span>" + (on ? "<i>✓</i>" : "") + "</button>"; }).join("") + "</div>" +
      (can ? '<button type="button" class="btn go okgo" data-act="advlock"' + (w.offer.indexOf(ui.advv) >= 0 ? "" : " disabled") + ">Lock in " + (w.offer.indexOf(ui.advv) >= 0 ? esc(E.advOf(ui.advv).name) : "an advantage") + "</button>" : "");
    /* a point picked today is the gold row in the list, so the box is for one already under way and for the other seats */
    if (q && (q === D.now || !mine)) { var p = E.pointOf(q.k); body += '<div class="dpnow"><span class="uthumb">' + img(dpArt(q, sd), "", "") + "</span><span><b>" + esc(q.name) + "</b><small>" + esc(p.text) + '</small><span class="dpr">' + dpPips(q) + "<em>" + dpLeft(q) + "</em></span><small>" + dpSeats(p) + "</small></span></div>"; }
    if (D.board.length && mine && !w) {
      var open = !D.now || ui.dpsw, grp = function (t) { return D.board.map(E.pointOf).filter(function (p) { return p.tier === t; }).map(function (p) {
        return p.k !== "take" ? row(p) : SC.islands.filter(function (i) { return g.islands[i.id].holder !== sd; }).map(function (i) { return row(p, i.id); }).join(""); }).join(""); };
      if (D.now && can) body += '<button type="button" class="lnk dpsw" data-act="dpsw">' + (o.dp ? "Keep " + esc(D.now.name) : ui.dpsw ? "Hide the list" : "Switch to another (progress is lost)") + "</button>";
      if (open) body += '<p class="gsl">Major: a major advantage</p><div class="tankl">' + grp("major") + '</div><p class="gsl">Minor: a small advantage</p><div class="tankl">' + grp("minor") + "</div>";
    }
    var got = Object.keys(D.got); if (got.length) body += '<p class="gsl">Advantages gained</p><ul class="lsn">' + got.map(function (k) { var a = E.advOf(k); return "<li><b>" + esc(a.name) + "</b> " + esc(a.fx) + "</li>"; }).join("") + "</ul>";
    return {k: "dp", quiet: !mine, seat: "A5", art: img(q ? dpArt(q, sd) : "br-coa", "", ""), title: "Decisive point", status: w ? (mine ? "Reached: pick an advantage" : "Reached: the A5/A9 picks an advantage") : q ? esc(q.name) : last ? "Nothing left to pick" : mine ? "Pick one for the staff" : "The A5/A9 picks it",
      done: !w && (!!q || last), todo: !lk && mine && (!!w || (!q && !last)), urgent: can && (!!w || (!q && !last)), wide: true, text: q || w || !mine ? "" : "A step toward the islands or their Main Base. Reach it in time and your side gains an advantage.", body: body};
  }
  /* the whole staff's tracker, inside the map frame beside Drop pin */
  function drawDp(sd) {
    var b = ui.dpBtn; if (!b || lateBusy()) return;
    var g = st(), o = sd && O(), show = !!(o && g && !g.over && g.dp), D = show && E.dpNow(g, sd), q = show && E.dpPlan(g, sd, o), w = show && D.wait[0], can = canTeam("dp");
    b.hidden = !show || !(q || w || (can && D.board.length)); if (b.hidden) return;
    b.classList.toggle("urgent", can && !!(w || !q)); b.classList.toggle("on", ui.act === "dp");
    b.innerHTML = img(seatArt("A5"), "", "") + '<span class="dpn">' + (w ? "Advantage gained" : q ? esc(q.name) : "Pick a decisive point") + "</span>" + (q && !w ? dpPips(q) + "<em>" + dpLeft(q) + "</em>" : "");
    b.title = "Decisive point" + (q ? ": " + E.pointOf(q.k).text : "");
  }
  function actDetail(q) {
    return '<section class="card ucard sel bdet adet"><div class="uhead">' + (q.seat ? seatPic('<span class="uthumb">' + q.art + "</span>", q.seat, q.title) : '<span class="uthumb">' + q.art + "</span>") + '<div class="uht"><b>' + q.title + "</b><small" + (q.todo ? ' class="todo"' : "") + ">" + q.status + "</small></div></div>" +
      (q.text ? '<p class="bdtx">' + (q.thtml ? q.text : esc(q.text)) + "</p>" : "") + (q.body ? '<div class="aopts' + (q.wide ? " wide" : "") + '">' + q.body + "</div>" : "") + (q.foot || "") +
      '<div class="bdrow"><button type="button" class="lnk" data-act="apick" data-val="' + q.k + '">Close</button></div></section>';
  }
  function actionsCard(sd) {
    var g = st(), o = O(), team = cfg.team || [], cards = [], has = function (f) { return team.indexOf(f) >= 0; };
    /* the satellite is a unit you select too, though it isn't on the map (Captain Russell, 19 Dec 2026) */
    var offMap = function (u) { return U[u.type].kind === "space"; };
    var lk = locked(), mineU = st().units.filter(function (u) { return u.alive && u.side === sd && (u.x != null || offMap(u)) && ctl(u) === "mine"; });
    var AI = {}; actionItems(sd).forEach(function (q) { AI[q.k] = q; });
    var aiOf = function (u) { return AI.sat || null; };
    var idle = mineU.filter(function (u) { if (offMap(u) || E.damaged(u) || u.aboard || u.work || waitsLift(u)) return false; var q = O().units[u.id]; return !q || !Object.keys(q).length; });
    /* Force Development heads the panel on every seat's screen (Captain Russell, 20 Dec 2026: off the bottom bar) */
    var h = '<section class="card acts">' + (merged() ? "" : "<h3>Actions available</h3>") + fdBtn(sd);
    var cardsAt = h.length;
    /* the strip under the map already shows every unit with its orders (Captain Russell, 23 Dec 2026: no repeats, less
       scrolling); without the strip (a narrow window) the cards stay here */
    if (mineU.length && !stripOn()) {
      h += '<p class="agh"><span>Your units</span><small>' + (lk ? "" : idle.length ? idle.length + " without orders · <kbd>N</kbd> next" : "every unit has orders") + "</small></p>";
      h += '<div class="ucards">' + mineU.map(function (u) {
        var d = U[u.type], bits = ordBits(u), pend = false, none = !(O().units[u.id] && Object.keys(O().units[u.id]).length), ai = offMap(u) ? aiOf(u) : null;
        if (ai) { none = !ai.done; bits = [String(ai.card != null ? ai.card : ai.status).replace(/<[^>]*>/g, "")]; if (ai.card === "") none = true; else if (ai.card === "Pending approval") { none = false; pend = true; } }
        if (E.damaged(u)) { none = false; bits = [u.parked ? "Parked for repair" : "Heading home for repair"]; }
        if (u.aboard) { var cr = unit(u.aboard); none = false; bits = ["Aboard " + (cr ? cr.label : "airlift")]; }
        else if (u.work) { none = false; bits = [u.work.fix ? "Repairing the base" : "Building an Outpost"]; }
        else if (waitsLift(u)) { none = false; bits = ["Waiting for airlift"]; }
        /* a SAM waits on its posture until it is locked in (21 Dec 2026) */
        var samWait = d.sam && u.type !== "decoy" && !u.aboard && !lk && !E.postureLocked(g, u);
        if (samWait) { ai = {urgent: true}; none = true; bits = ["Lock in its posture"]; }
        /* an empty airlifter on its base waits on its cargo, like a SAM on its posture (21 Dec 2026) */
        var hbw = d.carry && !lk && E.cargoEmpty(g, u) && E.baseAt(g, u.x, u.y), cgWait = hbw && hbw.side === u.side && canLoad(u);
        if (cgWait) { ai = {urgent: true}; none = true; bits = ["Lock in its cargo"]; }
        return '<button type="button" class="ucard2 ' + sd + (ui.sel === u.id || (ai && ui.act === ai.k) ? " on" : "") + (none ? " idle" : " has") + (pend ? " pend" : "") + (ai && ai.urgent ? " urgent" : "") + '" data-sel="' + u.id + '" title="' + esc(u.label + ", " + d.name + (u.x != null ? ", " + sec([u.x, u.y]) : "")) + '">' +
          '<span class="uimg">' + (img(unitArt(u.type, sd), "", "") || icon(u.type, sd)) + (u.hp < d.hp ? '<i class="uhp">' + u.hp + "/" + d.hp + "</i>" : "") + (E.damaged(u) ? '<i class="udmg">Damaged</i>' : "") + "</span>" +
          '<b><span class="uic">' + icon(u.type, sd) + "</span>" + esc(u.label) + "</b><small>" + (samWait ? "Lock in its posture" : cgWait ? "Lock in its cargo" : none ? (u.rest === g.turn ? "Sitting out today" : "No orders") : esc(bits.join(", ") || "Orders set")) + "</small></button>";
      }).join("") + "</div>";
    }
    if (has("mainEffort")) { var fo = E.focusOf(o.mainEffort);
      cards.push(acard({art: img(fo ? focusArt(fo, cfg.side()) : seatArt("JFACC"), "", ""), title: "Main effort", act: "mepick", on: !!ui.mePick, done: !!fo && !!o.meLock, todo: !(fo && o.meLock) && !lk, urgent: !(fo && o.meLock) && !lk && canTeam("mainEffort"),
        status: fo ? esc(fo.name) + (o.meLock ? ", locked in" : ": lock it in") + (meNow() ? "" : ", comms down") : "Pick one and lock it in"})); }
    /* The rest pick into the selection box, where their options live (Captain Russell, 13 Dec 2026). A screen
       without a selection box (the White Cell console) keeps the options on the card. */
    actionItems(sd).forEach(function (q) {
      if (q.quiet) return;   /* the decisive point, for the seats that don't pick it: it opens from the map */
      /* The Satellite card shows no line under the title; the gold glow says when they wait (Captain Russell, 14 Dec 2026). */
      var qs = q.k === "sat" ? "" : q.status;
      if (q.k === "sat" && mineU.some(function (u) { var a = offMap(u) && aiOf(u); return a && a.k === q.k; })) return;   /* it is a unit card above */
      cards.push(els.sel ? acard({art: q.art, title: q.title, status: qs, done: q.done, todo: q.todo, urgent: q.urgent, act: "apick", val: q.k, on: ui.act === q.k})
        : acard({art: q.art, title: q.title, status: qs, done: q.done, todo: q.todo, urgent: q.urgent, body: q.body}));
    });
    /* the action cards (Main effort, approvals, bases...) sit under Force Development, over Your units, since
       the Your day list left the selection box (Captain Russell, 21 Dec 2026) */
    if (cards.length) h = h.slice(0, cardsAt) + '<div class="acards">' + cards.join("") + "</div>" + h.slice(cardsAt);
    return h + "</section>";
  }
  /* Main effort: the JFACC picks one focus area a day from picture tiles (Captain Russell, 13 Dec 2026). The picked
     (or, for the rest of the staff, the tapped) tile explains itself in the selection box at the bottom left, like
     a build tile (Captain Russell, 13 Dec 2026: one place for the detail of whatever is selected). */
  function focusCard(sd) {
    var o = O(), can = canTeam("mainEffort");
    var h = '<div class="build one"><div class="bgrid"><p class="bgh">Main effort' + (can ? "" : " (the JFACC picks)") + '</p><div class="tiles ftiles">' + E.FOCUS.map(function (f) {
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
    /* the effect itself is the headline (Captain Russell, 20 Dec 2026: no "Main effort" or "the JFACC picks" lines for the JFACC) */
    /* under the picker list the picture and name are already on the row (bare) */
    var h = '<section class="card ucard sel bdet">' + (bare ? "" : '<div class="uhead"><span class="uthumb">' + img(focusArt(fo, cfg.side()), "", fo.name) + "</span>" +
      '<div class="uht"><b>' + esc(fo.name) + "</b>" + (can ? "" : "<small>The JFACC picks the main effort</small>") + "</div></div>") +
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
    var list = '<section class="card mepick"><p class="bgh">Main effort' + (can ? "" : " (the JFACC picks)") + '</p><div class="melist">' + E.FOCUS.map(function (f) {
      var on = o.mainEffort === f.k, vw = cur === f.k;
      return '<button type="button" class="merow' + (on ? " on" : "") + (vw && !on ? " view" : "") + (o.meLock && !on ? " dimc" : "") + '" data-act="focus" data-val="' + f.k + '" aria-pressed="' + on + '">' +
        '<span class="mart">' + img(focusArt(f, cfg.side()), "", "") + '</span><span class="mtx"><b>' + esc(f.name) + "</b><small>" + fxHtml(f) + "</small></span>" + (on ? '<i class="mck">' + (o.meLock ? "✓ Locked" : "✓") + "</i>" : "") + "</button>";
    }).join("") + "</div></section>";
    return list + (cur ? focusDetail(sd, true) : "");
  }
  function sideType(usaType, sd) { if (sd !== "china") return usaType; var r = SF_ROLES.filter(function (q) { return q[1] === usaType; })[0]; return r ? r[2] : usaType; }
  /* Build: what each seat buys with supply (units, buildings, one-time items), or asks the A4/A7 for. Upgrades are
     on the Research tab. A picked tile explains itself in the selection box, with its Add or Request button. */
  function buildCat(sd) { return shownCatalog(sd).filter(function (c) { return c.item.indexOf("upg:") !== 0; }); }
  function buildCard(sd) {
    var g = st(), VV = E.validate(g, sd, O()), left = (g.supply[sd] || 0) - VV.spend, p = ui.buy || {};
    var tiles = buildCat(sd).map(function (c) {
      var kind = c.item.split(":")[0], nb = kind === "bld" ? builtOf(sd, c.item.slice(4)).length : 0, nq = queuedOf(c.item);
      var state = c.locked ? "lockd" : nq ? "queued" : nb ? "built" : !c.ask && c.cost > left ? "poor" : "open";
      var title = c.name + ", " + c.cost + " supply" + (c.locked ? ". Needs a " + B[c.needs].name : "") + (nb ? ". You have " + nb : "") + (state === "poor" ? ". Not enough supply left today" : "");
      return {cat: c.ask ? "ask" : kind, state: state, html: ctile({act: "bpick", val: c.item, art: img(itemArt(c.item, sd), "", ""), ico: kind === "unit" ? icon(c.item.slice(5), sd) : "", name: c.name, cost: c.cost,
        state: state, badge: nq ? "On list" : nb ? "✓ Built" + (nb > 1 ? " ×" + nb : "") : "", on: p.item === c.item, title: title})};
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
    var g = st(), up = g.upgrades ? g.upgrades[sd] : {done: {}}, ask = askable();
    var busy = {}; E.doingOf(up).forEach(function (q) { busy[q.k] = 1; });
    /* an upgrade can be bought only once, so one already on any buy list drops off the tiles (Captain Russell, 14 Dec 2026) */
    E.allBuys(O()).forEach(function (q) { if (String(q.b.item).indexOf("upg:") === 0) busy[q.b.item.slice(4)] = 1; });
    return E.catalog(g, sd).filter(function (c) {
      var k = c.item.slice(4);
      if (c.item.indexOf("upg:") === 0 && (up.done[k] || busy[k])) return false;
      return canBuyItem(c.item) || (ask && c.seat === "A4/A7");
    }).map(function (c) { c.ask = !canBuyItem(c.item); return c; });
  }
  /* Today's key actions (Captain Russell, 19 Dec 2026): a running log of what the staff has done today, built from the
     shared draft so every seat sees the same list: the satellite photo and what it saw, the main effort,
     garrison landings, strikes, repairs and the JFACC's approvals. Each line carries its seat's color. */
  function todayItems(sd) {
    var g = st(), o = O(), v = view(), out = [], add = function (seat, t) { out.push([seat, t]); };
    var fo = E.focusOf(o.mainEffort);
    if (fo) add("JFACC", o.meLock ? "Main effort locked in: <b>" + esc(fo.name) + "</b>." : "Main effort picked: <b>" + esc(fo.name) + "</b> (not locked in yet).");
    var took = E.satUsed(g, sd);
    E.satShots(E.satTaken(g, sd)).forEach(function (shot) {
      var en = ((v && v.enemies) || []).filter(function (q) { return q.x != null && E.inZone(shot.area, q.x, q.y); }), cnt = {};
      en.forEach(function (q) { var d = U[q.type]; if (d) cnt[d.short] = (cnt[d.short] || 0) + 1; });
      var ks = Object.keys(cnt);
      add("A2", "Satellite photo around <b>" + sec(shot.at) + "</b>: " + (ks.length ? ks.map(function (k) { return cnt[k] + " " + esc(k); }).join(", ") + " seen." : "no enemy seen."));
    });
    var wt = function (key) { return (o.approve || {})[key] === true ? "" : " <small>(awaiting JFACC)</small>"; };
    if (!took) E.satAims(o).forEach(function (q) { add("A2", "Satellite aimed at <b>" + sec(q.at) + "</b>." + wt(q.key)); });
    var ln = linkNow(o); if (ln) add("A2", "Datalink: <b>" + esc(ln.s.label) + "</b> to <b>" + esc(ln.f.label) + "</b>.");
    var dq = E.dpPlan(g, sd, o); if (dq) add("A5", "Decisive point: <b>" + esc(dq.name) + "</b>, " + Math.min(dq.have, dq.n) + " of " + dq.n + ".");
    E.dpNow(g, sd).took.filter(function (l) { return l.day === g.turn; }).forEach(function (l) { add("A5", "Advantage gained: <b>" + esc(E.advOf(l.k).name) + "</b>."); });
    (o.reload || []).forEach(function (id) { var ru = unit(id); if (ru) add("A4/A7", "Reloads <b>" + esc(ru.label) + "</b>."); });
    Object.keys(o.units || {}).forEach(function (id) {
      var u = unit(id), q = o.units[id]; if (!u || !u.alive) return; var so = E.seatOfType(u.type), e = endOf(u);
      if (q.drop) { var isl = E.islandAt(e[0], e[1]); add(so, "Island Takeover: <b>" + esc(u.label) + "</b> lands a garrison on " + esc(isl ? isl.name : sec(e)) + "."); }
      if (q.deliver && u.stores) add(so, esc(u.label) + " delivers supplies: +" + E.deliverWorth(g, sd, e[0], e[1]) + " supply.");
      if (q.strike) add(so, esc(u.label) + " strikes " + sec([q.strike.x, q.strike.y]) + ".");
      if (q.salvo) add(so, esc(u.label) + " fires a salvo at " + sec([q.salvo.x, q.salvo.y]) + ".");
      if (q.fire) add(so, esc(u.label) + " fires at " + sec([q.fire.x, q.fire.y]) + ".");
    });
    (o.mark || []).forEach(function (id) {
      var t = ((v && v.enemies) || []).filter(function (q) { return q.id === id; })[0], b = t ? null : (g.buildings || []).filter(function (q) { return q.id === id; })[0];
      var at = t && t.x != null ? [t.x, t.y] : b ? [b.x, b.y] : null;
      add("A2", "Target designated: <b>" + esc(t ? t.label : b ? (B[b.kind] ? B[b.kind].name : b.kind) : id) + "</b>" + (at ? " at " + sec(at) : "") + " (strikes, missiles and SEAD on it " + BETTER + ").");
    });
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
  function builtOf(sd, k) { return (st().buildings || []).filter(function (b) { return b.alive && b.side === sd && (!k || b.kind === k); }); }
  function queuedOf(item) { return E.allBuys(O()).filter(function (q) { return q.b.item === item && (O().approve || {})[q.b.id] !== false; }).length; }
  /* Buildings: standing or bought today (Captain Russell, 19 Dec 2026; its own tab since 20 Dec 2026). */
  function queuedBlds() { return E.allBuys(O()).filter(function (x) { return String(x.b.item).indexOf("bld:") === 0 && (O().approve || {})[x.b.id] !== false; }); }
  function bldsCard(sd) {
    var have = builtOf(sd), q = queuedBlds(), h = "";
    if (!have.length && !q.length) return '<p class="note">No buildings yet. Ask for one in Force Development; the A4/A7 approves it.</p>';
    /* a tap on a building explains what it provides in the selection box (Captain Russell, 19 Dec 2026) */
    var tile = function (k, where, state, badge, id) { var d = B[k] || {};
      return ctile({act: "bview", val: k, art: img(itemArt("bld:" + k, sd), "", ""), name: (d.name || k), state: state, badge: badge, on: ui.bview && ui.bview.id === id,
        attrs: ' data-id="' + esc(id) + '" data-where="' + esc(where) + '"', title: (d.name || k) + ", " + where + ": what it provides"}); };
    return h + '<div class="cgrid">' + have.map(function (b) { var w = E.placeName ? E.placeName(st(), b.place) : ""; return tile(b.kind, w, "built", "✓ " + w, b.id); }).join("") +
      q.map(function (x) { var w = x.b.at ? E.placeName(st(), x.b.at) : x.seat; return tile(x.b.item.slice(4), w, "queued", "On list", x.b.id); }).join("") + "</div>";
  }
  /* What a building provides: its own effect, what it unlocks, and where it stands. */
  function unlocksOf(sd, k) {
    var g = st(), out = [];
    E.catalog(g, sd).forEach(function (c) { if (c.needs === k) out.push(c.name); });
    return out;
  }
  function bldDetail(sd, v) {
    var k = v.k, d = B[k] || {}, art = itemArt("bld:" + k, sd), un = unlocksOf(sd, k);
    var h = '<section class="card ucard sel bdet"><div class="uhead">' + (art ? '<span class="uthumb">' + img(art, "", d.name) + "</span>" : "") +
      '<div class="uht"><b>' + esc(d.name || k) + "</b><small>" + esc(v.where || "") + "</small><small>" + (v.queued ? "On a buy list" : "✓ Standing") + "</small></div></div>";
    h += '<p class="bdtx">' + esc(d.text || "") + "</p>";
    if (un.length) h += '<p class="blk2">Unlocks</p><ul class="bprov">' + un.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>";
    return h + '<div class="bdrow"><button type="button" class="lnk" data-act="bview" data-val="' + k + '" data-id="' + esc(v.id) + '">Close</button></div></section>';
  }
  /* The Research tab (Captain Russell, 19 Dec 2026): every upgrade, what state it is in, and who researches it. */
  function resDone(sd) { var up = st().upgrades && st().upgrades[sd]; return up ? Object.keys(up.done || {}).filter(function (k) { return up.done[k]; }).length : 0; }
  function resState(sd, k) {
    var g = st(), up = (g.upgrades && g.upgrades[sd]) || {done: {}};
    if (up.done[k]) return ["done", "✓ Done"];
    if (E.doingOf(up).some(function (q) { return q.k === k; })) return ["doing", "In work"];
    if (E.allBuys(O()).some(function (q) { return q.b.item === "upg:" + k && (O().approve || {})[q.b.id] !== false; })) return ["queued", "On buy list"];
    if (!E.unlocked(g, sd, "upg:" + k)) return ["lockd", "Needs " + (B[UPG[k].needs] || {}).short];
    return ["open", UPG[k].cost + " RP"];
  }
  /* Which of your units an upgrade changes. */
  function upgFits(k, d) {
    if (!d) return false;
    var air = d.kind === "air";
    return k === "sensor" ? d.role === "ISR drone" || d.role === "Early warning" : k === "lraam" ? !!d.aa : k === "pods" ? air && !!d.strike : k === "mags" ? !!d.salvos
      : k === "boom" ? !!d.refuel : k === "lift" ? !!d.carry : k === "farp" ? air : k === "erint" ? !!d.sam : false;
  }
  function resCard(sd) {
    var seats = [];
    Object.keys(UPG).forEach(function (k) { if (seats.indexOf(UPG[k].seat) < 0) seats.push(UPG[k].seat); });
    /* your own directorate first */
    seats.sort(function (a, b) { return (canBuyItem("upg:" + upgOf(b)) ? 1 : 0) - (canBuyItem("upg:" + upgOf(a)) ? 1 : 0); });
    var rleft = E.researchOf(st(), sd) - E.validate(st(), sd, O()).research;
    var cats = seats.map(function (seat) { var ks = Object.keys(UPG).filter(function (k) { return UPG[k].seat === seat; }), mineS = canBuyItem("upg:" + ks[0]);
      return {k: seat, name: (seat === "A4/A7" ? "A4/A7" : seat) + (mineS ? " (yours)" : ""), n: ks.filter(function (k) { return resState(sd, k)[0] === "done"; }).length + "/" + ks.length,
        ready: mineS ? ks.filter(function (k) { return resState(sd, k)[0] === "open" && UPG[k].cost <= rleft; }).length : 0}; });
    if (!ui.ccat.research) ui.ccat.research = (cats.filter(function (c) { return c.name.indexOf("(yours)") > 0; })[0] || cats[0]).k;
    var h = catBar("research", cats, LEG.rp + LEG.lock + LEG.list + LEG.have), cur = ui.ccat.research;
    return h + '<div class="cgrid">' + Object.keys(UPG).filter(function (k) { return UPG[k].seat === cur; }).map(function (k) {
      var s2 = resState(sd, k), st2 = s2[0] === "open" ? (UPG[k].cost > rleft ? "poor" : "open") : s2[0];
      return {state: st2, html: ctile({act: "rview", val: k, art: img(itemArt("upg:" + k, sd), "", ""), name: UPG[k].name, cost: UPG[k].cost, res: true, state: st2,
        badge: s2[0] === "done" ? "✓ Done" : s2[0] === "doing" ? "In work" : s2[0] === "queued" ? "On list" : "", on: ui.rview === k, title: UPG[k].name + ": " + UPG[k].text + (s2[0] === "lockd" ? " (" + s2[1] + ")" : "")})};
    }).sort(byState).map(function (q) { return q.html; }).join("") + "</div>";
  }
  function upgOf(seat) { return Object.keys(UPG).filter(function (k) { return UPG[k].seat === seat; })[0]; }
  function resDetail(sd, k, ao) {
    var u = UPG[k], s2 = resState(sd, k), art = itemArt("upg:" + k, sd), g = st();
    var fits = [], seen = {}, h;
    g.units.forEach(function (x) { if (x.alive && x.side === sd && upgFits(k, U[x.type]) && !seen[x.type]) { seen[x.type] = 1; fits.push(U[x.type].short); } });
    if (ao) h = '<div class="tdacts">';
    else h = '<section class="card ucard sel bdet"><div class="uhead">' + (art ? '<span class="uthumb">' + img(art, "", u.name) + "</span>" : "") +
      '<div class="uht"><b>' + esc(u.name) + "</b><small>" + u.cost + " research point" + (u.cost > 1 ? "s" : "") + " · " + esc(SEAT_NAME[u.seat] || u.seat) + "</small><small>" + esc(s2[1]) + "</small></div></div>";
    if (!ao) h += '<p class="bdtx">' + esc(u.text) + "</p>";
    if (u.needs && !ao) h += '<p class="bdtx"><small>Needs a ' + esc(B[u.needs].name) + ".</small></p>";
    if (fits.length && !ao) h += '<p class="blk2">Your units it changes</p><ul class="bprov">' + fits.map(function (n) { return "<li>" + esc(n) + "</li>"; }).join("") + "</ul>";
    var buy = s2[0] === "open" && canBuyItem("upg:" + k);
    return h + '<div class="bdrow">' + (buy ? '<button type="button" class="btn sm go" data-act="resbuy" data-val="' + k + '"' + (locked() ? " disabled" : "") + ">Research it (add to today's list)</button>" : "") +
      (ao ? "</div></div>" : '<button type="button" class="lnk" data-act="rview" data-val="' + k + '">Close</button></div></section>');
  }
  /* Everything changing a unit today (Captain Russell, 19 Dec 2026: research and bonuses explained on the unit card). */
  /* the side's perk on the units it changes, with its own picture (Captain Russell, 24 Dec 2026: the satellite shows
     Second look, so the staff knows why it takes two photos) */
  function perkOn(u, d, pk) {
    return pk === "isr" ? d.kind === "space" : pk === "air" ? d.kind === "air" && d.aa && !d.wingman && !u.ace : pk === "defend" ? d.kind === "air" && d.aa && !d.wingman && !!u.parked :
      pk === "seize" ? u.type === "garrison" : pk === "strike" ? !!(d.strike || d.missile || d.salvos) : false;
  }
  function bonusBox(bon) {
    return bon.length ? '<div class="ubon"><p class="uordh">Bonuses today</p>' + bon.map(function (q) { return '<p class="ub' + (q[3] ? " pk" : "") + '">' + (q[3] ? img(q[3], "", "") + "<span>" : "") + '<i class="ubk">' + esc(q[0]) + "</i><b>" + esc(q[1]) + "</b> " + esc(q[2]) + (q[3] ? "</span>" : "") + "</p>"; }).join("") + "</div>" : "";
  }
  function unitBonuses(u, sd) {
    var g = st(), d = U[u.type], out = [], fo = E.focusOf(meNow()), pk = E.perkInfo(E.perkOf(g, sd));
    if (pk && perkOn(u, d, pk.k)) out.push(["Perk", pk.name, pk.fx + ".", E.perkArt(pk.k, sd)]);
    Object.keys(UPG).forEach(function (k) { if (E.has(g, sd, k) && upgFits(k, d)) out.push(["Research", UPG[k].name, UPG[k].text]); });
    if (d.sam && sd === "china") { var hb = E.baseAt(g, u.x, u.y); if (hb && hb.side === "china") out.push(["Side bonus", "Integrated air defense", "A SAM on a Chinese base reaches 1 cell farther."]); }
    if (fo && ((fo.k === "burn" && d.kind === "air") || (fo.k === "isr" && d.see))) out.push(["Main effort", fo.name, fo.text]);
    if (linkOf(u)) out.push(["Datalink", linkOf(u).label, "lets it shoot " + E.LINK_REACH + " cell farther at any aircraft the sensor sees."]);
    var le = {radars: d.kind === "air", jink: d.kind === "air", tactics: d.kind === "air", rails: !!d.aa && !!d.mag, turn: d.kind === "air", route: !!d.carry, ground: u.type === "garrison", patrol: d.kind === "air" && d.seat === "A2", bda: !!(d.strike || d.salvos || d.missile), road: !!d.eng, fuel: !!d.reach};
    Object.keys(E.dpNow(g, sd).got || {}).forEach(function (k) { if (le[k]) { var l = E.advOf(k); out.push(["Advantage", l.name, l.fx + "."]); } });
    if (d.kind === "air" && u.parked) {
      var pl = E.fieldAt(g, sd, u.x, u.y);
      ["shelters", "maint", "fuelfarm"].forEach(function (k) { if (pl && B[k] && E.hasB(g, sd, k, pl)) out.push(["Building", B[k].name, B[k].text]); });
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
      esc((kind === "unit" ? "Unit" : kind === "upg" ? "Research" : kind === "bld" ? "Building" : "One-time item") + ", " + (SEAT_NAME[c.seat] || c.seat).split(" /")[0] + " area") + "</small></div></div>");
    var tx = kind === "bld" ? B[k].text : kind === "upg" ? UPG[k].text : kind === "item" ? E.ITEMS[k].text : U[k] ? U[k].role + "." : "";
    if (!ao) h += '<p class="bdtx">' + esc(tx) + "</p>";
    /* the tech tree (16 Dec 2026): a locked item names the building it needs, and offers it */
    if (c.locked) {
      var nk = c.needs, nItem = "bld:" + nk, nOwn = canBuyAny(), nQueued = E.allBuys(O()).some(function (x) { return x.b.item === nItem; });
      if (!ao) h += '<p class="needs">' + LOCK_SVG + "<span>Needs a <b>" + esc(B[nk].name) + "</b>" + (B[nk].needs ? " (which needs a " + esc(B[B[nk].needs].name) + ")" : "") + "." + (nQueued ? " One is on the buy list." : "") + "</span></p>";
      if (kind === "unit" && !ao) h += stats(U[k]);
      var nrow = nOwn ? '<button type="button" class="btn sm go" data-act="bpick" data-val="' + nItem + '">Show the ' + esc(B[nk].name) + "</button>"
        : askable() && !nQueued && !(cfg.requests ? cfg.requests() || [] : []).some(function (r) { return r.item === nItem; }) ? '<button type="button" class="btn sm go" data-act="askneed" data-val="' + nk + '"' + (locked() ? " disabled" : "") + ">Request a " + esc(B[nk].name) + "</button>" : "";
      return h + '<div class="bdrow">' + nrow + CLOSE + "</div>" + END;
    }
    if (kind === "unit" && !ao) h += stats(U[k]);
    if (kind === "unit") places = E.arrivalsFor(g, sd, k).map(function (q) { return {place: q, name: g.bases[q].name}; });
    /* never a second building where one already stands, is on a buy list or has been requested (Captain Russell, 19 Dec 2026) */
    var reqs = cfg.requests ? cfg.requests() || [] : [];
    if (kind === "bld") places = E.placesFor(g, sd, k).filter(function (q) { return !builtOf(sd, k).some(function (b) { return b.place === q.place; }) &&
      !E.allBuys(O()).some(function (x) { return x.b.item === p.item && x.b.at === q.place; }) && !reqs.some(function (r) { return r.item === p.item && r.at === q.place; }); });
    var have = kind === "bld" ? builtOf(sd, k) : [];
    if (kind === "bld" && c.ask && (have.length || queuedOf(p.item) || reqs.some(function (r) { return r.item === p.item; }))) {
      h += '<p class="bhave">✓ ' + (have.length ? "Already built at " + esc(have.map(function (b) { return E.placeName(g, b.place); }).join(", ")) + "." : "Already on the buy list or requested.") + " No need to request another.</p>";
      return h + '<div class="bdrow">' + CLOSE + "</div>" + END;
    }
    if (kind === "bld" && have.length) h += '<p class="bhave">✓ Already built at ' + esc(have.map(function (b) { return E.placeName(g, b.place); }).join(", ")) + ".</p>";
    var row = "";
    if (places.length) { if (!places.some(function (q) { return q.place === p.at; })) p.at = places[0].place;
      row += '<select data-act="bat" aria-label="Where">' + places.map(function (q) { return '<option value="' + q.place + '"' + (p.at === q.place ? " selected" : "") + ">" + esc(q.name) + "</option>"; }).join("") + "</select>"; }
    else if (kind === "bld") row += '<small class="warn">No place for it' + (B[k].where === "island" && !E.placesFor(g, sd, k).length ? " yet: hold an island first." : ": every place already has one or has one on the buy list.") + "</small>";
    if (p.item === "item:surge") {
      var air = g.units.filter(function (u) { return u.alive && u.side === sd && U[u.type].kind === "air" && u.rest !== g.turn; });
      if (!air.some(function (u) { return u.id === p.unit; })) p.unit = air.length ? air[0].id : "";
      row += '<select data-act="bunit" aria-label="Which aircraft">' + air.map(function (u) { return '<option value="' + u.id + '"' + (p.unit === u.id ? " selected" : "") + ">" + esc(u.label) + "</option>"; }).join("") + "</select>";
    }
    /* already on today's list, with nowhere left to put another: its state tag says so, so no warning and no dead button */
    if (kind === "bld" && !c.ask && !places.length && queuedOf(p.item)) return h + '<div class="bdrow">' + CLOSE + "</div>" + END;
    var ready = !locked() && (kind !== "bld" || places.length);
    row += '<button type="button" class="btn sm go" data-act="' + (c.ask ? "askbuy" : "addbuy") + '"' + (ready ? "" : " disabled") + ">" + (c.ask ? "Request it from the A4/A7" : "Add to the buy list") + "</button>";
    return h + '<div class="bdrow">' + row + CLOSE + "</div>" + END;
  }
  function buyEntry() {
    var p = ui.buy || {}, kind = (p.item || "").split(":")[0], b = {id: newId(), item: p.item};
    if (kind === "unit" || kind === "bld") b.at = p.at;
    if (p.item === "item:surge") b.unit = p.unit;
    return b;
  }
  /* Units: every unit as a small chip by seat; a chip with orders shows them in its tooltip and a tick. */
  /* Units and buildings sit in one strip under the map, like Your day 1 forces in Mission analysis (Captain Russell,
     23 Dec 2026: the space the one-row header freed). Narrow windows have no room under the map and keep the two tabs.
     Its height never changes: the tiles get narrower as a side grows, and past that the strip scrolls sideways. */
  var stripMq = window.matchMedia && window.matchMedia("(min-width:1000px)");
  if (stripMq && stripMq.addEventListener) stripMq.addEventListener("change", function () { if (stripEl && st()) redraw(); });
  function stripOn() { return !!(stripEl && merged() && stripMq && stripMq.matches); }
  /* a unit loaded on an airlifter, or flying home for repair, has nothing left to do, so it reads as done with a check
     (Captain Russell, 24 Dec 2026) */
  function nothingToDo(u) { return !!u.aboard || !!u.work || E.damaged(u); }
  /* why a unit can't act today whatever its seat does: the satellite in an outage, an aircraft that can't take off
     (Captain Russell, 24 Dec 2026) */
  function blockedWhy(u) {
    var d = U[u.type], g = st();
    if (d.kind === "space") return E.satTurn(g, u.side) || E.satTaken(g, u.side) ? "" : "no photo today, satellite outage";
    if (d.kind !== "air" || !u.parked || nothingToDo(u) || E.moveAllowance(g, u, O() || {}) > 0) return "";
    return E.closedToAir(g, u.x, u.y) ? "grounded by the storm today" : "can't take off, the runway is cratered";
  }
  /* does this unit have its orders for the day (the satellite acts through its photo aims) */
  function ordered(u) {
    var o = O() || {}, k = U[u.type].kind;
    if (nothingToDo(u)) return true;
    if (k === "space") return !!E.satUsed(st(), u.side) || (E.satAims(o).length > 0 && E.satAims(o).length >= E.satLeft(st(), u.side));
    return Object.keys((o.units || {})[u.id] || {}).length > 0;
  }
  function seatUnits(sd, id) { return st().units.filter(function (u) { return u.alive && u.side === sd && (U[u.type].seat === id || (id === "DIRMOBFOR" && u.type === "garrison")); }); }
  function drawStrip(sd) {
    if (!stripEl) return;
    stripEl.hidden = !(sd && stripOn()); if (stripEl.hidden) { stripEl.innerHTML = ""; return; }
    /* what a unit waits on, as its card on Actions says it: a SAM posture, an airlifter's cargo, a satellite photo */
    var AI = {}; if (O()) actionItems(sd).forEach(function (q) { AI[q.k] = q; });
    var waits = function (u) {
      var d = U[u.type], k = d.kind, g = st(), a = k === "space" ? AI.sat : null, b;
      if (locked()) return "";
      if (a) return a.urgent ? "waits on its task" : "";
      if (d.sam && u.type !== "decoy" && !u.aboard && !E.postureLocked(g, u)) return "lock in its posture";
      if (d.carry && E.cargoEmpty(g, u) && (b = E.baseAt(g, u.x, u.y)) && b.side === u.side && canLoad(u) && !((O().units || {})[u.id] || {}).to) return "lock in its cargo";
      if (d.eng && !u.aboard && !u.work && !((O().units || {})[u.id] || {}).to && !((O().units || {})[u.id] || {}).fix && (b = E.baseAt(g, u.x, u.y)) && b.runway === "cratered" && !E.fixWhy(g, u.side, u, O())) return "can repair " + b.name;
      return ""; };
    /* a screen with no units of its own (the JFACC) shows them all at full strength */
    var tab = ui.fstab === "blds" ? "blds" : "units", nU = 0, open = 0;
    var n = 0, cols = stripEl.querySelector(".fscols"), at = cols && cols.dataset.tab === tab ? cols.scrollLeft : 0, some = myUnits().length > 0;
    var group = function (name, yours, tiles) { n += tiles.length; return '<div class="fsg' + (yours ? " yours" : "") + '"><p class="fsh">' + esc(name) + '</p><div class="fsr">' + tiles.join("") + "</div></div>"; };
    var tile = function (cls, attrs, title, art, mark, name) { return '<button type="button" class="fst' + cls + '"' + attrs + ' title="' + esc(title) + '"><span class="fsp">' + art + mark + "</span><b>" + esc(name) + "</b></button>"; };
    var h = E.SEATS.map(function (s) {
      var us = seatUnits(sd, s.id); if (!us.length) return "";
      return group(s.name.split(" /")[0], us.some(function (u) { return ctl(u) === "mine"; }), us.map(function (u) {
        var my = ctl(u) === "mine", wt = my ? waits(u) : "", no = my && !wt ? blockedWhy(u) : "", has = my && !wt && !no && ordered(u), art = unitArt(U[u.type].kind === "decoy" ? u.looks : u.type, sd);
        nU++; if (wt) open++;
        return tile((ui.sel === u.id || (ui.group || []).indexOf(u.id) >= 0 ? " on" : "") + (wt ? " urgent" : "") + (no ? " denied" : "") + (my || !some ? "" : " other"), ' data-sel="' + u.id + '"', u.label + (u.x != null ? ", " + sec([u.x, u.y]) : "") + (my ? wt ? ": " + wt : no ? ": " + no : u.aboard ? ": aboard " + ((unit(u.aboard) || {}).label || "an airlifter") : u.work ? u.work.fix ? ": repairing the base" : ": building an Outpost" : E.damaged(u) ? ": heading home for repair" : has ? ": orders set" : waitsLift(u) ? ": waiting for airlift" : ": no orders yet" : ""),
          art ? img(art, "", "") : '<span class="noart">' + icon(u.type, sd) + "</span>", my ? '<i class="fsm' + (has ? " ok" : no ? " no" : "") + '" aria-hidden="true">' + (has ? "✓" : "") + "</i>" : "", u.label);
      }));
    }).join("");
    var blds = builtOf(sd).map(function (b) { return {k: b.kind, id: b.id, where: E.placeName ? E.placeName(st(), b.place) : ""}; }).concat(queuedBlds().map(function (x) {
      return {k: x.b.item.slice(4), id: x.b.id, where: x.b.at ? E.placeName(st(), x.b.at) : x.seat, q: true}; }));
    if (tab === "blds") {
      n = 0; var places = [];
      blds.forEach(function (b) { if (places.indexOf(b.where) < 0) places.push(b.where); });
      h = places.map(function (w) { return group(w, true, blds.filter(function (b) { return b.where === w; }).map(bTile)); }).join("") || '<p class="fsnone">No buildings yet</p>';
    }
    function bTile(b) {
      var name = (B[b.k] || {}).name || b.k;
      return tile(" fbld" + (b.q ? " queued" : "") + (ui.bview && ui.bview.id === b.id ? " on" : ""), ' data-act="bview" data-val="' + esc(b.k) + '" data-id="' + esc(b.id) + '" data-where="' + esc(b.where) + '"',
        name + ", " + b.where + (b.q ? ": on today's list" : ""), img(itemArt("bld:" + b.k, sd), "", ""), "", name);
    }
    var tb = function (k, name, c, dot) { return '<button type="button" role="tab" data-fstab="' + k + '" aria-selected="' + (tab === k) + '"' + (dot ? ' title="' + esc(dot) + '"' : "") + ">" + name + "<b>" + c + "</b>" + (dot ? '<i class="fsdot" aria-hidden="true"></i>' : "") + "</button>"; };
    stripEl.innerHTML = '<div class="fstabs" role="tablist" aria-label="Under the map">' + tb("units", "Units", nU, tab === "blds" && open ? "Units waiting on you: " + open : "") + tb("blds", "Buildings", blds.length) + "</div>" +
      '<div class="fscols ' + tab + '" data-tab="' + tab + '" style="--n:' + Math.max(1, n) + ";--g:" + (h.split('class="fsg').length - 1) + '">' + h + "</div>";
    cols = stripEl.querySelector(".fscols"); cols.scrollLeft = at;
    cols.classList.toggle("fsmore", cols.scrollWidth > cols.clientWidth + 2);
  }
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
        if (o.strike) bits.push("strike " + sec([o.strike.x, o.strike.y])); if (o.salvo) bits.push("salvo " + sec([o.salvo.x, o.salvo.y]));
        if (o.drop) bits.push("garrison"); if (o.ace) bits.push("ACE strip"); if (o.op) bits.push("starts an Outpost"); if (o.fix) bits.push("repairs the base"); if (o.fire) bits.push("DF-26 " + sec([o.fire.x, o.fire.y])); if (d.kind === "decoy") bits.push("looks like " + U[u.looks].short); if (d.sam && u.type !== "decoy") bits.push(E.SAM_MODES[E.samMode({mode: o.mode || u.mode})].name);
        var has = ordered(u), c2 = ctl(u), art = unitArt(d.kind === "decoy" ? u.looks : u.type, sd);
        var badge = c2 === "mine" ? (has ? '<i class="cts">✓ Orders</i>' : '<i class="cts q">No orders</i>') : "";
        return '<button type="button" class="ct unit' + (ui.sel === u.id ? " on" : "") + (c2 === "other" ? " other" : "") + '" data-sel="' + u.id + '" title="' + esc(u.label + (u.x != null ? ", " + sec([u.x, u.y]) : "") + (bits.length ? ": " + bits.join(", ") : "")) + '">' +
          '<span class="ctp">' + (art ? img(art, "", "") : '<span class="noart">' + icon(u.type, sd) + "</span>") + badge + '</span><span class="ctn"><span class="uic ' + sd + '">' + icon(u.type, sd) + "</span>" + esc(u.label) + "</span></button>";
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
        : /^(drop|ace|op|fix):/.test(x.key) ? mine(unit(x.key.split(":")[1])) : /^sat:/.test(x.key) ? canTeam("sat") : false;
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
      ["drop", "ace", "op", "fix"].forEach(function (k) { if (c[k] && ap[E.spendKey(k, id)] === false) { delete c[k]; ch = true; } }); if (ch) changedUnit(id); });
    if (canTeam("sat") && !E.satUsed(st(), cfg.side())) E.satAims(o).forEach(function (q) { if (ap[q.key] === false) { o[q.f] = null; changedTeam(q.f); } });
  }
  function redraw() { prevKey = ""; hideTip(); autoOk(); dropDenied(); satFire(); drawMap(); drawPanel(); if (tt && tt.open) ttDraw(); if (cfg.after) cfg.after(); }

  /* Map pins (Captain Russell, 19 Dec 2026): anyone on the staff drops a pin in their seat color (Drop pin, the P
     key, or Alt + click), every screen on the side shows it at once, and it fades after a few seconds. Drawing only. */
  var pinMode = false, pinBtn = null;
  function pinCell(x, y) { return els.map.querySelector('.cell[data-x="' + x + '"][data-y="' + y + '"]'); }
  function setPinMode(on) { pinMode = !!on; els.map.classList.toggle("pinning", pinMode); if (pinBtn) { pinBtn.setAttribute("aria-pressed", String(pinMode)); pinBtn.classList.toggle("on", pinMode); } }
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
      pinBtn.title = "Drop a pin your staff sees (P, or Alt + click a cell)"; pinBtn.innerHTML = "&#128205; Drop pin";
      pinBtn.addEventListener("click", function () { setPinMode(!pinMode); });
      if (getComputedStyle(mc).position === "static") mc.style.position = "relative";
      mc.appendChild(pinBtn); }
  }
  els.map.addEventListener("click", function (e) {
    /* a base's tag is only a label: a click on its cell opens the base card (Captain Russell, 21 Dec 2026) */
    var c = e.target.closest(".cell");
    /* a click on the map off every cell deselects (Captain Russell, 21 Dec 2026) */
    if (!c) { if (!ui.pick && somethingPicked()) { closePicker(); only(""); redraw(); } return; }
    if (cfg.pin && (pinMode || e.altKey)) { e.preventDefault(); return dropPin(+c.dataset.x, +c.dataset.y); }
    if (e.shiftKey && !ui.pick && cfg.side() && O() && !locked() && toggleGroup(unitsAt(+c.dataset.x, +c.dataset.y).map(function (u) { return u.id; }))) return;
    onCell(+c.dataset.x, +c.dataset.y, [e.clientX, e.clientY], lastTouch || e.detail === 0); });
  els.map.addEventListener("contextmenu", function (e) {
    var c = e.target.closest(".cell"); if (!c) return;
    e.preventDefault(); lastTouch = false; closePicker();
    var pk = ui.pick || rePick();
    if (pk && cfg.side()) { ui.pick = pk; hideTip(); return onCell(+c.dataset.x, +c.dataset.y, null, true); }
    if (locked()) return;
    command(+c.dataset.x, +c.dataset.y, e.shiftKey);
  });
  els.map.addEventListener("pointerdown", function (e) { lastTouch = e.pointerType === "touch" || e.pointerType === "pen"; });
  /* While the A2/A6 aims the satellite, the 7 (or 19) cells it would photograph follow the pointer
     (Captain Russell, 13 Dec 2026). */
  var prevKey = "";
  function pickBox(x, y) {
    var sd = cfg.side(); if (!sd) return null;
    if (ui.pick === "sat") return E.satBox(st(), sd, [x, y]);
    return null;
  }
  function satPreview(c) {
    var box = c ? pickBox(+c.dataset.x, +c.dataset.y) : null, k = box ? ui.pick + box.join() : "";
    if (k === prevKey) return; prevKey = k;
    var g = els.map.querySelector(".ov .satp"); if (g) g.innerHTML = box ? satSvg(box) : "";
  }
  els.map.addEventListener("mousemove", function (e) { if (lastTouch) return; var c = e.target.closest(".cell"); satPreview(c); showTip(c, e); rangeAim(c, e.shiftKey); hoverRead(c); });
  els.map.addEventListener("mouseleave", function () { satPreview(null); hideTip(); rangeAim(null); });
  function onClick(e) {
    var tm = e.target.closest && e.target.closest("abbr.term");
    if (tm && root.SFGuide) { var sd0 = cfg.side(); root.SFGuide.open(cfg.guideSeats ? cfg.guideSeats() : [], sd0 || "usa"); return; }
    var t = e.target.closest("[data-act],[data-sel]"); if (!t || t.tagName === "SELECT" || t.type === "checkbox" || t.disabled) return;
    if (t.dataset.sel && e.shiftKey && O() && !locked() && toggleGroup([t.dataset.sel])) return;
    if (t.dataset.sel && ui.sel === t.dataset.sel && t.classList.contains("fst")) { only(""); return redraw(); }
    if (t.dataset.sel) { if (unitAction(t.dataset.sel)) return selectUnit(t.dataset.sel); only("unit"); ui.sel = t.dataset.sel; ui.pick = null; ui.ground = null; return redraw(); }
    var act = t.dataset.act, val = t.dataset.val, u = ui.sel ? unit(ui.sel) : null;
    if (act === "gall") return setGroup(groupMates(u).map(function (q) { return q.id; }));
    if (act === "gdrop") return void toggleGroup([val]);
    if (act === "ghold" && ui.group) { groupUnits().forEach(function (q) { var o = ord(q.id); delete o.to; fitOrders(q, o); changedUnit(q.id); }); return redraw(); }
    if (act === "baseclose") { only(""); ui.pick = null; return redraw(); }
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
      if (!canTeam("mainEffort") || O().meLock) return drawPanel();
      O().mainEffort = val || null; changedTeam("mainEffort"); return redraw();
    }
    if (act === "fdopen") { ttToggle(!(tt.open && ttDock())); return; }
    if (act === "inject") { var iw = ui.inj === val; ui.pick = null; only("inj"); ui.inj = iw ? null : val; return redraw(); }
    if (act === "trait") { var tw = ui.trait === val; only("trait"); ui.trait = tw ? null : val; return drawPanel(); }
    if (act === "apick") { var was = ui.act === val; only("act"); ui.act = was ? null : val; return redraw(); }
    if (act === "bpick") { var bw = ui.buy && ui.buy.item === val; only("buy"); ui.buy = {item: bw ? "" : val, at: "", unit: ""}; ui.ctab = "build"; return drawPanel(); }
    if (act === "drop" && u && mine(u) && !locked()) { if (okOf(E.spendKey("drop", u.id)) != null) return redraw(); var od = ord(u.id); if (od.drop) delete od.drop; else od.drop = true; changedUnit(u.id); return redraw(); }
    if (act === "op" && u && mine(u) && !locked()) { if (okOf(E.spendKey("op", u.id)) != null) return redraw(); var oe = ord(u.id); if (oe.op) delete oe.op; else { oe.op = true; delete oe.to; } changedUnit(u.id); return redraw(); }
    if (act === "fix" && u && mine(u) && !locked()) { if (okOf(E.spendKey("fix", u.id)) != null) return redraw(); var of2 = ord(u.id); if (of2.fix) delete of2.fix; else { of2.fix = true; delete of2.to; delete of2.op; } changedUnit(u.id); return redraw(); }
    if (act === "ace" && u && mine(u) && !locked()) { if (okOf(E.spendKey("ace", u.id)) != null) return redraw(); var oa = ord(u.id); if (oa.ace) delete oa.ace; else { oa.ace = true; delete oa.to; } changedUnit(u.id); return redraw(); }
    if (act === "modelock" && u && mine(u) && !locked() && !E.postureLocked(st(), u)) { var om = ord(u.id); om.mode = om.mode || E.samMode(u); om.modeLock = true; changedUnit(u.id); return redraw(); }
    if (act === "lift" && u && mine(u) && !locked()) { var ol = ord(u.id); if (ol.lift === val) delete ol.lift; else { ol.lift = val; delete ol.drop; } changedUnit(u.id); return redraw(); }
    if (act === "load" && u && mine(u) && !locked() && E.cargoEmpty(st(), u)) {
      /* garrisons toggle up to the airlifter's slots; a SAM fills it alone */
      var oc = ord(u.id), lq = unit(val), cur = [].concat(oc.load || []).filter(function (id) { var q = unit(id); return q && q.type === "garrison"; });
      if (val === "supply") { if ([].concat(oc.load || [])[0] === "supply") delete oc.load; else oc.load = ["supply"]; changedUnit(u.id); return redraw(); }
      if (!lq) return;
      if (lq.type !== "garrison") { if ([].concat(oc.load || []).indexOf(val) >= 0) delete oc.load; else oc.load = [val]; }
      else { var at = cur.indexOf(val); if (at >= 0) cur.splice(at, 1); else { cur.push(val); while (cur.length > E.cargoCap(st(), u)) cur.shift(); } if (cur.length) oc.load = cur; else delete oc.load; }
      changedUnit(u.id); return redraw(); }
    if (act === "loadlock" && u && mine(u) && !locked() && E.cargoEmpty(st(), u) && ord(u.id).load) { var ok2 = ord(u.id); ok2.loadLock = true; changedUnit(u.id); return redraw(); }
    if (act === "deliver" && u && mine(u) && u.stores && !locked()) { var ods = ord(u.id), eds = endOf(u); if (ods.deliver) delete ods.deliver; else if (E.deliverWorth(st(), u.side, eds[0], eds[1])) ods.deliver = true; changedUnit(u.id); return redraw(); }
    if (act === "tank" && u && mine(u) && !locked() && U[u.type].refuel) { var ot = ord(u.id), tl = (ot.tank || []).slice(), ti = tl.indexOf(val);
      if (ti >= 0) tl.splice(ti, 1); else if (tl.length < E.tankCap(st(), u.side, u) && !plannedTanker(val)) tl.push(val);
      if (tl.length) ot.tank = tl; else delete ot.tank; changedUnit(u.id); longMoves(u); return redraw(); }
    if (act === "reload" && canTeam("reload") && val) { var rsd = cfg.side(), rl = (O().reload || []).slice(), ri = rl.indexOf(val); if (ri >= 0) rl.splice(ri, 1); else if (rl.length < E.reloadsFor(st(), rsd) && !E.reloadWhy(st(), rsd, unit(val))) rl.push(val); O().reload = rl; changedTeam("reload"); return redraw(); }
    if (act === "linkpick" && canTeam("link")) { var lk0 = lkPick(), lf = t.dataset.k; lk0[lf] = lk0[lf] === val ? null : val; ui.lk = lk0; O().link = lk0.s && lk0.f ? {s: lk0.s, f: lk0.f} : null; changedTeam("link"); return redraw(); }
    if (act === "dp" && canTeam("dp")) { var dk = t.dataset.k, di = t.dataset.val || null, dc = O().dp, dw = E.dpNow(st(), cfg.side()).now, same = function (x) { return !!x && x.k === dk && (x.id || null) === di; }; O().dp = same(dc) || same(dw) ? null : {k: dk, id: di}; changedTeam("dp"); return redraw(); }
    if (act === "dpsw") { if (O().dp && canTeam("dp")) { O().dp = null; ui.dpsw = false; changedTeam("dp"); } else ui.dpsw = !ui.dpsw; return redraw(); }
    if (act === "adv" && canTeam("adv")) { ui.advv = ui.advv === val ? null : val; return redraw(); }
    if (act === "advlock" && canTeam("adv") && ui.advv && E.dpNow(st(), cfg.side()).wait.length) { O().adv = [ui.advv]; ui.advv = null; changedTeam("adv"); O().adv = []; return redraw(); }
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
    if (act === "dlook" && mine(u) && U[u.type].kind === "decoy") { if (val === u.looks) delete ord(u.id).looks; else ord(u.id).looks = val; changedUnit(u.id); return redraw(); }
    if (act === "aimat" && mine(u)) { var oq = ord(u.id), kq = oq.strike ? "strike" : oq.salvo ? "salvo" : "fire"; if (oq[kq]) { oq[kq].target = val; changedUnit(u.id); } return redraw(); }
    if (act === "pick-strike" || act === "pick-salvo" || act === "pick-fire") { if (mine(u)) ui.pick = ui.pick === act.slice(5) ? null : act.slice(5); return redraw(); }
    if (act === "mark" && canTeam("mark") && val) { var mm = marks().slice(), mi = mm.indexOf(val);
      if (mi >= 0) mm.splice(mi, 1); else if (mm.length < (E.marksFor(st(), cfg.side())) && markOk(val)) mm.push(val); else return redraw();
      O().mark = mm; changedTeam("mark"); return redraw(); }
    if (act === "addbuy" && ui.buy && canBuyItem(ui.buy.item)) { if (ui.buy.item.indexOf("upg:") === 0 && E.allBuys(O()).some(function (q) { return q.b.item === ui.buy.item; })) return redraw(); var bf = myBuyField(ui.buy.item); O()[bf] = (O()[bf] || []).concat([buyEntry()]); ui.buy = {item: "", at: "", unit: ""}; changedTeam(bf); return redraw(); }
    if (act === "unbuy" && (O().approve || {})[t.dataset.id]) return redraw();   /* approved: locked in */
    if (act === "unbuy") { var uq = E.allBuys(O()).filter(function (q) { return q.b.id === t.dataset.id; })[0];
      if (uq && canTeam(uq.f)) { O()[uq.f] = O()[uq.f].filter(function (b) { return b.id !== t.dataset.id; }); changedTeam(uq.f); } return redraw(); }
    /* Approve / Deny is a choice first, then Confirm: approved is locked in, denied is removed (Captain Russell, 14 Dec 2026) */
    if (act === "okpick" && canTeam("approve") && !locked()) { var pp = ui.okPend = ui.okPend || {}, k0 = t.dataset.id, x0 = E.spendsOf(st(), cfg.side(), O()).filter(function (x) { return x.key === k0; })[0]; if (!x0 || !decides(x0.by) || (O().approve || {})[k0] != null) return redraw(); if (t.dataset.v === "ok" && pp[k0] !== "ok" && E.approveBlock(st(), cfg.side(), O(), x0, pendCost(st(), cfg.side(), O(), k0))) return redraw(); pp[k0] = pp[k0] === t.dataset.v ? undefined : t.dataset.v; if (!pp[k0]) delete pp[k0]; return redraw(); }
    if (act === "okconfirm" && canTeam("approve") && !locked()) { var ap = O().approve = O().approve || {}, pq = ui.okPend || {}, n0 = 0;
      E.spendsOf(st(), cfg.side(), O()).forEach(function (x) { if (ap[x.key] != null || !pq[x.key] || !decides(x.by)) return; if (pq[x.key] === "ok" && E.approveBlock(st(), cfg.side(), O(), x)) return; ap[x.key] = pq[x.key] === "ok"; n0++; });
      ui.okPend = {}; if (n0) { changedTeam("approve"); dropDenied(); } return redraw(); }
    if (act === "bview") { var same = ui.bview && ui.bview.id === t.dataset.id; only("bview"); ui.bview = same ? null : {k: val, id: t.dataset.id, where: t.dataset.where, queued: t.classList.contains("queued")}; return drawPanel(); }
    if (act === "resbuy" && canBuyItem("upg:" + val) && resState(cfg.side(), val)[0] === "open") { var rf = myBuyField("upg:" + val); O()[rf] = (O()[rf] || []).concat([{id: newId(), item: "upg:" + val}]); changedTeam(rf); return redraw(); }
    if (act === "ccat") { ui.ccat[t.dataset.tab] = val; if (t.dataset.tab === "build") ui.buy = {item: "", at: "", unit: ""}; return drawPanel(); }
    if (act === "rview") { var sr = ui.rview === val; only("rview"); ui.rview = sr ? null : val; return drawPanel(); }
    if (act === "askneed" && cfg.request) { if (builtOf(cfg.side(), val).length || (cfg.requests() || []).some(function (r) { return r.item === "bld:" + val; })) return redraw(); var mb = Object.keys(st().bases).filter(function (q) { return st().bases[q].side === cfg.side() && st().bases[q].kind === "main"; })[0]; cfg.request({id: newId(), item: "bld:" + val, at: mb}); ui.buy = {item: "", at: "", unit: ""}; return redraw(); }
    if (act === "askbuy" && cfg.request) { cfg.request(buyEntry()); ui.buy = {item: "", at: "", unit: ""}; return redraw(); }
    if ((act === "reqbuy" || act === "reqdrop") && cfg.requestDone) {
      var q = (cfg.requests() || []).filter(function (r) { return r.id === t.dataset.id; })[0];
      if (!q || !canBuyItem(q.item)) return;
      if (act === "reqbuy" && q.item.indexOf("upg:") === 0 && E.allBuys(O()).some(function (x) { return x.b.item === q.item; })) { cfg.requestDone(t.dataset.id); return redraw(); }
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
    var t = e.target, act = t.dataset.act, u = ui.sel ? unit(ui.sel) : null;
    if ((act === "drop" || act === "ace") && u && okOf(E.spendKey(act, u.id)) != null) return redraw();   /* decided by the JFACC */
    if (act === "drop" && mine(u)) { if (t.checked) ord(u.id).drop = true; else delete ord(u.id).drop; changedUnit(u.id); }
    else if (act === "ace" && mine(u)) { if (t.checked) ord(u.id).ace = true; else delete ord(u.id).ace; changedUnit(u.id); }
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
    if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && ttLook() && (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "t")) { e.preventDefault(); return ttToggle(); }
    if (!els.map.offsetParent || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === "Escape" && tt.open) { ttToggle(false); var fb = document.querySelector(".fdbtn"); if (fb) fb.focus(); return; }
    if (!typing && (e.key.toLowerCase() === "f" || e.key.toLowerCase() === "t")) { e.preventDefault(); return ttToggle(); }
    if (e.key === "Escape" && pickEl) { closePicker(); return; }
    if (e.key === "Escape" && pinMode) { setPinMode(false); return; }
    if (e.key === "Escape") { if (ui.pick) ui.pick = null; else if (somethingPicked()) only(""); else return; hideTip(); return redraw(); }
    if (!typing && e.key.toLowerCase() === "p" && cfg.pin) { e.preventDefault(); return setPinMode(!pinMode); }
    if (typing || locked()) return;
    var k = e.key.toLowerCase(), u = ui.sel ? unit(ui.sel) : null;
    if (k === "n") { e.preventDefault(); return nextUnit(e.shiftKey ? -1 : 1); }
    if (ui.group && (k === "h" || e.key === "Delete" || e.key === "Backspace")) { e.preventDefault(); groupUnits().forEach(function (q) { if (k === "h") { var o = ord(q.id); delete o.to; fitOrders(q, o); } else delete O().units[q.id]; changedUnit(q.id); }); return redraw(); }
    if (k === "h" && mine(u) && O().units[u.id]) { delete O().units[u.id].to; fitOrders(u, O().units[u.id]); changedUnit(u.id); return redraw(); }
    if ((e.key === "Delete" || e.key === "Backspace") && mine(u) && O().units[u.id]) { e.preventDefault(); delete O().units[u.id]; changedUnit(u.id); return redraw(); }
  });

  /* On the desktop game screen the window covers only the map, and the picked item is explained in the selection box at
     the left like everything else (Captain Russell, 22 Dec 2026). In the planning room, on the White Cell console and on
     a phone it is still a pop-up with its own detail pane, since the selection box isn't on screen there.
     Force Development (Captain Russell, 19 Dec 2026; first called the Tech tree): every building, unit and research item in one pop-up over the map, and
     the one window where they are bought. Three columns (Buildings, Units, Research) with one row per starting
     building, so each row reads left to right as the progression: the building, then the units and research it
     unlocks. A tap picks a tile, outlines what it needs and what it unlocks (dashed gold), and the detail box explains it with its
     Add to the buy list, Research it or Request button. Opened by the big Force Development button at the head of the bottom bar, its action card, or the F key (T too).
     The Build and Research tabs were removed: this is the one place to buy. */
  var tt = {open: false, side: null, pick: null, el: null, btn: null};
  var TT_ROOTS = ["amh", "sqops", "isr", "ces"];   /* DIRMOBFOR, A3, A2/A6, A4/A7 (Captain Russell, 24 Dec 2026) */
  /* the column heads: name, approver, picture (the old munitions resupply and surge sortie photos, 19 Dec 2026) */
  var TT_HEAD = [["Buildings", "A4/A7", "it-resupply"], ["Units", "JFACC", "it-surge"], ["Research", "A5", "u-sensor"]];
  function ttSide() { return cfg.side() || tt.side || "usa"; }
  /* who holds a seat: the cadet's face when one is signed in, a robot when the computer plays it, else the seat's own icon (Captain Russell, 20 Dec 2026) */
  function seatWho(sd, id, px) {
    var f = cfg.seatFace ? cfg.seatFace(sd, id, px) : "";
    return '<span class="swho" style="--sz:' + px + 'px">' + (f || img(seatArt(id), "", "")) + "</span>";
  }
  function seatLong(id) { return SEAT_NAME[id] || id; }
  function ttOrders() { try { return O() || null; } catch (e) { return null; } }
  function ttQueued(item) { var o = ttOrders(); return o ? E.allBuys(o).filter(function (q) { return q.b.item === item && (o.approve || {})[q.b.id] !== false; }).length : 0; }
  function ttLeft(sd) {
    if (!cfg.side() || !ttOrders()) return null;
    var V = E.validate(st(), sd, O()); return {sup: (st().supply[sd] || 0) - V.spend, rp: E.researchOf(st(), sd) - V.research};
  }
  function ttState(sd, c, left) {
    var kind = c.item.split(":")[0], k = c.item.slice(c.item.indexOf(":") + 1);
    if (kind === "upg") { var up = (st().upgrades && st().upgrades[sd]) || {done: {}};
      if (up.done && up.done[k]) return ["done", "✓ Done"];
      if (E.doingOf(up).some(function (q) { return q.k === k; })) return ["doing", "In work"]; }
    if (ttQueued(c.item)) return ["queued", "On list"];
    if (kind === "bld") { var nb = builtOf(sd, k).length; if (nb) return ["built", "✓ Built" + (nb > 1 ? " ×" + nb : "")]; }
    if (c.locked) return ["lockd", ""];
    var have = "";
    if (kind === "unit") { var nu = st().units.filter(function (u) { return u.alive && u.side === sd && u.type === k; }).length; if (nu) have = "Have " + nu; }
    if (left && c.cost > (c.res ? left.rp : left.sup)) return ["poor", have];
    return ["open", have];
  }
  /* the starting building a tile's row belongs to */
  function ttRoot(c) { var k = c.item.indexOf("bld:") === 0 ? c.item.slice(4) : c.needs, n = 0; while (k && B[k] && B[k].needs && n++ < 9) k = B[k].needs; return k || ""; }
  function ttRel(cat) {
    var p = cat.filter(function (q) { return q.item === tt.pick; })[0], rel = {}; if (!p) return rel;
    var k = p.needs, n = 0; while (k && n++ < 9) { rel["bld:" + k] = "need"; k = B[k] && B[k].needs; }
    if (p.item.indexOf("bld:") === 0) { var kk = p.item.slice(4); cat.forEach(function (q) { if (q.needs === kk) rel[q.item] = "opens"; }); }
    return rel;
  }
  function ttTile(sd, c, left, rel) {
    var s2 = ttState(sd, c, left), kind = c.item.split(":")[0], r = rel[c.item];
    return ctile({act: "ttpick", val: c.item, art: img(itemArt(c.item, sd), "", ""), ico: kind === "unit" ? icon(c.item.slice(5), sd) : "", name: c.name, bare: true, cost: c.cost, res: c.res,   /* cost at the bottom right (Captain Russell, 22 Dec 2026) */
      state: s2[0], badge: s2[1].replace(/^✓.*/, "✓").replace("Have ", "×"), on: tt.pick === c.item, attrs: r ? ' data-rel="' + r + '"' : "",
      title: c.name + ", " + c.cost + (c.res ? " research point" + (c.cost === 1 ? "" : "s") : " supply") + (s2[0] === "lockd" ? " (needs a " + B[c.needs].name + ")" : s2[0] === "poor" ? " (not enough " + (c.res ? "research points" : "supply") + " left today)" : "")});
  }
  /* what this screen can do with the picked tile: buy it, research it, or ask the A4/A7 for it */
  /* opened from the planning room it is only there to look at: nothing is bought or asked for before day 1 (Captain
     Russell, 23 Dec 2026) */
  function ttLook() { return !!document.querySelector("dialog[open] .planroom"); }
  function ttBuyable(sd, item) { return !ttLook() && !!cfg.side() && !!ttOrders() && shownCatalog(sd).some(function (q) { return q.item === item; }); }
  /* One standard card for every building, unit and research (Captain Russell, 20 Dec 2026): a big picture that fills the
     pane, the name, the cost in supply or research, who buys and who approves, then what it does in plain words, its
     numbers, what it needs and unlocks, and the buy controls last. */
  function ttDetail(sd, cat) {
    /* pointing at a tile reads it here; a click keeps it and adds the buy controls (Captain Russell, 23 Dec 2026) */
    var hov = tt.hov && tt.hov !== tt.pick ? tt.hov : null, c = cat.filter(function (q) { return q.item === (hov || tt.pick); })[0];
    /* keep the picked tile in the shared buy box, so Add, Request and the place picker work on it */
    if (c && !hov && tt.pick.indexOf("upg:") !== 0 && ttBuyable(sd, tt.pick) && (!ui.buy || ui.buy.item !== tt.pick)) ui.buy = {item: tt.pick, at: "", unit: ""};
    if (!c) return '<div class="ttdet"><p class="tthint">Point at a tile to read it.' + (ttLook() ? " Buying opens on day 1." : cat.some(function (q) { return ttBuyable(sd, q.item); }) ? " Click it to buy it." : "") + "</p>" +
      '<div class="clegend ttleg">' + LEG.sup + LEG.rp + LEG.lock + LEG.list + LEG.have + "</div></div>";
    var kind = c.item.split(":")[0], k = c.item.slice(c.item.indexOf(":") + 1), s2 = ttState(sd, c, ttLeft(sd));
    var seat = rowSeat(c.item), appr = E.approverOf ? E.approverOf(c.item) : "JFACC";
    var pic = img(itemArt(c.item, sd), "", c.name) || (kind === "unit" ? '<span class="noart">' + icon(k, sd) + "</span>" : "");
    var KIND = {bld: "Building", unit: "Unit", upg: "Research", item: "One-time item"}[kind] || "";
    var STATE = {done: "✓ Researched", doing: "In work", queued: "On today's list", built: s2[1], lockd: "Locked", poor: "Not enough " + (c.res ? "research" : "supply") + " left today", open: "Available"}[s2[0]] || s2[1];
    var tx = kind === "bld" ? B[k].text : kind === "upg" ? UPG[k].text : kind === "item" ? E.ITEMS[k].text : unitText(k);
    var who = function (id) { return '<span class="tdwho">' + seatWho(sd, id, 22) + esc((SEAT_NAME[id] || id).split(" /")[0]) + "</span>"; };
    var h = '<div class="ttdet std"><div class="tdpic">' + pic + '<span class="tdkind">' + (kind === "unit" && JOB[k] || KIND) + "</span></div>" +
      '<div class="tdname"><b>' + esc(c.name) + '</b><span class="tdst ' + s2[0] + '">' + esc(STATE) + "</span></div>" +
      '<div class="tdfacts"><span><small>Cost</small><em class="tdcost">' + amt(c.cost, c.res) + "</em></span>" +
      "<span><small>Bought by</small>" + who(seat) + "</span><span><small>Approved by</small>" + who(appr) + "</span></div>" +
      '<p class="blk2">What it does</p><p class="tdtx">' + esc(tx) + "</p>";
    if (kind === "unit" && U[k]) h += numbers(U[k]);
    if (kind === "upg") { var fits = [], seen = {};
      st().units.forEach(function (x) { if (x.alive && x.side === sd && upgFits(k, U[x.type]) && !seen[x.type]) { seen[x.type] = 1; fits.push(U[x.type].short); } });
      if (fits.length) h += '<p class="blk2">Your units it changes</p><p class="tdtx">' + esc(fits.join(", ")) + "</p>"; }
    if (c.needs) { var ok = builtOf(sd, c.needs).length; h += '<p class="blk2">Needs</p><p class="ttneed ' + (ok ? "ok" : "no") + '">' + (ok ? "✓ " : LOCK_SVG) + esc(B[c.needs].name) + (ok ? " (standing)" : " (not built yet)") + "</p>"; }
    else if (kind === "bld") h += '<p class="blk2">Needs</p><p class="ttneed ok">Nothing: buy it from day 1</p>';
    if (kind === "bld") { var un = cat.filter(function (q) { return q.needs === k; });
      if (un.length) h += '<p class="blk2">Unlocks</p><p class="tdtx">' + esc(un.map(function (q) { return q.name; }).join(", ")) + "</p>"; }
    if (hov) { if (ttBuyable(sd, c.item) && s2[0] === "open") h += '<p class="tdnote">Click the tile to buy it.</p>'; }
    else if (ttBuyable(sd, c.item)) h += kind === "upg" ? resDetail(sd, k, true) : buyDetail(sd, true);
    else if (!ttLook() && cfg.side() && (s2[0] === "open" || s2[0] === "poor")) h += '<p class="tdnote">Only the ' + esc(byName(rowSeat(c.item))) + " can ask for this.</p>";
    return h + "</div>";
  }
  function ttDraw() {
    if (!tt.open || !tt.el) return;
    var sd = ttSide(), cat = E.catalog(st(), sd), left = ttLeft(sd), rel = ttRel(cat);
    var body = tt.el.querySelector(".ttbody"), det = tt.el.querySelector(".ttdet"), keep = body ? body.scrollTop : 0, dkeep = det ? det.scrollTop : 0;
    var rows = TT_ROOTS.concat([""]).map(function (r) {
      var mine = cat.filter(function (c) { return ttRoot(c) === r; });
      var cell = function (f, label) { var ts = mine.filter(f);
        return ts.length ? (label ? '<p class="ttgl">' + label + "</p>" : "") + '<div class="ttrow">' + ts.map(function (c) { return ttTile(sd, c, left, rel); }).join("") + "</div>" : ""; };
      var isK = function (p) { return function (c) { return c.item.indexOf(p) === 0; }; };
      var bl = mine.filter(isK("bld:")).sort(function (a, b) { return (a.item === "bld:" + r ? -1 : 0) - (b.item === "bld:" + r ? -1 : 0); });
      var seat = r && B[r] ? E.itemSeat("bld:" + r) : "";
      var bh = r ? '<div class="ttrow">' + bl.map(function (c) { return ttTile(sd, c, left, rel); }).join("") + "</div>" : "";
      var uh = cell(isK("unit:")) + cell(isK("item:"), "One-time items"), rh = cell(isK("upg:"));
      if (!r && !uh && !rh && !bh) return "";
      /* each directorate gets a clear band with its name and the face of whoever holds it (Captain Russell, 20 Dec 2026) */
      var band = '<div class="ttband" title="' + esc(r ? seatLong(seat) : "No building needed") + '">' + (r ? seatWho(sd, seat, 38) + "<b>" + esc(seatLong(seat).split(" /")[0]) + "</b>" : "<b>Any</b>") + "</div>";
      return '<div class="ttr">' + band + '<div class="ttc">' + (bh || "") + '</div><div class="ttc">' + (uh || "") + '</div><div class="ttc">' + (rh || "") + "</div></div>";
    }).join("");
    var h = '<div class="tthead"><span class="tti">' + TREE_SVG + '</span><b>Force Development</b>' + (ttLook() ? '<span class="ttsub">Look only. Buying opens on day 1.</span>' : "") +
      (left ? '<span class="ttleft"><span title="Supply left today, after everything on the buy lists">' + amt(left.sup) + "<small>supply left</small></span><span title=\"Research points left today\">" + amt(left.rp, true) + "<small>research left</small></span></span>" : "") +
      (cfg.side() ? "" : '<span class="seg ttsw">' + E.SIDES.map(function (q) { return '<button type="button" class="' + (q === sd ? "on" : "") + '" data-act="ttside" data-val="' + q + '">' + esc(NAME[q]) + "</button>"; }).join("") + "</span>") +
      '<button type="button" class="ttx" data-act="ttclose" aria-label="Close Force Development (F or Esc)" title="Close (F or Esc)">×</button></div>' +
      '<div class="ttmain"><div class="ttbody"><div class="ttr tthd"><div class="ttband"></div>' + TT_HEAD.map(function (q) {
        /* each column names who approves it (Captain Russell, 19 Dec 2026) */
        var ap = esc((SEAT_NAME[q[1]] || q[1]).split(" /")[0]); return '<div class="ttc" title="The ' + ap + ' approves these"><b>' + q[0] + "</b><small>" + seatWho(sd, q[1], 26) + "✓ " + ap + "</small></div>"; }).join("") + "</div>" + rows + "</div>" +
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
     planning detail pane at the left. ttPlan is that map, or null (a phone, or no planning room on screen). */
  function ttPlan() { return ttMq && ttMq.matches && document.querySelector("dialog[open] .planroom .pmapc .pmap.big") || null; }
  function ttPane() {
    var box = document.querySelector("dialog[open] .planroom .tpanel"); if (!box) return;
    var on = tt.open && !!ttPlan(), p = box.querySelector(".ttpane");
    box.classList.toggle("fd", on);
    if (!on) { if (p) p.remove(); return; }
    if (!p) { p = document.createElement("div"); p.className = "ttpane"; box.appendChild(p); }
    p.innerHTML = ecx(ttDetail(ttSide(), E.catalog(st(), ttSide()))); termify(p);
  }
  /* something else on the game screen was picked, so the selection box and the map belong to that */
  function ttElse() { return !!(ui.pick || ui.stat || ui.inj || ui.coav || ui.mePick || ui.sel || ui.base || ui.cellv || ui.ground || ui.act || ui.fview || ui.bview || ui.rview || ui.trait); }
  function ttSync() {
    if (!tt.wrap) return;
    /* opened in the planning room, it closes with that room (day 1) */
    if (tt.open && tt.room && !ttLook()) tt.open = false;
    var dock = ttDock(); if (tt.open && dock && ttElse()) tt.open = false;
    /* over an open modal (the planning room) the pop-up must sit inside it to show on top (21 Dec 2026) */
    var pm = tt.open && !dock ? ttPlan() : null;
    var home = pm || tt.open && dock ? pm || els.map.parentNode : (tt.open && document.querySelector("dialog[open]")) || document.body;
    if (tt.wrap.parentNode !== home) home.appendChild(tt.wrap);
    tt.wrap.classList.toggle("dock", tt.open && (dock || !!pm)); tt.el.setAttribute("aria-modal", String(!dock && !pm));
    tt.wrap.hidden = !tt.open; document.documentElement.classList.toggle("ttopen", tt.open);
    if (!tt.open && tt.pick && ui.buy && ui.buy.item === tt.pick) ui.buy = {item: "", at: "", unit: ""};
    var fb = document.querySelectorAll(".fdbtn,.fdplan"); for (var i = 0; i < fb.length; i++) fb[i].classList.toggle("on", tt.open);
    ttPane();
  }
  function ttToggle(on, pick) {
    var was = tt.open; tt.hov = null; tt.open = on == null ? !tt.open : !!on; tt.room = ttLook();
    if (tt.open && pick) tt.pick = pick;
    if (tt.open && ttDock()) { only(""); ui.pick = null; closePicker(); }
    ttSync();
    if (ttDock() ? was || tt.open : was && !tt.open) redraw(); else ttDraw();
    if (tt.open) { var x = tt.el && tt.el.querySelector(".ttx"); if (x) x.focus({preventScroll: true}); }
  }
  /* a pick inside the window or its detail box; true when it was handled here */
  function ttClick(e) {
    var b = e.target.closest("[data-act]"); if (!b || b.disabled) return;
    var a = b.dataset.act, v = b.dataset.val, sd = ttSide();
    var pick = function (it) {
      tt.pick = it; ui.buy = {item: it && it.indexOf("upg:") !== 0 && ttBuyable(sd, it) ? it : "", at: "", unit: ""}; e.stopImmediatePropagation();
      if (ttDock()) { drawPanel(); els.sel.scrollTop = 0; }
      ttDraw(); };
    if (a === "ttclose") { e.stopImmediatePropagation(); return ttToggle(false); }
    if (a === "ttside") { tt.side = v; return pick(null); }
    /* the buy box's "Show the building" button moves the pick inside the tree */
    if (a === "ttpick" || a === "bpick") return pick(tt.pick === v ? null : v);
    if (a === "rview") return pick(tt.pick === "upg:" + v ? null : "upg:" + v);
    /* Add, Research it and Request run the shared onClick */
  }
  /* pointing at a tile fills the detail pane, docked or in the pop-up */
  function ttHover(e) {
    var t = e.type === "mouseleave" ? null : e.target.closest && e.target.closest(".ct[data-act='ttpick']"), k = t ? t.dataset.val : null;
    if ((tt.hov || null) === k || !tt.open) return;
    tt.hov = k;
    if (ttPlan()) return ttPane();
    var h = ecx(ttDetail(ttSide(), E.catalog(st(), ttSide())));
    if (ttDock()) { els.sel.innerHTML = h; els.sel.scrollTop = 0; termify(els.sel); }
    else { var d = tt.el.querySelector(".ttdet"); if (d) d.outerHTML = h; }
  }
  /* the strip under the map and the Traits tab read the same way while nothing is picked */
  function tileHover(e) {
    if (!els.sel || lastTouch || somethingPicked() || ui.pick || (tt && tt.open)) return;
    var t = e.type === "mouseleave" ? null : e.target.closest && e.target.closest("[data-act='trait'],.fst"), sd = cfg.side(), h = "";
    if (!t) { if (!ui.thov) return; ui.thov = null; h = ui.hov ? hoverCard(ui.hov) : hintCard(sd); }
    else {
      var d = t.dataset, k = d.act + (d.sel || d.val || "") + (d.id || ""); if (ui.thov === k) return; ui.thov = k;
      var u = d.sel ? seen(d.sel) : null;
      h = d.act === "trait" ? traitDetail(d.val) : d.act === "bview" ? bldDetail(sd, {k: d.val, id: d.id, where: d.where}) : u ? unitSel(u, sd, "") : "";
      if (!h) return;
    }
    els.sel.innerHTML = ecx(h); els.sel.scrollTop = 0; termify(els.sel);
  }
  [els.cmd, stripEl].forEach(function (el) { if (el) { el.addEventListener("mouseover", tileHover); el.addEventListener("mouseleave", tileHover); } });
  ui.techTree = ttToggle;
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
      ui.thrBtn = thb; bar.appendChild(thb);
      var dpb = document.createElement("button"); dpb.type = "button"; dpb.className = "btn sm dpbtn"; dpb.hidden = true;
      dpb.addEventListener("click", function () { var was = ui.act === "dp"; only("act"); ui.act = was ? null : "dp"; redraw(); });
      ui.dpBtn = dpb; bar.appendChild(dpb); }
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
    '<span>' + legTok("j20", "china", " ghost", '<i class="age">D2</i>') + ' Last seen (day)</span><span>' + legTok("b2", "usa", " parked") + ' On the ramp</span>' +
    '<span><i class="lg fog"></i> Your side can\'t see it</span><span><i class="lg reach"></i> How far the picked unit can move</span><span><i class="lg rbk"></i> What it can reach: faint from where it is, bright from where it is going</span><span><i class="lg dryk"></i> Past its fuel range: needs a tanker</span><span><i class="lg land"></i> Land</span><span><i class="lg island"></i> Island</span>' +
    '<span><i class="lg t-hills"></i> High ground: +1 sight and SAM reach</span>' +
    '<span><i class="lg t-jungle"></i> Jungle: hidden, no landing</span><span><i class="lg t-beach"></i> Beach: airlift lands</span><span><i class="lg t-city"></i> City: firing here costs 2 points</span>' +
    '<span><span class="bld usa">CES</span> Building</span><span><i class="lg storm"></i> Typhoon (dashed: tomorrow)</span><span><i class="lg ship"></i> Shipping lane</span><span><i class="lg nostrike"></i> No-strike or GPS jamming</span>' +
    '<span><i class="lg quake"></i> Earthquake</span><span><i class="lg ash"></i> Volcanic ash</span><span><i class="lg seafog"></i> Sea fog</span><span><i class="lg fish"></i> Fishing fleet</span>' +
    '<span><i class="lg monsoon"></i> Monsoon</span><span><i class="lg fire"></i> Depot fire</span><span><i class="lg cache"></i> Supply cache</span>';
}

/* What an island gives its holder, made obvious (Captain Russell, 20 Dec 2026: the island bonuses are significant and
   were an afterthought in tiny type). One icon per kind, used on the map label, the ground card, the planning maps
   and the Mission analysis strip. */
var PRIZE_I = {
  port: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a2.2 2.2 0 1 1 0 4.4A2.2 2.2 0 0 1 12 3zM12 7.4V21M7 11h10M4 14c0 4 3.6 7 8 7s8-3 8-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  radar: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19a9 9 0 0 1 0-12.7M8.5 15.5a4 4 0 0 1 0-5.7M12 12l7-7M12 12v9M8 21h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/></svg>',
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
/* the same spot slid along the map edge away from the side's own bases, so the flag never covers a base */
function flagClear(side, bases) {
  var f = flagSpot(side), E = SFEngine, W = E.mapW(), H = E.mapH(), L = Math.sqrt(f[2] * f[2] + f[3] * f[3]) || 1, px = -f[3] / L, py = f[2] / L;
  var pts = (bases || []).map(function (b) { return E.hexMid(b[0], b[1]); }), best = f, bs = -1;
  for (var k = 0; k <= 8; k++) [1, -1].forEach(function (sg) {
    var q = [f[0] + px * sg * k * .5, f[1] + py * sg * k * .5];
    if (q[0] < 1 || q[0] > W - 1 || q[1] < .9 || q[1] > H - .9) return;
    var d = pts.length ? Math.min.apply(null, pts.map(function (p) { return Math.max(Math.abs(p[0] - q[0]) / 1.4, Math.abs(p[1] - q[1]) / 1.2); })) : 9;
    var sc = Math.min(d, 1.6) * 10 - k * .1; if (sc > bs) { bs = sc; best = q; }
  });
  return best;
}
function flagArt(side) { return "flag-" + side + ".webp"; }
/* The sea's name, which the mission names, sits on the open water farthest from any land (Captain Russell, 20 Dec 2026). */
var SEA_AT = {};
function seaSpot() {
  var E = SFEngine, SC = E.SCENARIO || root.SF_DATA.SCENARIO, k = E.mapKey ? E.mapKey() : "classic";
  if (SEA_AT[k]) return SEA_AT[k];
  var land = [], sea = [], x, y;
  for (y = 0; y < SC.h; y++) for (x = 0; x < SC.w; x++) (E.tileAt(x, y) === "sea" ? sea : land).push([x, y]);
  var cx = (SC.w - 1) / 2, cy = (SC.h - 1) / 2, best = null, bs = -1e9, T = SC.terrain || {}, rose = T.hex ? T.rose : E.hexMid(11, 1);
  /* a run of three sea cells in a row, so the name has room */
  sea.forEach(function (c) {
    if (c[0] < 1 || c[0] > SC.w - 2) return;
    if (E.tileAt(c[0] - 1, c[1]) !== "sea" || E.tileAt(c[0] + 1, c[1]) !== "sea") return;
    var mm = E.hexMid(c[0], c[1]); if (rose && Math.abs(mm[0] - rose[0]) < 3.4 && Math.abs(mm[1] - rose[1]) < 1.8) return;   /* clear of the compass rose */
    var d = 99; land.forEach(function (l) { var q = E.dist(c[0], c[1], l[0], l[1]); if (q < d) d = q; });
    var sc = Math.min(d, 3) * 10 - Math.abs(c[0] - cx) * 1.5 - Math.abs(c[1] - cy) * .15;
    if (sc > bs) { bs = sc; best = c; }
  });
  if (!best) best = [Math.round(cx), 0];
  var m = E.hexMid(best[0], best[1]);
  return (SEA_AT[k] = {x: m[0], y: m[1], name: SC.seaName || "Halvara Sea"});
}
function seaLabel() { var p = seaSpot(); return '<span class="seaname" style="--ix:' + p.x.toFixed(3) + ";--iy:" + p.y.toFixed(3) + '">' + esc(p.name) + "</span>"; }
function prizeIcon(isl) { return '<i class="prz-i b-' + esc((isl && isl.bonus) || "none") + '">' + (PRIZE_I[isl && isl.bonus] || PRIZE_I.none) + "</i>"; }
/* one row of what it pays each day, then its special effect (Captain Russell, 23 Dec 2026: the full sentences and the end
   of match points were too wordy); the Victory Points card and the packet keep the rest */
/* Every island pays the same normal amount, and whatever this one pays above it is a green "extra" tag; the name of what
   it is shows on the Mission analysis list and in the detail pane alike (Captain Russell, 24 Dec 2026).
   hold: the detail pane's heading, "Hold <island> to get" */
function prizeHtml(isl, hold) {
  if (!isl) return "";
  var E = SFEngine, d = E.ISL_BONUS[isl.bonus], vp = E.SCORE.island, xvp = E.islandVp(isl) - vp, xs = isl.income || 0;
  var extra = xvp > 0 ? "+" + vpAmt(xvp) : xs > 0 ? "+" + ecx(xs + " supply") : isl.bonus === "lab" ? "+" + ecx("1 research point") : "";
  return '<div class="prize b-' + esc(isl.bonus || "none") + '">' + prizeIcon(isl) + '<span><small>' + (hold ? "Hold " + esc(isl.name) + " to get" : esc(isl.name)) + '</small><b class="pvp">' +
    vpAmt(vp) + " " + ecx(E.SCENARIO.income.island + " supply") + " a day" + (extra ? '<em class="pxt">' + extra + " extra</em>" : "") + "</b>" + (d ? "<b>" + esc(d.name) + "</b>" : "") + (d && d.card ? '<b class="pfx">' + ecx(esc(d.card)) + "</b>" : "") + "</span></div>";
}
/* During a match the Storm HQ bar and the footer step aside, as on Practicum Adventure's game screen, and a small arrow in
   the toolbar leads back (Captain Russell, 21 Dec 2026: the game gets the whole window) */
function inGame(on) {
  var h = document.documentElement;
  if (h.classList.contains("ingame") === !!on) return;
  h.classList.toggle("ingame", !!on);
  window.dispatchEvent(new Event("resize"));
}
root.SFUI = {makePin: makePin, placePin: placePin, PIN_MS: PIN_MS, jobTag: jobTag, isLand: isLand, logUpTo: logUpTo, make: make, headAngle: headAngle, inGame: inGame, focusArt: focusArt, logHtml: logHtml, legendHtml: legendHtml, esc: esc, chip: chip, SEAT_NAME: SEAT_NAME, img: img, seatArt: seatArt, robot: robot, itemArt: itemArt, unitArt: unitArt, icon: icon, terrainSvg: terrainSvg, faceAngle: faceAngle, landPath: landPath, CELL: CELL, amt: amt, vpi: vpi, vpAmt: vpAmt, vpx: vpx, VP_PATHS: VP_PATHS, CARGO_G: CARGO_G, ecx: ecx, SUP_I: SUP_I, RP_I: RP_I, TREE_SVG: TREE_SVG, prizeHtml: prizeHtml, prizeIcon: prizeIcon, seaLabel: seaLabel, flagSpot: flagSpot, flagArt: flagArt, stats: stats, unitText: unitText, roleOf: roleOf};
})(window);
