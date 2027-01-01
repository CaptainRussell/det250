/* Slide 2 of lesson 3, in place of the usual rules (Captain Russell, 31 Dec 2026: the class knows how these lessons work by now, so this slide is only about
 * working as a team). Three pictures: on your own in Lessons 1 and 2, a team today, and 6 against 6 in the wargame that comes next.
 */
(function () {
  'use strict';
  const { head, room } = L3, GOLD = '#f1be48', DIM = '#4a628f', BLUE = '#5aa9ff', ORANGE = '#ff9a4d', C4 = [GOLD, '#7ee0c3', '#5aa9ff', '#ff8f8f'];
  const man = (x, y, s, c, cls, d) => `<g transform="translate(${x} ${y}) scale(${s})"><g class="${cls || ''}" style="--d:${d || 0}s" fill="${c}"><circle cy="-32" r="21"/><path d="M-39 36c0-28 16-43 39-43s39 15 39 43z"/></g></g>`;
  const bub = (x, y, d, c, flip) => `<g transform="translate(${x} ${y})${flip ? ' scale(-1 1)' : ''}"><g class="pop" style="--d:${d}s"><path fill="${c}" d="M-26-20h52a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9h-36l-14 13v-13h-2a9 9 0 0 1-9-9v-18a9 9 0 0 1 9-9z"/><path d="M-19-8h38M-19 3h24" stroke="#10182c" stroke-width="4.500" stroke-linecap="round"/></g></g>`;
  const svg = (s) => `<svg viewBox="0 0 440 320" fill="none" aria-hidden="true">${s}</svg>`;
  // one student with a phone, and the others off on their own
  const solo = () => svg(`${man(62, 196, 1.05, DIM)}${man(378, 196, 1.05, DIM)}<path d="M131 74v190M309 74v190" stroke="${DIM}" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 17"/>${man(220, 190, 2, GOLD, 'pop', 0.3)}
    <g class="pop" style="--d:.7s"><rect x="186" y="176" width="68" height="108" rx="13" fill="#10182c" stroke="#fff" stroke-width="5"/><path d="M203 229l12 13 23-26" stroke="#4fd08c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/></g>`);
  // four people, each with a piece of the same picture
  const JIG = ['M0 0H80V27a13 13 0 0 1 0 26V80H53a13 13 0 0 0-26 0H0z', 'M80 0H160V80H133a13 13 0 0 1-26 0H80V53a13 13 0 0 0 0-26z', 'M0 80H27a13 13 0 0 1 26 0H80V107a13 13 0 0 0 0 26V160H0z', 'M80 80H107a13 13 0 0 0 26 0H160V160H80V133a13 13 0 0 1 0-26z'];
  const team = () => svg(`${[[62, 92], [378, 92], [62, 262], [378, 262]].map(([x, y], i) => man(x, y, 1.15, C4[i], 'pop', 0.1 + i * 0.12)).join('')}<g transform="translate(140 80)">${JIG.map((d, i) => `<path class="jig" style="--d:${0.75 + i * 0.16}s;--x:${i % 2 ? 46 : -46}px;--y:${i > 1 ? 34 : -34}px" d="${d}" fill="${C4[i]}" stroke="#10182c" stroke-width="5" stroke-linejoin="round"/>`).join('')}</g>`);
  // six on each side of a hex map, talking to their own team
  const hex = (x, y, c) => `<path d="M${x} ${y - 24}l21 12v24l-21 12-21-12v-24z" fill="${c || '#1b3157'}" stroke="#4a628f" stroke-width="3"/>`;
  const SPOT = [[42, 150], [103, 150], [28, 222], [89, 222], [42, 294], [103, 294]];
  const war = () => svg(`${[0, 1, 2, 3, 4].map((r) => [0, 1, 2].map((c) => hex(157 + c * 42 + (r % 2 ? 21 : 0), 92 + r * 36, r === 2 && c === 1 ? '#3d7a53' : r === 1 && c === 1 ? '#3d7a53' : '')).join('')).join('')}
    ${SPOT.map(([x, y], i) => man(x, y, 0.66, BLUE, 'pop', 0.1 + i * 0.07)).join('')}${SPOT.map(([x, y], i) => man(440 - x, y, 0.66, ORANGE, 'pop', 0.1 + i * 0.07)).join('')}${bub(58, 74, 0.7, '#fff')}${bub(118, 44, 1.1, '#fff')}${bub(382, 74, 0.9, '#fff', 1)}${bub(322, 44, 1.3, '#fff', 1)}`);

  L3.asTeam = (el) => {
    const IT = [[solo, 'Lessons 1 and 2', 'You voted on your own', 'Every phone was one vote.'], [team, 'Today', 'Your team decides', 'There are about four of you, and nobody\'s phone has the whole picture.'], [war, 'Next week', 'Wargaming, 6 against 6', 'You\'ll need to talk to each other to win.']];
    el.innerHTML = head('Rules', 'Today you work as a team') + `<div class="abs tog">${IT.map(([p, k, a, b], i) => `<section data-c="${i + 1}" class="${i === 1 ? 'now' : ''}">${p()}<small>${k}</small><b>${a}</b><span>${b}</span></section>`).join('')}</div>
      <div class="abs in lab" style="left:90px;top:826px;font-size:24px;--d:.5">Still need to join? Room code <b style="color:var(--gold)">${room().code}</b></div>`;
    return AFASDeck.S.clicky(el);
  };
})();
