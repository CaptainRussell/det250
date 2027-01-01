/* One Busy Afternoon at the 250th (Captain Russell, 31 Dec 2026; rebuilt 1 Jan 2027 so it takes talking to each other): every cadet is one member of the
 * squadron, 1330 to 1600 in 8 minutes. A goal is a request with blanks in it. Only other people can look up what goes in them, one person can say yes, and that
 * person doesn't have enough for everybody. Nothing checks a number until it's approved: a wrong one comes back half a minute later, and what it used up
 * (money, people, a seat) is stuck until it's fixed or the approver cancels it.
 * office-data.js holds the people, goals and numbers, and office-phone.js draws the phones. This runs it, and draws the big screen and the slides around it.
 * The computer covers any role nobody plays, and anyone whose phone goes quiet for a minute. It answers only what a message really asks for, asks "which one?" when
 * that's left out, and uses whatever number a cadet gives it.
 * room().done['x-of'] = {run, secs, as: {cid: role}, off: {role: 1}, left: {role: n}, end, m: [{i, f, to, b, k, g, x, s: minute, ok}],
 *   g: {goal: {st, n: times sent, v: [what they typed], y: why it matters, at, t: minute approved, no: what the approver said, bad: [wrong blanks], held, log: [{v, y, bad, at}]}}}
 *   st: new, wait (with the approver), sent (approved, going through), done, back (approver said no), bad (wrong number), late.
 *   k: ask (about blank x of goal g, ok once it's answered), note, req, yes, back, done, bad, news.
 */
(function () {
  'use strict';
  const { deck, room, esc, face, pic, cc, head, mix, last, quiet, reduce } = L3, O = AFASOfficeData, Q = SQUADRON, P = Q.people, LOCAL = /[?&]local=1/.test(location.search);
  const D = () => room().done['x-of'], id = (r) => (r === 'cc' ? cc() : r), nm = (r) => `${P[id(r)].rank} ${P[id(r)].last}`, pc = (r) => pic(id(r)), RO = Object.keys(O.ROLE), rnd = (a, b) => a + Math.random() * (b - a), K = 'Activity - One Busy Afternoon', open = (s) => /new|back|bad/.test(s.st);
  const hold = (r) => Object.keys((D() || {}).as || {}).filter((c) => D().as[c] === r && room().players[c]).map((c) => Object.assign({ cid: c }, room().players[c]));
  // who the computer covers: nobody there, a test player, somebody who's gone quiet, or a role Captain Russell handed over by tapping it
  const auto = (r) => r === 'frank' || !!D().off[r] || !hold(r).some((p) => !p.bot && (LOCAL || Date.now() - (p.seen || 0) < 60000));
  const cast = () => { const l = room().list(), a = {}; mix(l.filter((p) => !p.bot)).concat(mix(l.filter((p) => p.bot))).forEach((p, i) => { a[p.cid] = RO[i % RO.length]; }); return a; };
  const deal = () => { const d = room().done['x-of'] = { run: Date.now().toString(36), secs: 480, as: cast(), off: {}, g: {}, m: [], left: {} }; O.GOAL.forEach((g) => { d.g[g.id] = { st: 'new', n: 0, log: [] }; }); Object.keys(O.CAN).forEach((r) => { d.left[r] = O.CAN[r].cap; }); room().save(); return d; };
  // a role stays yours; somebody new gets an empty one, then one a test player has, then shares the one with the fewest people
  const roleOf = (cid) => { const d = D(); if (!d.as[cid]) { const p = room().players[cid] || {}, few = () => RO.slice().sort((x, y) => hold(x).length - hold(y).length)[0]; let r = RO.find((x) => !hold(x).length); if (!r && !p.bot) { r = RO.find((x) => hold(x).every((q) => q.bot)); if (r) hold(r).forEach((q) => { delete d.as[q.cid]; }); } d.as[cid] = r || few(); } return d.as[cid]; };
  const on = (g, t) => !g.at || t >= O.min(g.at), they = (t) => t.replace(/\byour own\b/g, 'the squadron\'s').replace(/\byour\b/g, 'their').replace(/\byou\b/g, 'they').replace(/\bYou\b/g, 'They');

  function office(el) {
    let st = 'lobby', ends = 0, t0 = 0, pz = 0, tk = 0, pT = 0, T = [], shown = {}, C = {}, half = {}, rdy = {};
    const secs = () => D().secs, gone = () => (pz || Date.now()) - t0, rate = () => secs() * 1000 / (O.T1 - O.T0), now = () => (st === 'go' ? Math.min(O.T1, O.T0 + gone() / rate()) : st === 'over' ? D().end || O.T1 : O.T0), later = (s, f) => T.push({ at: gone() + s * 1000, f });   // beat runs these, so a pause holds them too
    if (D() && D().end && D().g.power) st = 'over'; else deal();
    const push = () => { clearTimeout(pT); pT = setTimeout(() => { room().save(); room().push(); }, 300); };

    // ---- what one phone shows
    const view = (cid) => { const r = roleOf(cid), d = D(), t = now(), mineG = O.GOAL.filter((g) => g.who === r && on(g, t)), S = (g) => d.g[g.id];
      const wait = O.GOAL.filter((g) => g.to === r && /wait|sent|bad|done/.test(S(g).st) && S(g).n).map((g) => { const s = S(g); return Object.assign({ id: g.id, st: s.st, v: s.v, i: s.i || 0 }, s.st === 'wait' ? { y: s.y, h: s.held || 0 } : {}, s.st === 'bad' ? { bad: s.bad, h: s.held } : {}); });
      const by = {}; RO.forEach((x) => { const h = hold(x).filter((p) => !p.bot); if (h.length && !auto(x)) by[x] = h.map((p) => last(p).slice(0, 18)).join(', '); });
      const v = { k: 'of', by, st, run: d.run, me: r, cc: cc(), left: d.left[r], pz: pz ? 1 : 0, now: Math.round(t * 10) / 10, rate: Math.round(rate()), rdy: rdy[cid] ? 1 : 0, with: hold(r).filter((p) => p.cid !== cid).map((p) => p.name).join(' and '),
        goals: mineG.map((g) => { const s = S(g); return Object.assign({ id: g.id, st: s.st, n: s.n }, s.v ? { v: s.v, y: s.y } : {}, s.no && s.st === 'back' ? { no: s.no } : {}, s.bad && s.st === 'bad' ? { bad: s.bad } : {}); }), wait,
        box: d.m.filter((m) => m.k !== 'req' && (m.f === r || m.to === r)).slice(-26).map((m) => ({ i: m.i, f: m.f, to: m.to, b: m.b, k: m.k, g: m.g, x: m.x, ok: m.ok, s: m.s })) };
      while (v.box.length > 6 && JSON.stringify(v).length > 9500) v.box.shift(); return v; };
    const clean = (t, n) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, n);
    const msg = (cid, m) => { if (m.go !== 'of') return; const r = roleOf(cid); if (m.do === 'rdy') { if (!rdy[cid]) { rdy[cid] = 1; tally(); push(); } return; } if (st !== 'go' || pz) return; act(r, m.do, { to: m.to, g: m.id, b: clean(m.b, 200), x: m.x, i: m.i, y: clean(m.y, 140), v: Array.isArray(m.v) ? m.v.map((x) => clean(x, 6).replace(/[^\d]/g, '')) : [] }); };

    // ---- what anyone can do, from a phone or from the computer
    const put = (f, to, b, k, g, x, extra) => { const d = D(), m = Object.assign({ i: d.m.length + 1, f, to, b, k: k || 'note', s: Math.floor(now()) }, g ? { g } : {}, x != null ? { x } : {}, extra); d.m.push(m); fly(m); return m; };
    function act(r, what, a) {
      const d = D(), g = a.g && O.by[a.g], s = g && d.g[a.g], C0 = O.CAN[r];
      if (what === 'note') { if (!a.b || (!RO.includes(a.to) || a.to === r)) return; const q = g && a.x != null && g.who === r && g.need[a.x]; d.m.forEach((m) => { if (m.k === 'ask' && m.f === a.to && m.to === r) m.ok = 1; }); heard(a.to, put(r, a.to, a.b, q || a.ask || (g && g.to === r) ? 'ask' : 'note', g && a.g, q ? a.x : null)); }
      else if (what === 'told') { const m = d.m[a.i - 1]; if (m && m.to === r) m.ok = 1; }   // they answered out loud
      else if (what === 'req') { if (!g || g.who !== r || !on(g, now()) || !open(s) || !a.y || g.need.some((n, i) => !a.v[i])) return; if (s.st === 'bad' && s.bad.some((i) => a.v[i] === s.v[i])) return; s.st = 'wait'; s.n++; s.v = a.v.slice(0, g.need.length); s.y = a.y; s.i = put(r, g.to, a.y, 'req', a.g).i; d.m.forEach((m) => { if (m.k === 'ask' && m.g === a.g && m.f === r && m.x != null) m.ok = 1; }); desk(g); }
      else if (what === 'yes') { if (!g || s.st !== 'wait' || g.to !== r) return; if (r === 'frank') { s.st = 'done'; s.at = Math.floor(now()); s.log.push({ v: s.v, y: s.y, bad: [], at: s.at }); put('frank', g.who, 'Good. That\'s what I needed.', 'done', a.g); push(); tally(); return; }
        const n = O.amt(g, s.v), room0 = d.left[r] + (s.held || 0); if (C0 && n > room0) return; d.left[r] = room0 - n; s.took = n; s.held = 0; s.st = 'sent'; s.t = Math.floor(now()); put(r, g.who, 'Approved. It\'s going through now.', 'yes', a.g); const k = s.n; later(30 * secs() / 480, () => { if (s.st === 'sent' && s.n === k) check(g); }); }
      else if (what === 'no') { if (!g || g.to !== r || !/wait|bad/.test(s.st)) return; d.left[r] += s.held || 0; s.held = 0; const was = s.st; s.st = 'back'; s.no = a.b || (was === 'bad' ? 'I took it back. Fix the number and send it again.' : 'Not like this.'); again(g, put(r, g.who, s.no, 'back', a.g)); } else return;
      push(); tally();
    }
    // half a minute after a yes: every number has to be what the person who can look it up would have said
    function check(g, end) { const d = D(), s = d.g[g.id], bad = g.need.map((n, i) => i).filter((i) => +s.v[i] !== O.right(g, i, s.t)); s.log.push({ v: s.v, y: s.y, bad, at: s.t }); s.at = Math.floor(now());
      if (!bad.length) { s.st = 'done'; if (!end) { put('sys', g.who, `${g.goal}: done.`, 'done', g.id); if (g.big) tell(`${nm(g.who)} got it done.`); } }
      else { s.st = 'bad'; s.bad = bad; s.held = s.took; if (!end) { const w = bad.map((i) => `"${g.need[i][0]}"`).join(' and '); put('sys', g.who, `It came back. ${w} ${bad.length > 1 ? 'are' : 'is'} wrong.`, 'bad', g.id); put('sys', g.to, `${nm(g.who)}'s request came back with a wrong number. ${stuck(g)} until it's fixed or you cancel it.`, 'bad', g.id); tell(`${nm(g.who)}'s request came back. A number was wrong.`); fix(g); } }
      if (!end) { push(); tally(); } }
    const stuck = (g) => { const n = D().g[g.id].held, c = O.CAN[g.to]; return g.to === 'cc' ? 'One signature is used up' : `${c.have(n)} ${n === 1 || g.to === 'pike' ? 'is' : 'are'} stuck`; };

    // ---- the computer's side of it
    const nums = (t) => (t.replace(/,(?=\d{3})/g, '').match(/\$?\d+/g) || []);
    // the number somebody gave for a blank: one with a dollar sign, then one that could be it, then the last one they said
    const heardNum = (g, i, t) => { const L = nums(t), r = O.ROW[g.need[i][1]], R = Object.values(O.ROW).filter((x) => x.sys === r.sys && x.k === r.k).map((x) => O.num(O.val(x.id, now()))), d = L.find((x) => x[0] === '$'), a = L.map((x) => +x.replace('$', '')); return d ? +d.slice(1) : a.find((x) => R.includes(x)) || (a.length ? a[a.length - 1] : null); };
    // somebody the computer covers works on their own goal: ask for each blank, then send it
    const work = (g) => { if (!auto(g.who) || !hold(g.who).length || D().g[g.id].st !== 'new' || C[g.id]) return; C[g.id] = { v: [], to: [], n: 0 }; g.need.forEach((n, i) => (i ? later(rnd(2, 7), () => askFor(g, i)) : askFor(g, i))); };
    function askFor(g, i, full) { const c = C[g.id], s = D().g[g.id]; if (!c || c.v[i] != null || !open(s) || !auto(g.who)) return; const L = mix(O.who(O.ROW[g.need[i][1]].sys)), W = L.find((r) => r !== c.to[i]) || L[0]; if (full !== 1) { c.to[i] = W; c.n++; } const to = c.to[i], r = O.ROW[g.need[i][1]];
      const b = !full && !auto(to) && Math.random() < 0.25 ? `Can you look up "${r.what}" for me?` : g.need[i][4]; act(g.who, 'note', { to, g: g.id, x: i, b }); if (c.n < 8) later(70, () => askFor(g, i, 2)); }
    function ready(g) { const c = C[g.id]; if (!c || g.need.some((n, i) => c.v[i] == null)) return; later(rnd(3, 8), () => { const s = D().g[g.id]; if (!open(s) || !auto(g.who) || g.need.some((n, i) => c.v[i] == null)) return; act(g.who, 'req', { g: g.id, v: c.v.map(String), y: !s.n && !auto(g.to) && Math.random() < 0.25 ? 'We need it soon.' : g.y }); }); }
    function fix(g) { if (!auto(g.who) || !hold(g.who).length) return; const s = D().g[g.id], c = C[g.id] = C[g.id] || { v: s.v.map(Number), to: [], n: 0 }; s.bad.forEach((i) => { c.v[i] = null; later(rnd(3, 7), () => askFor(g, i, 2)); }); }
    function again(g, m) { const s = D().g[g.id]; if (!auto(g.who) || !hold(g.who).length || s.n > 2 || /enough|left|out of|full|no more|can't/i.test(m.b)) return; C[g.id] = C[g.id] || { v: s.v.map(Number), to: [], n: 0 }; later(rnd(5, 11), () => { if (D().g[g.id].st === 'back' && auto(g.who)) act(g.who, 'req', { g: g.id, v: s.v, y: g.y }); }); }
    // an approver the computer covers takes them as they come, but keeps enough for anything a cadet still wants from it
    function desk(g) { const r = g.to; if (!auto(r)) return; later(rnd(5, 10), () => { const d = D(), s = d.g[g.id]; if (s.st !== 'wait' || !auto(r)) return;
      if (r === 'frank') { const bad = g.need.filter((n, i) => +s.v[i] !== O.right(g, i, now())).length; return act(r, bad ? 'no' : 'yes', { g: g.id, b: `${bad === 1 ? 'One of those is' : bad === 2 ? 'Two of those are' : 'All of those are'} wrong. Who did you ask?` }); }
      const room0 = d.left[r] + (s.held || 0), a = O.amt(g, s.v), me = !auto(g.who); if (me && s.y.split(' ').length < 4) return act(r, 'no', { g: g.id, b: 'Why does it matter? I have to pick between a few of these.' }); if (a > room0) return act(r, 'no', { g: g.id, b: room0 ? `I don't have enough left. I have ${O.CAN[r].have(room0)}.` : 'I don\'t have any left. I\'ve said yes to everything I can.' });
      const keep = me || now() > 15 * 60 + 35 ? 0 : O.GOAL.filter((x) => x.to === r && !auto(x.who) && !/done|sent|late/.test(d.g[x.id].st)).reduce((n, x) => n + O.amt(x, x.need.map((y, i) => O.right(x, i, now()))), 0); if (room0 - a < keep) return desk(g); act(r, 'yes', { g: g.id }); }); }
    const reply = (r, to, b) => later(rnd(4, 8), () => { if (auto(r)) { act(r, 'note', { to, b: b.slice(0, 200) }); } });
    // a message reached somebody the computer covers
    function heard(r, m) {
      if (!auto(r)) return; const d = D(), f = m.f, t = now();
      const mineG = O.GOAL.filter((g) => g.who === r && C[g.id] && open(d.g[g.id])); let got = 0;
      if (O.ROLE[f] && m.k !== 'ask') mineG.forEach((g) => g.need.forEach((n, i) => { const w = O.ROW[n[1]]; if (w.sys !== O.ROLE[f] || got) return; const c = C[g.id], pend = c.to[i] === f && c.v[i] == null; if (!pend && !(c.v[i] != null && w.re.test(m.b))) return; const v = heardNum(g, i, m.b); if (v != null) { got = 1; c.v[i] = v; ready(g); } else if (pend) { got = 1; later(rnd(3, 7), () => askFor(g, i, 1)); } }));
      if (got) return;
      // the approver is asking about a request it's waiting on
      const w = O.GOAL.find((g) => g.who === r && g.to === f && /wait|back|bad/.test(d.g[g.id].st) && (!m.g || m.g === g.id)); if (w) { const who = ((C[w.id] || {}).to || []).filter(Boolean).map(nm); return reply(r, f, /who|sure|check|right|correct|where|told/i.test(m.b) && who.length ? `${[...new Set(who)].join(' and ')} told me.` : w.y); }
      if (O.CAN[r]) { if (/\?|left|have|approve|get/i.test(m.b)) reply(r, f, `I have ${O.CAN[r].have(d.left[r])} left. Send me the request with the numbers in it, and tell me why it matters.`); return; }
      const k = r + f, a = O.find(m.b, O.ROLE[r], half[k]); if (a.one) { delete half[k]; return reply(r, f, O.say(a.one, t) + '.'); }
      if (a.of.length) { half[k] = a.of[0].k; return reply(r, f, `Which one? I have ${[...new Set(a.of.map((x) => x.which))].join(' and ')}.`); }
      if (m.k === 'ask' || /\?/.test(m.b)) reply(r, f, `I can look up ${O.SYS[O.ROLE[r]].get}. What exactly do you need?`);
    }

    // ---- the clock, and what changes during the afternoon
    const start = () => { const was = D(); deal(); Object.assign(D(), { secs: was.secs, as: was.as, off: was.off }); st = 'go'; t0 = Date.now(); pz = 0; T = []; C = {}; half = {}; shown = {}; paint(); deck().S.game({ view, msg, over: () => false });
      O.GOAL.forEach((g) => { if (!g.at) later(secs() * (g.big ? rnd(0.02, 0.15) : rnd(0.03, 0.6)), () => work(g)); }); tk = setInterval(beat, 500); };
    const beat = () => { if (pz) return; const due = T.filter((x) => x.at <= gone()); T = T.filter((x) => x.at > gone()); due.forEach((x) => { if (st === 'go') x.f(); }); const t = now(), c = el.querySelector('.ofk'); if (c) { c.textContent = O.hh(t); const n = Math.max(0, Math.ceil((secs() * 1000 - gone()) / 1000)); el.querySelector('.ofs').textContent = `${L3.clock(n)} left`; c.classList.toggle('low', n <= 30); }
      O.EVENT.forEach((e, i) => { if (!shown[i] && t >= O.min(e.at)) { shown[i] = 1; happen(e); } });
      O.GOAL.forEach((g) => { const s = D().g[g.id]; if (g.due && !/done|sent|late/.test(s.st) && t > O.min(g.due)) { if (s.held) { D().left[g.to] += s.held; s.held = 0; } s.st = 'late'; put('sys', g.who, `It's past ${g.due}. ${g.goal}: too late.`, 'bad', g.id); push(); tally(); } }); if (t >= O.T1) stop(); };
    function happen(e) { const d = D(); (e.more || []).forEach(([r, n]) => { d.left[r] += n; }); tell(e.big);
      (e.more || (e.sys ? O.who(e.sys) : [e.tell]).map((r) => [r, 0, e.text])).forEach(([r, , t]) => put(e.from || 'sys', r, t, 'news'));
      if (e.tell === 'cc') later(4, () => work(O.by.frank));
      // the computer does what anyone should: tells the people who asked, and the ones who got turned down
      if (e.sys) O.who(e.sys).filter(auto).forEach((r) => [...new Set(d.m.filter((m) => m.k === 'ask' && m.to === r && m.x != null && O.by[m.g].need[m.x][1] === e.row && !/done|sent|late/.test(d.g[m.g].st)).map((m) => m.f))].forEach((f) => reply(r, f, e.text)));
      (e.more || []).forEach(([r, n]) => O.GOAL.filter((g) => g.to === r && d.g[g.id].st === 'back' && /enough|left/.test(d.g[g.id].no)).forEach((g) => { if (auto(r)) reply(r, g.who, `I just got ${O.CAN[r].have(n)} more. Send it again if you still need it.`); if (auto(g.who) && hold(g.who).length) later(rnd(8, 20), () => { const s = d.g[g.id]; if (s.st === 'back' && auto(g.who)) act(g.who, 'req', { g: g.id, v: s.v, y: g.y }); }); }));
      push(); tally(); }
    const stop = () => { clearInterval(tk); clearTimeout(pT); T = []; if (st !== 'go') return; const e = Math.floor(now()); O.GOAL.forEach((g) => { if (D().g[g.id].st === 'sent') check(g, 1); }); st = 'over'; pz = 0; D().end = e; room().save(); paint(); room().push(); deck().S.game({ view, msg, over: () => true }); };

    // ---- the big screen
    const COL = { ask: '#7ea6e8', note: '#7ea6e8', req: 'var(--gold)', yes: 'var(--green)', done: 'var(--green)', back: 'var(--red)' };
    const spot = (r) => { const b = el.querySelector(`[data-r="${r}"] img`); if (!b) return null; const a = b.getBoundingClientRect(), z = el.querySelector('.ofd').getBoundingClientRect(), k = el.getBoundingClientRect().width / 1600 || 1; return [(a.left + a.width / 2 - z.left) / k, (a.top + a.height / 2 - z.top) / k]; };
    function fly(m) { const W = el.querySelector('.ofd svg'); if (!W || !COL[m.k]) return; const a = spot(m.f), b = spot(m.to); if (!a || !b) return; const L = document.createElementNS('http://www.w3.org/2000/svg', 'g'); L.style.color = COL[m.k]; L.innerHTML = `<path d="M${a}L${b}"/>${reduce ? '' : `<circle r="9"><animateMotion dur=".9s" fill="freeze" begin="indefinite" path="M${a}L${b}"/></circle>`}`; W.append(L); const an = L.querySelector('animateMotion'); if (an && an.beginElement) an.beginElement(); setTimeout(() => L.remove(), 1500); }
    const tally = () => { const d = D(), e = el.querySelector('.ofn'); if (e && st === 'lobby') { const l = room().list(), n = l.filter((p) => p.bot || rdy[p.cid]).length; e.innerHTML = `<p><b>${n}</b>of ${l.length} ready</p>`; } else if (e) { const G = O.GOAL.filter((g) => on(g, now()) && hold(g.who).length), S = (r) => G.filter((g) => r.test(d.g[g.id].st)).length, w = G.reduce((n, g) => n + d.g[g.id].log.filter((x) => x.bad.length).length, 0); e.innerHTML = `<p><b>${S(/done/)}</b>of ${G.length} goals done</p><p><b>${S(/wait/)}</b>waiting on a yes</p><p class="${w ? 'w' : ''}"><b>${w}</b>came back with a wrong number</p>`; }
      RO.forEach((r) => { const c = el.querySelector(`[data-r="${r}"]`); if (!c) return; const w = O.CAN[r] ? O.GOAL.filter((g) => d.g[g.id].st === 'wait' && g.to === r).length : d.m.filter((m) => m.k === 'ask' && m.to === r && !m.ok).length, u = c.querySelector('u'); u.textContent = w || ''; u.hidden = !w || st !== 'go'; if (O.CAN[r]) c.querySelector('q').textContent = O.CAN[r].have(d.left[r]) + ' left';
        c.querySelector('p').innerHTML = O.GOAL.filter((g) => g.who === r && on(g, now())).map((g) => `<i class="${d.g[g.id].st}"></i>`).join(''); c.classList.toggle('off', auto(r) && !hold(r).length || !!d.off[r]); }); };
    const tell = (t) => { const b = el.querySelector('.ofw'); if (b) { b.textContent = t; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } };
    const seg = (a, k, v) => `<div class="tset" data-stay>${a.map(([x, t]) => `<button type="button" data-${k}="${x}" class="${x === v ? 'on' : ''}">${t}</button>`).join('')}</div>`;
    const paint = (still) => { const d = D(), t = st === 'over' ? 'It\'s 1600' : st === 'go' ? 'Get your goals approved' : 'Find out who you are and read your goals';
      el.innerHTML = head(K, t) + `<div class="abs ofd" data-stay><svg viewBox="0 0 1050 672" aria-hidden="true"></svg>${O.BOARD.map((r, i) => { const h = hold(r).filter((p) => p); return `<button type="button" data-r="${r}" class="in${O.CAN[r] ? ' can' : ''}" style="--d:${(0.05 + i * 0.02).toFixed(2)}"><span><img src="${pc(r)}" alt="">${h[0] ? `<em>${face(h[0], 44)}</em>` : ''}<u hidden></u></span><b>${nm(r)}</b><small>${h.length ? esc(h.map(last).join(', ')) : 'Computer'}</small><q>${O.CAN[r] ? '' : O.SYS[O.ROLE[r]].name}</q><p></p></button>`; }).join('')}</div>
        <div class="abs lsk ofr"><b class="ckn ofk">${O.hh(now())}</b><span class="ofs">${st === 'lobby' ? `1330 to 1600 in ${secs() / 60} minutes` : st === 'over' ? 'Time\'s up' : ''}</span>${st === 'lobby' ? seg([8, 10, 12, 15].map((m) => [m, m + ' min']), 'min', secs() / 60) : ''}<div class="ofn"></div>${st === 'over' ? '<div class="tset" data-stay><button type="button" class="agn">Play it again</button></div>' : ''}<div class="ofw">${st === 'lobby' ? 'You can talk to anyone, out loud or on your phone.' : ''}</div></div>`;
      if (still || st !== 'lobby') quiet(el); tally();
      const ag = el.querySelector('.agn'); if (ag) ag.onclick = (e) => { e.stopPropagation(); const s = d.secs; deal(); D().secs = s; st = 'lobby'; rdy = {}; paint(1); deck().S.game({ view, msg, over: () => st === 'over' }); };
      el.querySelectorAll('[data-min]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); D().secs = b.dataset.min * 60; paint(1); }; });
      // tap somebody whose phone died and the computer covers them; tap again to give it back
      el.querySelectorAll('[data-r]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); b.blur(); const r = b.dataset.r; if (st === 'over' || !hold(r).some((p) => !p.bot)) return; if (D().off[r]) delete D().off[r]; else { D().off[r] = 1; tend(r); } tally(); push(); }; }); };
    // the computer just took somebody over: it answers what's waiting on them and picks up their goals
    const tend = (r) => { if (st !== 'go' || !auto(r)) return; const d = D(); d.m.filter((m) => m.k === 'ask' && m.to === r && !m.ok).forEach((m) => heard(r, m)); O.GOAL.forEach((g) => { const s = d.g[g.id]; if (s.st === 'wait' && g.to === r) desk(g); if (g.who !== r || !on(g, now())) return; if (s.st === 'new') later(rnd(3, Math.max(20, (secs() - gone() / 1000) * 0.5)), () => work(g)); if (s.st === 'bad') fix(g); if (s.st === 'back') again(g, { b: '' }); }); };
    // practice mode (../practice/) holds the clock and hands people to the computer
    const live = { get st() { return st; }, get paused() { return !!pz; }, pause(v) { if (st !== 'go' || !!v === !!pz) return; if (v) pz = Date.now(); else { t0 += Date.now() - pz; pz = 0; } const s = el.querySelector('.ofs'); if (v && s) s.textContent = 'Paused'; push(); }, tend, role: roleOf };
    return { enter() { L3.office.live = live; paint(); deck().S.game({ view, msg, over: () => st === 'over' }); }, leave() { stop(); L3.office.live = null; }, room() { if (st !== 'lobby') return; const l = room().list(), a = D().as; if (l.length !== Object.keys(a).length || l.some((p) => !a[p.cid])) { Object.keys(a).forEach((c) => { if (!l.some((p) => p.cid === c)) delete a[c]; }); l.slice().sort((x, y) => !!x.bot - !!y.bot).forEach((p) => roleOf(p.cid)); l.forEach((p) => roleOf(p.cid)); paint(1); room().push(); } },
      next() { if (st === 'lobby') { if (!room().list().length) return false; start(); return true; } if (st === 'go') { if (Date.now() - ends < 5000) stop(); else { ends = Date.now(); tell('Click again to end it early.'); } return true; } return false; } };
  }

  // ====================================================================== before it starts: what is this, and what's my goal
  const svg = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const how = () => `<div class="abs ofy"><section class="in" style="--d:.15"><h3>What is this?</h3><p>You're one person in the squadron, and it's a busy afternoon.</p><div class="ofy1">${O.BOARD.map((r, i) => `<img class="in" style="--d:${(0.3 + i * 0.03).toFixed(2)}" src="${pc(r)}" alt="">`).join('')}</div></section>
    <section data-c="1"><h3>What's my goal?</h3><p>Get your one or two goals approved before 1600.</p><div class="ofy2">${[['<path d="M4 5h16v11H10l-4.500 4v-4H4z"/><path d="M12 7.500c1.200 0 2 .7 2 1.700 0 1.300-2 1.400-2 2.600M12 13.800v.1"/>', 'Find out', 'the numbers you need'], ['<path d="M3 11.500L21 4l-6.500 17-3.500-7z"/><path d="M21 4L11 14"/>', 'Ask', 'the one person who can say yes'], ['<circle cx="12" cy="12" r="9"/><path d="M7.500 12.500l3 3 6-6.500"/>', 'Approved', 'before time runs out']].map(([i, a, b]) => `<div>${svg(i)}<b>${a}</b><span>${b}</span></div>`).join('')}</div></section></div>`;

  // ====================================================================== how it came out
  const dn = (g) => ((D() || { g: {} }).g[g.id] || { log: [] }), did = () => D() && D().end && D().g.power, real = () => O.GOAL.filter((g) => !did() || hold(g.who).length || g.big), to = (g) => (g.to === 'frank' ? 'Col Frank' : nm(g.to));
  const state = (g) => { const s = dn(g); if (!did()) return ['', 'Nobody has played this yet']; if (s.st === 'done') return ['ok', `Done at ${O.hh(s.at)}`]; return ['no', (s.st === 'late' ? 'Too late. ' : '') + (!s.n ? `Never got to ${to(g)}` : s.st === 'wait' ? `Still waiting on ${to(g)}` : s.st === 'bad' ? 'A number was wrong' : s.log.length ? 'A number was wrong' : `${to(g)} said no`)]; };
  // the one that mattered most to each approver, and what they were told about it
  function mattered(el) {
    const G = O.GOAL.filter((g) => g.big), R = real(), n = R.filter((g) => dn(g).st === 'done').length;
    el.innerHTML = head(K, did() ? `You finished ${n} of ${R.length} goals` : 'The six that mattered most') + `<p class="abs ofq in" style="--d:.2">Did the person who could say yes know that?</p><div class="abs ofm">${G.map((g, i) => { const [c, t] = state(g), h = hold(g.who)[0], s = dn(g); return `<section class="in" style="--d:${0.25 + i * 0.07}"><img src="${pc(g.who)}" alt=""><div><b>${nm(g.who)}${h ? `<em>${face(h, 40)}</em>` : ''}</b><span>${they(g.goal)}</span></div><p data-c="${i + 1}"><i>${s.y ? `"${esc(s.y)}"` : 'They never sent it.'}</i><b class="${c}">${t}</b></p></section>`; }).join('')}</div>`;
    return deck().S.clicky(el);
  }
  // one request that came back and one that didn't: what was asked, what the answer was, and what got sent
  const SHOW = { no: { g: 'maps', x: 0, L: [['hicks', 'dunn', 'How much is map software?'], ['dunn', 'hicks', '$610.']], v: '610', r: '240' }, yes: { g: 'night', x: 0, L: [['banks', 'stone', 'How many practice hours does Night Crew have left before their test?'], ['stone', 'banks', '4 hours for Night Crew. Day Crew has 1.']], v: '4' } };
  const trail = (g, bad) => { const d = D(), s = dn(g), L = s.log.find((l) => !!l.bad.length === !!bad); if (!L) return null; const x = bad ? L.bad[0] : 0, ask = d.m.filter((m) => m.k === 'ask' && m.g === g.id && m.x === x && m.f === g.who && m.s <= L.at), sys = O.ROW[g.need[x][1]].sys, back = d.m.filter((m) => m.k === 'note' && m.to === g.who && O.ROLE[m.f] === sys && m.s <= L.at && /\d/.test(m.b) && (!ask.length || m.i > ask[0].i)), b = back.find((m) => O.num(L.v[x]) != null && m.b.replace(/,/g, '').includes(L.v[x])) || back[back.length - 1], a = ask.filter((m) => !b || m.i < b.i).pop();
    return { g: g.id, x, L: [a, b].filter(Boolean).map((m) => [m.f, m.to, m.b]), v: L.v[x], r: String(O.right(g, x, L.at)), n: !a }; };
  function wrote(el) {
    const hum = (r) => hold(r).some((p) => !p.bot), pickd = (bad, not) => { if (!did()) return null; const a = O.GOAL.filter((g) => g.to !== 'frank').map((g) => trail(g, bad)).filter(Boolean).sort((p, q) => (p.g === not) - (q.g === not) || hum(O.by[q.g].who) - hum(O.by[p.g].who) || q.L.length - p.L.length); return a[0] || null; };
    const N = pickd(1), Y = pickd(0, N && N.g), A = N || SHOW.no, B = Y || SHOW.yes, clean = did() && !N;
    const ev = (t) => O.EVENT.find((e) => e.row && e.row === O.by[t.g].need[t.x][1] && O.num(t.v) === O.num(O.ROW[e.row].v));
    const c = (t, ex) => { const g = O.by[t.g], h = hold(g.who)[0], lab = g.need[t.x][0]; return `<h4><img src="${pc(g.who)}" alt="">${nm(g.who)}${!ex && h ? face(h, 44) : ''}<span>${they(g.goal)}</span></h4>${t.L.map(([f, , b]) => `<div class="ofx${f === g.who ? '' : ' r'}"><img src="${pc(f)}" alt=""><p><small>${f === g.who ? 'Asked' : nm(f) + ' said'}</small>${esc(b)}</p></div>`).join('')}${t.L.length ? '' : '<p class="ofg0">Nobody asked about this one in a message.</p>'}<p class="ofs1"><small>${esc(lab)}</small><b class="${t.r && t.r !== t.v ? 'no' : 'ok'}">${esc(O.show(g, t.x, t.v))}</b>${t.r && t.r !== t.v ? `<i>${ev(t) ? `It changed to ${esc(O.show(g, t.x, t.r))} at ${ev(t).at}. Did anybody tell them?` : `It should have been ${esc(O.show(g, t.x, t.r))}`}</i>` : '<i>They had it right</i>'}</p>`; };
    el.innerHTML = head(K, clean ? 'Nothing came back with a wrong number' : 'Where did the wrong number come from?') + `<div class="abs ofv"><div class="in" style="--d:.2"><h3>${clean ? 'This one would have come back' : 'This one came back'}</h3>${c(A, !N)}</div><div data-c="1"><h3>This one went through</h3>${c(B, !Y)}</div></div>`;
    return deck().S.clicky(el);
  }
  // for the last slide on each phone
  const mine = (cid) => { const d = D(); if (!did() || !d.as[cid]) return []; const r = d.as[cid], G = O.GOAL.filter((g) => g.who === r); return [{ p: `One Busy Afternoon: you were ${nm(r)}`, a: `You sent ${d.m.filter((m) => m.f === r && m.k !== 'req').length} messages.`, rows: G.map((g) => [g.goal, state(g)[1], '']) }]; };
  L3.office = { play: office, how, mattered, wrote, mine };
})();
