/* Lesson 3's shared pieces: pictures and names, small drawing helpers, and the teams of about four that the class stays in all lesson. teams.js holds the wheel
 * that makes the teams and the team jobs, office.js One Busy Afternoon, and emails.js the two emails. The live activities run on the phones through the engine's
 * S.game (view = what one phone shows, drawn in ../join/phone.js; msg = what it sends back) and leave their results in room().done:
 *   x-teams {t: [[cid]], fixed, spun}
 * The mood game and the listening rounds, where cadets acted out people in the squadron, came out on 2 Jan 2027 (Captain Russell: they felt like Charades).
 */
(function () {
  'use strict';
  const T = AFASTalk, Q = SQUADRON, P = Q.people, ST = AFASStory, ART = '../squadron/art/';
  const deck = () => window.AFASDeck, room = () => deck().room, esc = (s) => deck().esc(s), face = (p, px) => deck().S.face(p, px);
  const pic = (k, v) => ART + (v ? Q.pic(k).replace('.svg', '-' + v + '.svg') : Q.pic(k)), nm = (k) => `${P[k].rank} ${P[k].last}`, cc = () => ST.get('cc') || 'hayes';
  const head = (k, t) => `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">${k}</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">${t}</h1>`;
  const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const last = (p) => { const r = (((window.D250_ROSTER || {}).people || {})[p.char] || [])[0]; return r || p.name; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ====================================================================== the teams: about four people each, the same ones all lesson
  const pl = (cid) => { const p = room().players[cid] || { char: 'pa0', name: 'Cadet' }; return { cid, char: p.char, name: p.name, bot: p.bot }; };
  const deal = (l) => { const n = Math.max(1, Math.ceil(l.length / 4)), t = Array.from({ length: n }, () => []); mix(l).forEach((x, i) => t[i % n].push(x)); return t; };
  // fix: something has used the teams (or the wheel made them, and they're already sitting together), so from now on a late joiner goes to the smallest one and nobody gets moved
  function teams(fix) {
    const l = room().list().map((p) => p.cid); let d = room().done['x-teams']; if (!l.length) return [];
    const got = d ? d.t.flat() : [], gone = got.some((x) => !l.includes(x)), late = l.filter((x) => !got.includes(x)); let ch = 0;
    if (!d || (!d.fixed && !d.spun && (gone || late.length))) { d = room().done['x-teams'] = { t: deal(l) }; ch = 1; }
    else if (gone || late.length) { d.t = d.t.map((t) => t.filter((x) => l.includes(x))).filter((t) => t.length); late.forEach((x) => { const m = d.t.slice().sort((a, b) => a.length - b.length)[0]; m && m.length < 5 ? m.push(x) : d.t.push([x]); }); ch = 1; }
    if (fix && !d.fixed) { d.fixed = 1; ch = 1; }
    if (ch) room().save(); return d.t.map((t) => t.map(pl));
  }
  const teamOf = (cid) => { const t = teams(1), i = t.findIndex((x) => x.some((p) => p.cid === cid)); return i < 0 ? null : { i, all: t[i], m: t[i].findIndex((p) => p.cid === cid) }; };
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  const mark = (ok) => `<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ok ? '<path d="M5 13l4.500 4.500L19 7.500"/>' : '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'}</svg>`;

  const quiet = (el) => el.querySelectorAll('.in').forEach((x) => { x.style.animation = 'none'; x.style.opacity = 1; x.style.transform = 'none'; });

  window.L3 = { deck, room, esc, face, pic, nm, cc, head, mark, last, reduce, mix, pl, deal, teams, teamOf, clock, quiet };
})();
