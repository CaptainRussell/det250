/* The 250th's org chart as markup, drawn from squadron.js, so the page (chart.js) and the lessons' phones show the same chart (Captain Russell,
 * 29 Dec 2026). SQUADRON_VIEW({ cc, dir, plain, jobFirst }) gives chart() and detail(id): cc is the commander or null before the class picks,
 * dir leads to this folder, plain leaves the squadron's patch off the sleeves, jobFirst puts what they do at the top of the details.
 * AFASOrg({ cc, plain }) is a piece for a lesson's explore.js; it needs squadron.js first. */
(function () {
  'use strict';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  window.SQUADRON_VIEW = ({ cc, dir = '', plain, jobFirst }) => {
  const Q = window.SQUADRON, P = Q.people, GR = { a: ['Alpha Flight', 'Operations'], b: ['Bravo Flight', 'Support'] };
  const pic = (id) => dir + 'art/' + (P[id].pic || (plain ? id + '.svg' : Q.pic(id))), name = (id) => P[id].rank + ' ' + P[id].last;
  const boss = (id) => P[id].boss === 'cc' ? cc : P[id].boss;
  const under = (id) => Object.keys(P).filter((k) => !Q.ccs.includes(k) && (P[k].boss === id || (P[k].boss === 'cc' && Q.ccs.includes(id))));
  const card = (id, cls) => `<button type="button" class="p ${cls || ''}" data-id="${id}"><img src="${pic(id)}" alt="" width="52" height="52"><span><b>${name(id)}</b><small>${esc(P[id].title)}</small><em>${esc(P[id].trait)}</em></span></button>`;
  const flight = (f) => {
    const all = Object.keys(P).filter((k) => P[k].flight === f), lead = all.filter((k) => !P[k].sec), secs = [...new Set(all.map((k) => P[k].sec).filter(Boolean))];
    return `<section class="fl ${f}"><h2>${GR[f][0]}<span>${GR[f][1]}, ${all.length} people</span></h2><div class="lead">${lead.map((k, i) => card(k, i ? '' : 'main')).join('')}</div>
      <div class="secs n${secs.length}">${secs.map((s) => `<div class="sec"><h3>${s}</h3>${all.filter((k) => P[k].sec === s).map((k) => card(k)).join('')}</div>`).join('')}</div></section>`;
  };
  const rk = (p) => dir + 'art/rank/' + (p.title === 'First Sergeant' ? 'first' : p.rank.toLowerCase().replace(' ', '-')) + '.png'; // the real insignia
  function chart() {
    const boss1 = cc ? card(cc, 'main cc') : `<div class="p main cc tbd">${Q.ccs.map((k) => `<img src="${pic(k)}" alt="" width="44" height="44">`).join('')}<span><b>The class picks</b><small>Commander</small></span></div>`;
    return `<div class="grp">${card('frank', 'main')}<i></i></div>
      <div class="cmd"><div class="side l">${['stone', 'vega'].map((k) => card(k)).join('')}</div>${boss1}<div class="side r">${['reyes', 'shaw'].map((k) => card(k)).join('')}</div></div>
      <div class="staff">${['wells', 'dunn', 'grady', 'pike'].map((k) => card(k)).join('')}</div><div class="fls">${flight('a')}${flight('b')}</div>`;
  }
  function detail(id) {
    const p = P[id], st = Q.style[id], b = boss(id), u = under(id), mini = (k) => `<button type="button" class="m" data-id="${k}"><img src="${pic(k)}" alt="" width="34" height="34"><span>${name(k)}</span></button>`;
    const job = p.duties ? `<h3>What ${p.rank === 'Mr.' || p.rank === 'Ms.' ? name(id) : p.last} does</h3><ul>${p.duties.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : '';
    return `<button type="button" class="x" aria-label="Close">×</button><img class="big" src="${pic(id)}" alt="Portrait of ${esc(name(id))}"><h2 id="cn">${/^M[rs]\.$/.test(p.rank) ? '' : `<img class="rk" src="${rk(p)}" alt="">`}${p.rank} ${p.first} ${p.last}</h2><p class="ti">${esc(p.title)}<span>${esc(p.des)}</span></p>
      ${st ? '' : `<p class="q">“${esc(p.says)}”</p>`}
      ${st ? `<p class="q">“${esc(st.line)}”</p><p>${esc(st.is)}</p><h3>Blind spot</h3><p>${esc(st.miss)}</p><h3>Off duty</h3><p>${esc(p.off)}</p>` : `${jobFirst ? job : ''}<p>${esc(p.about)}</p><h3>Off duty</h3><p>${esc(p.off)}</p><h3>People</h3><div class="ties">${Object.keys(p.ties).filter((k) => !Q.ccs.includes(k) || k === cc).map((k) => `<div>${mini(k)}<span>${esc(p.ties[k])}</span></div>`).join('')}</div>${jobFirst ? '' : job}`}
      ${b ? `<h3>Reports to</h3><div class="ms">${mini(b)}</div>` : id !== 'frank' ? '<h3>Reports to</h3><p>The commander, once the class picks one</p>' : ''}${u.length ? `<h3>Leads</h3><div class="ms">${u.map(mini).join('')}</div>` : ''}`;
  }
  return { chart, detail };
  };

  window.AFASOrg = (o) => (el, dir) => {
    const at = dir + '../squadron/', V = SQUADRON_VIEW({ ...o, dir: at, jobFirst: true }), pt = o.plain ? 'none' : SQUADRON.patchNow() || 'none'; let open = null;
    if (!document.querySelector('link[data-org]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.dataset.org = ''; l.href = at + 'chart.css?v=1'; document.head.appendChild(l); }
    el.innerHTML = `<div class="org250 sqc"><div class="hd"><img src="${at}art/patch-${pt}.svg" alt=""><div><h1>${SQUADRON.name}</h1><p>Tap anyone to see their job.</p></div></div>
      <div class="bar jump">${[['.grp', 'Front office'], ['.fl.a', 'Alpha'], ['.fl.b', 'Bravo']].map(([s, t]) => `<button type="button" data-go="${s}">${t}</button>`).join('')}</div><div id="chart">${V.chart()}</div><aside id="card" role="dialog" aria-modal="false" aria-labelledby="cn" hidden></aside></div>`;
    const c = el.querySelector('#card'), find = (id) => el.querySelector(`#chart [data-id="${id}"]`);
    const show = (id) => { const old = open; open = id; el.querySelectorAll('.p.on').forEach((e) => e.classList.remove('on')); c.hidden = !id; if (!id) { if (old && find(old)) find(old).focus({ preventScroll: true }); return; } if (find(id)) find(id).classList.add('on'); c.innerHTML = V.detail(id); c.scrollTop = 0; };
    el.onclick = (e) => { const g = e.target.closest('[data-go]'), t = e.target.closest('[data-id]');
      if (g) el.querySelector(g.dataset.go).scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
      else if (t) show(t.dataset.id === open && t.closest('#chart') ? null : t.dataset.id); else if (e.target.closest('.x') || !e.target.closest('#card')) show(null); };
    el.onkeydown = (e) => { if (e.key === 'Escape' && open) show(null); };
  };
})();
