/* chars.js (AFAS 3420): who is playing. A cadet signed in to Storm HQ plays as themselves (roster name and org
 * chart photo); anyone else picks one of Practicum Adventure's character icons and types a name (shared/arcade.js).
 * There is no class list to keep up: the AS 300s on data/roster.js are only used as the test players.
 * AFASChars.list / get(id) / src(id)   the same shape shared/live-join.js expects
 * AFASChars.ladder(max)                the scoreboard ranks, scaled to the points a lesson has
 * Code organized with help from Claude (Anthropic), Dec 2026.
 */
(function (root) {
  'use strict';
  const A = root.D250Arcade, R = root.D250_ROSTER || {};
  const cls = Object.keys(R.people || {}).filter((k) => R.people[k][2] === 'AS300').map((k) => A.member(k));
  const list = cls.concat(A.guests());
  const byId = {}; list.forEach((c) => { byId[c.id] = c; });
  const get = (id) => byId[id] || (() => { const m = A.member(id); return m ? (byId[id] = m) : undefined; })();
  const src = (id) => { const c = get(id); return !c ? '' : c.img || A.draw(c.av); };
  // the same ladder and shares of the top score as Financial Readiness, so Col stays rare
  const INS = A.ROOT + 'financial-readiness/assets/insignia/';
  const STEPS = [['2d Lt', 0, '2dLt', 0.4], ['1st Lt', 0.16, '1stLt', 0.4], ['Capt', 0.32, 'Capt', 1.069], ['Maj', 0.47, 'Maj', 0.953], ['Lt Col', 0.66, 'LtCol', 0.953], ['Col', 0.79, 'Col', 2.0]];
  const ladder = (max) => STEPS.map(([rank, f, file, ar]) => ({ rank, at: Math.round(f * max / 100) * 100, file: INS + file + '.svg', ar }));
  root.AFASChars = { list, get, src, ladder };
})(this);
