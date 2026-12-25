/* The brief's scenes: for each clip, who plays (seats), the situation on the board (stage) and what they do (play).
   Everything on screen is the real game; only the situation is set up so a clip can show its point in half a minute.
   F (film.cjs): click / rclick / move to a cell [x, y] or an element ("selector >> text"), zoom, wait, cue(step).
   Options: planning (stay in the planning room), ready (run on the seat page just before filming), days (real days played first), seed, speed (playback, 2 = 2x). */
"use strict";
/* set-up helpers, run in the White Cell's page */
function kit(M, E) {
  const g = M.game;
  return {
    clear() { g.units = []; },
    day(n) {
      g.turn = n; M.events = []; M.phase = "orders"; M.deadline = Date.now() + 172000; M.left = null; g.satNow = { usa: null, china: null };
      g.perks = { north: "capital", center: "lab", south: "ground" };
      const none = { units: {}, sat: null, sat2: null, mainEffort: null, meLock: false, posture: {}, buy: [], buyA2: [], buyA3: [], buyMob: [], buyJ: [], buyA5: [], reload: [], mark: [], approve: {}, branch: null };
      ["usa", "china"].forEach(s => { M.drafts[s] = JSON.parse(JSON.stringify(none)); M.requests[s] = []; });
    },
    u: (side, type, x, y, extra) => E.addUnit(g, side, type, x == null ? null : [x, y], extra),
    out: (side, x, y) => E.addOutpost(g, side, x, y),
    b(side, kind, place) { const p = g.bases[place]; g.buildings.push({ id: "b" + (g.nextId++), side, kind, place, x: p.x, y: p.y, alive: true, built: 0 }); },
    order(side, u, o) { M.drafts[side].units[u.id] = o; },
    vp(a, b) { g.vp = { usa: a, china: b }; }, supply(n) { g.supply.usa = n; }, xp(n) { g.xp.usa = n; g.research.usa = 0; }
  };
}
const FST = n => ".fstrip .fst >> " + n, LEFT = "#sel", MAP = ".mapscroll";
const act = (a, v) => '[data-act="' + a + '"]' + (v == null ? "" : '[data-val="' + v + '"]');
/* planning opens on the three phases of a match: start from step 1 */
const begin = p => p.evaluate(() => document.querySelector('.prgo[data-act="p-tab"]').click());
/* the day ends and plays on the map */
async function resolve(F, max) { await F.luck(); await F.act("resolve"); await F.wait(.4); await F.until(() => !SFFX.busy(), max || 40); }

const scenes = {
  jfacc: {
    seats: ["JFACC"], planning: true, ready: begin,
    async play(F) {
      F.cue(1); await F.wait(1.2);
      await F.move(".dcard"); await F.wait(1);
      await F.click(".dcard >> recommends"); await F.wait(1);
      await F.zoom(".prbar"); await F.click(".prbar button"); await F.wait(1.4); await F.zoom(); await F.wait(.8);
      await F.act("start"); await F.wait(.1); await F.act("start"); await F.wait(2.4);
      F.cue(2);
      await F.click(act("apick") + " >> Awaiting"); await F.wait(1); await F.zoom(LEFT); await F.wait(1.5);
      F.cue(3);
      await F.click('#sel [data-v="ok"]'); await F.wait(.5);
      await F.click(() => document.querySelectorAll('#sel [data-v="no"]')[1]); await F.wait(.5);
      await F.click(act("okconfirm")); await F.wait(1); await F.zoom(); await F.wait(1.4);
    }
  },
  mob: {
    seats: ["DIRMOBFOR"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(8, 6); K.supply(9); K.xp(4); K.b("usa", "amh", "usa-main");
      K.u("usa", "c17", 14, 6); K.u("usa", "garrison", 14, 6); K.u("usa", "kc46", 14, 6); K.u("usa", "patriot", 14, 6);
      const a = K.u("usa", "f22", 14, 6), b = K.u("usa", "b2", 14, 6); K.u("usa", "e3", 12, 7); K.u("usa", "kh11");
      K.order("usa", a, { to: [10, 5] }); K.order("usa", b, { to: [11, 5] });
      K.u("china", "garrison", 5, 2); K.u("china", "hq9", 5, 2); K.u("china", "j20", 1, 5); K.u("china", "yaogan");
    },
    async play(F) {
      await F.wait(.8); F.cue(1);
      await F.click(FST("KC-46")); await F.wait(.8); await F.rclick([12, 5]); await F.wait(2.2);
      F.cue(2);
      await F.zoom(LEFT); await F.click(act("tank") + " >> F-22"); await F.wait(.4); await F.click(act("tank") + " >> B-2"); await F.wait(1); await F.zoom();
      F.cue(3);
      await F.click(FST("C-17")); await F.wait(.6); await F.zoom(LEFT);
      await F.click(act("load")); await F.wait(.5); await F.click(act("loadlock")); await F.wait(1); await F.zoom();
      F.cue(4);
      await F.rclick([11, 10]); await F.wait(2.4);
      await F.wait(1);
    }
  },
  a3: {
    seats: ["A3"],
    stage(M, E, K) {
      K.clear(); K.day(4); K.vp(14, 12); K.supply(9); K.xp(4);
      K.out("usa", 10, 10); K.out("china", 7, 6); ["sqops", "wsa"].forEach(b => K.b("usa", b, "usa-main"));
      K.u("usa", "garrison", 11, 10); K.u("usa", "f22", 10, 10); K.u("usa", "f35", 10, 10); K.u("usa", "b2", 10, 10);
      K.u("usa", "rq4", 9, 7); K.u("usa", "e3", 12, 8); K.u("usa", "kc46", 11, 8); K.u("usa", "patriot", 14, 6); K.u("usa", "kh11");
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 8, 7); K.u("china", "j35", 7, 9).parked = false; K.u("china", "yaogan");
    },
    async play(F) {
      await F.wait(.8); F.cue(1);
      await F.click(FST("F-22")); await F.wait(.6); await F.move(act("task", "hunt")); await F.wait(.8); await F.click(act("task", "sweep")); await F.wait(.4);
      await F.rclick([7, 9]); await F.wait(2.4);
      F.cue(2);
      await F.click(FST("F-35A")); await F.wait(.4); await F.zoom(LEFT); await F.click(act("loadout", "sead")); await F.wait(1); await F.zoom();
      await F.rclick([9, 8]); await F.wait(2.4);
      F.cue(3);
      await F.click(FST("B-2")); await F.wait(.8); await F.rclick([8, 7]); await F.wait(2.6);
      F.cue(4); await F.zoom(MAP, 6); await resolve(F); await F.wait(1);
    }
  },
  a2: {
    seats: ["A2"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(6, 6); K.supply(9); K.xp(4); K.b("usa", "isr", "usa-main");
      K.u("usa", "e3", 13, 5); K.u("usa", "decoy", 14, 6, { looks: "patriot" }); K.u("usa", "kh11"); K.u("usa", "f22", 14, 6); K.u("usa", "f35", 14, 6); K.u("usa", "patriot", 14, 6); K.u("usa", "garrison", 10, 10);
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7); K.u("china", "j35", 10, 4).parked = false; K.u("china", "yaogan");
    },
    async play(F) {
      await F.wait(.8); F.cue(1);
      await F.click(FST("E-3G")); await F.wait(1); await F.rclick([11, 7]); await F.wait(2.4);
      F.cue(2);
      await F.click(FST("KH-11")); await F.wait(.8); await F.move([9, 7]); await F.rclick([7, 7]); await F.wait(3);
      F.cue(3);
      await F.click(FST("E-3G")); await F.wait(.8); await F.rclick([10, 4]); await F.wait(1.6);
      await F.click(act("apick") + " >> Track"); await F.wait(.8); await F.zoom(LEFT); await F.wait(1.4); await F.zoom(); await F.wait(.4);
      F.cue(4);
      await F.click(FST("Decoy")); await F.wait(.8); await F.zoom(LEFT); await F.click(act("dlook") + " >> F-22"); await F.wait(.8); await F.zoom(); await F.rclick([14, 8]); await F.wait(2.2);
    }
  },
  a4: {
    seats: ["A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(6, 6); K.supply(12); K.xp(4); K.b("usa", "ces", "usa-main"); K.b("usa", "sqops", "usa-main");
      K.u("usa", "patriot", 13, 5, { ammo: 1 }); K.u("usa", "redhorse", 14, 9); K.u("usa", "f22", 14, 6); K.u("usa", "c17", 14, 6); K.u("usa", "e3", 13, 7); K.u("usa", "kh11");
      K.u("china", "garrison", 7, 6); K.u("china", "yaogan");
      M.drafts.usa.buyA3 = [{ id: "q1", item: "bld:wsa", at: "usa-main" }];
    },
    async play(F) {
      await F.wait(.8); F.cue(1);
      await F.click(FST("Patriot")); await F.wait(.6); await F.zoom(LEFT);
      await F.click(act("mode", "rapid")); await F.wait(.8); await F.click(act("modelock")); await F.wait(1);
      F.cue(2);
      await F.click(act("reload")); await F.wait(1.4); await F.zoom();
      F.cue(3);
      await F.click(act("apick") + " >> Awaiting"); await F.wait(.6); await F.zoom(LEFT); await F.click('#sel [data-v="ok"]'); await F.wait(.5); await F.click(act("okconfirm")); await F.wait(1); await F.zoom();
      F.cue(4);
      await F.click(FST("RED HORSE")); await F.wait(.6); await F.zoom(LEFT); await F.click(act("op")); await F.wait(1); await F.zoom(); await F.wait(1);
      await F.click(act("apick") + " >> Awaiting"); await F.wait(.8); await F.click('#sel [data-v="ok"]'); await F.wait(.4); await F.click(act("okconfirm")); await F.wait(1.8);
    }
  },
  a5: {
    seats: ["A5"], days: 5, late: true, seed: 3,
    stage(M) { const d = M.drafts.usa; d.mainEffort = null; d.meLock = false; M.game.mePaid = null; d.approve = {}; d.learn = null; M.requests.usa = []; M.game.research.usa = 1; M.game.xp.usa = 6; },
    async play(F) {
      await F.wait(.8); F.cue(1);
      await F.click(act("mepick")); await F.wait(.5); await F.zoom(LEFT);
      await F.move(act("focus", "logistics")); await F.wait(.7); await F.click(act("focus", "isr")); await F.wait(1);
      await F.click(act("melock")); await F.wait(.4); await F.zoom(null, 0, .6); await F.wait(5);
      F.cue(2); await F.click(act("restree")); await F.wait(1.4); await F.click(".rt.open"); await F.wait(1.4);
      await F.click(act("learn")); await F.wait(2.2); await F.click(act("ttclose")); await F.wait(.6);
      F.cue(3); await F.click(act("p-a5")); await F.wait(2.4);
      for (const k of ["forces", "isl", "combat", "trend"]) { await F.click('[data-act="p-awtab"][data-k="' + k + '"]', .5); await F.wait(1.8); }
    }
  },
  dual: {
    seats: ["DIRMOBFOR", "A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(8, 6); K.supply(9); K.xp(4); K.b("usa", "amh", "usa-main"); K.b("usa", "ces", "usa-main");
      K.u("usa", "c17", 14, 6); K.u("usa", "garrison", 14, 6); K.u("usa", "kc46", 14, 6); K.u("usa", "f22", 14, 6); K.u("usa", "e3", 12, 7); K.u("usa", "kh11"); K.u("usa", "patriot", 13, 5, { ammo: 2 }); K.u("usa", "redhorse", 14, 9);
      K.u("china", "garrison", 5, 2); K.u("china", "yaogan");
    },
    async play(F) {
      F.cue(1); await F.wait(.8); await F.zoom("#staff", 110); await F.wait(1.8); await F.zoom(null, 0, .7);
      await F.click(FST("KC-46")); await F.wait(.6); await F.rclick([11, 6]); await F.wait(2);
      F.cue(2); await F.zoom("#staff", 110); await F.click('[data-hat="A4/A7"]'); await F.wait(1.2); await F.zoom(null, 0, .7); await F.wait(.8);
      F.cue(3); await F.click(FST("Patriot")); await F.wait(.8); await F.rclick([13, 4]); await F.wait(2);
      await F.click('[data-hat="DIRMOBFOR"]'); await F.wait(2);
    }
  },
  plan: {
    seats: ["JFACC", "A5"], planning: true, ready: begin,
    async play(F) {
      const next = async () => { await F.wait(.3); await F.click(".prbar button", .5); await F.wait(.7); };
      await F.p.evaluate(() => document.querySelector('.planroom [data-hat="A5"]').click());
      F.cue(1); await F.wait(1); await F.move('[data-tip^="isl"]'); await F.wait(1.4); await F.move('.hcell[data-x="7"][data-y="6"]'); await F.wait(1); await next();
      F.cue(2); await F.move(act2("p-trs") + '[data-w="enemy"]'); await F.click(act2("p-trs") + '[data-w="enemy"]'); await F.wait(.4); await F.move(".rt"); await F.wait(1); await F.click(act2("p-trs") + '[data-w="own"]'); await F.wait(.6); await F.click(act2("p-first") + ".open"); await F.wait(1.4); await next();
      F.cue(3); await F.click(act2("p-perk")); await F.wait(1.6); await next();
      F.cue(4); await F.rclick('[data-act="p-spot"][data-x="13"][data-y="5"]'); await F.wait(1.4); await next();
      F.cue(5); for (const k of ["hop", "sweep", "base"]) { await F.click('[data-act="p-coa"][data-k="' + k + '"]', .5); await F.wait(.8); } await F.click('[data-act="p-rec"]', .5); await F.wait(1); await next();
      F.cue(6); await F.click('[data-act="p-esch"][data-w="ml"][data-k="hop"]'); await F.wait(1.2); await F.click('[data-act="p-esch"][data-w="md"][data-k="base"]'); await F.wait(1.2); await next();
      F.cue(7); await F.click('.planroom [data-hat="JFACC"]'); await F.wait(.8); await F.click(".dcard"); await F.wait(1.4); await F.click(".prbar button"); await F.wait(2.4);
    }
  },
  map: {
    seats: ["A3"], 
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(9, 7); K.supply(12); K.xp(5); K.b("usa", "sqops", "usa-main");
      K.u("usa", "garrison", 11, 10); K.u("usa", "f22", 14, 6); K.u("usa", "f35", 14, 6); K.u("usa", "e3", 11, 8); K.u("usa", "c17", 14, 6); K.u("usa", "patriot", 14, 6); K.u("usa", "kh11");
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7); K.u("china", "j20", 1, 5); K.u("china", "yaogan");
    },
    async play(F) {
      await F.wait(1);
      F.cue(1); await F.click('[data-stat^="vp"]'); await F.wait(2.4);
      F.cue(2); await F.click('[data-stat^="sup"]'); await F.wait(2);
      F.cue(3); await F.click('[data-stat^="rp"]'); await F.wait(2);
      F.cue(4); await F.click(FST("F-22")); await F.wait(1.2); await F.rclick([10, 7]); await F.wait(3);
      F.cue(5); await F.click(act("fdopen")); await F.wait(2.4);
      F.cue(6); await F.click(act("restree")); await F.wait(2.6);
    }
  },
  fd: {
    seats: ["A3", "A4/A7"], 
    stage(M, E, K) {
      K.clear(); K.day(2); K.vp(2, 2); K.supply(14); K.xp(5); K.b("usa", "ces", "usa-main");
      K.u("usa", "garrison", 11, 10); K.u("usa", "f22", 14, 6); K.u("usa", "f35", 14, 6); K.u("usa", "e3", 11, 8); K.u("usa", "c17", 14, 6); K.u("usa", "patriot", 14, 6); K.u("usa", "kh11"); K.u("usa", "redhorse", 14, 6);
      K.u("china", "garrison", 7, 6); K.u("china", "yaogan");
    },
    async play(F) {
      await F.wait(.6); await F.click(act("fdopen")); F.cue(1); await F.wait(1.6);
      F.cue(2); await F.click(act("ttpick", "unit:f35")); await F.wait(1); await F.zoom([0, 90, 860, 484], 0); await F.wait(2); await F.zoom(null, 0, .6);
      F.cue(3); await F.click(act("ttpick", "bld:sqops")); await F.wait(1.6); await F.click(act("addbuy")); await F.wait(1.6); await F.click(act("ttclose")); await F.wait(1);
      F.cue(4); await F.click('[data-hat="A4/A7"]'); await F.wait(1); await F.click(act("apick") + " >> Awaiting"); await F.wait(.6); await F.zoom(LEFT); await F.wait(1);
      await F.click('#sel [data-v="ok"]'); await F.wait(.4); await F.click(act("okconfirm")); await F.wait(.8); await F.zoom(); await F.wait(1.6);
    }
  },
  fog: {
    seats: ["A3", "A2"], left: 6, speed: 1,
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(6, 6); K.supply(9); K.xp(4);
      const a = K.u("usa", "f22", 14, 6), b = K.u("usa", "f35", 14, 6), c = K.u("usa", "e3", 14, 6); K.u("usa", "patriot", 14, 6); K.u("usa", "kh11"); K.u("usa", "garrison", 14, 6); K.u("usa", "kc46", 13, 5);
      K.order("usa", a, { to: [10, 7] }); K.order("usa", b, { to: [11, 9] }); K.order("usa", c, { to: [11, 5] });
      K.out("china", 7, 6); K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7); K.u("china", "kj500", 10, 8).parked = false; K.u("china", "j35", 10, 9).parked = false; K.u("china", "yaogan");
    },
    async play(F) {
      await F.luck();
      F.cue(1); await F.wait(1); await F.zoom([0, 0, 480, 270], 0); await F.until(() => /results|Day 4/.test(document.querySelector("#clock").textContent + document.querySelector("#turnTxt").textContent), 10);
      await F.zoom(MAP, 6, .5); F.cue(2); await F.wait(6); F.cue(3); await F.until(() => !SFFX.busy(), 40); await F.wait(1.5);
    }
  },
  debrief: {
    seats: ["A5"], days: 10, late: true, seed: 13,
    async play(F) {
      const to = async (h, s) => { const y = await F.p.evaluate(h => { const e = [...document.querySelectorAll("#aar h2, #aar h3, #aar h4")].find(e => e.innerText.includes(h)); return e ? e.getBoundingClientRect().top - 90 : null; }, h); if (y == null) F.log("no heading", h); else await F.scroll(null, y, s || 1.4); };
      await F.wait(.6); F.cue(1); await to("Result"); await F.wait(2.6);
      F.cue(2); await to("A9 assessment"); await F.wait(3);
      F.cue(3); await to("The COA against"); await F.wait(2.6); await to("Replay"); await F.wait(1.5);
      F.cue(4); await to("Team discussion"); await F.wait(3);
    }
  }
};
const act2 = a => '[data-act="' + a + '"]';
module.exports = scenes; Object.defineProperty(scenes, "__kit", { value: kit, enumerable: false });
