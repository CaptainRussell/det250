/* The 250th's org chart, drawn from squadron.js in the look of the Det 250 org chart: short cards, one screen on a desktop.
 * The commander is whoever the class picked (cc in squadron.js, or ?cc=cole), and so is the patch on their sleeves (?patch=wolf);
 * on the computer he presents from, both follow what the class picked. The buttons at the top right try each one.
 * Tap a person for their job. #<id> opens a person. */
(function () {
  'use strict';
  const Q = window.SQUADRON, P = Q.people, $ = (id) => document.getElementById(id), GR = { a: ['Alpha Flight', 'Operations'], b: ['Bravo Flight', 'Support'] };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ask = new URLSearchParams(location.search), want = ask.get('cc') || AFASStory.get('cc');
  let cc = Q.ccs.includes(want) ? want : Q.cc, open = null; window.SQUADRON_PATCH = Q.patches[ask.get('patch')] ? ask.get('patch') : null;
  const pic = (id) => 'art/' + (P[id].pic || Q.pic(id)), name = (id) => P[id].rank + ' ' + P[id].last;
  const boss = (id) => P[id].boss === 'cc' ? cc : P[id].boss;
  const under = (id) => Object.keys(P).filter((k) => !Q.ccs.includes(k) && (P[k].boss === id || (P[k].boss === 'cc' && Q.ccs.includes(id))));
  const card = (id, cls) => `<button type="button" class="p ${cls || ''}" data-id="${id}"><img src="${pic(id)}" alt="" width="52" height="52"><span><b>${name(id)}</b><small>${esc(P[id].title)}</small><em>${esc(P[id].trait)}</em></span></button>`;
  const flight = (f) => {
    const all = Object.keys(P).filter((k) => P[k].flight === f), lead = all.filter((k) => !P[k].sec), secs = [...new Set(all.map((k) => P[k].sec).filter(Boolean))];
    return `<section class="fl ${f}"><h2>${GR[f][0]}<span>${GR[f][1]}, ${all.length} people</span></h2><div class="lead">${lead.map((k, i) => card(k, i ? '' : 'main')).join('')}</div>
      <div class="secs n${secs.length}">${secs.map((s) => `<div class="sec"><h3>${s}</h3>${all.filter((k) => P[k].sec === s).map((k) => card(k)).join('')}</div>`).join('')}</div></section>`;
  };
  const link = (h) => { try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) { /* a framed copy can't change its address */ } };
  function draw() {
    $('nm').textContent = Q.name; $('ms').textContent = Q.mission + ' ' + Q.base + '.';
    $('ccs').innerHTML = Q.ccs.map((k) => `<button type="button" data-cc="${k}" aria-pressed="${k === cc}">${P[k].last}</button>`).join('');
    const pt = Q.patchNow(), src = `art/patch-${pt || 'none'}.svg`; document.querySelectorAll('.sqp').forEach((i) => { i.src = src; });
    $('pts').innerHTML = Object.keys(Q.patches).map((k) => `<button type="button" data-pt="${k}" aria-pressed="${k === pt}" aria-label="${Q.patches[k].name}"><img src="art/patch-${k}.svg" alt="" width="34" height="34"></button>`).join('');
    const boss1 = cc ? card(cc, 'main cc') : `<div class="p main cc tbd">${Q.ccs.map((k) => `<img src="${pic(k)}" alt="" width="44" height="44">`).join('')}<span><b>The class picks</b><small>Commander</small></span></div>`;
    $('chart').innerHTML = `<div class="grp">${card('frank', 'main')}<i></i></div>
      <div class="cmd"><div class="side l">${['stone', 'vega'].map((k) => card(k)).join('')}</div>${boss1}<div class="side r">${['reyes', 'shaw'].map((k) => card(k)).join('')}</div></div>
      <div class="staff">${['wells', 'dunn', 'grady', 'pike'].map((k) => card(k)).join('')}</div><div class="fls">${flight('a')}${flight('b')}</div>`;
  }
  const rk = (p) => 'art/rank/' + (p.title === 'First Sergeant' ? 'first' : p.rank.toLowerCase().replace(' ', '-')) + '.png'; // the real insignia
  function show(id) {
    const c = $('card'); open = id; document.querySelectorAll('.p.on').forEach((e) => e.classList.remove('on'));
    if (!id) { c.hidden = true; link(''); return; }
    const p = P[id], st = Q.style[id], b = boss(id), u = under(id), mini = (k) => `<button type="button" class="m" data-id="${k}"><img src="${pic(k)}" alt="" width="34" height="34"><span>${name(k)}</span></button>`;
    document.querySelectorAll(`#chart [data-id="${id}"]`).forEach((e) => e.classList.add('on'));
    c.innerHTML = `<button type="button" class="x" aria-label="Close">×</button><img class="big" src="${pic(id)}" alt="Portrait of ${esc(name(id))}"><h2 id="cn">${/^M[rs]\.$/.test(p.rank) ? '' : `<img class="rk" src="${rk(p)}" alt="">`}${p.rank} ${p.first} ${p.last}</h2><p class="ti">${esc(p.title)}<span>${esc(p.des)}</span></p>
      ${st ? '' : `<p class="q">“${esc(p.says)}”</p>`}
      ${st ? `<p class="q">“${esc(st.line)}”</p><p>${esc(st.is)}</p><h3>Blind spot</h3><p>${esc(st.miss)}</p><h3>Off duty</h3><p>${esc(p.off)}</p>` : `<p>${esc(p.about)}</p><h3>Off duty</h3><p>${esc(p.off)}</p><h3>People</h3><div class="ties">${Object.keys(p.ties).filter((k) => !Q.ccs.includes(k) || k === cc).map((k) => `<div>${mini(k)}<span>${esc(p.ties[k])}</span></div>`).join('')}</div><h3>What ${p.rank === 'Mr.' || p.rank === 'Ms.' ? name(id) : p.last} does</h3><ul>${p.duties.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>`}
      ${b ? `<h3>Reports to</h3><div class="ms">${mini(b)}</div>` : id !== 'frank' ? '<h3>Reports to</h3><p>The commander, once the class picks one</p>' : ''}${u.length ? `<h3>Leads</h3><div class="ms">${u.map(mini).join('')}</div>` : ''}`;
    c.hidden = false; c.scrollTop = 0; link('#' + id);
  }
  document.addEventListener('click', (e) => {
    const s = e.target.closest('[data-cc]'), t = e.target.closest('[data-id]'), w = e.target.closest('[data-pt]');
    if (w) { window.SQUADRON_PATCH = w.dataset.pt; draw(); show(open); return; }
    if (s) { cc = s.dataset.cc === cc ? null : s.dataset.cc; draw(); show(cc); } else if (t) show(t.dataset.id === open && t.closest('#chart') ? null : t.dataset.id); else if (e.target.closest('.x') || !e.target.closest('#card')) show(null);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) { const f = document.querySelector(`#chart [data-id="${open}"]`); show(null); if (f) f.focus(); } });
  draw(); if (P[location.hash.slice(1)]) show(location.hash.slice(1));
})();
