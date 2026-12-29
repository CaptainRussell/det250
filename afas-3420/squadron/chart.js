/* The 250th's org chart, drawn from squadron.js by view.js, in the look of the Det 250 org chart: short cards, one screen on a desktop.
 * The commander is whoever the class picked (cc in squadron.js, or ?cc=cole), and so is the patch on their sleeves (?patch=wolf);
 * on the computer he presents from, both follow what the class picked. The buttons at the top right try each one.
 * Tap a person for their job. #<id> opens a person. */
(function () {
  'use strict';
  const Q = window.SQUADRON, P = Q.people, $ = (id) => document.getElementById(id);
  const ask = new URLSearchParams(location.search), want = ask.get('cc') || AFASStory.get('cc');
  let cc = Q.ccs.includes(want) ? want : Q.cc, open = null; window.SQUADRON_PATCH = Q.patches[ask.get('patch')] ? ask.get('patch') : null;
  const view = () => SQUADRON_VIEW({ cc });
  const link = (h) => { try { history.replaceState(null, '', location.pathname + location.search + h); } catch (e) { /* a framed copy can't change its address */ } };
  function draw() {
    $('nm').textContent = Q.name; $('ms').textContent = Q.mission + ' ' + Q.base + '.';
    $('ccs').innerHTML = Q.ccs.map((k) => `<button type="button" data-cc="${k}" aria-pressed="${k === cc}">${P[k].last}</button>`).join('');
    const pt = Q.patchNow(), src = `art/patch-${pt || 'none'}.svg`; document.querySelectorAll('.sqp').forEach((i) => { i.src = src; });
    $('pts').innerHTML = Object.keys(Q.patches).map((k) => `<button type="button" data-pt="${k}" aria-pressed="${k === pt}" aria-label="${Q.patches[k].name}"><img src="art/patch-${k}.svg" alt="" width="34" height="34"></button>`).join('');
    $('chart').innerHTML = view().chart();
  }
  function show(id) {
    const c = $('card'); open = id; document.querySelectorAll('.p.on').forEach((e) => e.classList.remove('on'));
    if (!id) { c.hidden = true; link(''); return; }
    document.querySelectorAll(`#chart [data-id="${id}"]`).forEach((e) => e.classList.add('on'));
    c.innerHTML = view().detail(id);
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
