/* Storm Front seat bench (Captain Russell, 13 Dec 2026: "login as all the players", like the Practicum Adventure
   test phones). One tab holds every seat's play screen in a frame, each with its own identity (?cid=) and seat
   (?seat=), joined to the White Cell's room. Testing only; a real match has one device per cadet. */
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var SIDES = ["usa", "china"], NAME = {usa: "USA", china: "China"};
var SEATS = [["JFACC", "JFACC"], ["DIRMOBFOR", "DIRMOBFOR"], ["A2", "A2 / ISR"], ["A3", "A3 / Combat Ops"], ["A4/A7", "A4/A7"], ["A5", "A5/A9 / Plans and Assessment"]];
var qp = new URLSearchParams(location.search), local = qp.get("local") === "1";
var room = (qp.get("room") || "").toUpperCase();
if (!room) { try { room = (JSON.parse(localStorage.getItem("d250-storm-front-host-v1")) || {}).code || ""; } catch (e) {} }
$("room").value = room;
var on = {}, frames = {}, shown = {usa: "usa:JFACC", china: "china:JFACC"}, mode = "one", focus = "usa:JFACC", opened = false;
SIDES.forEach(function (s) { SEATS.forEach(function (st) { on[s + ":" + st[0]] = true; }); });
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }

function drawTabs() {
  $("tabs").innerHTML = SIDES.map(function (s) {
    return '<div class="btgroup"><span class="ph"><img class="kflag" src="../art/flag-' + s + '.webp" alt="">' + NAME[s] + "</span>" + SEATS.map(function (st) {
      var k = s + ":" + st[0], cur = mode === "one" ? focus === k : shown[s] === k;
      return '<span class="btab ' + s + (cur ? " cur" : "") + (on[k] ? "" : " off") + '"><input type="checkbox" aria-label="Play ' + esc(NAME[s] + " " + st[1]) + ' yourself" data-on="' + esc(k) + '"' + (on[k] ? " checked" : "") + (opened ? " disabled" : "") + '>' +
        '<button type="button" data-k="' + esc(k) + '"' + (on[k] && opened ? "" : " disabled") + ">" + esc(st[1]) + "</button></span>";
    }).join("") + "</div>";
  }).join("");
}
function frameUrl(k) {
  var u = new URL("../play/", location.href), p = k.split(":");
  u.searchParams.set("room", room); u.searchParams.set("cid", "bench-" + p[0] + "-" + p[1].replace("/", ""));
  u.searchParams.set("name", "Test " + NAME[p[0]] + " " + p[1]); u.searchParams.set("seat", k); u.searchParams.set("bench", "1");
  if (local) u.searchParams.set("local", "1");
  return u.href;
}
function layout() {
  Object.keys(frames).forEach(function (k) {
    var f = frames[k], vis = mode === "one" ? k === focus : shown[k.split(":")[0]] === k;
    f.className = "bframe" + (vis ? " on" : "") + (mode === "two" ? " half " + k.split(":")[0] : "");   /* never hidden with display:none (1 Jan 2027) */
  });
  drawTabs();
}
$("openBtn").addEventListener("click", function () {
  room = $("room").value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
  if (room.length !== 4) { $("note").textContent = "Type the 4-letter room code from the White Cell console."; return; }
  $("frames").innerHTML = ""; frames = {};
  /* stagger the joins so the console isn't flooded */
  Object.keys(on).filter(function (k) { return on[k]; }).forEach(function (k, i) {
    var f = document.createElement("iframe"); f.title = k.replace(":", " "); f.className = "bframe"; frames[k] = f; $("frames").appendChild(f);
    setTimeout(function () { f.src = frameUrl(k); }, i * 250);
  });
  if (!frames[focus]) focus = Object.keys(frames)[0] || focus;
  SIDES.forEach(function (s) { if (!frames[shown[s]]) shown[s] = Object.keys(frames).filter(function (k) { return k.indexOf(s + ":") === 0; })[0] || shown[s]; });
  opened = true; this.textContent = "Reopen the seats";
  $("note").textContent = "Each seat joins room " + room + " as its own player. Switch seats with the tabs. Each day starts once every seat has finished watching the last one.";
  layout();
});
$("tabs").addEventListener("change", function (e) { var k = e.target.dataset && e.target.dataset.on; if (k) { on[k] = e.target.checked; drawTabs(); } });
$("tabs").addEventListener("click", function (e) {
  var b = e.target.closest("button[data-k]"); if (!b) return;
  var k = b.dataset.k; focus = k; shown[k.split(":")[0]] = k; layout();
});
$("modeSeg").addEventListener("click", function (e) {
  var b = e.target.closest("button[data-m]"); if (!b) return; mode = b.dataset.m;
  Array.prototype.forEach.call(this.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", String(x === b)); });
  layout();
});
drawTabs();
})();
