/* What cadets can tap and slide on their own phones in A Leader of Character (Captain Russell, 28 Dec 2026: like the charts in
 * Financial Readiness). A slide names a piece with explore: '<id>' in lesson.js, and ../join/phone.js loads this file and draws it once.
 * Nobody's answers here go anywhere. package2 opens on what the class has just heard about each officer and wasn't in the package, so it only goes on
 * slides after The details. Bump `explore` in lesson.js with every change here. */
(function () {
  'use strict';
  const $ = (e, s) => e.querySelector(s), li = (a) => a.map((t) => `<li>${t}</li>`).join('');
  const tabs = (a, on, k) => `<div class="bar">${a.map(([id, t]) => `<button type="button" data-${k}="${id}" class="${id === on ? 'on' : ''}" aria-pressed="${id === on}">${t}</button>`).join('')}</div>`;

  // anyone in the squadron, a tap away
  function squad(el, dir) {
    const P = SQUADRON.people, all = Object.keys(P).filter((k) => k !== 'frank' && !SQUADRON.ccs.includes(k)), pic = (k) => `${dir}../squadron/art/${k}.svg`;
    let f = 'x', who = null;
    const draw = () => { const p = who && P[who];
      el.innerHTML = p ? `<button type="button" class="big-btn" data-back>Back to everyone</button><div class="card pers"><img src="${pic(who)}" alt=""><h2>${p.rank} ${p.first} ${p.last}</h2><p>${p.title}</p><blockquote>“${p.says}”</blockquote><p>${p.about}</p><h3>Off duty</h3><p>${p.off}</p><h3>Around the squadron</h3>${Object.entries(p.ties || {}).map(([k, t]) => `<button type="button" class="tie" data-w="${k}"><img src="${pic(k)}" alt=""><span><b>${P[k].rank} ${P[k].last}</b>${t}</span></button>`).join('')}</div>`
        : `<h1>Meet the 250th</h1><p>Tap anyone. You'll see them again this semester.</p>${tabs([['x', 'Front office'], ['a', 'Alpha'], ['b', 'Bravo']], f, 'f')}<div class="crew">${all.filter((k) => (P[k].flight || 'x') === f).map((k) => `<button type="button" data-w="${k}"><img src="${pic(k)}" alt=""><b>${P[k].last}</b><span>${P[k].rank}</span></button>`).join('')}</div>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.f) f = b.dataset.f; else { who = b.dataset.w || null; scrollTo(0, 0); } draw(); };
    draw();
  }

  // the three packages, short enough for a phone
  const pack = (more) => (el, dir) => {
    const O = OFFICERS; let o = O.list[0], t = more ? 'me' : 'rec';
    const VIEW = {
      rec: () => `<div class="nums">${[[o.strat ? o.strat[0] : 'None', 'Stratification'], [o.pfra.total, 'PFRA, ' + o.pfra.cat], [o.deploy, o.deploy > 1 ? 'Deployments' : 'Deployment'], [o.years, 'Years in uniform']].map(([n, s]) => `<div><b>${n}</b><span>${s}</span></div>`).join('')}</div><h3>Ribbons</h3><p>Tap one to see what it's for.</p>${O.rackHTML(o, 78)}`,
      car: () => `<ol class="jl">${o.career.slice().reverse().map((c) => `<li><b>${c[2]}</b><span>${((a, b) => (a === b ? a : a + ' to ' + b))(Math.floor(c[0]), c === o.career[o.career.length - 1] ? 'now' : Math.floor(c[1]))}, ${c[4]}</span></li>`).join('')}</ol><h3>Schools</h3><ul>${li(o.edu.map((x) => `${x[0]}, ${x[1]}, ${x[2]}`).concat(o.pme.map((x) => `${x[0]}, ${x[1].toLowerCase()}, ${x[2]}`), o.pce.map((x) => `${x[0]}, ${x[1]}`)))}</ul>`,
      ev: () => `${[['Executing the mission', 'mission'], ['Leading people', 'people'], ['Managing resources', 'resources'], ['Improving the unit', 'improve'], ['The wing commander says', 'hlr']].map(([h, k]) => `<h3>${h}</h3><p>${o.opb[k]}</p>`).join('')}`,
      me: () => `<h3>What their people say</h3>${o.say.map((x) => `<p>“${x}”</p>`).join('')}<h3>What isn't in the package</h3><p>${o.hid}</p><h3>Family</h3><p>${o.family}</p><h3>What's next for him</h3><p>${o.next}</p><h3>First 90 days</h3><p>${o.plan}</p>`,
    };
    const draw = () => { el.innerHTML = `<div class="off">${O.list.map((x) => `<button type="button" data-o="${x.id}" class="${x === o ? 'on' : ''}" aria-pressed="${x === o}"><img src="${dir + x.art}" alt=""><b>${x.last}</b></button>`).join('')}</div>${tabs((more ? [['me', 'New details']] : []).concat([['rec', 'Record'], ['car', 'Career'], ['ev', 'Evaluation']]), t, 't')}<div class="card">${VIEW[t]()}</div><p class="small"><a href="${dir}packages/?who=${o.id}" target="_blank" rel="noopener">Open Lt Col ${o.last}'s whole package</a></p>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.o) o = O.list.find((x) => x.id === b.dataset.o); else if (b.dataset.t) t = b.dataset.t; draw(); };
    draw();
  };

  // the six patch ideas, to look at up close
  function patches(el, dir) {
    const Q = SQUADRON, art = (k) => `${dir}../squadron/art/patch-${k}.svg`; let w = null;
    const draw = () => { const p = w && Q.patches[w], b = p && Q.people[p.by];
      el.innerHTML = p ? `<button type="button" class="big-btn" data-back>Back to all six</button><div class="card pers"><img class="pt" src="${art(w)}" alt="${p.name} patch"><h2>${p.motto}</h2><p>${p.en}</p><p>${p.on}</p><h3>In uniform colors</h3><img class="pt sm" src="${art(w + '-ocp')}" alt=""><h3>Whose idea</h3><p>${b.rank} ${b.last}, ${b.title}</p></div>`
        : `<h1>The six ideas</h1><p>Tap one to see it up close.</p><div class="pts">${Object.keys(Q.patches).map((k) => `<button type="button" data-w="${k}"><img src="${art(k)}" alt=""><b>${Q.patches[k].name}</b></button>`).join('')}</div>`; };
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; w = b.dataset.w || null; scrollTo(0, 0); draw(); };
    draw();
  }

  const slide = (i, name, max, v) => `<div class="row"><label for="x${i}">${name}<b><i>${v}</i> of ${max}</b></label><input type="range" id="x${i}" data-i="${i}" min="0" max="${max}" step="1" value="${v}"></div>`;

  // the course grade, from the six things on the slide
  function grade(el) {
    const A = [['Participation', 10], ['Discussion posts', 10], ['Wargaming', 20], ['Practicum', 20], ['Advocacy briefing', 20], ['Final reflection', 20]], v = [10, 9, 17, 18, 17, 18];
    const L = [[93, 'A'], [90, 'A-'], [87, 'B+'], [83, 'B'], [80, 'B-'], [77, 'C+'], [73, 'C'], [70, 'C-'], [66, 'D+'], [63, 'D'], [60, 'D-'], [0, 'F']];
    el.innerHTML = `<h1>What would that get you?</h1><div class="card"><div class="big" aria-live="polite"><span></span><small></small></div></div>${A.map((a, i) => slide(i, a[0], a[1], v[i])).join('')}`;
    const sum = () => { const t = v.reduce((x, y) => x + y, 0); $(el, '.big span').textContent = L.find((l) => t >= l[0])[1]; $(el, '.big small').textContent = t + ' of 100'; }; sum();
    el.oninput = (e) => { const i = +e.target.dataset.i; v[i] = +e.target.value; e.target.previousElementSibling.querySelector('i').textContent = v[i]; sum(); };
  }

  // Holm Center Form 6: a row that's unsatisfactory is a zero, and each mandatory requirement missed takes 21
  function form6(el) {
    const A = [['Introduction', 4], ['Body', 20], ['References', 10], ['Summary', 4], ['Verbal expression', 16], ['Movement, gestures, animation', 16], ['Eye contact', 10], ['Clarity', 12], ['Slides', 8]], v = [4, 17, 8, 4, 13, 12, 8, 10, 7], MUST = ['Met objective', 'Time: 5 to 9 minutes', 'Organization', 'Prepared briefing', 'Professional conduct'], off = new Set();
    el.innerHTML = `<h1>Score a briefing</h1><div class="card"><div class="big" aria-live="polite"><span></span><small></small></div></div><div class="forms">${['front', 'back'].map((x) => `<a href="../leader-of-character/art/form6-${x}.webp" target="_blank" rel="noopener"><img src="../leader-of-character/art/form6-${x}.webp" alt="">Form 6, ${x}</a>`).join('')}</div><h3>Mandatory requirements</h3><p>Tap one to mark it Unsatisfactory.</p><div class="must">${MUST.map((m, i) => `<button type="button" data-m="${i}" aria-pressed="false">${m}<b>21 off</b></button>`).join('')}</div><h3>The points</h3>${A.map((a, i) => slide(i, a[0], a[1], v[i])).join('')}`;
    const sum = () => { const t = Math.max(0, v.reduce((x, y) => x + y, 0) - 21 * off.size); $(el, '.big span').textContent = t; $(el, '.big small').textContent = `of 100, so ${(t / 5).toFixed(1)} of your 20`; }; sum();
    el.oninput = (e) => { const i = +e.target.dataset.i; v[i] = +e.target.value; e.target.previousElementSibling.querySelector('i').textContent = v[i]; sum(); };
    el.onclick = (e) => { const b = e.target.closest('[data-m]'); if (!b) return; const m = b.dataset.m, on = !off.has(m); off[on ? 'add' : 'delete'](m); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); sum(); };
  }

  window.AFAS_X['leader-of-character'] = {
    needs: ['officers.js?v=17', '../squadron/squadron.js?v=8'],
    make: { patches, squad, package: pack(false), package2: pack(true), grade, form6 },
    css: `.xp .pts { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; } .xp .pts button { padding: 10px; border: 2px solid var(--line); border-radius: 16px; background: var(--panel); font-size: 17px; } .xp .pts img { display: block; width: 100%; height: auto; } .xp .pers img.pt { width: 260px; max-width: 100%; height: auto; border-radius: 0; background: none; border: 0; } .xp .pers img.pt.sm { width: 150px; }
.xp .forms { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 12px 0; } .xp .forms a { color: inherit; font-weight: 700; font-size: 15px; text-align: center; } .xp .forms img { display: block; width: 100%; border-radius: 6px; margin-bottom: 6px; } .xp label i { font-style: normal; } .xp .bar button { flex: 1 1 auto; padding: 8px 6px; font-size: 14px; } .xp .crew { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; } .xp .crew button { min-width: 0; padding: 8px 2px; border: 2px solid var(--line); border-radius: 14px; background: var(--panel); text-align: center; } .xp .crew img { width: 56px; height: 56px; border-radius: 50%; } .xp .crew b, .xp .crew span { display: block; font-size: 14px; } .xp .crew span { font-size: 13px; color: var(--soft); }
.pers { margin-top: 12px; } .pers > img { display: block; width: 150px; height: 150px; margin: 0 auto 10px; border-radius: 22px; border: 3px solid var(--gold); } .pers h2, .pers > h2 + p { text-align: center; } .pers blockquote { margin: 0 0 12px; font: italic 19px/1.35 var(--head); text-align: center; } .pers p { margin-bottom: 8px; }
.tie { display: flex; width: 100%; gap: 10px; align-items: center; text-align: left; margin-top: 8px; padding: 8px 10px; border: 2px solid var(--line); border-radius: 12px; background: var(--panel2); font-size: 15px; color: var(--soft); } .tie img { flex: none; width: 44px; height: 44px; border-radius: 50%; } .tie b { display: block; color: var(--ink); }
.off { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-bottom: 10px; } .off button { padding: 8px 4px; border: 2px solid var(--line); border-radius: 14px; background: var(--panel); } .off button.on { border-color: var(--gold); background: #2a2310; } .off img { display: block; width: 64px; height: 64px; margin: 0 auto 4px; border-radius: 50%; }
.xp .nums { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .xp .nums div { padding: 10px 6px; border-radius: 12px; background: var(--panel2); text-align: center; } .xp .nums b { display: block; font-size: 25px; color: var(--gold); } .xp .nums span { font-size: 14px; color: var(--soft); }
.rack { display: grid; gap: 1px; justify-content: center; } .rack > div { display: flex; justify-content: center; gap: 1px; } .rack .rb { display: block; width: min(78px, 19vw); height: auto; }
.jl { margin: 0; padding: 0; list-style: none; } .jl li { padding: 9px 0; border-bottom: 1px solid var(--line); } .jl b { display: block; font-size: 16px; } .jl span, .xp .card ul { font-size: 15px; color: var(--soft); } .xp .card ul { margin: 0; padding-left: 18px; line-height: 1.5; } .xp a { color: var(--gold); }
.must { display: grid; gap: 8px; margin-bottom: 14px; } .must button { display: flex; justify-content: space-between; border: 2px solid var(--line); border-radius: 12px; background: var(--panel); padding: 11px 14px; font-weight: 750; text-align: left; } .must b { visibility: hidden; color: #1a1203; } .must button.on { background: var(--gold); border-color: var(--gold); color: #1a1203; } .must .on b { visibility: visible; }`,
  };
})();
