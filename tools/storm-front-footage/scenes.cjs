/* The brief's scenes: for each clip, who plays (seats), the situation on the board (stage) and what they do (play).
   Everything on screen is the real game; only the situation is set up so a clip can show its point in half a minute.
   F (film.cjs): game (the detail pane beside the map), show (a list of elements, everything else masked), open (a click whose next shot follows at once), click / rclick / move to a cell [x, y] or an element ("selector >> text"), wait, cue(step).
   A role's steps are the jobs that seat holds, not a sequence to follow (Captain Russell, 27 Dec 2026).
   Options: solo (a page of its own, no White Cell or seat), planning (stay in the planning room), ready (run on the seat page just before filming), days (real days played first), seed, speed (the day's playback, 1x unless set). */
"use strict";
/* set-up helpers, run in the White Cell's page */
function kit(M, E) {
  const g = M.game;
  return {
    clear() { g.cyber = null; g.units = []; g.buildings = []; g.known = { usa: {}, china: {} }; },
    day(n) {
      g.turn = n; M.events = []; M.phase = "orders"; M.deadline = Date.now() + 172000; M.left = null; g.satNow = { usa: null, china: null };
      g.perks = { north: "capital", center: "lab", south: "ground" };
      const none = { units: {}, sat: null, sat2: null, mainEffort: null, meLock: false, posture: {}, buy: [], buyA2: [], buyA3: [], buyMob: [], buyJ: [], buyA5: [], reload: [], mark: [], approve: {}, branch: null };
      ["usa", "china"].forEach(s => { M.drafts[s] = JSON.parse(JSON.stringify(none)); M.requests[s] = []; });
    },
    u: (side, type, x, y, extra) => E.addUnit(g, side, type, x == null ? null : [x, y], extra),
    out: (side, x, y) => E.addOutpost(g, side, x, y),
    /* a standing building on its own tile near the Main Base (Captain Russell, 27 Dec 2026), on the first free tile the engineers could use, farthest from the front */
    b(side, kind, at) {
      const free = (x, y) => !g.units.some(u => u.x === x && u.y === y);
      const c = at || E.siteCells(g, side, kind).filter(c => free(...c)).sort((p, q) => (q[0] - p[0]) * (side === "usa" ? 1 : -1) || p[1] - q[1])[0];
      const b = E.addBuilding(g, side, kind, c[0], c[1], side === "usa" ? "usa-main" : "cn-main"); b.built = 0; return b;
    },
    order(side, u, o) { M.drafts[side].units[u.id] = o; },
    vp(a, b) { g.vp = { usa: a, china: b }; }, supply(n) { g.supply.usa = n; }, xp(n) { g.xp.usa = n; g.research.usa = 0; }
  };
}
const FST = n => ".fstrip .fst >> " + n;
const act = (a, v) => '[data-act="' + a + '"]' + (v == null ? "" : '[data-val="' + v + '"]');
/* planning opens on the three phases of a match: start from step 1 */
const begin = p => p.evaluate(() => document.querySelector('.prgo[data-act="p-tab"]').click());
/* the approval card opens by itself (its card on Actions is off the picture) */
const approvals = async F => { await F.hold(); await F.p.evaluate(() => [...document.querySelectorAll('[data-act="apick"]')].find(e => /Approvals/.test(e.innerText)).click()); };
/* a click that isn't part of the lesson: no cursor, and the picture dissolves into what it changes. freeze: a shot follows */
const tap = async (F, sel, freeze) => { await F.hold(freeze); await F.p.evaluate(s => { const i = s.indexOf(" >> "), l = [...document.querySelectorAll(i < 0 ? s : s.slice(0, i))]; (i < 0 ? l[0] : l.find(e => (e.innerText + " " + (e.getAttribute("aria-label") || "")).includes(s.slice(i + 4)))).click(); }, sel); };

/* Two asks from Captain Russell, 25 Dec 2026: the full game screen was too much to take in, but one card or button by itself
   left out useful information. So the board holds only the units a clip needs, and F.game shows the detail pane beside the map
   in one picture: what you press and what it does. F.show, for the other screens, takes a list, so a button stays with its cards. */
const act2 = a => '[data-act="' + a + '"]';
const scenes = {
  /* the random maps rolling (Captain Russell, 27 Dec 2026: more engaging than the one paper map), in test mode's White Cell view: a quick cycle through a few (his ask, same day) */
  maps: {
    solo: "test/",
    async play(F) {
      /* a new map of this layout and number of islands */
      const roll = async spec => {
        await F.hold(); await F.p.evaluate(spec => {
          const E = window.SFEngine; if (!E.real) { E.real = E.newGame; E.newGame = o => E.real(Object.assign({}, o, { map: E.filmMap }, E.filmMap.seed === "271227" ? { seed: 271227 } : {})); }
          E.filmMap = SFMap.resolveSpec(Object.assign({ seed: String(Math.floor(Math.random() * 1e9)) }, spec));
          document.querySelector("#mapSel").dispatchEvent(new Event("change", { bubbles: true }));
        }, spec);
      };
      const first = { layout: "ew", n: 3, seed: "271227" };   /* it ends on the map it starts with, so the slide loops with no jump */
      await roll(first); await F.show(".mapscroll", { gap: 0, cur: [1.2, 1.2] }); F.cue(1); await F.wait(1);
      for (const s of [{ layout: "ns", n: 2 }, { layout: "nesw", n: 4 }, { layout: "ew", n: 2 }, { layout: "nwse", n: 3 }, { layout: "ns", n: 4 }]) { await roll(s); await F.wait(1); }
      await roll(first); await F.wait(.5);
    }
  },
  jfacc: {
    seats: ["JFACC"], planning: true, ready: begin,
    /* then the A3 asks for a fighter and the DIRMOBFOR for a tanker, with supply for only one: approve one, deny the other, and the
       supply over the map drops. Not the satellite: that made it look like the JFACC's (Captain Russell, 26 Dec 2026) */
    stage(M, E, K) {
      K.clear(); K.day(3); K.supply(10);
      const sq = K.b("usa", "sqops"), hg = K.b("usa", "amh");
      K.u("usa", "f35", 11, 7).parked = false; K.u("usa", "e3", 13, 6).parked = false; K.u("china", "j20", 9, 6).parked = false;
      /* two SAMs in sight for the cyber attack at the end (Captain Russell, 28 Dec 2026) */
      K.u("china", "hq9", 7, 7); K.u("china", "hq9", 8, 8); K.u("usa", "rq4", 9, 9).parked = false;
      M.drafts.usa.buyA3 = [{ id: "q1", item: "unit:f22", at: sq.id }]; M.drafts.usa.buyMob = [{ id: "q2", item: "unit:kc46", at: hg.id }];
    },
    async play(F) {
      await F.show(".planroom .stf", { cur: [.5, .8], gap: 0 }); F.cue(1); await F.wait(.8);
      for (const k of [0, 5]) { await F.move(`.planroom .stf .stft:nth-of-type(${k + 1})`, .6); await F.wait(.4); }
      /* the JFACC picks the perk, then the COA the A5/A9 brings back (Captain Russell, 28 Dec 2026) */
      await F.plan(".planroom .pmap", { pane: true }); F.cue(2); await F.wait(.6); await F.click(act2("p-perk")); await F.wait(1.6); await F.open(".prbar button");
      await F.until(() => document.querySelector(".dcard"), 20); await F.plan(".planroom .pmap"); F.cue(3); await F.wait(.8); await F.click(".dcard"); await F.wait(1.6); await F.click(".prbar button"); await F.wait(.5);
      await F.hold(true); await F.act("start"); await F.wait(.1); await F.act("start"); await F.wait(.3); await F.restage();
      await approvals(F); await F.game({ x0: 3, head: true }); F.cue(4); await F.wait(1.4);
      await F.click('#sel [data-v="ok"]'); await F.wait(.8); await F.click("#sel " + act("okconfirm")); await F.wait(2);
      await F.click('#sel [data-v="no"]'); await F.wait(.8); await F.click("#sel " + act("okconfirm")); await F.wait(1.4);
      await F.hold(true); await F.p.keyboard.press("Escape"); await F.show([".mapscroll", ".fstrip", ".cb-cmd"]); F.cue(5); await F.wait(1); await F.open(act("apick", "cyber"));
      await F.game({ x0: 3 }); await F.wait(1.6); await F.click(act("cyask")); await F.wait(1); await F.click(act("cygo")); await F.wait(4);
    }
  },
  mob: {
    seats: ["DIRMOBFOR"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.b("usa", "amh");
      K.u("usa", "kc46", 12, 8).parked = false; K.u("usa", "c17", 14, 6); K.u("usa", "garrison", 14, 6); K.u("usa", "redhorse", 14, 6); /* they fly together: the infantry protects the engineers (Captain Russell, 26 Dec 2026) */
      /* the A3 sends this jet 2 cells past its fuel range: without the tanker it is lost at the end of the day */
      const a = K.u("usa", "f22", 10, 7); a.parked = false; K.order("usa", a, { to: [7, 9] });
      /* and this one just as far with no tanker near it, so the class sees what happens then (Captain Russell, 26 Dec 2026) */
      const b = K.u("usa", "f35", 11, 4); b.parked = false; K.order("usa", b, { to: [8, 4] });
    },
    async play(F) {
      await F.game({ y: 2 }); F.cue(1); await F.wait(1);
      await F.click([12, 8]); await F.wait(1.2); await F.rclick([9, 8]); await F.wait(1.8);
      F.cue(2); await F.click(act("tank")); await F.wait(1.8);
      F.cue(3); await F.click([14, 6]); await F.wait(.8); await F.click('#sel [data-sel] >> C-17'); await F.wait(.8); await F.click(act("load") + " >> Infantry"); await F.wait(.5); await F.click(act("load") + " >> RED HORSE"); await F.wait(.6); await F.click(act("loadlock")); await F.wait(1);
      await F.rclick([11, 10]); await F.wait(1.6);
      F.cue(4); await F.act("resolve"); await F.until(() => /ran out of fuel/.test((document.querySelector(".fxcap") || {}).innerText || ""), 60); await F.day(2);
    }
  },
  a3: {
    seats: ["A3"],
    /* two fighters against one J-20 in plain sight, and a bomber firing its missiles at a SAM from outside the SAM's reach */
    stage(M, E, K) {
      K.clear(); K.day(4); ["sqops", "wsa"].forEach(b => K.b("usa", b));
      K.u("usa", "f22", 13, 7).parked = false; K.u("usa", "f35", 13, 6).parked = false; K.u("usa", "b2", 12, 4).parked = false; K.u("usa", "e3", 13, 8).parked = false;
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 8, 7); K.u("china", "j20", 10, 7).parked = false;
    },
    async play(F) {
      await F.game({ y: 1 }); F.cue(1); await F.wait(1);
      await F.click([13, 7]); await F.wait(1); await F.rclick([11, 7]); await F.wait(1.8);
      await F.click([13, 6]); await F.wait(.8); await F.rclick([11, 6]); await F.wait(1.8);
      F.cue(2); await F.click([12, 4]); await F.wait(1); await F.rclick([10, 5]); await F.wait(1.8); await F.rclick([8, 7]); await F.wait(2);
      F.cue(3); await F.luck(); await F.act("resolve"); await F.wait(.4);
      await F.until(() => /JASSM/.test((document.querySelector(".fxcap") || {}).innerText || ""), 60); F.cue(4);
      await F.day(1);
    }
  },
  a2: {
    seats: ["A2"],
    stage(M, E, K) {
      K.clear(); K.day(3); ["isr", "datalink"].forEach(b => K.b("usa", b)); /* the satellite needs a Data-link */
      K.u("usa", "e3", 13, 6).parked = false; K.u("usa", "rq4", 13, 8).parked = false; K.u("usa", "decoy", 14, 9); K.u("usa", "kh11");
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7, { mode: "rapid" }); /* radar off, so the satellite photo is the first anyone sees of it (Captain Russell, 26 Dec 2026) */
      /* the jet leaves for the fog that night, and the track keeps it in sight */
      /* a J-20, the fastest: it ends the day 5 cells past the E-3G's Vision, so the track is plain to see (Captain Russell, 26 Dec 2026) */
      const j = K.u("china", "j20", 10, 4); j.parked = false; K.order("china", j, { to: [5, 4] });
      K.u("china", "yy20", 4, 3).parked = false; /* its tanker, out of sight, or the jet runs out of fuel that night */
    },
    async play(F) {
      await F.game({ y: 1 }); F.cue(1); await F.wait(1);
      await F.click([13, 8]); await F.wait(1); await F.rclick([9, 10]); await F.wait(2);
      await tap(F, FST("KH-11")); F.cue(2); await F.wait(.8); await F.move([8, 8]); await F.wait(.3); await F.rclick([7, 7]); await F.wait(2.8);
      await tap(F, FST("Decoy")); F.cue(3); await F.wait(.8); await F.click(act("dlook") + " >> F-22"); await F.wait(.6); await F.click(act("dlock")); await F.wait(1.6);
      await tap(F, FST("E-3G")); F.cue(4); await F.wait(.8); await F.rclick([10, 4]); await F.wait(2);
      await F.act("resolve"); await F.wait(.4); await F.day(2);
    }
  },
  a4: {
    seats: ["A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.supply(12); K.b("usa", "adsite");
      K.u("usa", "patriot", 13, 5); K.u("usa", "redhorse", 13, 7); K.u("usa", "garrison", 11, 10); K.u("usa", "redhorse", 11, 10); /* ashore on Tavu Atoll: its Outpost claims the island (Captain Russell, 26 Dec 2026) */
      K.u("china", "h6k", 9, 5).parked = false; /* one cell past the SAM's normal vision */
      K.u("china", "yy20", 6, 5).parked = false; /* its tanker, out of sight, so it doesn't run out of fuel */
    },
    async play(F) {
      await F.game({ y: 1 }); F.cue(1); await F.wait(.8); await F.click([13, 5]); await F.wait(1); await F.rclick([12, 5]); await F.wait(1.8); await F.click(act("mode", "sensors")); await F.wait(.6); await F.click(act("modelock")); await F.wait(2.4);
      /* the engineers put up every building (Captain Russell, 27 Dec 2026): Build opens them all over the map, pick one, right click a lit tile, then approve the cost */
      F.cue(2); await F.click([13, 7]); await F.wait(1); await F.open(act2("buildopen")); await F.game({ whole: true }); await F.wait(1.6); await F.open(".ttpop " + act("site", "sqops")); await F.game({ y: 1 }); await F.wait(1.2); await F.rclick([14, 8]); await F.wait(1.6);
      F.cue(3); await F.click([11, 10]); await F.wait(.8); await F.click("#sel [data-sel] >> RED HORSE"); await F.wait(1); await F.open(act2("buildopen")); await F.game({ whole: true }); await F.wait(1.2); await F.open(".ttpop " + act("site", "outpost")); await F.game({ y: 1 }); await F.wait(1); await F.rclick([11, 10]); await F.wait(1.6);
      await approvals(F); F.cue(4); await F.wait(1); for (let i = 0; i < 2; i++) { await F.click('#sel [data-v="ok"][aria-pressed="false"]'); await F.wait(.5); }
      await F.click("#sel " + act("okconfirm")); await F.wait(1.2); await F.luck(); await F.act("resolve"); await F.wait(.4); await F.day(2);
    }
  },
  a5: {
    /* leads the planning and the debrief (Captain Russell, 27 Dec 2026): Build COAs from the planning clip, then the COA
       against what happened and the team discussion from the debrief clip */
    join: { before: [["plan", 5, 6, 2.6]], after: [["debrief", 3, 0, .1]] },
    seats: ["A5"], days: 5, late: true, seed: 3,
    stage(M, E, K) {
      const d = M.drafts.usa; d.mainEffort = null; d.meLock = false; M.game.mePaid = null; d.approve = {}; d.learn = null; M.requests.usa = []; M.game.research.usa = 1; M.game.xp.usa = 6;
      d.units = {}; d.mark = []; d.sat = null; M.game.track = {}; M.game.effects = []; const bl = M.game.buildings; K.clear(); M.game.buildings = bl; /* the match's own buildings stay: the Analysis Window counts them */ K.day(6); K.vp(11, 9); M.game.research.usa = 1; M.game.xp.usa = 6; M.game.upgrades.usa.done = { [Object.keys(M.game.upgrades.usa.done)[0]]: 1 };
      K.u("usa", "f22", 11, 7).parked = false; K.u("usa", "e3", 12, 5).parked = false; K.u("china", "j35", 8, 7).parked = false; K.u("china", "garrison", 7, 6);
    },
    async play(F) {
      await tap(F, act("mepick")); await F.game({ y: 1 }); F.cue(1); await F.wait(1);
      await F.click(act("focus", "isr")); await F.wait(.8); await F.click(act("melock")); await F.wait(3);
      /* the Modernization card on Actions opens the talent tree over the map */
      await F.hold(true); await F.p.keyboard.press("Escape"); await F.show([".mapscroll", ".fstrip", ".cb-cmd"]); F.cue(2); await F.wait(1); await F.open(act("restree"));
      await F.game({ whole: true, cur: [.33, .3] }); await F.wait(1.4); await F.click(".rt.open"); await F.wait(1.2);
      await F.click(act("learn")); await F.wait(2);
      await tap(F, act("ttclose"), true); await F.wait(.1); await F.p.keyboard.press("Escape"); await F.show([".mapscroll", ".fstrip", ".cb-cmd"]); F.cue(3); await F.wait(.8); await F.open(act("p-a5")); await F.show(".aw", { cur: [.5, .9], gap: 0, pad: 8 }); await F.wait(1.6);
      for (const k of ["trend", "combat", "econ"]) { await F.click('[data-act="p-awtab"][data-k="' + k + '"]'); await F.wait(2); }
    }
  },
  dual: {
    seats: ["DIRMOBFOR", "A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.b("usa", "amh"); K.b("usa", "adsite");
      K.u("usa", "kc46", 12, 6).parked = false; K.u("usa", "patriot", 13, 7, { ammo: 2 });
    },
    async play(F) {
      await F.game({ y: 1, staff: true }); F.cue(1); await F.wait(1.6);
      await F.click([12, 6]); await F.wait(.8); await F.rclick([10, 6]); await F.wait(1.8);
      F.cue(2); await F.click('[data-hat="A4/A7"]'); await F.wait(1.8);
      F.cue(3); await F.click([13, 7]); await F.wait(1); await F.rclick([14, 8]); await F.wait(2);
    }
  },
  plan: {
    seats: ["JFACC", "A5"], planning: true, ready: begin,
    async play(F) {
      const next = () => F.open(".prbar button"), MAP = ".planroom .pmap", hat = k => F.p.evaluate(k => document.querySelector('.planroom [data-hat="' + k + '"]').click(), k);
      await F.p.evaluate(() => document.querySelector('.planroom [data-hat="A5"]').click()); await F.wait(.1);
      await F.plan(MAP); F.cue(1); await F.wait(2.4); await next();
      await F.plan(".planroom .modtree", { pane: true }); F.cue(2); await F.wait(.8); await F.click(act2("p-first") + ".open"); await F.wait(1.2); await next(); await hat("JFACC");
      await F.plan(MAP, { pane: true }); F.cue(3); await F.wait(.6); await F.click(act2("p-perk")); await F.wait(1.2); await next(); await hat("A5");
      await F.plan(MAP); F.cue(4); await F.wait(.4); await F.rclick('[data-act="p-spot"][data-x="13"][data-y="5"]'); await F.wait(1.4); await next();
      await F.plan(MAP, { low: true }); F.cue(5); await F.wait(.3); for (const k of ["hop", "sweep", "base"]) { await F.click('[data-act="p-coa"][data-k="' + k + '"]', .5); await F.wait(.6); }
      await F.click(act2("p-rec")); await F.wait(1); await next();
      await F.plan(MAP); F.cue(6); await F.wait(.4); await F.click('[data-act="p-esch"][data-k="hop"]'); await F.wait(1); await F.click('[data-act="p-esch"][data-k="base"]'); await F.wait(1); await next();
      await F.p.evaluate(() => document.querySelector('.planroom [data-hat="JFACC"]').click()); await F.plan(MAP); F.cue(7); await F.wait(.8); await F.click(".dcard"); await F.wait(1.2); await F.click(".prbar button"); await F.wait(.6);
    }
  },
  map: {
    seats: ["A3"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(9, 7); K.supply(12); K.xp(5); K.b("usa", "sqops");
      K.u("usa", "f22", 13, 7).parked = false; K.u("china", "j20", 1, 5);
    },
    async play(F) {
      await F.game({ x0: 3, head: true }); F.cue(1); await F.wait(1); await F.click('[data-stat^="vp"]'); await F.wait(2.4);
      F.cue(2); await F.click('[data-stat^="sup"]'); await F.wait(2.4);
      F.cue(3); await F.click('[data-stat^="rp"]'); await F.wait(2.4);
      F.cue(4); await F.click([13, 7]); await F.wait(1.2); await F.rclick([10, 7]); await F.wait(2.4);
    }
  },
  fd: {
    seats: ["A3", "JFACC"],
    stage(M, E, K) {
      K.clear(); K.day(2); K.supply(14); K.b("usa", "sqops"); K.b("usa", "isr"); K.u("usa", "f35", 14, 6);
    },
    async play(F) {
      await tap(F, '[data-hat="A3"]'); await F.wait(.1); await F.show([".mapscroll", ".fstrip", ".cb-cmd"]); F.cue(1); await F.wait(1.2); await F.open(act("fdopen"));
      await F.game({ whole: true }); F.cue(2); await F.wait(2);
      F.cue(3); await F.click(act("ttpick", "bld:sqops")); await F.wait(1.4); await F.click("#sel button >> Open it"); await F.wait(1.4); await F.click("#sel " + act("makebuy", "f22")); await F.wait(1.8);
      await tap(F, act("ttclose"), true); await tap(F, '[data-hat="JFACC"]'); await F.wait(.1); await approvals(F); await F.game({ y: 1 }); F.cue(4); await F.wait(1);
      await F.click('#sel [data-v="ok"]'); await F.wait(.8); await F.click("#sel " + act("okconfirm")); await F.wait(2);
    }
  },
  fog: {
    seats: ["A3"], left: 4,
    stage(M, E, K) {
      K.clear(); K.day(3);
      const a = K.u("usa", "f22", 13, 6), c = K.u("usa", "e3", 14, 8); a.parked = c.parked = false; K.order("usa", a, { to: [10, 7] }); K.order("usa", c, { to: [11, 8] });
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7, { mode: "rapid" }); K.u("china", "kj500", 8, 5).parked = false;
      /* its tanker, out of sight, so nobody runs out of fuel here (Captain Russell, 26 Dec 2026: distracting; the DIRMOBFOR's clip shows that) */
      K.u("china", "yy20", 6, 5).parked = false;
    },
    async play(F) {
      await F.luck(); await F.show(".mapscroll", { gap: 0, cur: [1.2, 1.2] }); F.cue(1); await F.wait(1);
      await F.until(() => SFFX.busy(), 10); F.cue(2); await F.wait(3.2, true); F.cue(3); await F.day(1.5);
    }
  },
  debrief: {
    seats: ["A5"], days: 12, late: true, seed: 13,
    async play(F) {
      const card = t => F.p.evaluate(t => { document.querySelectorAll("#aar [data-ft]").forEach(e => e.removeAttribute("data-ft")); [...document.querySelectorAll("#aar section.card")].find(e => e.querySelector("h3").innerText.includes(t)).setAttribute("data-ft", ""); }, t);
      const cut = async (t, n, o) => { await F.hold(true); await card(t); await F.show(n === 2 ? "[data-ft] .moecs" : n === 3 ? "[data-ft] .aarmaps .mini" : "[data-ft]", Object.assign({ cur: [1.2, 1.2] }, o)); F.cue(n); await F.wait(3); };
      await cut("Points over time", 1); await cut("A9 assessment", 2); await cut("The COA against", 3); await cut("Team discussion", 4);
    }
  }
};
module.exports = scenes; Object.defineProperty(scenes, "__kit", { value: kit, enumerable: false });
