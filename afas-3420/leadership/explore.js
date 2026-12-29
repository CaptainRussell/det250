/* What cadets can tap on their own phones in Leadership: the org chart, the night crew, and the model with its three dimensions and six steps, so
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
    const P = SQUADRON.people, all = ['blake', 'diaz', 'nash', 'long', 'lind', 'snow', 'holt'], pic = (k) => `${dir}../squadron/art/${SQUADRON.pic(k)}`; let w = 'blake';
    const draw = () => { const p = P[w]; el.innerHTML = `<h1>The night crew</h1><div class="cr">${all.map((k) => `<button type="button" data-w="${k}" class="${k === w ? 'on' : ''}" aria-pressed="${k === w}"><img src="${pic(k)}" alt=""><b>${P[k].last}</b></button>`).join('')}</div><div class="card"><h2>${p.rank} ${p.first} ${p.last}</h2><p>${p.title}</p><p><i>“${p.says}”</i></p><p>${p.about}</p><h3>Off duty</h3><p>${p.off}</p></div>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (b) { w = b.dataset.w; draw(); } }; draw();
  }
  // the squadron's org chart, one tab at a time; a tap on anyone opens their job. cc is the commander the class hired
  const org = (cc) => (el, dir) => {
    const P = SQUADRON.people, pic = (k) => `${dir}../squadron/art/${SQUADRON.pic(k)}`, nm = (k) => `${P[k].rank} ${P[k].last}`; let f = 'x', w = null;
    const kids = (k) => Object.keys(P).filter((x) => x !== k && !SQUADRON.ccs.includes(x) && P[x].boss === (k === cc ? 'cc' : k));
    const row = (k) => { const p = P[k], go = f === 'x' && p.flight, up = p.boss === 'cc' ? cc : p.boss;
      return `<button type="button" ${go ? `data-f="${p.flight}"` : `data-w="${k}" aria-expanded="${k === w}"`} class="${k === w ? 'on' : ''}"><img src="${pic(k)}" alt=""><span><b>${nm(k)}</b>${p.title}${go ? `<em>See ${p.flight === 'a' ? 'Alpha' : 'Bravo'} Flight</em>` : ''}</span></button>${k === w ? `<div class="job"><ul>${(p.duties || []).map((d) => `<li>${d}</li>`).join('')}</ul>${up ? `<p>Reports to ${nm(up)}</p>` : ''}</div>` : ''}`; };
    const tree = (k) => { const c = f === 'x' && P[k].flight ? [] : kids(k); return `<li>${row(k)}${c.length ? `<ul>${c.map(tree).join('')}</ul>` : ''}</li>`; };
    const draw = () => { el.innerHTML = `<h1>Org chart</h1><p>Tap anyone to see their job.</p><div class="bar">${[['x', 'Front office'], ['a', 'Alpha'], ['b', 'Bravo']].map(([id, t]) => `<button type="button" data-f="${id}" class="${id === f ? 'on' : ''}" aria-pressed="${id === f}">${t}</button>`).join('')}</div><ul class="org">${tree(f === 'x' ? cc : f === 'a' ? 'mercer' : 'shah')}</ul>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) { f = b.dataset.f; w = null; } else w = b.dataset.w === w ? null : b.dataset.w; draw(); }; draw();
  };
  // the whole night again on their own phone, one page at a time, with nine endings to find
  function paths(el) {
    const A = window.AFASPaths, P = SQUADRON.people, NAME = { ce: 'Civil engineers', sis: 'A sister cyber squadron', sup: 'The unit counting on the mission', day: 'The day crew', post: 'The wing command post' }, done = new Set(); let who = null, d = null, C = null, f = null, pick = [];
    const btn = (a, v, t, s, on) => `<button type="button" class="pg${on ? ' on' : ''}" data-${a}="${v}"><b>${t}</b>${s ? `<span>${s}</span>` : ''}</button>`;
    // the three calls that matter under this commander: not the one he already made, plus the one that fixes the problem he caused
    const calls = () => ['ce', 'sis', 'sup'].filter((k) => k !== A.cc[who].k).concat(A.cc[who].fix);
    const draw = () => { const p = A[d], h = who && A.h(who, C || []); let x;
      if (!who) x = `<h1>Play the night again</h1><div class="card"><p>Who's your commander?</p></div>${SQUADRON.ccs.map((k) => btn('w', k, 'Lt Col ' + P[k].last, A.cc[k].was)).join('')}`;
      else if (d == null) x = `<h1>2300</h1><div class="card"><h3>Lt Col ${P[who].last}</h3><p>“${A.cc[who].said}”</p><p>The server room is at 84 degrees. What's the call?</p></div>${A.map((q, i) => btn('d', i, q.t)).join('')}`;
      else if (!C) x = `<h1>Page ${p.page}</h1><div class="card"><p>${p.now}</p><p>${A.cc[who].know}</p><p>You have time to call two of these. Who do you call?</p></div>${calls().map((k) => btn('c', k, NAME[k] || 'Lt Col ' + P[who].last, '', pick.includes(k))).join('')}`;
      else if (f == null) x = `<h1>Page ${p.page + 3}</h1><div class="card"><h3>${p.name}</h3><p>“${p.say(h)}”</p><p>${p.fact(h)}</p></div>${p.opts.map((o, i) => btn('f', i, o.t, o.sub)).join('')}`;
      else { const o = p.opts[f], r = o.out(h); done.add(d + '-' + f); x = `<h1>Page ${o.page}</h1><div class="card"><h2>${o.t}</h2><p>${r.scene}</p>${[['The mission', r.m], ['The servers', r.s], ['Lt Col ' + P[who].last, A.toll(who, d, f, C)]].map(([t, y]) => `<h3>${t}: ${y[0] ? 'good' : 'bad'}</h3><p>${y[1]}</p>`).join('')}</div><p class="nf">You've found ${done.size} of 9 endings.</p>${btn('again', 1, 'Start over')}`; }
      el.innerHTML = x; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset;
      if (s.w) who = s.w; else if (s.d) d = +s.d; else if (s.c) { pick = pick.includes(s.c) ? pick.filter((k) => k !== s.c) : pick.concat(s.c); if (pick.length === 2) C = pick; } else if (s.f) f = +s.f; else if (s.again) { who = d = C = f = null; pick = []; } draw(); };
    draw();
  }
  window.AFAS_X.leadership = { needs: ['../squadron/squadron.js?v=8', 'paths.js?v=2'], make: { model, crew, paths, ...Object.fromEntries(['hayes', 'cole', 'price'].map((k) => ['org-' + k, org(k)])) },
    css: '.cr { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin: 10px 0 12px; } .cr button { min-width: 0; padding: 8px 2px; border: 2px solid var(--line); border-radius: 14px; background: var(--panel); } .cr button.on { border-color: var(--gold); background: #2a2310; } .cr img { width: 56px; height: 56px; border-radius: 50%; } .cr b { display: block; font-size: 14px; } .pg { display: block; width: 100%; margin: 10px 0 0; padding: 14px 16px; text-align: left; border: 2px solid var(--line); border-radius: 14px; background: var(--panel); } .pg.on { border-color: var(--gold); background: #2a2310; } .pg b { display: block; font-size: 18px; } .pg span { display: block; margin-top: 3px; font-size: 15px; opacity: .8; } .nf { margin: 12px 4px 0; font-weight: 700; } .org, .org ul { margin: 0; padding: 0; list-style: none; } .org li > ul { margin-left: 14px; padding-left: 10px; border-left: 2px solid var(--line); } .org button { display: flex; width: 100%; gap: 10px; align-items: center; margin: 0 0 8px; padding: 8px 10px; text-align: left; border: 2px solid var(--line); border-radius: 14px; background: var(--panel); } .org button.on { border-color: var(--gold); background: #2a2310; } .org img { flex: none; width: 46px; height: 46px; border-radius: 50%; } .org span { min-width: 0; font-size: 14px; color: var(--soft); } .org b { display: block; font-size: 17px; color: var(--ink); } .org em { display: block; font-style: normal; font-weight: 750; color: var(--gold); } .org .job { margin: -2px 0 10px; padding: 10px 14px; border-radius: 12px; background: var(--panel2); font-size: 15px; } .org .job ul { padding-left: 16px; list-style: disc; } .org .job p { margin: 8px 0 0; font-weight: 750; }' };
})();
