/* One busy afternoon at the 250th (Captain Russell, 31 Dec 2026): every cadet is one member of the squadron, 1330 to 1600 in 12 minutes. They have goals only
 * other people can approve, need facts that sit in systems somebody else can open, and there isn't enough money, time or people for all of it.
 * office-data.js holds the roles and goals and office-phone.js draws the phones. This runs it, and draws the big screen and the three results slides.
 * The computer covers any role nobody plays, and anyone whose phone goes quiet for a minute. It reads a request for the things that approver asks about.
 * room().done['x-of'] = {run, secs, as: {cid: role}, off: {role: 1}, g: {goal: {s: step, st, n: tries, at}}, m: [{i, f, to, b, k, id, s: minute}], left: {role: n}, end}
 *   st: new, wait (on route[s]), back, done, late.  k: note, req, yes, back, news.
 */
(function () {
  'use strict';
  const { deck, room, esc, face, pic, cc, head, mix, last, quiet, reduce } = L3, O = AFASOfficeData, Q = SQUADRON, P = Q.people, LOCAL = /[?&]local=1/.test(location.search);
  const D = () => room().done['x-of'], id = (r) => (r === 'cc' ? cc() : r), nm = (r) => `${P[id(r)].rank} ${P[id(r)].last}`, pc = (r) => pic(id(r)), RO = Object.keys(O.ROLE), rnd = (a, b) => a + Math.random() * (b - a), K = 'Activity - One Busy Afternoon';
  const hold = (r) => Object.keys((D() || {}).as || {}).filter((c) => D().as[c] === r && room().players[c]).map((c) => Object.assign({ cid: c }, room().players[c]));
  // who the computer covers: nobody there, a test player, somebody who's gone quiet, or a role Captain Russell handed over by tapping it
  const auto = (r) => r === 'frank' || !!D().off[r] || !hold(r).some((p) => !p.bot && (LOCAL || Date.now() - (p.seen || 0) < 60000));
  const cast = () => { const l = room().list(), a = {}; mix(l.filter((p) => !p.bot)).concat(mix(l.filter((p) => p.bot))).forEach((p, i) => { a[p.cid] = RO[i % RO.length]; }); return a; };
  const deal = () => { const d = room().done['x-of'] = { run: Date.now().toString(36), secs: 720, as: cast(), off: {}, g: {}, m: [], left: {} }; O.GOAL.forEach((g) => { d.g[g.id] = { s: 0, st: 'new', n: 0 }; }); Object.keys(O.CAN).forEach((r) => { if (O.CAN[r].cap != null) d.left[r] = O.CAN[r].cap; }); room().save(); return d; };
  // a role stays yours; somebody new gets an empty one, then one a test player has, then shares the one with the fewest people
  const roleOf = (cid) => { const d = D(); if (!d.as[cid]) { const p = room().players[cid] || {}, few = () => RO.slice().sort((x, y) => hold(x).length - hold(y).length)[0]; let r = RO.find((x) => !hold(x).length); if (!r && !p.bot) { r = RO.find((x) => hold(x).every((q) => q.bot)); if (r) hold(r).forEach((q) => { delete d.as[q.cid]; }); } d.as[cid] = r || few(); } return d.as[cid]; };
  const on = (g, t) => !g.at || t >= O.min(g.at);

  const they = (t) => t.replace(/\byourself\b/g, 'themselves').replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'they');

  function office(el) {
    let st = 'lobby', ends = 0, t0 = 0, pz = 0, tk = 0, pT = 0, T = [], shown = {}, ask = {}, told = {}; const secs = () => D().secs, gone = () => (pz || Date.now()) - t0, rate = () => secs() * 1000 / (O.T1 - O.T0), now = () => (st === 'go' ? Math.min(O.T1, O.T0 + gone() / rate()) : st === 'over' ? D().end || O.T1 : O.T0), later = (s, f) => T.push({ at: gone() + s * 1000, f });   // beat runs these, so a pause holds them too
    if (D() && D().end) st = 'over'; else deal();
    const down = () => O.EVENT.filter((e) => e.down && now() >= O.min(e.at) && now() < O.min(e.until)).map((e) => e.down);
    const push = () => { clearTimeout(pT); pT = setTimeout(() => { room().save(); room().push(); }, 350); };

    // ---- what one phone shows
    const view = (cid) => { const r = roleOf(cid), d = D(), t = now(), out = (m) => ({ i: m.i, f: m.f, to: m.to, b: m.b, k: m.k, id: m.id, at: O.hh(m.s) });
      const wait = O.GOAL.filter((g) => d.g[g.id].st === 'wait' && g.route[d.g[g.id].s] === r).map((g) => { const m = d.m.find((x) => x.i === d.g[g.id].m); return { i: m.i, f: g.who, b: m.b, id: g.id, s: d.g[g.id].s, nx: g.route[d.g[g.id].s + 1], at: O.hh(m.s) }; }).sort((a, b) => a.i - b.i);
      const by = {}; RO.forEach((x) => { const h = hold(x).filter((p) => !p.bot); if (h.length && !auto(x)) by[x] = h.map((p) => last(p).slice(0, 18)).join(', '); }); const v = { k: 'of', by, st, run: d.run, me: r, cc: cc(), sys: O.ROLE[r], down: down(), left: d.left[r], pz: pz ? 1 : 0, now: Math.round(t * 10) / 10, rate: Math.round(rate()), with: hold(r).filter((p) => p.cid !== cid).map((p) => p.name).join(' and '), goals: st === 'lobby' ? [] : O.GOAL.filter((g) => g.who === r && on(g, t)).map((g) => [g.id, d.g[g.id].s, d.g[g.id].st, d.g[g.id].n]), wait, box: d.m.filter((m) => m.f === r || m.to === r || (m.to === 'all' && m.f !== r)).slice(-30).reverse().map(out) };
      while (v.box.length > 6 && JSON.stringify(v).length > 9500) v.box.pop(); return v; };
    const msg = (cid, m) => { const r = roleOf(cid), b = String(m.b || '').replace(/\s+/g, ' ').trim().slice(0, 220); if (st !== 'go' || m.go !== 'of') return; act(r, m.do, m.to, m.id, b); };

    // ---- what anyone can do, a phone or the computer
    const put = (f, to, b, k, gid, x) => { const d = D(), m = Object.assign({ i: d.m.length + 1, f, to, b, k: k || 'note', id: gid, s: Math.floor(now()) }, x); d.m.push(m); fly(m); return m; };
    function act(r, what, to, gid, b) {
      const d = D(), g = O.by[gid], s = g && d.g[gid];
      if (what === 'note') { if (!b || (to !== 'all' && (!O.ROLE[to] || to === r))) return; const m = put(r, to, b); (to === 'all' ? RO.filter((x) => x !== r) : [to]).forEach((x) => heard(x, m)); }
      else if (what === 'req') { if (!g || g.who !== r || !on(g, now()) || !b || (s.st !== 'new' && s.st !== 'back')) return; s.st = 'wait'; s.n++; s.m = put(r, g.route[s.s], b, 'req', gid).i; desk(g); }
      else if (what === 'yes') { const C = O.CAN[r]; if (!g || s.st !== 'wait' || g.route[s.s] !== r) return; if (C && C.cap != null) { if (d.left[r] < (g.amt || 0)) return; d.left[r] -= g.amt || 0; }
        s.s++; if (s.s >= g.route.length) { s.st = 'done'; s.at = Math.floor(now()); put(r, g.who, r === 'frank' ? 'Good.' : 'Approved.', 'yes', gid); } else { const b0 = d.m.find((x) => x.i === s.m).b; put(r, g.who, `Approved. It's with ${nm(g.route[s.s])} now.`, 'yes', gid); s.m = d.m.length + 1; d.m.push({ i: s.m, f: g.who, to: g.route[s.s], b: b0, k: 'req', id: gid, s: Math.floor(now()), up: 1 }); desk(g); } }
      else if (what === 'no') { if (!g || s.st !== 'wait' || g.route[s.s] !== r) return; s.st = 'back'; const m = put(r, g.who, b || 'Not like this.', 'back', gid); again(g, m); } else return;
      push(); tally();
    }
    // ---- the computer's side of it
    const I = (t) => t.replace(/\byou're\b/gi, 'I\'m').replace(/\byou've\b/gi, 'I\'ve').replace(/\byourself\b/g, 'myself').replace(/\byour\b/g, 'my').replace(/\bYour\b/g, 'My').replace(/\byou\b/gi, 'I'), low = (t) => (/^[A-Z][a-z]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t);
    const good = (g) => `${g.say.map((x) => `${x[0]}: ${I(x[1].replace(/^You\b/, 'Me'))}`).join('. ')}. ${I(g.why)}`.slice(0, 220);
    function desk(g) { const r = g.route[D().g[g.id].s]; if (!auto(r)) return; later(rnd(4, 9), () => { const s = D().g[g.id]; if (s.st !== 'wait' || g.route[s.s] !== r) return; const b = D().m.find((x) => x.i === s.m).b, C = O.CAN[r];
      const no = O.missing(g, b).filter((x) => r === 'frank' || (g.route.length < 2 || r === 'cc' || (r === 'cross' ? /What|Who/ : r === 'reyes' ? /What|When|How/ : /./).test(x[0]))); if (no.length) return act(r, 'no', 0, g.id, r === 'frank' ? 'That\'s not what I asked for.' : `I still need this: ${no.map((x) => x[0].charAt(0).toLowerCase() + x[0].slice(1)).join(', ')}.`);
      if (C && C.cap != null && D().left[r] < (g.amt || 0)) return act(r, 'no', 0, g.id, 'I can\'t. I don\'t have enough left.'); act(r, 'yes', 0, g.id); }); }
    // a role the computer covers got a message: send on what was asked for, or answer from the systems that role can open
    function heard(r, m) { if (!auto(r) || m.auto) return; const me = O.GOAL.filter((g) => g.who === r && ask[g.id] === m.f && D().g[g.id].st === 'new'); if (me.length) { me.forEach((g) => { delete ask[g.id]; later(rnd(3, 8), () => act(r, 'req', 0, g.id, good(g))); }); return; }
      const F = O.GOAL.filter((g) => g.who === m.f && on(g, now()) && !/done|late/.test(D().g[g.id].st)).flatMap((g) => g.say.filter((x) => O.ROLE[r].includes(x[3])).map((x) => [g.id + x[0], x, g])); if (!F.length) { if (m.to !== 'all') later(rnd(3, 7), () => reply(r, m.f, 'I can\'t see that in anything I can open. Check who has it under People.')); return; }
      const new1 = F.filter((x) => !told[r + x[0]]), L = new1.length ? new1 : F; L.forEach((x) => { told[r + x[0]] = 1; }); later(rnd(4, 9), () => reply(r, m.f, down().includes(L[0][1][3]) ? `The ${O.SYS[L[0][1][3]].name} is down. Ask me again in a few minutes.` : L.map((x) => `${x[1][0]}: ${x[1][1]} (${x[2].goal.replace(/^(Get|Buy|Take|Shut down|Answer) /, '').split(' ').slice(0, 6).join(' ')})`).join('. ') + '.')); }
    const reply = (r, to, b) => { const m = put(r, to, b.slice(0, 220)); m.auto = 1; push(); O.GOAL.filter((g) => g.who === to && ask[g.id] === r && auto(to)).forEach((g) => { delete ask[g.id]; later(rnd(3, 9), () => act(to, 'req', 0, g.id, Math.random() < 0.3 ? good(g).split('. ')[0] + '. Thanks.' : good(g))); }); };
    function again(g, m) { if (auto(g.who) && hold(g.who).length && D().g[g.id].n < 3 && !/enough left/.test(m.b)) later(rnd(6, 14), () => { if (D().g[g.id].st === 'back') act(g.who, 'req', 0, g.id, good(g)); }); }
    // test players work on their own goals too
    const work = (g) => { if (!auto(g.who) || !hold(g.who).length || D().g[g.id].st !== 'new') return; const s = g.say.find((x) => x[3]); const W = mix(RO.filter((r) => r !== g.who && O.ROLE[r].includes(s[3])))[0]; ask[g.id] = W; const m = put(g.who, W, `Can you look something up for me? I need this: ${s[0].charAt(0).toLowerCase() + s[0].slice(1)}, for my goal to ${low(I(g.goal))}.`);
      if (auto(W)) later(rnd(4, 9), () => reply(W, g.who, `${s[1]}.`)); push(); tally(); };

    // ---- the clock, and what changes at 1400, 1420 and 1500
    const start = () => { const was = D(); deal(); Object.assign(D(), { secs: was.secs, as: was.as, off: was.off }); st = 'go'; t0 = Date.now(); pz = 0; T = []; ask = {}; told = {}; shown = {}; paint(); deck().S.game({ view, msg, over: () => false });
      O.GOAL.forEach((g) => { if (!g.at) later(secs() * (g.big ? rnd(0.01, 0.2) : rnd(0.02, 0.75)), () => work(g)); }); tk = setInterval(beat, 500); };
    const beat = () => { if (pz) return; const due = T.filter((x) => x.at <= gone()); T = T.filter((x) => x.at > gone()); due.forEach((x) => { if (st === 'go') x.f(); }); const t = now(), c = el.querySelector('.ofk'); if (c) { c.textContent = O.hh(t); const n = Math.max(0, Math.ceil((secs() * 1000 - gone()) / 1000)); el.querySelector('.ofs').textContent = `${L3.clock(n)} left`; c.classList.toggle('low', n <= 30); }
      O.EVENT.forEach((e, i) => { if (!shown[i] && t >= O.min(e.at)) { shown[i] = 1; if (e.add) D().left[e.tell] += e.add; const m = { i: D().m.length + 1, f: e.tell === 'cc' ? 'frank' : e.tell || 'dunn', to: e.tell || 'all', b: e.text, k: 'news', s: Math.floor(t) }; D().m.push(m); if (e.tell === 'cc') later(4, () => work(O.by.frank)); push(); news(e); } if (e.until && !shown['u' + i] && t >= O.min(e.until)) { shown['u' + i] = 1; push(); } });
      O.GOAL.forEach((g) => { const s = D().g[g.id]; if (g.due && s.st !== 'done' && s.st !== 'late' && t > O.min(g.due)) { s.st = 'late'; push(); tally(); } }); if (t >= O.T1) stop(); };
    const stop = () => { clearInterval(tk); clearTimeout(pT); T = []; if (st !== 'go') return; const e = Math.floor(now()); st = 'over'; pz = 0; D().end = e; room().save(); paint(); room().push(); deck().S.game({ view, msg, over: () => true }); };

    // ---- the big screen
    const COL = { note: '#7ea6e8', req: 'var(--gold)', yes: 'var(--green)', back: 'var(--red)' };
    const spot = (r) => { const b = el.querySelector(`[data-r="${r}"] img`); if (!b) return null; const a = b.getBoundingClientRect(), z = el.querySelector('.ofd').getBoundingClientRect(), k = el.getBoundingClientRect().width / 1600 || 1; return [(a.left + a.width / 2 - z.left) / k, (a.top + a.height / 2 - z.top) / k]; };
    function fly(m) { const W = el.querySelector('.ofd svg'); if (!W) return; (m.to === 'all' ? RO.filter((r) => r !== m.f) : [m.to]).forEach((to) => { const a = spot(m.f), b = spot(to); if (!a || !b) return; const L = document.createElementNS('http://www.w3.org/2000/svg', 'g'); L.style.color = COL[m.k] || COL.note; L.innerHTML = `<path d="M${a}L${b}"/>${reduce ? '' : `<circle r="9"><animateMotion dur=".9s" fill="freeze" begin="indefinite" path="M${a}L${b}"/></circle>`}`; W.append(L); const an = L.querySelector('animateMotion'); if (an && an.beginElement) an.beginElement(); setTimeout(() => L.remove(), 1500); }); }
    const tally = () => { const d = D(), e = el.querySelector('.ofn'); if (!e) return; const G = O.GOAL.filter((g) => on(g, now()) && hold(g.who).length), n = d.m.filter((m) => !m.up && m.k !== 'news').length; e.innerHTML = `<p><b>${G.filter((g) => d.g[g.id].st === 'done').length}</b>of ${G.length} goals done</p><p><b>${n}</b>messages sent</p><p><b>${d.m.filter((m) => m.k === 'back').length}</b>requests came back</p>`;
      RO.forEach((r) => { const c = el.querySelector(`[data-r="${r}"]`); if (!c) return; const w = O.GOAL.filter((g) => d.g[g.id].st === 'wait' && g.route[d.g[g.id].s] === r).length, u = c.querySelector('u'); u.textContent = w || ''; u.hidden = !w; c.querySelector('p').innerHTML = O.GOAL.filter((g) => g.who === r && on(g, now())).map((g) => `<i class="${d.g[g.id].st}"></i>`).join(''); c.classList.toggle('off', auto(r) && !hold(r).length || !!d.off[r]); }); };
    const news = (e) => { const b = el.querySelector('.ofw'); if (b) { b.textContent = e.tell ? (e.tell === 'cc' ? 'Colonel Frank just asked the commander a question.' : 'Ms. Pike just got a message from the group.') : e.text; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } };
    const seg = (a, k, v) => `<div class="tset" data-stay>${a.map(([x, t]) => `<button type="button" data-${k}="${x}" class="${x === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const paint = (still) => { const d = D(), t = st === 'over' ? 'It\'s 1600' : st === 'go' ? 'Get your goals done' : 'Everyone has a job';
      el.innerHTML = head(K, t) + `<div class="abs ofd" data-stay><svg viewBox="0 0 1050 660" aria-hidden="true"></svg>${O.BOARD.map((r, i) => { const h = hold(r).filter((p) => p); return `<button type="button" data-r="${r}" class="in" style="--d:${(0.05 + i * 0.02).toFixed(2)}"><span><img src="${pc(r)}" alt="">${h[0] ? `<em>${face(h[0], 44)}</em>` : ''}<u hidden></u></span><b>${nm(r)}</b><small>${h.length ? esc(h.map(last).join(', ')) : 'Computer'}</small><p></p></button>`; }).join('')}</div>
        <div class="abs lsk ofr"><b class="ckn ofk">${O.hh(now())}</b><span class="ofs">${st === 'lobby' ? `1330 to 1600 in ${secs() / 60} minutes` : st === 'over' ? 'Time\'s up' : ''}</span>${st === 'lobby' ? seg([8, 10, 12, 15].map((m) => [m, m + ' min']), 'min', secs() / 60) + '<p class="big4">Find your person on your phone. You can talk to anyone.</p>' : '<div class="ofn"></div>'}${st === 'over' ? '<div class="tset" data-stay><button type="button" class="agn">Play it again</button></div>' : ''}<div class="ofw"></div></div>`;
      if (still || st !== 'lobby') quiet(el); tally();
      const ag = el.querySelector('.agn'); if (ag) ag.onclick = (e) => { e.stopPropagation(); const s = D().secs; deal(); D().secs = s; st = 'lobby'; paint(1); deck().S.game({ view, msg, over: () => st === 'over' }); };
      el.querySelectorAll('[data-min]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); D().secs = b.dataset.min * 60; paint(1); }; });
      // tap somebody whose phone died and the computer covers them; tap again to give it back
      el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); b.blur(); const r = b.dataset.r; if (st === 'over' || !hold(r).some((p) => !p.bot)) return; if (D().off[r]) delete D().off[r]; else { D().off[r] = 1; tend(r); } tally(); push(); }; }); };
    // the computer just took somebody over: it answers what's waiting on them and picks up their goals
    const tend = (r) => { if (st !== 'go' || !auto(r)) return; O.GOAL.forEach((g) => { const s = D().g[g.id]; if (s.st === 'wait' && g.route[s.s] === r) desk(g); if (g.who !== r || !on(g, now())) return; if (s.st === 'new') later(rnd(3, 40), () => work(g)); if (s.st === 'back') later(rnd(5, 15), () => act(r, 'req', 0, g.id, good(g))); }); };
    // practice mode (../practice/) holds the clock and hands people to the computer
    const live = { get st() { return st; }, get paused() { return !!pz; }, pause(v) { if (st !== 'go' || !!v === !!pz) return; if (v) pz = Date.now(); else { t0 += Date.now() - pz; pz = 0; } const s = el.querySelector('.ofs'); if (v && s) s.textContent = 'Paused'; push(); }, tend, role: roleOf };
    return { enter() { L3.office.live = live; paint(); deck().S.game({ view, msg, over: () => st === 'over' }); }, leave() { stop(); L3.office.live = null; }, room() { if (st !== 'lobby') return; const l = room().list(), a = D().as; if (l.length !== Object.keys(a).length || l.some((p) => !a[p.cid])) { Object.keys(a).forEach((c) => { if (!l.some((p) => p.cid === c)) delete a[c]; }); l.slice().sort((x, y) => !!x.bot - !!y.bot).forEach((p) => roleOf(p.cid)); l.forEach((p) => roleOf(p.cid)); paint(1); room().push(); } },
      next() { if (st === 'lobby') { if (!room().list().length) return false; start(); return true; } if (st === 'go') { if (Date.now() - ends < 5000) stop(); else { ends = Date.now(); const w = el.querySelector('.ofw'); w.textContent = 'Click again to end it early.'; } return true; } return false; } };
  }

  // ====================================================================== how it works, before anyone has a job
  const mail = (r, b, tag, c) => `<div class="ofx"${c ? ` data-c="${c}"` : ''}><img src="${pc(r)}" alt=""><p><small>${tag}</small>${b}</p></div>`;
  const how = () => `<div class="abs ofy"><div>${mail('stone', 'Buy a set of three picture frames for Friday.', 'CMSgt Stone\'s goal')}${mail('stone', 'What does a set of three picture frames cost?', 'To A1C Dunn, who can open the Price List', 1)}${mail('dunn', '$75.', 'A1C Dunn looks it up', 2)}${mail('stone', 'Can I buy three picture frames for $75? I need them Friday for the ceremony.', 'Request to Ms. Pike, who approves purchases', 3)}${mail('pike', 'Approved.', 'Ms. Pike has $1,000 for the whole squadron', 4)}</div>
    <div class="ofz">${[['Goals', 'What you want, and who has to say yes'], ['Messages', 'Ask in here, or get up and talk to them'], ['Approvals', 'Every yes has to happen in here'], ['Systems', 'Records only you and a few others can open'], ['People', 'Who approves what, and who can open what']].map(([a, b], i) => `<p class="in" style="--d:${0.2 + i * 0.1}"><b>${a}</b>${b}</p>`).join('')}<p class="in end" style="--d:.8">There isn't enough money, time or people for everything.</p></div></div>`;

  // ====================================================================== how it came out
  const dn = (g) => ((D() || { g: {} }).g[g.id] || {}), did = () => D() && D().end, real = () => O.GOAL.filter((g) => !did() || hold(g.who).length || g.big);
  const state = (g) => { const s = dn(g); if (!did()) return ['', 'Nobody has played this yet']; if (s.st === 'done') return ['ok', `Done at ${O.hh(s.at)}`]; const w = s.st === 'late' ? 'Too late. ' : ''; return ['no', w + (s.st === 'wait' || (s.st === 'late' && s.m && s.s < g.route.length && s.n) ? `It got to ${g.route[s.s] === 'frank' ? 'Colonel Frank' : nm(g.route[s.s])}` : s.st === 'back' ? 'Sent back and never fixed' : 'Nobody ever asked')]; };
  function mattered(el) {
    const G = O.GOAL.filter((g) => g.big), R = real(), n = R.filter((g) => dn(g).st === 'done').length;
    el.innerHTML = head(K, did() ? `You finished ${n} of ${R.length} goals` : 'The six that mattered most') + `<p class="abs ofq in" style="--d:.2">These six mattered most. Only the person who had each one knew that.</p><div class="abs ofm">${G.map((g, i) => { const [c, t] = state(g), h = hold(g.who)[0]; return `<section class="in" style="--d:${0.25 + i * 0.07}"><img src="${pc(g.who)}" alt=""><div><b>${nm(g.who)}${h ? `<em>${face(h, 40)}</em>` : ''}</b><span>${they(g.goal)}</span></div><p class="${c}" data-c="${i + 1}">${t}</p></section>`; }).join('')}</div>`;
    return deck().S.clicky(el);
  }
  function stuck(el) {
    const d = did() ? D() : null, A = Object.keys(O.CAN).map((r) => { const got = d ? d.m.filter((m) => m.k === 'req' && m.to === r).length : 0, left = d ? O.GOAL.filter((g) => ['wait', 'late'].includes(dn(g).st) && dn(g).n && g.route[dn(g).s] === r && d.m.some((m) => m.i === dn(g).m && m.to === r) && !d.m.some((m) => m.k === 'back' && m.id === g.id && m.i > dn(g).m)).length : 0; return { r, got, left }; }).sort((a, b) => b.got - a.got).slice(0, 5), top = Math.max(1, ...A.map((a) => a.got));
    const B = Array.from({ length: 10 }, (_, i) => (d ? O.GOAL.filter((g) => dn(g).st === 'done' && Math.min(9, Math.floor((dn(g).at - O.T0) / 15)) === i).length : 0)), mb = Math.max(1, ...B);
    el.innerHTML = head(K, 'Where did it get stuck?') + `<div class="abs ofu"><div><h3>Goals finished every 15 minutes</h3><div class="oby">${B.map((n, i) => `<i class="in" style="--d:${0.2 + i * 0.05}"><b>${n || ''}</b><u style="height:${n / mb * 330}px"></u><small>${i % 2 ? '' : O.hh(O.T0 + i * 15)}</small></i>`).join('')}</div></div>
      <div data-c="1"><h3>The busiest approvers</h3>${A.map((a) => { const h = hold(a.r)[0]; return `<p><img src="${pc(a.r)}" alt=""><span><b>${nm(a.r)}${h ? `<em>${face(h, 36)}</em>` : ''}</b><i><u style="width:${a.got / top * 100}%"></u></i><small>${a.got} request${a.got === 1 ? '' : 's'}${a.left ? `, ${a.left} never answered` : ''}</small></span></p>`; }).join('')}</div></div>`;
    return deck().S.clicky(el);
  }
  // their own requests: the ones that went through the first time, and the ones that came back
  function wrote(el) {
    const d = did() ? D() : { m: [] }, hum = (r) => hold(r).some((p) => !p.bot), rq = d.m.filter((m) => m.k === 'req' && !m.up), pickd = (f) => rq.filter(f).sort((a, b) => hum(b.f) - hum(a.f)).slice(0, 3);
    const ans = (m) => d.m.find((x) => x.i > m.i && x.id === m.id && (x.k === 'yes' || x.k === 'back')), Y = pickd((m) => ans(m) && ans(m).k === 'yes'), N = pickd((m) => ans(m) && ans(m).k === 'back');
    const ex = !rq.length, c = (m, a) => `<article class="eml"><header><img src="${pc(m.f)}" alt=""><div><b>${nm(m.f)} to ${m.to === 'frank' ? 'Col Frank' : nm(m.to)}</b><span>${esc(they(O.by[m.id].goal))}</span></div></header><p>${esc(m.b)}</p>${a ? `<p class="bk"><b>${m.to === 'frank' ? 'Col Frank' : nm(m.to)}:</b> ${esc(a.b)}</p>` : ''}</article>`;
    const y = ex ? [{ f: 'kemp', to: 'banks', id: 'racks', b: 'I need two people Wednesday at 0700 to move the old server racks. They\'re overheating, and the mission servers could shut down.' }] : Y, n = ex ? [{ f: 'shah', to: 'pike', id: 'proj', b: 'Can we get a new projector?' }] : N;
    el.innerHTML = head(K, 'What got approved, and what got sent back?') + `<div class="abs ofv"><div data-c="1"><h3>Sent back</h3>${n.map((m) => c(m, ex ? { b: 'I still need the price and the day.' } : ans(m))).join('') || '<p>Nothing got sent back.</p>'}</div><div data-c="2"><h3>Approved</h3>${y.map((m) => c(m)).join('') || '<p>Nothing got approved.</p>'}</div></div>`;
    return deck().S.clicky(el);
  }
  // for the last slide on each phone
  const mine = (cid) => { const d = D(); if (!did() || !d.as[cid]) return []; const r = d.as[cid], G = O.GOAL.filter((g) => g.who === r); return [{ p: `One busy afternoon: you were ${nm(r)}`, a: `You sent ${d.m.filter((m) => m.f === r && !m.up).length} messages.`, rows: G.map((g) => [g.goal, state(g)[1], '']) }]; };
  L3.office = { play: office, how, mattered, stuck, wrote, mine };
})();
