/* What cadets can tap on their own phones in Leadership: the night crew, and the model with its three dimensions and six steps, so
 * nobody has to memorize it during the storm. Bump `explore` in lesson.js with every change here. */
(function () {
  'use strict';
  const M = { 'The Person': ['How you handle yourself.', [['Self-aware', 'You know how you react, and what other people see when you do.'], ['Calm', 'If you panic, your crew panics. If you\'re calm, they\'ll be calm.'], ['Resilient', 'You take a setback and find another way.']]],
    'The Situation': ['What\'s happening, and what needs to be done about it.', [['Perceive', 'Find out what\'s happening.'], ['Orient', 'Work out what it means and what you still don\'t know.'], ['Predict', 'Look for the pattern. What happens next?'], ['Decide', 'Pick a course of action.'], ['Operationalize', 'Turn the decision into tasks for people.'], ['Communicate', 'Tell everyone who needs to know, and keep telling them.']]],
    'Connectivity': ['Who you lead, whether or not they work for you.', [['Down', 'Your crew.'], ['Up', 'Your bosses. Tell them early, bring options, and don\'t promise too much.'], ['Across', 'Other units on base.'], ['Beyond', 'People and organizations outside the base.']]] };
  function model(el) {
    let t = 'The Person';
    const draw = () => { el.innerHTML = `<h1>Meta-leadership</h1><div class="bar">${Object.keys(M).map((k) => `<button type="button" data-t="${k}" class="${k === t ? 'on' : ''}" aria-pressed="${k === t}">${k}</button>`).join('')}</div><div class="card"><p>${M[t][0]}</p>${M[t][1].map(([a, b]) => `<h3>${a}</h3><p>${b}</p>`).join('')}</div>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) { t = b.dataset.t; draw(); } }; draw();
  }
  function crew(el, dir) {
    const P = SQUADRON.people, all = ['blake', 'diaz', 'nash', 'long', 'lind', 'snow', 'holt'], pic = (k) => `${dir}../squadron/art/${k}.svg`; let w = 'blake';
    const draw = () => { const p = P[w]; el.innerHTML = `<h1>The night crew</h1><div class="cr">${all.map((k) => `<button type="button" data-w="${k}" class="${k === w ? 'on' : ''}" aria-pressed="${k === w}"><img src="${pic(k)}" alt=""><b>${P[k].last}</b></button>`).join('')}</div><div class="card"><h2>${p.rank} ${p.first} ${p.last}</h2><p>${p.title}</p><p><i>“${p.says}”</i></p><p>${p.about}</p><h3>Off duty</h3><p>${p.off}</p></div>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) { w = b.dataset.w; draw(); } }; draw();
  }
  window.AFAS_X.leadership = { needs: ['../squadron/squadron.js?v=7'], make: { model, crew },
    css: '.cr { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 10px 0 12px; } .cr button { min-width: 0; padding: 8px 2px; border: 2px solid var(--line); border-radius: 14px; background: var(--panel); } .cr button.on { border-color: var(--gold); background: #2a2310; } .cr img { width: 56px; height: 56px; border-radius: 50%; } .cr b { display: block; font-size: 14px; }' };
})();
