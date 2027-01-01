/* Storm Front footage for the intro brief (Captain Russell, 24 Dec 2026: real in-game footage, not mock-ups).
   Plays the real game (a White Cell laptop and one seat's screen, both in one local browser) with scripted clicks,
   and films the seat's screen frame by frame, so the buttons and moves in the brief are the game's own.

     python3 -m http.server 8765          (from the folder that holds det250/)
     node tools/storm-front-footage/film.cjs            films every scene, 3 at a time
     node tools/storm-front-footage/film.cjs jfacc a3   films only those
     node tools/storm-front-footage/film.cjs --look a3  runs a scene fast, saving one picture per step to /tmp/ft

   Film again after a change to the game's screens. Needs Playwright and ffmpeg. Scenes are in scenes.cjs; each writes
   storm-front/brief/clips/<id>.mp4, its first picture <id>.jpg, and the time each step starts into clips.js. */
"use strict";
const fs = require("fs"), path = require("path"), { spawn, spawnSync } = require("child_process");
const { chromium } = require("playwright");
const SCENES = require("./scenes.cjs");
const BASE = process.env.SF_URL || "http://localhost:8765/det250/storm-front/";
const OUT = path.resolve(__dirname, "../../storm-front/brief/clips");
const W = 1366, H = 768, OW = 1600, OH = 900, FPS = 25, DT = 1000 / FPS;
/* every pause, click and cursor move in a scene lasts this much longer than written (Captain Russell, 26 Dec 2026: the clips went by too fast to follow) */
const FRAME = 19; // the strip around a planning map that holds its coordinates
const PACE = +process.env.PACE || 1.5;

/* in the page: a cursor that shows its clicks, and every CSS animation moved by the film's clock instead of real time */
function inPage() {
  const css = document.createElement("style");
  css.textContent = `#ftc{position:fixed;inset:auto;left:0;top:0;margin:0;padding:0;border:0;background:none;overflow:visible;width:0;height:0;pointer-events:none;color:inherit}
    #ftc svg{position:absolute;left:-3px;top:-2px;width:26px;height:26px;filter:drop-shadow(0 2px 3px rgba(0,0,0,.7))}
    #ftc i{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px 0 0 -22px;border-radius:50%;border:3px solid #f1be48;opacity:0}
    #ftm{position:fixed;inset:0;margin:0;padding:0;border:0;background:none;width:100vw;height:100vh;max-width:none;max-height:none;overflow:hidden;pointer-events:none}
    #ftm svg{position:absolute;inset:0;width:100%;height:100%}
    /* only what the step is about (Captain Russell, 25 Dec 2026): the map without its buttons and the inject card; names, ranges and the playback's words stay */
    .mapbtns,.mapkey,[data-act="p-pin"],.fxcard{visibility:hidden!important}
    html.ftg #sel{position:relative;z-index:60;transform:translate(var(--gx),var(--gy));height:var(--gh)!important;max-height:none!important;min-height:0!important;align-self:start;overflow:auto;scrollbar-width:none;box-shadow:0 0 0 1px #34343c,0 10px 30px rgba(0,0,0,.6)}
    html.ftg #staff.fts{position:relative;z-index:61;transform:translate(var(--gx),var(--sy))}
    html.ftg .mapscroll .fxcap{translate:0 var(--cy);padding-left:calc(var(--pad) + 10px)} html.ftg .mapscroll .fxday{margin-left:calc(var(--pad) / 2)}
    html.ftp .pside{transform:translateX(var(--px))} html.ftp .pside:not(:has(*)){visibility:hidden} html.ftp .prbar{transform:translate(var(--px),var(--py));background:none!important;border:0!important;box-shadow:none!important}
    html.ftp .tpanel{transform:translateX(var(--qx))} html.ftp .pintro{display:none} html.ftp .d1force,html.ftp .prbar > :not(button){visibility:hidden} html.ftp .prbar button{box-shadow:0 0 0 14px #1a1a20}
    /* a day's playback ends on the map: no Day N done card, which read as part of the lesson (Captain Russell, 26 Dec 2026) */
    .fxday,.mapscroll:has(.fxday) .fxcap{visibility:hidden!important}
    #aar section[data-ft]{max-width:660px}
    .moecs{grid-template-columns:1fr 1fr!important}.awfig [aria-pressed="false"]{display:none!important}
    #ftc b{position:absolute;left:24px;top:14px;white-space:nowrap;font:800 13px system-ui,sans-serif;color:#16161a;background:#fff;border-radius:999px;padding:3px 9px;opacity:0}`;
  document.head.appendChild(css);
  const c = document.createElement("div"); c.id = "ftc"; c.setAttribute("popover", "manual");
  c.innerHTML = '<i></i><b></b><svg viewBox="0 0 24 24"><path d="M4 2v18l4.6-4.2 3.1 6.6 3-1.4-3.1-6.5H18z" fill="#fff" stroke="#111" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  /* the mask: everything outside the shown boxes is one plain color. The picture over it is the last shot, which dissolves into the new one */
  const m = document.createElement("div"); m.id = "ftm"; m.setAttribute("popover", "manual"); m.innerHTML = '<svg><mask id="ftk"><rect width="100%" height="100%" fill="#fff"/><path fill="#000"/></mask><rect width="100%" height="100%" fill="#14161d" mask="url(#ftk)" class="k"/></svg><img alt="" style="position:absolute;max-width:none;display:none">';
  document.body.appendChild(m); m.showPopover();
  document.body.appendChild(c); c.showPopover();
  /* a picture redrawn by a click is in the very next frame, never a blank box first */
  const sync = r => { if (r.nodeName === "IMG") r.decoding = "sync"; else if (r.querySelectorAll) r.querySelectorAll("img").forEach(e => { e.decoding = "sync"; }); };
  sync(document); new MutationObserver(l => l.forEach(q => q.addedNodes.forEach(sync))).observe(document.documentElement, { childList: true, subtree: true });
  let holes = [], cs = 1;
  const find = s => { const i = s.indexOf(" >> "), l = [...document.querySelectorAll(i < 0 ? s : s.slice(0, i))].filter(e => e.getClientRects().length); return i < 0 ? l[0] : l.find(e => (e.innerText + " " + (e.title || "") + " " + (e.getAttribute("aria-label") || "")).includes(s.slice(i + 4))); };
  const mask = () => {
    let d = "";
    if (holes.length) { 
      holes.forEach(([q, p]) => { const e = find(q); if (!e) return; const b = e.getBoundingClientRect(), x = b.left - p, y = b.top - p, w = b.width + 2 * p, h = b.height + 2 * p, r = 8; d += `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}z`; }); }
    m.querySelector("path").setAttribute("d", d); m.querySelector(".k").style.display = holes.length ? "" : "none";
  };
  let top = "", rip = 1, msg = 1; const seen = new WeakSet();
  window.FT = {
    cur(x, y) { c.style.transform = `translate(${x}px,${y}px) scale(${cs})`; c.style.transformOrigin = "0 0"; },
    holes(h, k) { holes = h; cs = k; mask(); },
    shift(x, y) { [document.body, ...document.querySelectorAll("dialog[open]")].forEach(e => { e.style.transform = x || y ? `translate(${x}px,${y}px)` : ""; }); },
    ghost(src) { const e = m.querySelector("img"); e.src = src; return e.decode(); },
    ghostAt(o, b) { const e = m.querySelector("img"); e.style.display = o > 0 ? "" : "none"; e.style.opacity = o; e.style.left = b[0] + "px"; e.style.top = b[1] + "px"; e.style.width = b[2] + "px"; e.style.height = b[3] + "px"; },
    vars(cls, v) { const r = document.documentElement; ["ftg", "ftp"].forEach(k => r.classList.toggle(k, k === cls)); Object.entries(v).forEach(([k, n]) => r.style.setProperty(k, n + "px")); },
    hide(v) { c.style.visibility = v ? "hidden" : ""; },
    click(right) { rip = 0; if (right) { c.querySelector("b").textContent = "Right click"; msg = 0; } },
    tick(ms) {
      /* stay above a dialog that opened since the last frame */
      const now = [...document.querySelectorAll("dialog[open]")].map(d => d.id || d.className).join();
      if (now !== top) { top = now; m.hidePopover(); m.showPopover(); c.hidePopover(); c.showPopover(); }
      rip = Math.min(1, rip + ms / 450); msg = Math.min(1, msg + ms / 1300);
      const i = c.querySelector("i"), b = c.querySelector("b");
      i.style.opacity = rip < 1 ? 1 - rip : 0; i.style.transform = `scale(${.3 + rip})`;
      b.style.opacity = msg < 1 ? Math.min(1, (1 - msg) * 3) : 0;
      mask();
      document.getAnimations().forEach(a => {
        const t = a.effect && a.effect.getComputedTiming(); if (!t) return;
        if (!seen.has(a)) { seen.add(a); a.pause(); a.currentTime = 0; return; }
        if (a.playState === "finished" || a.playState === "idle") return;
        if (a.playState === "running") a.pause();
        const n = (a.currentTime || 0) + ms;
        if (n >= t.endTime) a.finish(); else a.currentTime = n;
      });
    }
  };
}

/* frames a dissolve and a camera move take */
const DISS = 11, GLIDE = 24;
const ease = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

async function shoot(id, look) {
  const sc = SCENES[id]; if (!sc) throw new Error("No scene " + id);
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: W, height: H } });
  const errs = [];
  /* the same match every time it is filmed */
  await c.addInitScript(([sp, seed]) => {
    localStorage["d250-storm-front-speed"] = sp; let a = seed;
    Math.random = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }, [String(sc.speed || 1), +process.env.SEED || sc.seed || 7]);
  const host = await c.newPage(); host.on("pageerror", e => errs.push("host " + e.stack));
  host.on("console", m => { if (/^LUCK/.test(m.text())) console.log(id, m.text()); });
  const real = ms => new Promise(r => setTimeout(r, ms));
  const act = a => host.evaluate(q => { const e = document.querySelector('[data-act="' + q + '"]'); if (!e || e.disabled) return false; e.click(); return true; }, a);
  await host.goto(BASE + (sc.solo ? "" : "host/?local=1")); await real(500);
  const code = await host.evaluate(() => (document.body.innerHTML.match(/room=([A-Z]{4})/) || [])[1]);
  const p = await c.newPage(); p.on("pageerror", e => errs.push("seat " + e.message));
  const url = sc.solo ? BASE + sc.solo : BASE + "play/?local=1&room=" + code + "&cid=film&name=" + encodeURIComponent(sc.name || "You") + "&seat=" + encodeURIComponent((sc.seats || []).map(s => "usa:" + s).join());
  if (!sc.late && !sc.solo) { await p.goto(url); await real(500); }
  await act("tp-on"); await real(200);
  await act("plan"); await real(500);
  if (!sc.planning && !sc.solo) { await act("start"); await real(100); await act("start"); await real(400); }
  /* real days played by the computer staffs first, so charts and the debrief have a match behind them */
  const skip = () => Promise.all((sc.late ? [host] : [host, p]).map(x => x.evaluate(() => { const e = document.querySelector('[data-fx="skip"]'); if (e) e.click(); })));
  for (let d = 0; d < (sc.days || 0); d++) {
    await act("resolve"); await real(250);
    for (let k = 0; k < 20; k++) { await skip(); await real(150); if (!(await host.evaluate(() => document.querySelector("#aar").hidden)) || await act("start")) break; }
    await real(150);
  }
  /* the scene's own situation, written into the White Cell's saved match */
  const stage = async fn => {
    await host.evaluate(([src, kit]) => {
      const K = "d250-storm-front-host-v1", M = JSON.parse(localStorage[K]);
      (0, eval)("({" + src + "})").stage(M, window.SFEngine, (0, eval)("(" + kit + ")")(M, window.SFEngine));
      /* an island belongs to the side whose Outpost the scene put on it */
      SFEngine.SCENARIO.islands.forEach(i => { M.game.islands[i.id].holder = SFEngine.islandOwner(M.game, i); });
      const s = JSON.stringify(M); localStorage[K] = s; addEventListener("pagehide", () => { localStorage[K] = s; }); addEventListener("beforeunload", () => { localStorage[K] = s; });
    }, [fn.toString(), SCENES.__kit.toString()]);
    await host.reload(); await real(500);
  };
  if (sc.stage && !sc.planning) await stage(sc.stage);
  await host.clock.install(); await p.clock.install();
  if (!sc.solo) await host.reload(); await real(400); await p.goto(url); await real(300);
  for (let i = 0; i < 12; i++) { await host.clock.runFor(300); await p.clock.runFor(300); await real(60); }
  /* stop both clocks at the same moment, with the day's clock where the scene wants it (sc.left, seconds) */
  const T = sc.solo ? await p.evaluate(() => Date.now() + 1500) : await host.evaluate(l => { const d = (JSON.parse(localStorage["d250-storm-front-host-v1"]) || {}).deadline; return Math.max(l && d ? d - l * 1000 : 0, Date.now() + 1500); }, sc.left || 0);
  await host.clock.pauseAt(Math.max(T, await host.evaluate(() => Date.now() + 100))); await p.clock.pauseAt(T); await real(200);
  if (sc.ready) { await sc.ready(p); for (let i = 0; i < 5; i++) { await host.clock.runFor(300); await p.clock.runFor(300); await real(40); } }
  await p.evaluate(inPage); await p.evaluate(([x, y]) => FT.cur(x, y), [W / 2, H * .62]);

  const cdp = await c.newCDPSession(p);
  let ff = null, frames = 0, t = 0, on = false; const cues = [];
  if (!look) {
    fs.mkdirSync(OUT, { recursive: true });
    ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", String(FPS), "-i", "-", "-c:v", "libx264", "-preset", "slow", "-crf", "28", "-tune", "animation", "-g", "50", "-pix_fmt", "yuv420p", "-movflags", "+faststart", path.join(OUT, id + ".mp4")], { stdio: ["pipe", "inherit", "inherit"] });
  }
  let cam = [0, 0, W, H], pos = [W / 2, H * .62];
  /* the shot on screen: how far the page is slid, the panes' places (cls, vars), what is shown and the cursor's size */
  let shot = { shift: [0, 0], cls: "", vars: {}, keys: [], cs: 1 };
  /* the last shot's picture while it dissolves (o: how much of it is left; at: where it lies), and whether frames are being kept */
  let ghost = null, off = false;
  /* the clip box counts from the top of the page, not of the window, so a scrolled page needs its scroll added */
  const snap = async (q) => { const sy = await p.evaluate(() => window.scrollY); return Buffer.from((await cdp.send("Page.captureScreenshot", { format: "jpeg", quality: q || 90, clip: { x: cam[0], y: cam[1] + sy, width: cam[2], height: cam[3], scale: OW / cam[2] }, captureBeyondViewport: false })).data, "base64"); };
  const frame = async () => {
    await host.clock.runFor(DT); await p.clock.runFor(DT);
    await p.evaluate(ms => FT.tick(ms), DT);
    if (!on || off) return;   /* the clip starts at its first shot */
    if (ghost) { ghost.o -= 1 / DISS; await p.evaluate(([o, b]) => FT.ghostAt(o, b), [Math.max(0, ghost.o), [ghost.at[0] + shot.shift[0] - ghost.shift[0], ghost.at[1] + shot.shift[1] - ghost.shift[1], ghost.at[2], ghost.at[3]]]); if (ghost.o <= 0) ghost = null; }
    if (ff) { const im = await snap(); if (!frames) fs.writeFileSync(path.join(OUT, id + ".jpg"), im); if (!ff.stdin.write(im)) await new Promise(r => ff.stdin.once("drain", r)); }
    frames++; t += DT / 1000;
  };
  /* what a scene can do */
  const F = {
    p, host, act, code,
    /* pick the day's dice: of 400 seeds, the one that goes best for the USA (the clip shows what a good plan does) */
    luck: () => host.evaluate(() => {
      const E = window.SFEngine, real = E.resolve;
      E.resolve = (game, orders) => {
        let best = -1e9, out = null;
        for (let i = 1; i <= 300; i++) {
          const g = JSON.parse(JSON.stringify(game)); g.seed = "f" + i;
          const r = real(g, orders), units = Object.values(r).find(x => x && x.units).units;
          const n = r.events.reduce((a, e) => a + (e.hit ? (e.side === "usa" ? 1 : -2) : 0), 0) + game.units.reduce((a, u) => { const v = units.find(x => x.id === u.id); return a + (v && v.alive ? 0 : u.side === "usa" ? -5 : 4); }, 0);
          if (n > best) { best = n; out = r; }
        }
        E.resolve = real; console.log("LUCK " + best + " " + out.events.map(e => e.k + (e.hit != null ? ":" + e.side + ":" + e.hit : "")).join(" ")); return out;
      };
    }),
    /* a planning scene's own situation once the match has started, set up while nothing is filmed (F.hold(true) first) */
    async restage() {
      await stage(sc.stage); await p.evaluate(() => document.documentElement.classList.remove("ftp"));
      for (let i = 0; i < 25; i++) { await host.clock.runFor(300); await p.clock.runFor(300); await real(60); }
    },
    /* pictures on screen loaded and drawn */
    async pics() {
      for (let i = 0; i < 40 && await p.evaluate(() => [...document.images].some(e => e.getClientRects().length && !e.complete)); i++) await real(50);
      await p.evaluate(() => { document.activeElement && document.activeElement.blur(); return Promise.race([Promise.all([...document.images].filter(e => e.getClientRects().length).map(e => e.decode().catch(() => 0))), new Promise(r => { const c = new MessageChannel(), t = performance.now(); let n = 0; c.port1.onmessage = () => { if (++n > 2e5) r(); else c.port2.postMessage(0); }; c.port2.postMessage(0); })]); });
      await snap(); await real(150);
    },
    /* keep the picture as it is now, to dissolve into whatever comes next. freeze: film nothing until the next shot (or F.go) */
    async hold(freeze) {
      if (!on || off) return;
      await p.evaluate(() => FT.hide(true)); const im = await snap(95); await p.evaluate(() => FT.hide(false));
      ghost = { o: 1, at: cam.slice(), shift: shot.shift.slice() };
      await p.evaluate(s => FT.ghost(s), "data:image/jpeg;base64," + im.toString("base64")); await p.evaluate(b => FT.ghostAt(1, b), ghost.at);
      off = !!freeze;
    },
    go() { off = false; },
    /* to the next shot with no cut (Captain Russell, 27 Dec 2026: the jumps were jarring). When something stays on screen the camera glides there
       and the panes slide to their new places; between two different screens the old picture dissolves into the new one */
    async to(n, o) {
      if (!on) { ghost = null; on = true; await F.set(n, n, 1); cam = n.cam; pos = n.cur; await p.evaluate(([x, y]) => FT.cur(x, y), pos); shot = n; return; }
      const a = Object.assign({ cam: cam.slice() }, shot), p0 = pos.slice(), c = n.cam, same = n.keys.some(k => a.keys.includes(k)) && !(a.cls && n.cls && a.cls !== n.cls);
      off = false;
      if (!same) { ghost.at = c.slice(); ghost.shift = n.shift.slice(); shot = n; cam = c; pos = n.cur; await F.set(n, n, 1); await p.evaluate(([x, y]) => FT.cur(x, y), pos); for (let i = 0; i < DISS; i++) await frame(); return; }
      const inside = p0[0] > c[0] + 20 && p0[0] < c[0] + c[2] - 40 && p0[1] > c[1] + 20 && p0[1] < c[1] + c[3] - 40, p1 = inside ? p0 : n.cur;
      const mix = (x, y, k) => x + (y - x) * k;
      for (let i = 1; i <= GLIDE; i++) {
        const k = ease(i / GLIDE);
        cam = a.cam.map((v, j) => mix(v, c[j], k)); shot = Object.assign({}, n, { shift: a.shift.map((v, j) => mix(v, n.shift[j], k)) });
        pos = p0.map((v, j) => mix(v, p1[j], k)); await F.set(a, n, k); await p.evaluate(([x, y]) => FT.cur(x, y), pos); await frame();
      }
      shot = n; await F.set(n, n, 1);
    },
    /* the page part way from shot a to shot n */
    async set(a, n, k) {
      const mix = (x, y) => x + (y - x) * k, cls = k < 1 ? n.cls || a.cls : n.cls, v = {};
      Object.keys(n.cls ? n.vars : a.vars).forEach(q => { v[q] = !n.cls ? a.vars[q] : a.cls === n.cls && q in a.vars ? mix(a.vars[q], n.vars[q]) : n.vars[q]; });
      await p.evaluate(([cls, v, sh, h, cs]) => { FT.vars(cls, v); FT.shift(...sh); FT.holes(h, cs); }, [cls, v, a.shift.map((q, j) => mix(q, n.shift[j])), n.holes, mix(a.cs, n.cs)]);
    },
    log: (...a) => console.log(id, t.toFixed(1), ...a),
    cue(n) { cues.push([+t.toFixed(2), n]); },
    /* exact: this many seconds, whatever the pace (a wait timed to the playback) */
    async wait(s, exact) { for (let i = 0; i < Math.round(s * (exact || s < .2 ? 1 : PACE) * FPS); i++) await frame(); if (look && s >= .8) { F.n = (F.n || 0) + 1; fs.writeFileSync("/tmp/ft/" + id + "-" + String(F.n).padStart(2, "0") + ".jpg", await snap(80)); } },
    async until(fn, max) { for (let i = 0; i < (max || 60) * FPS; i++) { if (i % 5 === 0 && await p.evaluate(fn)) return true; await frame(); } F.log("gave up waiting for", String(fn)); return false; },
    /* play the day out, then hold on the finished map for this many seconds (it stops before the Day N done card) */
    async day(hold) { await F.until(() => !SFFX.busy() || document.querySelector(".fxday"), 90); await F.wait(hold == null ? 1 : hold); },
    /* [x, y] of a cell, a point, or an element (a selector, or a function run in the page that returns one) */
    async at(q) {
      const r = await F.box(q); return [r[0] + r[2] / 2, r[1] + r[3] / 2];
    },
    async box(q) {
      if (Array.isArray(q)) return q.length === 4 ? q : p.evaluate(([x, y]) => {
        const e = document.querySelector('#map [data-x="' + x + '"][data-y="' + y + '"]') || document.querySelector('#map [data-c="' + x + "," + y + '"]'); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }, q);
      const h = typeof q === "function" ? await p.evaluateHandle(q) : await p.evaluateHandle(s => {
        const i = s.indexOf(" >> "); const l = [...document.querySelectorAll(i < 0 ? s : s.slice(0, i))].filter(e => e.getClientRects().length); return i < 0 ? l[0] : l.find(e => (e.innerText + " " + (e.title || "") + " " + (e.getAttribute("aria-label") || "")).includes(s.slice(i + 4))); }, q);
      const r = await h.evaluate(e => { if (!e) return null; e.scrollIntoView({ block: "nearest" }); const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; });
      if (!r) throw new Error(id + ": nothing on screen for " + q);
      return r;
    },
    async move(q, s) {
      const to = await F.at(q), a = pos.slice(), n = Math.max(6, Math.round((s || .7) * PACE * FPS));
      for (let i = 1; i <= n; i++) { const k = ease(i / n); pos = [a[0] + (to[0] - a[0]) * k, a[1] + (to[1] - a[1]) * k]; await p.evaluate(([x, y]) => FT.cur(x, y), pos); await p.mouse.move(pos[0], pos[1]); await frame(); }
    },
    async click(q, s) { await F.move(q, s); await F.press("left"); },
    /* a click that changes the screen, with the next shot right after it: what it opens dissolves in while the camera moves */
    async open(q, s) {
      await F.move(q, s); await F.wait(.16); await F.hold(true); await p.mouse.click(pos[0], pos[1]); await real(40);
      for (let i = 0; i < 10; i++) await frame();
      await p.evaluate(() => FT.click());
    },
    async rclick(q, s) { await F.move(q, s); await F.press("right"); },
    /* what a click changes dissolves in too, so nothing on screen jumps */
    async press(btn) { await F.wait(.16); await F.hold(); await p.evaluate(r => FT.click(r), btn === "right"); await p.mouse.click(pos[0], pos[1], { button: btn }); await real(40); await F.wait(.3); },
    /* go to only this: a map area [x0, y0, x1, y1] in cells, or one element or a list of them, with everything else masked.
       o: pad (px), min (narrowest picture, px), cur (where the cursor waits, 0 to 1), top (a tall element's first px only) */
    async show(q, o) {
      o = o || {}; const area = Array.isArray(q) && q.length === 4 && typeof q[0] === "number", pad = o.pad == null ? 14 : o.pad;
      if (on && !off && !(ghost && ghost.o === 1)) await F.hold();
      await p.evaluate(() => { FT.shift(0, 0); document.documentElement.classList.remove("ftg"); });
      const list = area ? [] : [].concat(q); let r;
      if (area) r = await F.cells(...q);
      else { const b = []; for (const e of list) { const v = await F.box(e), k = o.frame === e ? FRAME : 0; b.push([v[0] - k, v[1] - k, v[2] + 2 * k, v[3] + 2 * k]); } const x = Math.min(...b.map(v => v[0])), y = Math.min(...b.map(v => v[1])); r = [x, y, Math.max(...b.map(v => v[0] + v[2])) - x, Math.max(...b.map(v => v[1] + v[3])) - y]; if (o.top) r[3] = Math.min(r[3], o.top); r = [r[0] - pad, r[1] - pad, r[2] + 2 * pad, r[3] + 2 * pad]; }
      const w = area ? Math.min(r[2], r[3] * W / H) : Math.max(r[2], r[3] * W / H, o.min || 420), h = w * H / W;
      const c = [r[0] + r[2] / 2 - w / 2, r[1] + r[3] / 2 - h / 2, w, h];
      /* a box at the window's edge: slide the page so it sits in the middle of the picture */
      const dx = area ? 0 : Math.max(0, -c[0]) - Math.max(0, c[0] + w - W), dy = area ? 0 : Math.max(0, -c[1]) - Math.max(0, c[1] + h - H);
      c[0] += dx; c[1] += dy;
      /* pictures that just came on screen finish loading before the shot starts */
      await F.pics();
      const at = o.cur || [.7, .8];
      await F.to({ cam: c, shift: [dx, dy], cls: o.cls || "", vars: o.vars || {}, keys: area ? [".mapscroll"] : list, holes: area ? [[".mapscroll", 0]] : list.map(e => [e, o.frame === e ? FRAME : o.gap == null ? 6 : o.gap]), cs: w / W * 1.7, cur: [c[0] + w * at[0], c[1] + h * at[1]] });
    },
    /* the game shot: the detail pane beside the map, together in one picture (Captain Russell, 25 Dec 2026: a button stays with
       its cards, and an order with what it does on the map). The pane slides over the map's far left, up to column x0, so both are large;
       y is the first row of the map in the picture */
    async game(o) {
      o = o || {}; const x0 = o.x0 == null ? 4 : o.x0, y0 = o.y == null ? 1 : o.y;
      if (on && !off && !(ghost && ghost.o === 1)) await F.hold();
      await p.evaluate(() => { FT.shift(0, 0); document.documentElement.classList.remove("ftg"); });
      const S = "#sel", s = await F.box(S), a = await F.cells(x0, 0, 15, 13), ms = await F.box(".mapscroll"), g = 8;
      const hd = o.head ? await F.box(".scorewrap") : null, st = o.staff ? await F.box("#staff") : null;
      /* whole: the pane stands beside the whole map instead of over its left side */
      if (o.whole) { a[0] = ms[0]; a[2] = ms[2]; }
      let w = s[2] + a[2] + 2 * g, h = w * H / W;
      if (o.whole) { const need = ms[3] + (hd ? ms[1] - hd[1] : 0) + 2 * g; if (h < need) { h = need; w = h * W / H; } }
      /* the map's edge with its coordinates is in the picture too, on the right and above the first rows */
      else { a[2] = ms[0] + ms[2] - a[0]; w = s[2] + a[2] + 2 * g; h = w * H / W; }
      const x = a[0] - s[2] - g;
      const y = hd ? hd[1] - g : o.whole ? ms[1] - g : y0 < 2 ? ms[1] : Math.min((await F.box([x0, y0]))[1], ms[1] + ms[3] - h);
      const pt = (hd ? ms[1] : y + g) + (st ? st[3] + 8 : 0);
      await p.evaluate(v => document.querySelector("#staff").classList.toggle("fts", v), !!st);
      const c = [x - g - (o.whole ? (w - s[2] - a[2] - 2 * g) / 2 : 0), y, w, h], at = o.cur || [.62, .85];
      await F.pics();
      await F.to({ cam: c, shift: [0, 0], cls: "ftg", vars: { "--gx": x - s[0], "--gy": pt - s[1], "--gh": y + h - g - pt, "--sy": st ? y + g - st[1] : 0, "--pad": Math.max(0, x + s[2] - ms[0]), "--cy": Math.max(0, y - ms[1]) }, keys: [".mapscroll", "#sel"],
        holes: [[".mapscroll", 0], ["#sel", 0], [".scorewrap", 0], ["#staff", 0]].filter((q, i) => i < 2 || (i === 2 ? hd : st)), cs: w / W * 1.7, cur: [c[0] + w * at[0], c[1] + h * at[1]] });
    },
    /* a planning step: what its middle shows, its choices and its one button, drawn together. pane: the detail pane at the left too. */
    /* low: leave the button where it is, for a step whose cards grow down to it */
    async plan(mid, o) {
      o = o || {};
      const set = v => p.evaluate(v => { const r = document.documentElement; r.classList.toggle("ftp", !!v); if (v) ["--px", "--py", "--qx"].forEach((k, i) => r.style.setProperty(k, v[i] + "px")); }, v);
      if (on && !off && !(ghost && ghost.o === 1)) await F.hold();
      await p.evaluate(() => FT.shift(0, 0)); await set([0, 0, 0]);
      const t = await F.box(".pstd > .tpanel"), m = await F.box(mid), fr = await p.evaluate(q => !!document.querySelector(q + " .coords"), mid);
      if (fr) { m[0] -= FRAME; m[1] -= FRAME; m[2] += 2 * FRAME; m[3] += 2 * FRAME; }
      const d = await F.box(".pside"), b = await F.box(".prbar button");
      const bottom = Math.max(m[1] + m[3], d[1] + d[3] + 12 + b[3]);
      const v = [Math.min(0, m[0] + m[2] + 16 - d[0]), o.low ? 0 : Math.min(0, bottom - b[1] - b[3]), Math.max(0, m[0] - 16 - t[0] - t[2])];
      await set(v);
      await F.show([mid, ".pside", ".prbar button"].concat(o.pane ? [".pstd > .tpanel"] : []), Object.assign({ cur: [.8, .9], cls: "ftp", vars: { "--px": v[0], "--py": v[1], "--qx": v[2] }, frame: fr ? mid : "" }, o));
    },
    async scroll(q, dy, s) { const n = Math.round((s || 1.2) * FPS), y0 = await p.evaluate(q => (q ? document.querySelector(q) : document.scrollingElement).scrollTop, q); for (let i = 1; i <= n; i++) { await p.evaluate(([q, y]) => { (q ? document.querySelector(q) : document.scrollingElement).scrollTop = y; }, [q, y0 + dy * ease(i / n)]); await frame(); } },
    txt: q => p.evaluate(q => { const e = document.querySelector(q); return e ? e.innerText.replace(/\s*\n\s*/g, " | ") : "none"; }, q),
    async cells(x0, y0, x1, y1) { const a = await F.box([x0, y0]), b = await F.box([x1, y1]); return [a[0], a[1], b[0] + b[2] - a[0], b[1] + b[3] - a[1]]; }
  };
  try { await sc.play(F); }
  catch (e) { errs.push(e.stack); fs.writeFileSync("/tmp/ft/" + id + "-FAIL.jpg", await snap(80)); }
  if (ff) { ff.stdin.end(); await new Promise(r => ff.on("close", r)); }
  await b.close();
  console.log(id, t.toFixed(1) + " s", JSON.stringify(cues), errs.length ? "ERRORS " + errs.join("\n") : "ok");
  return { id, len: +t.toFixed(2), cues, bad: errs.length };
}

/* A scene's `join` puts parts of other clips before or after its own footage, with a dissolve between them: each part is
   [clip, first mark, last mark (0: to the end), seconds cut off its end]. It runs once everything asked for is filmed;
   --join does only this, for a clip whose own footage hasn't changed. */
const FADE = .4;
function join(id, all) {
  const me = all[id], q = SCENES[id].join; if (me.joined) throw new Error(id + " is joined already: film it again first");
  const part = ([k, a, b, cut]) => { const c = all[k], at = n => c.cues.find(v => v[1] === n)[0], from = at(a) + .2; return { k, from, to: (b ? at(b) : c.len) - cut }; };
  const own = { k: id, from: 0, to: me.len, own: true }, list = [].concat((q.before || []).map(part), own, (q.after || []).map(part));
  const cues = [], f = []; let t = 0, n = 0, last = "";
  list.forEach((c, i) => {
    const len = c.to - c.from, at = i ? t - FADE : 0;
    f.push("[" + i + ":v]trim=" + c.from.toFixed(2) + ":" + c.to.toFixed(2) + ",setpts=PTS-STARTPTS,fps=" + FPS + ",settb=AVTB[p" + i + "]");
    if (i) { f.push("[" + last + "][p" + i + "]xfade=transition=fade:duration=" + FADE + ":offset=" + at.toFixed(2) + "[x" + i + "]"); last = "x" + i; } else last = "p0";
    (c.own ? me.cues.map(v => v[0]) : [0]).forEach(v => cues.push([+(at + v).toFixed(2), ++n])); t = at + len;
  });
  const out = path.join(OUT, id + ".mp4"), tmp = path.join(OUT, id + ".join.mp4"), run = a => { const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...a], { stdio: "inherit" }); if (r.status) throw new Error("ffmpeg failed on " + id); };
  run([...list.flatMap(c => ["-i", path.join(OUT, c.k + ".mp4")]), "-filter_complex", f.join(";"), "-map", "[" + last + "]", "-c:v", "libx264", "-preset", "slow", "-crf", "26", "-tune", "animation", "-g", "50", "-pix_fmt", "yuv420p", "-movflags", "+faststart", tmp]);
  fs.renameSync(tmp, out); run(["-i", out, "-frames:v", "1", "-q:v", "3", path.join(OUT, id + ".jpg")]);
  Object.assign(me, { len: +t.toFixed(2), cues, joined: true }); console.log(id, "joined", me.len + " s", JSON.stringify(cues));
}

(async () => {
  const look = process.argv.includes("--look"), only = process.argv.includes("--join"), ids = process.argv.slice(2).filter(a => a[0] !== "-");
  const list = ids.length ? ids : Object.keys(SCENES), res = {}; let i = 0, bad = 0;
  fs.mkdirSync("/tmp/ft", { recursive: true });
  await Promise.all([0, 1, 2].map(async () => { while (!only && i < list.length) { const k = list[i++], r = await shoot(k, look).catch(e => { console.log(k, "FAILED", e.stack); return { id: k, bad: 1 }; }); bad += r.bad; res[r.id] = { len: r.len, cues: r.cues }; } }));
  if (!look) {
    const f = path.join(OUT, "clips.js"), old = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8").replace(/^[^{]*/, "").replace(/;\s*$/, "")) : {};
    const all = Object.assign(old, res), v = Date.now().toString(36);
    list.filter(k => all[k] && SCENES[k].join).forEach(k => join(k, all));
    list.forEach(k => { all[k].v = v; });
    fs.writeFileSync(f, "/* written by tools/storm-front-footage/film.cjs: each clip's length and [seconds, step] marks */\nwindow.SF_CLIPS = {\n" + Object.keys(SCENES).filter(k => all[k]).map(k => JSON.stringify(k) + ": " + JSON.stringify(all[k])).join(",\n") + "\n};\n");
  }
  process.exit(bad ? 1 : 0);
})();
