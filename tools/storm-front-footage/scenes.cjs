/* The brief's scenes: for each clip, who plays (seats), the situation on the board (stage) and what they do (play).
   Everything on screen is the real game; only the situation is set up so a clip can show its point in half a minute.
   F (film.cjs): show (cut to one patch of the map or one element, everything else masked), click / rclick / move to a cell [x, y] or an element ("selector >> text"), wait, cue(step).
   Options: planning (stay in the planning room), ready (run on the seat page just before filming), days (real days played first), seed, speed (playback, 2 = 2x). */
"use strict";
/* set-up helpers, run in the White Cell's page */
function kit(M, E) {
  const g = M.game;
  return {
    clear() { g.units = []; g.known = { usa: {}, china: {} }; },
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
const FST = n => ".fstrip .fst >> " + n;
const act = (a, v) => '[data-act="' + a + '"]' + (v == null ? "" : '[data-val="' + v + '"]');
/* planning opens on the three phases of a match: start from step 1 */
const begin = p => p.evaluate(() => document.querySelector('.prgo[data-act="p-tab"]').click());
/* the approval card opens by itself (its card on Actions is off the picture) */
const approvals = F => F.p.evaluate(() => [...document.querySelectorAll('[data-act="apick"]')].find(e => /Awaiting/.test(e.innerText)).click());
/* a click that isn't part of the lesson: no cursor, between two shots */
const tap = (F, sel) => F.p.evaluate(s => { const i = s.indexOf(" >> "), l = [...document.querySelectorAll(i < 0 ? s : s.slice(0, i))]; (i < 0 ? l[0] : l.find(e => (e.innerText + " " + (e.getAttribute("aria-label") || "")).includes(s.slice(i + 4)))).click(); }, sel);

/* Each step shows only what it is about (Captain Russell, 25 Dec 2026: the full game screen was too much to take in):
   F.show cuts to one patch of the map or one box of a panel, everything else is masked, and the board holds only the units
   the clip needs. */
const act2 = a => '[data-act="' + a + '"]';
const scenes = {
  jfacc: {
    seats: ["JFACC"], planning: true, ready: begin,
    async play(F) {
      await F.show(".dcards", { cur: [.5, .95] }); F.cue(1); await F.wait(1);
      await F.click(".dcard"); await F.wait(1);
      await F.show(".prbar button", { min: 300, cur: [.75, .9] }); await F.wait(.3); await F.click(".prbar button");
      await F.act("start"); await F.wait(.1); await F.act("start"); await F.wait(.3); await approvals(F);
      await F.show("#sel .okrow", { cur: [.8, .9] }); F.cue(2); await F.wait(1);
      await F.click('#sel [data-v="ok"]'); await F.wait(.6); await F.show("#sel " + act("okconfirm"), { min: 340, cur: [.75, .9] }); await F.wait(.3);
      await F.click("#sel " + act("okconfirm")); await F.show([6, 8, 11, 12]); await F.wait(1.6);
    }
  },
  mob: {
    seats: ["DIRMOBFOR"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.b("usa", "amh", "usa-main");
      K.u("usa", "kc46", 12, 8).parked = false; K.u("usa", "c17", 14, 6); K.u("usa", "garrison", 14, 6);
      const a = K.u("usa", "f22", 11, 6); a.parked = false; K.order("usa", a, { to: [9, 8] });
    },
    async play(F) {
      await F.show([7, 5, 12, 9]); F.cue(1); await F.wait(1);
      await F.click([12, 8]); await F.wait(.8); await F.rclick([10, 8]); await F.wait(1.8);
      await F.show(".tankl"); F.cue(2); await F.wait(.8); await F.click(act("tank")); await F.wait(1.2);
      await tap(F, FST("C-17"));
      await F.show(".pcards.cargo", { min: 340 }); F.cue(3); await F.wait(.8); await F.click(act("load")); await F.wait(.5); await F.show([".pcards.cargo", act("loadlock")], { min: 340 });
      await F.click(act("loadlock"));
      await F.show([8, 5, 15, 11]); F.cue(4); await F.wait(.6); await F.rclick([11, 10]); await F.wait(2.2);
    }
  },
  a3: {
    seats: ["A3"],
    stage(M, E, K) {
      K.clear(); K.day(4); ["sqops", "wsa"].forEach(b => K.b("usa", b, "usa-main"));
      K.u("usa", "f22", 11, 8).parked = false; K.u("usa", "f35", 11, 7).parked = false; K.u("usa", "b2", 11, 6).parked = false; K.u("usa", "kc46", 13, 7).parked = false; K.u("usa", "e3", 11, 5).parked = false;
      K.out("usa", 10, 10); K.u("usa", "garrison", 10, 10);
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 8, 7); K.u("china", "j35", 8, 8).parked = false;
    },
    async play(F) {
      const B = [7, 5, 12, 9];
      await F.show(B); F.cue(1); await F.wait(1);
      await F.click([11, 8]); await F.wait(.8); await F.rclick([9, 8]); await F.wait(1.8);
      F.cue(2); await F.click([11, 7]); await F.wait(.4); await F.show("#sel .pcards.n3", { min: 340 }); await F.wait(.4); await F.click(act("loadout", "sead")); await F.wait(.8);
      await F.show(B); await F.rclick([9, 7]); await F.wait(1.8);
      F.cue(3); await F.click([11, 6]); await F.wait(.8); await F.rclick([8, 7]); await F.wait(2);
      F.cue(4); await F.luck(); await F.act("resolve"); await F.wait(.4); await F.until(() => !SFFX.busy(), 40); await F.wait(1);
    }
  },
  a2: {
    seats: ["A2"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.b("usa", "isr", "usa-main");
      K.u("usa", "e3", 13, 6).parked = false; K.u("usa", "decoy", 14, 8); K.u("usa", "kh11");
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7); K.u("china", "j35", 11, 4).parked = false;
    },
    async play(F) {
      await F.show([9, 3, 14, 7]); F.cue(1); await F.wait(1);
      await F.click([13, 6]); await F.wait(.8); await F.rclick([11, 6]); await F.wait(2);
      await tap(F, FST("KH-11")); await F.show([5, 5, 10, 9]); F.cue(2); await F.move([8, 8]); await F.wait(.3); await F.rclick([7, 7]); await F.wait(2.6);
      await tap(F, FST("E-3G")); await F.show([9, 3, 14, 7]); F.cue(3); await F.wait(.6); await F.rclick([11, 4]); await F.wait(2);
      await tap(F, FST("Decoy")); await F.show([".dlooks", act("dlock")]); F.cue(4); await F.wait(.8); await F.click(act("dlook") + " >> F-22"); await F.wait(.6); await F.click(act("dlock"));
      await F.show([10, 6, 15, 10]); await F.wait(1.8);
    }
  },
  a4: {
    seats: ["A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.supply(12); K.b("usa", "ces", "usa-main"); K.b("usa", "sqops", "usa-main");
      K.u("usa", "patriot", 13, 5, { ammo: 1 }); K.u("usa", "redhorse", 14, 9);
      M.drafts.usa.buyA3 = [{ id: "q1", item: "bld:wsa", at: "usa-main" }];
    },
    async play(F) {
      await tap(F, FST("Patriot"));
      await F.show(['#sel [aria-label="SAM posture"]', act("modelock")]); F.cue(1); await F.wait(1); await F.click(act("mode", "rapid")); await F.wait(.6); await F.click(act("modelock"));
      await F.show("#sel .mags", { min: 340 }); F.cue(2); await F.wait(1); await F.show(act("reload"), { min: 340, cur: [.8, .92] }); await F.click(act("reload")); await F.wait(1);
      await approvals(F); await F.show(["#sel .okrow", "#sel " + act("okconfirm")], { cur: [.8, .9] }); F.cue(3); await F.wait(.8); await F.click('#sel [data-v="ok"]'); await F.wait(.8);
      await F.click("#sel " + act("okconfirm")); await F.wait(.6);
      await tap(F, FST("RED HORSE")); await F.show([10, 6, 15, 10]); F.cue(4); await F.wait(1); await F.show(act("op"), { min: 340 }); await F.click(act("op")); await F.wait(.8);
      await approvals(F); await F.wait(.1); await tap(F, '#sel [data-v="ok"]'); await F.wait(.1); await tap(F, "#sel " + act("okconfirm")); await F.show([10, 6, 15, 10]); await F.wait(2);
    }
  },
  a5: {
    seats: ["A5"], days: 5, late: true, seed: 3,
    stage(M, E, K) {
      const d = M.drafts.usa; d.mainEffort = null; d.meLock = false; M.game.mePaid = null; d.approve = {}; d.learn = null; M.requests.usa = []; M.game.research.usa = 1; M.game.xp.usa = 6;
      d.units = {}; d.mark = null; d.sat = null; M.game.track = {}; M.game.effects = []; K.clear(); K.day(6); K.vp(11, 9); M.game.research.usa = 1; M.game.xp.usa = 6; M.game.upgrades.usa.done = { [Object.keys(M.game.upgrades.usa.done)[0]]: 1 };
      K.u("usa", "f22", 11, 7).parked = false; K.u("usa", "e3", 12, 5).parked = false; K.u("china", "j35", 8, 7).parked = false; K.u("china", "garrison", 7, 6);
    },
    async play(F) {
      await tap(F, act("mepick")); await F.show(".melist"); F.cue(1); await F.wait(1);
      await F.click(act("focus", "isr")); await F.wait(.6); await F.show([".melist", act("melock")]); await F.click(act("melock"), .5);
      await F.show([7, 4, 14, 9]); await F.wait(3);
      await tap(F, act("restree")); await F.wait(.1); await F.show(".ttwrap .rtree"); F.cue(2); await F.wait(1); await F.click(".rt.open"); await F.wait(.6);
      await F.show(act("learn"), { min: 340, cur: [.75, .9] }); await F.click(act("learn")); await F.wait(.3); await F.show(".ttwrap .rtree"); await F.wait(1.4);
      await tap(F, act("ttclose")); await tap(F, act("p-a5")); await F.wait(.1); await tap(F, '[data-act="p-awtab"][data-k="trend"]'); await F.wait(.1); await F.show(".awfig"); F.cue(3); await F.wait(3);
    }
  },
  dual: {
    seats: ["DIRMOBFOR", "A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.b("usa", "amh", "usa-main"); K.b("usa", "ces", "usa-main");
      K.u("usa", "kc46", 12, 6).parked = false; K.u("usa", "patriot", 13, 7, { ammo: 2 });
    },
    async play(F) {
      await F.show("#staff"); F.cue(1); await F.wait(1.4);
      await F.show([9, 5, 14, 9]); await F.click([12, 6]); await F.wait(.4); await F.rclick([10, 6]); await F.wait(1.6);
      await F.show("#staff"); F.cue(2); await F.wait(.4); await F.click('[data-hat="A4/A7"]'); await F.wait(1.4);
      await F.show([9, 5, 14, 9]); F.cue(3); await F.click([13, 7]); await F.wait(.6); await F.rclick([14, 8]); await F.wait(2);
    }
  },
  plan: {
    seats: ["JFACC", "A5"], planning: true, ready: begin,
    async play(F) {
      const next = () => tap(F, ".prbar button"), up = (q, sel) => `${sel}:has(${q})`, O = { cur: [.5, .95] };
      await F.p.evaluate(() => document.querySelector('.planroom [data-hat="A5"]').click()); await F.wait(.1);
      await F.show(".planroom .pmap"); F.cue(1); await F.wait(2.4); await next();
      await F.show(".planroom .rtree"); F.cue(2); await F.wait(.8); await F.click(act2("p-first") + ".open"); await F.wait(1.2); await next();
      await F.show(".ptiles.perks", { pad: 6 }); F.cue(3); await F.wait(.6); await F.click(act2("p-perk")); await F.wait(1.2); await next();
      await F.show(".planroom .pmap"); F.cue(4); await F.wait(.4); await F.rclick('[data-act="p-spot"][data-x="13"][data-y="5"]'); await F.wait(1.4); await next();
      await F.show(".eschs", { min: 340 }); F.cue(5); await F.wait(.3); for (const k of ["hop", "sweep", "base"]) { await F.click('[data-act="p-coa"][data-k="' + k + '"]', .5); await F.wait(.4); }
      await F.show(".ecard.ccard"); await F.click(act2("p-rec")); await F.wait(1); await next();
      await F.show(".ecard.ml"); F.cue(6); await F.wait(.4); await F.click('[data-act="p-esch"][data-w="ml"][data-k="hop"]'); await F.wait(.6); await F.show(".ecard.md"); await F.click('[data-act="p-esch"][data-w="md"][data-k="base"]'); await F.wait(1); await next();
      await F.p.evaluate(() => document.querySelector('.planroom [data-hat="JFACC"]').click()); await F.show(".dcards", O); F.cue(7); await F.wait(.6); await F.click(".dcard"); await F.wait(.8);
      await F.show(".prbar button", { min: 300, cur: [.75, .9] }); await F.wait(.3); await F.click(".prbar button");
    }
  },
  map: {
    seats: ["A3"],
    stage(M, E, K) {
      K.clear(); K.day(3); K.vp(9, 7); K.supply(12); K.xp(5); K.b("usa", "sqops", "usa-main");
      K.u("usa", "f22", 13, 7).parked = false; K.u("china", "j20", 1, 5);
    },
    async play(F) {
      await F.show('[data-stat^="vp"]', { min: 300 }); F.cue(1); await F.wait(2.4);
      await F.show('[data-stat^="sup"]', { min: 300 }); F.cue(2); await F.wait(2.4);
      await F.show('[data-stat^="rp"]', { min: 300 }); F.cue(3); await F.wait(2.4);
      await F.show([9, 5, 14, 9]); F.cue(4); await F.wait(.6); await F.click([13, 7]); await F.wait(1); await F.rclick([10, 7]); await F.wait(2.4);
    }
  },
  fd: {
    seats: ["A3", "A4/A7"],
    stage(M, E, K) {
      K.clear(); K.day(2); K.supply(14); K.b("usa", "ces", "usa-main"); K.u("usa", "f22", 14, 6);
    },
    async play(F) {
      const row = '.ttwrap .ttr:has([data-val="bld:sqops"]) .ttc';
      await tap(F, act("fdopen")); await F.wait(.2); await F.show(row, { gap: 0 }); F.cue(1); await F.wait(2);
      F.cue(2); await F.click(act("ttpick", "bld:sqops")); await F.wait(.8);
      await F.show(act("addbuy"), { min: 340, cur: [.75, .9] }); await F.click(act("addbuy")); await F.wait(.5); await F.show(row, { gap: 0 }); await F.wait(1.2);
      await tap(F, act("ttclose")); await tap(F, '[data-hat="A4/A7"]'); await F.wait(.1); await approvals(F); await F.show(["#sel .okrow", "#sel " + act("okconfirm")], { cur: [.8, .9] }); F.cue(3); await F.wait(.8);
      await F.click('#sel [data-v="ok"]'); await F.wait(.8); await F.click("#sel " + act("okconfirm")); await F.show("#sel .okrow.done", { min: 340 }); await F.wait(1.4);
    }
  },
  fog: {
    seats: ["A3"], left: 4, speed: 1,
    stage(M, E, K) {
      K.clear(); K.day(3);
      const a = K.u("usa", "f22", 13, 6), c = K.u("usa", "e3", 14, 8); a.parked = c.parked = false; K.order("usa", a, { to: [10, 7] }); K.order("usa", c, { to: [11, 8] });
      K.u("china", "garrison", 7, 6); K.u("china", "hq9", 7, 7, { mode: "rapid" }); K.u("china", "kj500", 8, 5).parked = false;
    },
    async play(F) {
      await F.luck(); await F.show([7, 4, 14, 9], { cur: [1.2, 1.2] }); F.cue(1); await F.wait(1);
      await F.until(() => SFFX.busy(), 10); F.cue(2); await F.wait(3.2); F.cue(3); await F.until(() => !SFFX.busy(), 40); await F.wait(1.5);
    }
  },
  debrief: {
    seats: ["A5"], days: 10, late: true, seed: 13,
    async play(F) {
      const card = t => F.p.evaluate(t => { document.querySelectorAll("#aar [data-ft]").forEach(e => e.removeAttribute("data-ft")); [...document.querySelectorAll("#aar section.card")].find(e => e.querySelector("h3").innerText.includes(t)).setAttribute("data-ft", ""); }, t);
      const cut = async (t, n, o) => { if (n > 1) await F.wait(.1); await card(t); await F.show(n === 2 ? "[data-ft] .moecs" : n === 3 ? "[data-ft] .aarmaps .mini" : "[data-ft]", Object.assign({ cur: [1.2, 1.2] }, o)); F.cue(n); await F.wait(3); };
      await cut("Points over time", 1); await cut("A9 assessment", 2); await cut("The COA against", 3); await cut("Team discussion", 4);
    }
  }
};
module.exports = scenes; Object.defineProperty(scenes, "__kit", { value: kit, enumerable: false });
