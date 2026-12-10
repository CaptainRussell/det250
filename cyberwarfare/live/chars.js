/* chars.js (Cyberwarfare): the characters cadets pick on their phones, the same way as Financial Readiness
 * (financial-readiness/live/chars.js). The AS 400 class use their Storm HQ org chart photos (org-chart/photos);
 * the six Guests get a drawn 8-bit avatar in the Practicum Adventure style and type their own name.
 * CYChars.list        [{id, name, img, kind: 'cadet' | 'guest'}]
 * CYChars.get(id)     one of them
 * CYChars.src(id)     the picture's URL (a data: URL for guests)
 * CYChars.short(id)   the short name a team shows: the last name for the class, the label for a guest
 * CYChars.RANKS       the scoreboard ladder, the Cyberspace Operator badge: [{rank, at, file, ar}]
 * CYChars.rankOf(pts) the badge a score has earned
 * Code organized with help from Claude (Anthropic), Nov 2026.
 */
(function (root) {
  'use strict';
  const BASE = (document.currentScript && document.currentScript.src || '').replace(/live\/chars\.js.*$/, 'assets/');
  // the AS 400 class (Captain Russell, 30 Nov 2026: just the AS 400s), with their org chart photos
  const CADETS = [['AlbertJosephI', 'Joseph Albert'], ['AltTyceW', 'Tyce Alt'], ['CerfogliCeliaA', 'Celia Cerfogli'], ['ChienJohnJ', 'John Chien'], ['EdwardsonClaytonM', 'Clayton Edwardson'],
    ['GrossDylanG', 'Dylan Gross'], ['HymanNathanT', 'Nathan Hyman'], ['LuhringBlayneD', 'Blayne Luhring'], ['SalasAlfredoE', 'Alfredo Salas']];
  // guests: Practicum Adventure's preset avatars (practicum-adventure/data.js AVATARS)
  const GUESTS = [
    { id: 'g-pilot', name: 'Guest 1', skin: '#f2c9a0', hair: '#6b4423', style: 'none', acc: 'pilot', shirt: '#2f4f9f' },
    { id: 'g-shades', name: 'Guest 2', skin: '#f5d0b0', hair: '#111', style: 'buzz', acc: 'shades', shirt: '#556b2f' },
    { id: 'g-cap', name: 'Guest 3', skin: '#ffdbac', hair: '#d4a017', style: 'short', acc: 'cap', shirt: '#7a2b2b' },
    { id: 'g-glasses', name: 'Guest 4', skin: '#f1c27d', hair: '#a0522d', style: 'short', acc: 'glasses', shirt: '#2f4f9f' },
    { id: 'g-patrol', name: 'Guest 5', skin: '#eac39b', hair: '#3b2a1a', style: 'buzz', acc: 'patrol', shirt: '#6b6a4a' },
    { id: 'g-beard', name: 'Guest 6', skin: '#f5d0b0', hair: '#8a3b12', style: 'short', acc: 'beard', shirt: '#3d5a80' },
  ];
  function draw(a, i) {
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const x = c.getContext('2d'), R = (col, px, py, w, h) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    R(`hsl(${(i * 47 + 200) % 360},40%,22%)`, 0, 0, 12, 12);
    R(a.shirt, 1, 10, 10, 2); R('#ffd23f', 3, 10, 1, 1);
    R(a.skin, 3, 3, 6, 7); R(a.skin, 2, 5, 1, 2); R(a.skin, 9, 5, 1, 2);
    if (a.style === 'short') { R(a.hair, 3, 2, 6, 2); R(a.hair, 2, 3, 1, 2); R(a.hair, 9, 3, 1, 2); }
    if (a.style === 'buzz') R(a.hair, 3, 2, 6, 1);
    if (a.style === 'bun') { R(a.hair, 3, 2, 6, 2); R(a.hair, 5, 0, 2, 2); }
    if (a.style === 'puff') { R(a.hair, 2, 0, 8, 3); R(a.hair, 1, 1, 1, 3); R(a.hair, 10, 1, 1, 3); }
    R('#000', 4, 6, 1, 1); R('#000', 7, 6, 1, 1); R('#7a2b2b', 5, 8, 2, 1);
    switch (a.acc) {
      case 'shades': R('#000', 3, 5, 6, 2); R('#3fd8ff', 4, 5, 1, 1); R('#3fd8ff', 7, 5, 1, 1); break;
      case 'glasses': R('#ddd', 3, 5, 2, 2); R('#ddd', 7, 5, 2, 2); R('#000', 4, 6, 1, 1); R('#000', 7, 6, 1, 1); break;
      case 'beret': R('#2b6cb0', 2, 1, 8, 2); R('#2b6cb0', 8, 3, 2, 1); R('#ffd23f', 3, 2, 1, 1); break;
      case 'pilot': R('#6b4423', 2, 1, 8, 3); R('#9ad', 3, 4, 2, 1); R('#9ad', 7, 4, 2, 1); break;
      case 'cap': R('#1f3a6b', 3, 1, 6, 2); R('#1f3a6b', 2, 3, 9, 1); R('#fff', 5, 1, 2, 1); break;
      case 'patrol': R('#6b6a4a', 3, 1, 6, 2); R('#8a8761', 4, 1, 1, 1); R('#8a8761', 7, 2, 1, 1); R('#4f4e36', 2, 3, 8, 1); break;
      case 'beard': R(a.hair, 3, 7, 6, 3); R(a.hair, 2, 6, 1, 2); R(a.hair, 9, 6, 1, 2); R('#7a2b2b', 5, 8, 2, 1); R(a.skin, 4, 7, 4, 1); break;
    }
    return c.toDataURL();
  }
  const list = CADETS.map(([id, name]) => ({ id, name, kind: 'cadet', img: BASE + '../../org-chart/photos/' + id + '.jpg' }));
  // Guests (Captain Russell, 10 Dec 2026): anyone not signed in to Storm HQ picks one of Practicum Adventure's
  // 20 character icons (shared/arcade.js) and types their name. The six older guest ids stay known (not shown on
  // the pick screen) so a room saved before the change still draws them.
  const A = root.D250Arcade;
  let guestImgs = null;
  GUESTS.forEach((g) => list.push({ id: g.id, name: g.name, kind: 'guest', spec: g, old: true }));
  if (A) A.guests().forEach((g) => list.push(g));
  const byId = {}; list.forEach((c) => { byId[c.id] = c; });
  // A signed-in Storm HQ person who isn't in this class list still plays as themselves (roster name, org chart photo)
  function get(id) {
    if (byId[id]) return byId[id];
    const m = A && A.member(id); if (!m) return undefined;
    return (byId[id] = Object.assign(m, { extra: true }));
  }
  function src(id) {
    const c = get(id); if (!c) return '';
    if (c.img) return c.img;
    if (c.av != null && A) return A.draw(c.av);
    if (!guestImgs) { guestImgs = {}; GUESTS.forEach((g, i) => { guestImgs[g.id] = draw(g, i); }); }
    return guestImgs[id];
  }
  // the scoreboard ladder is the Cyberspace Operator badge (Captain Russell, 30 Nov 2026: a cyber theme). Out of 13,000
  // possible points (13 scored questions, up to 1,000 each), so Master takes nearly every answer right and fast
  // three levels only (Captain Russell, 30 Nov 2026): Basic, Senior and Master Cyberspace Operator, out of 13,000
  const RANKS = [['Basic', 0, 'basic', 360 / 107], ['Senior', 5500, 'senior', 360 / 151], ['Master', 10000, 'master', 360 / 151]]
    .map(([rank, at, file, ar]) => ({ rank, at, file: BASE + 'badges/' + file + '.png', ar }));
  const rankOf = (pts) => RANKS.filter((r) => pts >= r.at).pop();
  const short = (id) => { const c = get(id); if (!c) return ''; return c.kind === 'guest' ? c.name : c.last || c.name.slice(c.name.indexOf(' ') + 1); };
  root.CYChars = { list, get, src, short, RANKS, rankOf, BASE };
})(this);
