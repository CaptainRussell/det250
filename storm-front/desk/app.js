/* Storm Front: several matches on one laptop (Captain Russell, 28 Dec 2026: five games at once from one master laptop).
   Each match is its own White Cell console in a frame (../host/?m=2&desk=1), with its own room, save and clock. This page
   only shows the tiles, switches between the frames and presses the same button in all of them, through the frame's
   SFHost (see host/app.js). The list of open matches is in localStorage d250-storm-front-desk-v1. */
(function () {
"use strict";
var $ = function (id) { return document.getElementById(id); };
var KEY = "d250-storm-front-desk-v1", MAX = 8, LOCAL = new URLSearchParams(location.search).get("local") === "1";
var D = {list: [1], cur: 1}, frames = {}, closeArm = {n: 0, at: 0};
try { var s = JSON.parse(localStorage.getItem(KEY)); if (s && Array.isArray(s.list)) { s.list = s.list.filter(function (n, i, a) { return n >= 1 && n <= 9 && a.indexOf(n) === i; }); if (s.list.length) D = s; } } catch (e) {}
if (D.list.indexOf(D.cur) < 0) D.cur = D.list[0];
function save() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} }
function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"}[c]; }); }
function host(n) { try { return frames[n].contentWindow.SFHost || null; } catch (e) { return null; } }
function info(n) { var h = host(n); try { return h ? h.info() : null; } catch (e) { return null; } }

function open(n, setup) {
  var f = document.createElement("iframe");
  f.title = "Match " + (D.list.indexOf(n) + 1); f.allow = "autoplay; clipboard-write; screen-wake-lock";
  f.src = "../host/?desk=1" + (n > 1 ? "&m=" + n : "") + (LOCAL ? "&local=1" : "");
  f.addEventListener("load", function () {
    show();
    /* a new match starts with the same map, length and clocks as the one it was added from, once its room is open */
    var tries = 0, go = function () { var h = host(n); if (!setup || (h && h.copy(setup))) { setup = null; return draw(); } if (tries++ < 30) setTimeout(go, 200); }; go();
  });
  frames[n] = f; $("frames").appendChild(f);
}
/* only the match on screen makes sound */
function show() {
  D.list.forEach(function (n) { var f = frames[n], on = n === D.cur; f.classList.toggle("on", on); f.tabIndex = on ? 0 : -1;
    try { f.contentWindow.SFSound.mute(!on); if (on) f.contentWindow.SFHost.shown(); } catch (e) {} });
}
function pick(n) { D.cur = n; save(); show(); draw(); }

var sigT = "", sigA = "";
function draw() {
  var L = D.list.map(function (n) { return {n: n, i: info(n)}; });
  var t = L.map(function (q, k) {
    var i = q.i, cur = q.n === D.cur;
    if (!i) return '<button type="button" role="tab" class="dkt" data-n="' + q.n + '" aria-selected="' + cur + '"><span class="l1"><b>Match ' + (k + 1) + "</b></span><span>Opening</span></button>";
    var line = i.phase === "lobby" ? "Lobby" : i.phase === "over" ? i.title : i.phase === "plan" ? i.clock : i.phase === "replay" ? i.clock : i.title.replace(/ of .*/, "") + " · " + i.clock;
    return '<button type="button" role="tab" class="dkt" data-n="' + q.n + '" aria-selected="' + cur + '"><span class="l1"><b>' + esc(i.code) + "</b><small>Match " + (k + 1) + '</small></span><span class="' + (i.low ? "low" : "") + '">' + esc(line) + "</span>" +
      '<span class="nt' + (i.note ? "" : " ok") + '">' + esc(i.note || (i.vp && i.phase !== "lobby" && i.phase !== "plan" ? "USA " + i.vp.usa + ", China " + i.vp.china : i.ready ? "Both plans locked in" : "All seats taken")) + "</span></button>";
  }).join("") + (D.list.length < MAX ? '<button type="button" class="dkt add" data-add="1">+ Add a match</button>' : "");
  if (t !== sigT) {
    var had = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.n : null;
    sigT = t; $("tiles").innerHTML = t; if (had) { var b = $("tiles").querySelector('[data-n="' + had + '"]'); if (b) b.focus({preventScroll: true}); }
  }
  /* one button for the step most matches need next, then pause, the room codes and closing the picked match */
  var is = L.map(function (q) { return q.i; }).filter(Boolean), lob = is.filter(function (i) { return i.phase === "lobby"; }).length, rdy = is.filter(function (i) { return i.ready; }).length,
    run = is.filter(function (i) { return i.phase !== "lobby" && i.phase !== "over"; }), live = run.some(function (i) { return !i.paused; });
  var arm = closeArm.n === D.cur && Date.now() - closeArm.at < 4000;
  var a = '<button type="button" class="btn sm go" data-all="' + (lob ? "plan" : "start") + '"' + (lob || rdy ? "" : " disabled") + ">" + (lob ? "Start planning in all" : "Start day 1 in all") + "</button>" +
    '<button type="button" class="btn sm" data-all="' + (live || !run.length ? "pause" : "resume") + '"' + (run.length ? "" : " disabled") + ">" + (live || !run.length ? "Pause all" : "Resume all") + "</button>" +
    '<button type="button" class="btn sm" data-codes="1">Show room codes</button>' +
    '<button type="button" class="btn sm" data-close="1"' + (D.list.length > 1 ? "" : " disabled") + ">" + (arm ? "Press again to delete it" : "Close this match") + "</button>";
  if (a !== sigA) { sigA = a; $("all").innerHTML = a; }
}
$("tiles").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.n) return pick(+b.dataset.n);
  var n = 1; while (D.list.indexOf(n) >= 0) n++;
  var h = host(D.cur), q = null; try { q = h && h.setup(); } catch (x) {}
  D.list.push(n); open(n, q); pick(n);
});
$("all").addEventListener("click", function (e) {
  var b = e.target.closest("button"); if (!b) return;
  if (b.dataset.all) { D.list.forEach(function (n) { var h = host(n); if (h) h.act(b.dataset.all); }); return draw(); }
  if (b.dataset.codes) return codes();
  if (b.dataset.close) {
    if (closeArm.n !== D.cur || Date.now() - closeArm.at > 4000) { closeArm = {n: D.cur, at: Date.now()}; return draw(); }
    var n = D.cur, h = host(n); closeArm = {n: 0, at: 0}; if (!h || D.list.length < 2) return;
    h.close(); frames[n].remove(); delete frames[n];
    var at = D.list.indexOf(n); D.list.splice(at, 1); pick(D.list[Math.min(at, D.list.length - 1)]);
  }
});
/* every match's code and QR code at once, for the projector */
function codes() {
  var el = document.createElement("div"), L = D.list.map(info), one = L.filter(Boolean)[0]; if (!one) return;
  el.className = "dkcodes"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Room codes"); el.tabIndex = -1;
  el.innerHTML = '<div class="g">' + L.map(function (i, k) { if (!i) return ""; var q = window.qrcode(0, "M"); q.addData(i.url); q.make();
    return "<div><small>Match " + (k + 1) + '</small><img src="' + q.createDataURL(5, 2) + '" alt="QR code for match ' + (k + 1) + '"><b>' + esc(i.code) + "</b></div>"; }).join("") + "</div><small>" + esc(one.url.replace(/^https?:\/\//, "").replace(/\?.*$/, "")) + "</small>";
  var close = function () { el.remove(); document.removeEventListener("keydown", key); }, key = function (e) { if (e.key === "Escape") close(); };
  el.addEventListener("click", close); document.addEventListener("keydown", key); document.body.appendChild(el); el.focus();
}
D.list.forEach(function (n) { open(n); });
show(); draw(); setInterval(draw, 500);
})();
