/* Practice a Lesson (Captain Russell, 31 Dec 2026: play all the players at once, tabbing between each). The real slide deck and the real phone page, in
 * frames, talking over ?local=1 in this browser. The deck runs with ?practice=1, so it keeps its own room and its own copy of the class's story
 * (d250-3420-practice-*) and a practice run never touches a real class. This page puts 24 people in the room itself, so nobody has to join, and loads a phone
 * the first time it's opened. Handing somebody to the computer makes them a test player (p.bot), which every activity already knows how to play.
 * Same-origin frames, so it reads the deck directly: AFASDeck, and L3.office.live for One Busy Afternoon's clock. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s), N = 24, esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const NAME = { leader: 'Class leader game', teams: 'Make the teams', office: 'One Busy Afternoon', mood: 'Read the mood', round1: 'Listening, round 1', round2: 'Listening, round 2', together: 'Put it together', habits: 'Bad habits in the text', write: 'Write it together', how: 'Team decision 1', first: 'Team decision 2', ex: 'Team decision 3' };
  const LES = ['communication', 'leadership', 'leader-of-character'], qp = new URLSearchParams(location.search); let les = LES.includes(qp.get('lesson')) ? qp.get('lesson') : LES[0], me = null, phones = {}, code = '', seen = {}, bots = {}, drawn = '', order = [], D = null, run = '';
  const win = () => { const f = $('#deck iframe'); return f && f.contentWindow; }, live = () => { const w = win(); return w && w.L3 && w.L3.office && w.L3.office.live; };

  function open(at) {
    D = null; me = null; bots = {}; seen = {}; dropPhones(); drawn = ''; $('#who').innerHTML = ''; $('#lesson').value = les;
    history.replaceState(null, '', '?lesson=' + les); const f = document.createElement('iframe'); f.title = 'Big screen'; f.src = `../${les}/?local=1&practice=1#${at || 1}`; $('#deck').replaceChildren(f);
  }
  const dropPhones = () => { phones = {}; $('#phones').replaceChildren(); };
  // the deck reloads itself on Start over, so this checks for a new one, and for anybody missing, on every beat
  function seat() {
    const w = win(), d = w && w.AFASDeck; if (!d || !d.room || !w.AFASChars) return false;
    if (d !== D) { D = d; w.addEventListener('keydown', keys, true);
      $('#jump').innerHTML = '<option value="">Go to an activity</option>' + d.slides.map((s, i) => { const q = s.q || s.ask; return NAME[s.id] && s.game ? `<option value="${i}">${i + 1}. ${esc(NAME[s.id])}</option>` : q ? `<option value="${i}">${i + 1}. ${esc(String(q.q || q.prompt || 'Question').replace(/\*\*|<[^>]+>/g, '').slice(0, 60))}</option>` : ''; }).join(''); }
    if (d.room.code !== code) { code = d.room.code; dropPhones(); }
    const P = d.room.players, L = w.AFASChars.list.slice(0, N); let n = 0;
    L.forEach((c) => { const k = 'me-' + c.id; if (!P[k]) { P[k] = { char: c.id, name: c.name, score: 0, ans: {}, joined: Date.now() }; if (bots[k]) P[k].bot = true; n++; } bots[k] = !!P[k].bot; });
    if (n) { d.room.save(); d.room.changed(); d.room.push(); }
    order = L.map((c) => 'me-' + c.id); if (!me || !P[me]) me = order[0]; return true;
  }
  function give(cid, on) {
    const p = D.room.players[cid]; if (!p || !!p.bot === !!on) return; bots[cid] = !!on; if (on) p.bot = true; else delete p.bot;
    const q = D.room.q; if (on && q && D.room.phase === 'open' && !p.ans[q.qid]) { const v = q.bot(); if (v != null) p.ans[q.qid] = { v, t: 9 }; }
    const o = live(); if (on && o) o.tend(o.role(cid));
  }
  // a clean run: new room, and a fresh copy of what the real class has decided so far
  $('#over').onclick = () => { ['d250-3420-practice-' + les, 'd250-3420-practice-story'].forEach((k) => localStorage.removeItem(k)); open(); };
  const saved = () => { D.room.save(); D.room.changed(); D.room.push(); beat(); };

  // ---- who's who: on One Busy Afternoon by the member they play, else by team once there are teams
  function people() {
    const w = win(), P = D.room.players, src = (c) => w.AFASChars.src(c), of = live() && D.room.done['x-of'], T = D.room.done['x-teams'], q = D.room.q;
    const base = (cid) => ({ cid, img: src(P[cid].char), a: P[cid].name, b: '', pc: !!P[cid].bot, n: 0, m: 0, k: !!(q && P[cid].ans[q.qid]) });
    if (of) {
      if (run !== of.run) { run = of.run; seen = {}; }
      const O = w.AFASOfficeData, Q = w.SQUADRON, byR = {}; order.forEach((c) => { const r = of.as[c]; (byR[r] = byR[r] || []).push(c); });
      const row = (c, r) => { const id = r === 'cc' ? w.L3.cc() : r, p = Q.people[id], x = base(c), v = D.room.g ? D.room.g.view(c) : null; x.b = p.title; x.a = p.rank + ' ' + p.last; x.img = '../squadron/art/' + Q.pic(id); x.k = false;
        if (v && v.st === 'go' && !x.pc) { const top = Math.max(0, ...v.box.map((m) => m.i)); if (c === me) seen[c] = top; const ask = v.box.filter((m) => m.k === 'ask' && m.to === r && !m.ok).length; x.n = v.wait.filter((w) => w.st === 'wait').length + ask + v.goals.filter((g) => /back|bad/.test(g.st)).length; x.m = v.box.filter((m) => m.i > (seen[c] || 0) && m.f !== r && m.k !== 'ask').length; } return x; };
      return O.GROUP.map(([n, L]) => [n, L.flatMap((r) => (byR[r] || []).map((c) => row(c, r)))]).filter((g) => g[1].length);
    }
    const need = (x) => { if (q && D.room.phase === 'open' && !x.k && !x.pc) x.n = '!'; const v = D.room.g && !x.pc && D.room.g.view(x.cid); if (v && v.k === 'sp' && !v.busy) x.n = '!'; return x; };   // sp: it's their turn to spin the wheel
    if (T && T.t) { const G = T.t.map((t, i) => ['Team ' + (i + 1), t.filter((c) => P[c]).map((c) => need(base(c)))]), l = order.filter((c) => !T.t.flat().includes(c)); if (l.length) G.push(['No team yet', l.map((c) => need(base(c)))]); return G; }
    return [['Everyone', order.map((c) => need(base(c)))]];
  }
  let G = [];
  const flat = () => G.flatMap((g) => g[1]);
  function pick(cid, focus) {
    me = cid; if (!phones[cid]) { const f = phones[cid] = document.createElement('iframe'); f.title = 'Phone'; f.src = `../join/?room=${code}&local=1&cid=${encodeURIComponent(cid)}`; f.onload = () => f.contentWindow.addEventListener('keydown', keys, true); $('#phones').append(f); }
    beat(); const b = document.querySelector('.p[aria-selected=true]'); if (b) { b.scrollIntoView({ block: 'nearest' }); if (focus) b.focus(); }
  }
  function beat() {
    if (!seat()) return; if (!phones[me]) return pick(me); G = people();
    Object.keys(phones).forEach((c) => { phones[c].hidden = c !== me; });
    const h = G.map(([n, L]) => `<h2>${esc(n)}</h2>` + L.map((x) => `<button type="button" class="p${x.pc ? ' pc' : ''}" role="tab" data-cid="${esc(x.cid)}" aria-selected="${x.cid === me}" tabindex="${x.cid === me ? 0 : -1}"><img src="${esc(x.img)}" alt=""><span><b>${esc(x.a)}</b>${x.pc || x.b ? `<small>${x.pc ? 'Computer' : esc(x.b)}</small>` : ''}</span><span>${x.n ? `<u>${x.n}</u>` : ''}${x.m ? `<u class="m">${x.m}</u>` : ''}${x.k ? '<u class="k">✓</u>' : ''}</span></button>`).join('')).join('') + (live() ? '<div class="key"><span><i></i>Waiting on you</span><span><i class="m"></i>New messages</span></div>' : '');
    if (h !== drawn) { drawn = h; const had = $('#who').contains(document.activeElement); $('#who').innerHTML = h; if (had) { const b = $('.p[aria-selected=true]'); if (b) b.focus({ preventScroll: true }); } }
    const x = flat().find((y) => y.cid === me) || {}, pc = !!x.pc, o = live(); $('#mename').textContent = x.a || ''; $('#cover').hidden = !pc; $('#give').hidden = pc;
    const pb = $('#pause'), go = !!(o && o.st === 'go'); pb.disabled = !go; pb.textContent = go && o.paused ? 'Start the clock again' : 'Pause the clock'; pb.classList.toggle('on', go && o.paused);
    $('#need').disabled = !flat().some((y) => (y.n || y.m) && y.cid !== me); $('#rest').textContent = others() ? 'Computer plays everyone else' : 'I\'ll play everyone';
  }
  const others = () => order.some((c) => c !== me && !bots[c]);
  const step = (d, f) => { const L = flat(), i = L.findIndex((x) => x.cid === me); if (L.length) pick(L[(i + d + L.length) % L.length].cid, f); };
  // approvals and open questions first, then unread messages, going down the list from here
  const need = () => { const L = flat(), i = L.findIndex((x) => x.cid === me), R = L.slice(i + 1).concat(L.slice(0, i)), x = R.find((y) => y.n) || R.find((y) => y.m); if (x) pick(x.cid); };
  function keys(e) { if (!e.altKey || e.ctrlKey || e.metaKey) return; const k = { ArrowDown: () => step(1), ArrowUp: () => step(-1), n: need, N: need }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); k(); } }
  addEventListener('keydown', keys, true);
  $('#who').onclick = (e) => { const b = e.target.closest('.p'); if (b) pick(b.dataset.cid); };
  $('#who').onkeydown = (e) => { if (!e.altKey && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); step(e.key === 'ArrowDown' ? 1 : -1, true); } };
  $('#lesson').onchange = (e) => { les = e.target.value; open(); };
  $('#jump').onchange = (e) => { if (e.target.value !== '' && D) D.go(+e.target.value); e.target.value = ''; e.target.blur(); };
  $('#back').onclick = () => D && D.prev(); $('#next').onclick = () => D && D.next();
  $('#pause').onclick = () => { const o = live(); if (o) { o.pause(!o.paused); beat(); } };
  $('#need').onclick = need; $('#give').onclick = () => { give(me, 1); saved(); }; $('.take1').onclick = () => { give(me, 0); saved(); };
  $('#rest').onclick = () => { const on = others(); order.forEach((c) => { if (c !== me) give(c, on); }); if (!on) give(me, 0); saved(); };
  $('#need').title = 'Alt + N';
  open(parseInt(location.hash.slice(1), 10)); setInterval(beat, 600);
})();
