/* What phones can look around in during lesson 3: the org chart, how to listen, and the announcement to play again */
(function () {
  'use strict';
  const org = (cc) => (el, dir) => AFASOrg({ cc })(el, dir);
  const RASA = [['Receive', 'Put your phone down and look at them.'], ['Appreciate', 'Nod. Say “okay” or “tell me more.”'], ['Summarize', '“So what you\'re saying is…”'], ['Ask', 'Ask about what they just told you.']];
  function rasa(el) { el.innerHTML = `<h1>How to listen</h1><div class="rasa">${RASA.map(([a, b]) => `<p><b>${a}</b>${b}</p>`).join('')}</div>`; }
  // play the announcement again: tap a pick in each row, and the four results change under it
  function again(el) {
    const T = AFASTalk, P = SQUADRON.people, o = { cc: 'hayes', how: 0, first: 0, snow: 1, ex: ['webb', 'marsh'], found: T.PEOPLE.map((p) => p.id) };
    const draw = () => { const r = T.run(o), c = T.covered(o), row = (t, k, L) => `<h2>${t}</h2><div class="tb3">${L.map(([v, s, on, off]) => `<button data-k="${k}" data-v="${v}" class="${on ? 'on' : ''}"${off ? ' disabled' : ''}>${s}</button>`).join('')}</div>`;
      el.innerHTML = `<h1>Change anything</h1><div class="four3">${r.four.map((x, i) => `<div class="${x[0] ? 'ok' : 'no'}"><b>${x[0] ? '✓' : '✗'} ${T.OUT[i]}</b><span>${x[1]}</span></div>`).join('')}</div>${row('Your commander', 'cc', SQUADRON.ccs.map((k) => [k, P[k].last, o.cc === k]))}${row('How do you tell them?', 'how', T.HOW.map((h, i) => [i, h[0], o.how === i]))}${row('What do you say first?', 'first', T.FIRST.map((h, i) => [i, h[0], o.first === i]))}${row(`${P.snow.last} asks whose idea this was`, 'snow', T.SNOW.map((h, i) => [i, h[0], o.snow === i]))}${row('Who do you help? (pick two)', 'ex', T.PEOPLE.map((p) => [p.id, P[p.id].last, o.ex.includes(p.id) || c.includes(p.id), c.includes(p.id)]))}`;
      el.querySelectorAll('button').forEach((b) => { b.onclick = () => { const { k, v } = b.dataset; if (k === 'cc') o.cc = v; else if (k === 'ex') { if (!o.ex.includes(v)) o.ex = o.ex.concat(v).slice(-2); } else o[k] = +v; const c2 = T.covered(o); o.ex = o.ex.filter((x) => !c2.includes(x)); T.PEOPLE.forEach((p) => { if (o.ex.length < 2 && !c2.includes(p.id) && !o.ex.includes(p.id)) o.ex.push(p.id); }); draw(); }; }); };
    draw();
  }
  window.AFAS_X.communication = { needs: ['../squadron/squadron.js?v=8', '../squadron/view.js?v=1', 'talk.js?v=1'], make: { 'org-hayes': org('hayes'), 'org-cole': org('cole'), 'org-price': org('price'), rasa, try: again },
    css: '.tb3 { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-bottom: 12px; } .tb3 button { border: 2px solid var(--line); background: var(--panel); border-radius: 12px; padding: 11px 8px; font-weight: 750; font-size: 15px; } .tb3 button.on { border-color: var(--gold); background: #2a2310; } .tb3 button:disabled { opacity: .55; } .xp .tb3 + h2, .xp .four3 + h2 { font-size: 17px; margin: 0 0 8px; } .four3 { display: grid; gap: 8px; margin-bottom: 14px; } .four3 div { min-height: 62px; box-sizing: border-box; padding: 9px 12px; border-radius: 12px; background: var(--panel); border-left: 5px solid var(--red); } .four3 .ok { border-color: var(--green); } .four3 b { display: block; } .four3 span { font-size: 14px; line-height: 1.3; color: var(--soft); }' };
})();
