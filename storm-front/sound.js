/* Storm Front sound (Captain Russell, 26 Dec 2026: audio for immersion). Every sound is made here with the Web Audio API,
   so there are no sound files, downloads or licenses. fx.js, ui.js and the pages call SFSound.play(name, {x, k, d}):
     x  where on the map it happens, 0 (left) to 1 (right), for the stereo position
     k  the playback speed (1, 2 or 4): long sounds shorten with it
     d  how long the thing on screen takes, in milliseconds (jets, a spiral down, a radar sweep)
   The speaker button beside the back arrow turns it on or off, with a volume slider under it, remembered on each computer.
   A room has one shared screen and up to 12 laptops, so seat screens (play/) start with sound off and every other screen
   starts with it on. There is no music, and nothing loops. Browsers allow sound only after the first click on a page. */
(function (root) {
"use strict";
var KEY = "d250-storm-front-sound-v1", AC = root.AudioContext || root.webkitAudioContext;
var SEAT = /\/play\//.test(root.location ? root.location.pathname : ""), KIND = SEAT ? "seat" : "screen";
/* the seat bench shows several seats in one tab: they stay silent */
var BENCH = /[?&]bench=1/.test(root.location ? root.location.search : "");
var S = {seat: false, screen: true, vol: .7};
try { Object.assign(S, JSON.parse(root.localStorage.getItem(KEY)) || {}); } catch (e) {}
function save() { try { root.localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

/* ---------- the instruments: one kit for each audio context (the page's own, or an offline one in the test) ---------- */
function kit(ctx, vol) {
  var bus = ctx.createGain(), comp = ctx.createDynamicsCompressor(), master = ctx.createGain(), send = ctx.createConvolver(), wet = ctx.createGain();
  /* the limiter keeps several explosions at once from clipping */
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 10; comp.attack.value = .003; comp.release.value = .2;
  master.gain.value = vol; wet.gain.value = .5;
  bus.connect(comp); send.connect(wet); wet.connect(comp); comp.connect(master); master.connect(ctx.destination);
  var R = ctx.sampleRate, n = R * 2, white = ctx.createBuffer(1, n, R), brown = ctx.createBuffer(1, n, R), w = white.getChannelData(0), b = brown.getChannelData(0), last = 0, i;
  for (i = 0; i < n; i++) { w[i] = Math.random() * 2 - 1; last = (last + .02 * w[i]) / 1.02; b[i] = last * 3.5; }
  /* open air: a short, dark tail */
  var tail = Math.floor(R * 1.5), ir = ctx.createBuffer(2, tail, R);
  for (var c = 0; c < 2; c++) { var d = ir.getChannelData(c), lp = 0; for (i = 0; i < tail; i++) { lp += (Math.random() * 2 - 1 - lp) * .25; d[i] = lp * Math.pow(1 - i / tail, 3.2) * .5; } }
  send.buffer = ir;

  /* v: peak level; a: attack; f0 to f1: pitch or filter sweep over the sound; mid: the pitch halfway; pan: -1 to 1 (or a
     pair to travel between); far: how much goes to the tail */
  function out(o, t, dur) {
    var g = ctx.createGain(), v = Math.max(.0002, o.v || .1), a = Math.min(dur * .9, o.a || .004), last = g;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a);
    if (o.hold) g.gain.setValueAtTime(v, t + Math.min(dur * .95, a + o.hold));
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    if (ctx.createStereoPanner && o.pan) {
      var p = ctx.createStereoPanner(), q = [].concat(o.pan); p.pan.setValueAtTime(q[0], t); if (q.length > 1) p.pan.linearRampToValueAtTime(q[1], t + dur);
      g.connect(p); last = p;
    }
    last.connect(bus);
    if (o.far) { var s = ctx.createGain(); s.gain.value = o.far; last.connect(s); s.connect(send); }
    return g;
  }
  function sweep(par, o, t, dur) {
    par.setValueAtTime(o.f0, t);
    if (o.mid) par.exponentialRampToValueAtTime(o.mid, t + dur * (o.at || .5));
    if (o.f1) par.exponentialRampToValueAtTime(o.f1, t + dur);
  }
  function tone(t, dur, o) {
    var s = ctx.createOscillator(), g = out(o, t, dur), head = g; s.type = o.w || "sine"; sweep(s.frequency, o, t, dur);
    if (o.lp) { head = ctx.createBiquadFilter(); head.type = "lowpass"; head.frequency.value = o.lp; head.connect(g); }
    if (o.wob) { var l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = o.wob; lg.gain.value = o.f0 * .03; l.connect(lg); lg.connect(s.frequency); l.start(t); l.stop(t + dur + .05); }
    s.connect(head); s.start(t); s.stop(t + dur + .05);
  }
  function air(t, dur, o) {
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = out(o, t, dur);
    s.buffer = o.dark ? brown : white; s.loop = true; f.type = o.ft || "bandpass"; f.Q.value = o.q || .8; sweep(f.frequency, o, t, dur);
    s.connect(f); f.connect(g); s.start(t, Math.random() * 1.5); s.stop(t + dur + .05);
  }
  function boom(t, z, pan) {
    tone(t, .55 * z, {f0: 105, f1: 30, v: .75 * Math.min(1.1, z), pan: pan, far: .25});
    air(t, 1.15 * z, {ft: "lowpass", f0: 2200, mid: 420, at: .25, f1: 70, v: .6 * Math.min(1.1, z), pan: pan, far: .5});
    air(t, .16, {ft: "highpass", f0: 2200, v: .14 * z, pan: pan});
    for (var i = 0; i < 5 * z; i++) air(t + .18 + Math.random() * .6 * z, .05 + Math.random() * .06, {f0: 500 + Math.random() * 1600, q: 2, v: .05 + Math.random() * .05, pan: pan});
  }
  function drum(t, v) { tone(t, .85, {f0: 104, f1: 62, v: v, far: .5}); air(t, .09, {ft: "lowpass", f0: 900, f1: 200, v: v * .35}); }
  function horn(t, dur, fs, v) { fs.forEach(function (f) { [-1.5, 1.5].forEach(function (d) { tone(t, dur, {w: "sawtooth", f0: f + d * f / 440, v: v, a: .09, hold: dur * .45, lp: 1100, far: .45}); }); }); }
  function bell(t, f, v, dur, pan) { tone(t, dur || .6, {f0: f, v: v, pan: pan, far: .25}); tone(t, (dur || .6) * .5, {f0: f * 2.76, v: v * .28, pan: pan}); }
  function blip(t, f, v, dur, pan, wv) { tone(t, dur || .08, {w: wv || "triangle", f0: f, v: v, pan: pan}); }

  var LIB = {
    /* the day plays back */
    jet: function (t, o, p, k) { var d = Math.max(.7, o.d / 1000 + .5), q = [p - .35, p + .35].map(function (z) { return Math.max(-1, Math.min(1, z)); });
      air(t, d, {dark: 1, f0: 170, mid: 460, f1: 120, q: .7, v: .55, a: d * .35, pan: q, far: .2});
      air(t, d, {f0: 700, mid: 2300, f1: 500, q: 1.1, v: .085, a: d * .4, pan: q, far: .2});
      tone(t, d, {w: "sawtooth", f0: 64, mid: 98, f1: 55, lp: 320, v: .07, a: d * .35, pan: q}); },
    missile: function (t, o, p) { air(t, .5, {f0: 3400, f1: 600, q: .9, v: .3, pan: p, far: .2}); tone(t, .12, {f0: 210, f1: 80, v: .22, pan: p}); },
    sam: function (t, o, p) { tone(t, .28, {f0: 120, f1: 42, v: .45, pan: p, far: .2}); air(t, .75, {f0: 380, mid: 1500, f1: 2600, q: .8, v: .3, a: .03, pan: p, far: .3}); },
    bombs: function (t, o, p, k) { for (var i = 0; i < 3; i++) tone(t + i * .09 / k, .38, {f0: 1500 - i * 90, f1: 420, v: .1, a: .05, pan: p, far: .2}); },
    cruise: function (t, o, p) { tone(t, .5, {f0: 95, f1: 34, v: .5, pan: p, far: .3}); air(t, 1.2, {dark: 1, f0: 240, mid: 900, f1: 300, q: .6, v: .6, a: .05, pan: p, far: .3}); air(t, .9, {f0: 900, f1: 2800, q: .8, v: .14, a: .1, pan: p}); },
    boom: function (t, o, p) { boom(t, .75, p); },
    bigboom: function (t, o, p) { boom(t, 1.2, p); },
    miss: function (t, o, p) { air(t, .3, {f0: 1500, f1: 350, q: 1, v: .3, a: .02, pan: p, far: .2}); },
    count: function (t, o, p) { blip(t, 1500, .09, .035, p); },
    fall: function (t, o, p, k) { var d = Math.max(.4, o.d / 1000); tone(t, d, {f0: 880, f1: 150, v: .11, a: .1, hold: d * .6, wob: 7, pan: p}); air(t, d, {f0: 1500, f1: 300, q: .8, v: .1, a: .1, hold: d * .6, pan: p}); },
    splash: function (t, o, p) { tone(t, .3, {f0: 120, f1: 40, v: .4, pan: p}); air(t, .9, {f0: 1300, f1: 320, q: .5, v: .38, a: .01, pan: p, far: .3}); },
    guns: function (t, o, p, k) { for (var b = 0; b < 3; b++) for (var i = 0; i < 5; i++) { var g = t + (b * .5 + i * .078 + Math.random() * .012) / k; air(g, .06, {f0: 1500 + b * 260, q: .7, v: .3, a: .001, pan: p + (b % 2 ? .12 : -.12), far: .35}); tone(g, .04, {f0: 190, f1: 90, v: .16, pan: p}); } },
    refuel: function (t, o, p) { var d = o.d / 1000; air(t, d, {ft: "highpass", f0: 3200, v: .045, a: d * .3, hold: d * .4, pan: p}); [523, 659, 784].forEach(function (f, i) { blip(t + d * (.35 + i * .25), f, .1, .16, p); }); },
    chute: function (t, o, p) { var d = o.d / 1000, n = Math.max(2, Math.round(d / .12)); for (var i = 0; i < n; i++) air(t + i * .12, .12, {f0: 420 + (i % 2) * 160, q: .9, v: .1, a: .04, pan: p}); tone(t + d, .2, {f0: 130, f1: 50, v: .4, pan: p}); air(t + d, .12, {f0: 800, f1: 300, v: .14, pan: p}); },
    build: function (t, o, p, k) { [0, .16, .32].forEach(function (s) { tone(t + s / k, .14, {f0: 1240, v: .09, pan: p, far: .2}); tone(t + s / k, .1, {f0: 1873, v: .06, pan: p}); air(t + s / k, .03, {ft: "highpass", f0: 3000, v: .1, pan: p}); }); bell(t + .5 / k, 523, .13, .5, p); bell(t + .62 / k, 784, .13, .7, p); },
    arrive: function (t, o, p, k) { blip(t, 440, .12, .12, p); blip(t + .1 / k, 659, .12, .2, p); },
    points: function (t, o, p, k) { bell(t, 784, .17, .5, p); bell(t + .1 / k, 1175, .17, .8, p); },
    hurt: function (t, o, p, k) { blip(t, 392, .14, .14, p); blip(t + .13 / k, 294, .14, .22, p); },
    inject: function (t, o, p, k) { drum(t, .45); for (var i = 0; i < 3; i++) { blip(t + (.12 + i * .3) / k, 622, .13, .15); blip(t + (.27 + i * .3) / k, 466, .13, .15); } },
    silence: function (t, o, p) { tone(t, .7, {w: "sawtooth", f0: 420, f1: 38, lp: 900, v: .13, pan: p}); },
    /* sensors */
    radar: function (t, o, p) { tone(t, .9, {f0: 1190, f1: 1150, v: .16, a: .006, pan: p, far: .8}); },
    shutter: function (t, o, p) { air(t, .035, {ft: "highpass", f0: 3500, v: .3}); air(t + .09, .05, {ft: "highpass", f0: 2600, v: .25}); [0, .08, .16, .24].forEach(function (s) { blip(t + .24 + s, 1760, .04, .035); }); },
    lock: function (t) { for (var i = 0; i < 4; i++) blip(t + i * .09, 1320, .05, .045, 0, "square"); tone(t + .38, .3, {w: "square", f0: 1320, lp: 3000, v: .045, hold: .2}); },
    /* the staff's own actions */
    order: function (t) { air(t, .03, {f0: 2600, q: 1.5, v: .3}); blip(t, 880, .12, .07); },
    lockin: function (t) { tone(t, .1, {f0: 180, f1: 90, v: .3}); blip(t + .03, 659, .11, .09); blip(t + .12, 988, .11, .18); },
    yes: function (t) { blip(t, 659, .12, .1); blip(t + .09, 880, .12, .2); },
    no: function (t) { blip(t, 330, .13, .12); blip(t + .11, 247, .13, .2); },
    /* the match */
    day: function (t) { drum(t, .4); drum(t + .24, .5); horn(t + .24, 1.3, [147, 220, 294], .032); },
    hurry: function (t) { blip(t, 880, .13, .1); blip(t + .16, 880, .13, .14); },
    second: function (t) { blip(t, 1000, .13, .06); },
    win: function (t) { drum(t, .6); horn(t, .32, [196, 294], .05); horn(t + .3, .32, [262, 392], .05); drum(t + .6, .6); horn(t + .6, .4, [330, 494], .05); drum(t + .98, .75); horn(t + .98, 2.2, [262, 392, 523, 659], .042); },
    lose: function (t) { drum(t, .6); horn(t, .7, [262, 311], .042); horn(t + .62, .7, [233, 294], .042); horn(t + 1.24, 2, [196, 233, 294], .042); drum(t + 1.24, .6); }
  };
  return {
    master: master, has: function (n) { return !!LIB[n]; }, names: Object.keys(LIB),
    play: function (name, o, t) { o = o || {}; LIB[name](t == null ? ctx.currentTime + .01 : t, Object.assign({d: 1500}, o), o.x == null ? 0 : (Math.max(0, Math.min(1, o.x)) * 2 - 1) * .7, Math.max(1, o.k || 1)); }
  };
}

/* ---------- this page ---------- */
var ctx = null, K = null, lastAt = {}, ready = false;
/* a sound right after itself would only blur into one loud one */
var GAP = {jet: 900, boom: 70, bigboom: 90, count: 28, points: 110, order: 60, radar: 160, day: 900};
function on() { return !BENCH && !!S[KIND] && S.vol > 0; }
/* the context starts on the first click or key, never before: sounds asked for earlier are dropped, not saved up */
function wake() {
  if (!AC || !on()) return;
  try { if (!ctx) { ctx = new AC(); K = kit(ctx, S.vol); } if (ctx.state === "suspended") ctx.resume(); } catch (e) { ctx = K = null; }
}
function play(name, o) {
  if (!on() || !K || ctx.state !== "running" || document.hidden || !K.has(name)) return;
  var now = Date.now(); if (now - (lastAt[name] || 0) < (GAP[name] || 40)) return; lastAt[name] = now;
  try { K.play(name, o); } catch (e) {}
}
function level(v) { S.vol = Math.max(0, Math.min(1, v)); if (K) K.master.gain.setTargetAtTime(S.vol, ctx.currentTime, .02); }

/* ---------- the speaker button ---------- */
var CONE = '<path d="M4 9.5h3.6L12.5 5v14l-4.9-4.5H4z" fill="currentColor" stroke-width="1.6"/>';
var ICON = {on: CONE + '<path d="M15.8 9a4.4 4.4 0 0 1 0 6M18.6 6.4a8 8 0 0 1 0 11.2"/>', off: CONE + '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>'};
function draw(w) {
  var b = w.querySelector("button"), r = w.querySelector("input");
  b.setAttribute("aria-pressed", String(on())); b.setAttribute("aria-label", "Sound " + (on() ? "on" : "off"));
  b.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[on() ? "on" : "off"] + "</svg>";
  r.value = Math.round(S.vol * 100); r.style.setProperty("--v", r.value + "%");
}
function button() {
  var at = document.querySelector(".toolbar .gexit"); if (!AC || !at || BENCH) return;
  var w = document.createElement("div"); w.className = "sndw";
  w.innerHTML = '<button type="button" class="sndb"></button><label class="sndv"><span>Volume</span><input type="range" min="0" max="100" step="5" aria-label="Volume"></label>';
  at.insertAdjacentElement("afterend", w); draw(w);
  w.querySelector("button").addEventListener("click", function () { S[KIND] = !on(); if (S[KIND] && !S.vol) S.vol = .7; save(); wake(); if (K) level(S.vol); draw(w); play("yes"); });
  w.querySelector("input").addEventListener("input", function (e) { level(e.target.value / 100); S[KIND] = S.vol > 0; save(); wake(); draw(w); });
  w.querySelector("input").addEventListener("change", function () { play("yes"); });
}
if (root.document) {
  ["pointerdown", "keydown"].forEach(function (t) { document.addEventListener(t, wake, true); });
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", button); else button();
}
/* the order clock: two beeps at 30 seconds, then one a second for the last 10. ms: what is left, or null while it isn't running */
var was = null;
function clock(ms) {
  var s = ms == null ? null : Math.ceil(ms / 1000);
  if (s != null && was != null && s < was) { if (was > 30 && s <= 30 && s > 25) play("hurry"); else if (s <= 10 && s > 0) play("second"); }
  was = s;
}
/* a lock in and a confirmed approval sound the same on every screen */
var LOCKS = '[data-act="melock"],[data-act="modelock"],[data-act="loadlock"],[data-act="dlock"],[data-act="learn"],[data-act="p-lockfirst"],[data-act="p-lockperk"],[data-act="p-lock"]';
if (root.document) document.addEventListener("click", function (e) {
  var b = e.target.closest && e.target.closest("button"); if (!b || b.disabled) return;
  if (b.matches(LOCKS)) play("lockin"); else if (b.matches('[data-act="okconfirm"]')) play("yes");
}, true);
root.SFSound = {play: play, clock: clock, kit: kit, on: on};
})(typeof window !== "undefined" ? window : globalThis);
