/* Storm HQ arcade characters (Captain Russell, 10 Dec 2026): the live class games (Financial Readiness,
   Cyberwarfare) sign a phone in as its owner when the person is signed in to Storm HQ, and anyone else
   continues as a guest with the 8-bit character icons from Practicum Adventure.

   D250Arcade.AVATARS       the 20 preset icons, copied from practicum-adventure/data.js AVATARS (keep in step)
   D250Arcade.draw(i)       icon i as a 12 x 12 data: URL, drawn like Practicum Adventure's presetAvatar()
   D250Arcade.guests(n)     [{id:'pa<i>', name:'Guest <i+1>', kind:'guest', av:i}] for the pick screens
   D250Arcade.member(key)   any roster person as a game character {id, name, kind:'cadet', img} (org chart
                            photo), so a signed-in cadet who isn't in a deck's class list still plays as
                            themselves; null for a key that isn't on the roster (data/roster.js) */
(function (root) {
  'use strict';
  const ME = document.currentScript && document.currentScript.src || '';
  const ROOT = ME.replace(/shared\/arcade\.js(\?.*)?$/, '');
  const AVATARS = [
    { g: 'm', skin: '#f1c27d', hair: '#2b1d0e', style: 'short', acc: 'none', shirt: '#3d5a80' },
    { g: 'm', skin: '#e0ac69', hair: '#111', style: 'buzz', acc: 'shades', shirt: '#556b2f' },
    { g: 'f', skin: '#c68642', hair: '#111', style: 'bun', acc: 'none', shirt: '#3d5a80' },
    { g: 'm', skin: '#8d5524', hair: '#111', style: 'buzz', acc: 'headset', shirt: '#2f4f9f' },
    { g: 'f', skin: '#ffdbac', hair: '#d4a017', style: 'long', acc: 'none', shirt: '#5b5b5b' },
    { g: 'm', skin: '#f1c27d', hair: '#a0522d', style: 'short', acc: 'glasses', shirt: '#2f4f9f' },
    { g: 'f', skin: '#e0ac69', hair: '#5a3a1a', style: 'long', acc: 'helmet', shirt: '#556b2f' },
    { g: 'f', skin: '#c68642', hair: '#2b1d0e', style: 'long', acc: 'glasses', shirt: '#7a2b2b' },
    { g: 'f', skin: '#ffdbac', hair: '#a0522d', style: 'long', acc: 'beret', shirt: '#2f4f9f' },
    { g: 'f', skin: '#8d5524', hair: '#111', style: 'puff', acc: 'none', shirt: '#3d5a80' },
    { g: 'm', skin: '#f1c27d', hair: '#111', style: 'none', acc: 'cap', shirt: '#556b2f' },
    { g: 'm', skin: '#d4a373', hair: '#5a3a1a', style: 'short', acc: 'mustache', shirt: '#5b5b5b' },
    { g: 'f', skin: '#e0ac69', hair: '#d4a017', style: 'bun', acc: 'shades', shirt: '#7a2b2b' },
    { g: 'm', skin: '#c68642', hair: '#111', style: 'none', acc: 'pilot', shirt: '#2f4f9f' },
    { g: 'f', skin: '#ffdbac', hair: '#7a4a2a', style: 'long', acc: 'headset', shirt: '#556b2f' },
    { g: 'm', skin: '#8d5524', hair: '#2b1d0e', style: 'short', acc: 'robot', shirt: '#5b5b5b' },
    { g: 'm', skin: '#d4a373', hair: '#2b1d0e', style: 'short', acc: 'beard', shirt: '#3d5a80' },
    { g: 'm', skin: '#ffdbac', hair: '#c0392b', style: 'mohawk', acc: 'none', shirt: '#556b2f' },
    { g: 'f', skin: '#8d5524', hair: '#111', style: 'long', acc: 'goggles', shirt: '#2f4f9f' },
    { g: 'f', skin: '#f1c27d', hair: '#5a3a1a', style: 'long', acc: 'bandana', shirt: '#7a2b2b' },
  ];
  const cache = {};
  function draw(i) {
    if (cache[i]) return cache[i];
    const a = AVATARS[i] || AVATARS[0];
    const c = document.createElement('canvas'); c.width = c.height = 12;
    const x = c.getContext('2d'), R = (col, px, py, w, h) => { x.fillStyle = col; x.fillRect(px, py, w, h); };
    R(`hsl(${i * 47 % 360},40%,22%)`, 0, 0, 12, 12);
    R(a.shirt, 1, 10, 10, 2); R('#ffd23f', 3, 10, 1, 1);
    R(a.skin, 3, 3, 6, 7); R(a.skin, 2, 5, 1, 2); R(a.skin, 9, 5, 1, 2);
    if (a.style === 'short') { R(a.hair, 3, 2, 6, 2); R(a.hair, 2, 3, 1, 2); R(a.hair, 9, 3, 1, 2); }
    if (a.style === 'buzz') R(a.hair, 3, 2, 6, 1);
    if (a.style === 'long') { R(a.hair, 3, 2, 6, 2); R(a.hair, 2, 3, 1, 6); R(a.hair, 9, 3, 1, 6); }
    if (a.style === 'bun') { R(a.hair, 3, 2, 6, 2); R(a.hair, 5, 0, 2, 2); }
    if (a.style === 'puff') { R(a.hair, 2, 0, 8, 3); R(a.hair, 1, 1, 1, 3); R(a.hair, 10, 1, 1, 3); }
    if (a.style === 'mohawk') R(a.hair, 5, 0, 2, 4);
    R('#000', 4, 6, 1, 1); R('#000', 7, 6, 1, 1); R('#7a2b2b', 5, 8, 2, 1);
    switch (a.acc) {
      case 'shades': R('#000', 3, 5, 6, 2); R('#3fd8ff', 4, 5, 1, 1); R('#3fd8ff', 7, 5, 1, 1); break;
      case 'glasses': R('#ddd', 3, 5, 2, 2); R('#ddd', 7, 5, 2, 2); R('#000', 4, 6, 1, 1); R('#000', 7, 6, 1, 1); break;
      case 'headset': R('#222', 2, 2, 8, 1); R('#222', 1, 4, 2, 3); R('#222', 9, 4, 2, 3); R('#222', 3, 8, 2, 1); break;
      case 'helmet': R('#4a5d23', 2, 1, 8, 3); R('#4a5d23', 1, 3, 10, 1); break;
      case 'beret': R('#2b6cb0', 2, 1, 8, 2); R('#2b6cb0', 8, 3, 2, 1); R('#ffd23f', 3, 2, 1, 1); break;
      case 'cap': R('#2f4f9f', 3, 1, 6, 2); R('#2f4f9f', 2, 3, 9, 1); R('#ffd23f', 5, 1, 2, 1); break;
      case 'mustache': R('#3a2a1a', 4, 7, 4, 1); break;
      case 'pilot': R('#6b4423', 2, 1, 8, 3); R('#9ad', 3, 4, 2, 1); R('#9ad', 7, 4, 2, 1); break;
      case 'beard': R(a.hair, 3, 8, 6, 2); R(a.hair, 2, 6, 1, 3); R(a.hair, 9, 6, 1, 3); R('#7a2b2b', 5, 8, 2, 1); break;
      case 'goggles': R('#333', 2, 4, 8, 3); R('#7fe7ff', 3, 5, 2, 1); R('#7fe7ff', 7, 5, 2, 1); break;
      case 'bandana': R('#c0392b', 2, 1, 8, 3); R('#fff', 4, 2, 1, 1); R('#fff', 7, 2, 1, 1); R('#c0392b', 10, 3, 1, 2); break;
      case 'robot': R('#9aa4b1', 3, 3, 6, 7); R('#ff2e63', 4, 6, 1, 1); R('#ff2e63', 7, 6, 1, 1); R('#9aa4b1', 5, 0, 2, 3); R('#555', 4, 8, 4, 1); break;
    }
    return (cache[i] = c.toDataURL());
  }
  const guests = () => AVATARS.map((a, i) => ({ id: 'pa' + i, name: 'Guest ' + (i + 1), kind: 'guest', av: i }));
  // "VanDevanderDonC" -> "Van Devander Don C" when the roster isn't loaded (first and last can't be told apart then)
  const split = (k) => k.replace(/([a-z])([A-Z])/g, '$1 $2');
  function member(key) {
    key = String(key || '');
    if (!/^[A-Z][A-Za-z]{2,40}$/.test(key)) return null;
    const R = root.D250_ROSTER, p = R && R.people && R.people[key];
    if (R && R.people && !p) return null;
    const name = p ? (p[1] ? p[1] + ' ' + p[0] : 'Ms. ' + p[0]) : split(key);
    return { id: key, name, last: p ? p[0] : name, kind: p && p[2] === 'Cadre' ? 'cadre' : 'cadet', img: ROOT + 'org-chart/photos/' + key + '.jpg' };
  }
  root.D250Arcade = { AVATARS, draw, guests, member, ROOT };
})(this);
