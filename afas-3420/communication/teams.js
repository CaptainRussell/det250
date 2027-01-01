/* Lesson 3's team jobs (Captain Russell, 30 Dec 2026: heavy on teamwork, since wargaming comes next): the teams slide, a board a team fills in together,
 * one message written by a whole team, and the team decisions. The rule behind all of them: no phone shows enough to do the job alone, and one
 * person locks in for the team, a different one each time. Phone pages are in ../join/phone.js (tm, bd, wr, dc). Results in room().done:
 *   x-bd-<id> {team: {row: choice}}, x-wr {team: {part: text}}, x-dc-<id> {t: {team: {v, why, by, was}}, lead: {team: cid}, done}
 * A team's number is its place in L3.teams().
 */
(function () {
  'use strict';
  const { deck, room, esc, face, pic, nm, cc, head, last, mix, pl, teams, teamOf, clock, quiet } = L3, T = AFASTalk;
  const abs = (p) => new URL(p, location.href).href, store = (k) => room().done[k] || (room().done[k] = {}), tsay = (a) => ({ k: 'say', a: 'Watch the screen', b: a || '' });
  const team = (i) => teams(1)[i] || [], faces = (t, px) => t.map((p) => face(p, px)).join('');
  // a clock the presenter sets before Start: b.html() draws it, b.start() runs it, and it stops at zero without ending anything
  function timer(el, secs, opts, redraw) { let end = 0, t = 0; const left = () => (end ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : secs);
    return { left, on: () => !!end, stop() { clearInterval(t); end = 0; }, start() { end = Date.now() + secs * 1000; t = setInterval(() => { const b = el.querySelector('.ckn'), s = left(); if (b) { b.textContent = clock(s); b.classList.toggle('low', s <= 10); } if (!s) clearInterval(t); }, 250); },
      html: (off) => `<b class="ckn">${clock(off ? 0 : left())}</b>${end || off ? '' : `<div class="tset" data-stay>${opts.map((s) => `<button type="button" data-sec="${s}" class="${s === secs ? 'on' : ''}">${s % 60 ? s + ' sec' : s / 60 + ' min'}</button>`).join('')}</div>`}`,
      wire() { el.querySelectorAll('[data-sec]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); secs = +b.dataset.sec; redraw(1); }; }); } }; }

  // ====================================================================== the teams
  // The wheel makes them (Captain Russell, 31 Dec 2026: no teams that just pop up). It lands on the first person of each team, and that person's phone gets
  // a button to spin for the rest of their team. A click on the slide spins too, and a phone that waits 7 seconds is skipped.
  function pickTeams(el) {
    let w = null, sel = null, api = null, n = 0, rot = 0, tid = 0;
    const D = () => room().done['x-teams'], made = () => D() && (D().spun || D().fixed), sizes = (k) => { const c = Math.max(1, Math.ceil(k / 4)); return Array.from({ length: c }, (_, i) => Math.floor(k / c) + (i < k % c ? 1 : 0)); };
    const now = () => w.t.findIndex((t, i) => t.length < w.size[i]), pool = () => w.left.filter((c) => room().players[c]);
    const view = (cid) => {
      if (w) { const i = w.t.findIndex((t) => t.includes(cid)); if (i < 0) return tsay2('You\'re still on the wheel', 'Watch the screen.'); const wi = w.t[i].filter((c) => c !== cid).map((c) => [pl(c).char, pl(c).name]);
        return w.t[i][0] === cid && now() === i ? { k: 'sp', n: i + 1, with: wi, busy: w.busy ? 1 : 0 } : { k: 'tm', n: i + 1, with: wi }; }
      if (!made()) return tsay2('Watch the wheel', 'It\'s about to put you on a team.');
      const t = teams(), i = t.findIndex((x) => x.some((p) => p.cid === cid)); return i < 0 ? tsay() : { k: 'tm', n: i + 1, with: t[i].filter((p) => p.cid !== cid).map((p) => [p.char, p.name]) }; };
    const tsay2 = (a, b) => ({ k: 'say', a, b }), msg = (cid, m) => { if (m.go === 'spin' && w && !w.busy && (w.t[now()] || [])[0] === cid) step(); };
    // ---- spinning
    const wheel = (hi) => { const cv = el.querySelector('canvas'), L = w ? w.lab : room().list().map((p) => p.cid); if (cv) D250Wheel.draw(cv, { labels: L.map((c) => last(pl(c))), rot, hi: hi == null || L.length === 1 ? null : hi, empty: 'Nobody yet' }); };
    const cards = () => { const S0 = w ? w.size : sizes(room().list().length), i = w ? now() : -1; el.querySelector('.wtm').innerHTML = S0.map((k, t) => `<section class="${t === i ? 'now' : w && w.t[t].length >= k ? 'full' : ''}"><h3>Team ${t + 1}</h3><div>${Array.from({ length: k }, (_, j) => { const c = w && w.t[t][j]; return c ? `<span data-c1="${esc(c)}">${face(pl(c), 74)}<b>${esc(last(pl(c)))}</b></span>` : '<span class="mt"><i>?</i><b>&nbsp;</b></span>'; }).join('')}</div></section>`).join(''); };
    const cap = (h) => { el.querySelector('.wcap').innerHTML = h; };
    const lobby = () => { el.innerHTML = head('For the rest of today', 'Who\'s on your team?') + `<div class="abs whl"><div class="d250-wheelstage"><div class="d250-needle"></div><canvas width="840" height="840"></canvas></div><p class="wcap" aria-live="polite">The first person on each team spins for the rest of it.</p></div><div class="abs wtm${sizes(room().list().length).length > 6 ? ' lots' : ''}"></div><div class="abs mixb" data-stay><button type="button">Spin faster</button></div>`; wheel(); cards();
      el.querySelector('.mixb button').onclick = (e) => { e.stopPropagation(); e.target.blur(); e.target.classList.add('on'); if (w) { w.fast = 1; if (!w.busy) step(); } else if (begin()) { w.fast = 1; } }; };
    const begin = () => { const l = room().list().map((p) => p.cid); if (!l.length) return false; w = { size: sizes(l.length), left: mix(l), lab: [] }; w.t = w.size.map(() => []); step(); return true; };
    const step = () => { clearTimeout(tid); if (!w || w.busy) return; const i = now(), P = pool(); if (i < 0 || !P.length) return finish(); const me = w, k = Math.floor(Math.random() * P.length), cid = P[k]; w.busy = 1; w.lab = P; room().push(); cards(); cap(w.t[i].length ? `${face(pl(w.t[i][0]), 58)}<span><b>${esc(last(pl(w.t[i][0])))}</b> spins for Team ${i + 1}</span>` : `<span>Who starts <b>Team ${i + 1}?</b></span>`);
      D250Wheel.spin({ n: P.length, pick: k, from: rot, dur: L3.reduce || P.length === 1 ? 0 : w.fast ? 650 : 1500, onFrame(r) { if (w === me) { rot = r % (Math.PI * 2); wheel(); } }, onDone(r) { if (w !== me) return; rot = r % (Math.PI * 2); wheel(k); w.busy = 0; w.t[i].push(cid); w.left = w.left.filter((c) => c !== cid); room().push(); cards(); fly(cid); const full = w.t[i].length >= w.size[i], c = pl(w.t[i][0]);
        cap(full ? `<span><b>Team ${i + 1}</b> is set</span>` : `${face(c, 58)}<span><b>${esc(last(c))}</b>, spin for Team ${i + 1}</span>`); tid = setTimeout(step, w.fast ? 150 : now() < 0 ? 1600 : full ? 1300 : c.bot ? 800 : 7000); } }); };
    // the face goes from the top of the wheel to its place on the team
    const fly = (cid) => { const s = [...el.querySelectorAll('[data-c1]')].find((x) => x.dataset.c1 === cid), nd = el.querySelector('.d250-needle'); if (!s || !nd || L3.reduce) return; const a = s.getBoundingClientRect(), b = nd.getBoundingClientRect(), z = (el.getBoundingClientRect().width / 1600) || 1; s.animate([{ transform: `translate(${(b.left + b.width / 2 - a.left - a.width / 2) / z}px, ${(b.top + 60 * z - a.top) / z}px) scale(2.1)` }, { transform: 'none' }], { duration: w.fast ? 260 : 560, easing: 'cubic-bezier(.3,.7,.2,1)' }); };
    const finish = () => { clearTimeout(tid); const P = pool(); P.forEach((c) => w.t.slice().sort((a, b) => a.length - b.length)[0].push(c)); room().done['x-teams'] = { t: w.t.filter((t) => t.length), spun: 1 }; w = null; room().save(); room().push(); };
    // ---- the finished teams: tap two faces to trade them
    const paint = (still) => { const t = teams();
      el.innerHTML = head('For the rest of today', 'These are your teams') + `<div class="abs cht tmp ${t.length > 6 ? 'lots' : ''}" data-stay>${t.map((tm, i) => `<section class="in" style="--d:${0.1 + i * 0.07}"><h3>Team ${i + 1}</h3><div>${tm.map((p) => `<button type="button" data-cid="${esc(p.cid)}" class="${sel === p.cid ? 'on' : ''}">${face(p, 84)}<b${last(p).length > 10 ? ' style="font-size:14px"' : ''}>${esc(last(p))}</b></button>`).join('')}</div></section>`).join('')}</div>
        <div class="abs how3">${[['Different phones', 'Your phone shows you things your team can\'t see.'], ['Say it out loud', 'Don\'t pass your phone around.'], ['Take turns leading', 'A different person locks in each decision.']].map(([a, b], i) => `<p data-c="${i + 1}"><i>${i + 1}</i><b>${a}</b>${b}</p>`).join('')}</div><div class="abs mixb" data-stay><button type="button">Spin again</button></div>`;
      if (still) quiet(el);
      el.querySelectorAll('[data-cid]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const c = b.dataset.cid; if (!sel) sel = c; else { const d = D(), at = (x) => { const i = d.t.findIndex((t) => t.includes(x)); return [i, d.t[i].indexOf(x)]; }, [a, i] = at(sel), [z, j] = at(c); d.t[a][i] = c; d.t[z][j] = sel; sel = null; room().save(); room().push(); } redo(); }; });
      el.querySelector('.mixb button').onclick = (e) => { e.stopPropagation(); delete room().done['x-teams']; sel = null; n = 0; api = null; room().save(); room().push(); lobby(); }; };
    const redo = (go) => { paint(!go); api = deck().S.clicky(el); for (let i = 0; i < n; i++) api.next(); }, key = () => JSON.stringify(teams().map((t) => t.map((p) => p.cid)));
    made() ? redo(1) : lobby();
    return { enter() { deck().S.game({ view, msg, over: () => made() }); }, leave() { if (w) finish(); clearTimeout(tid); }, room() { if (w) return; if (!made()) { if (el.querySelector('.whl')) { wheel(); cards(); } return; } if (!api) return; const s = key(); if (s !== el.dataset.s) { el.dataset.s = s; redo(); } },
      next() { if (w) { step(); return true; } if (!made()) return begin(); if (!api) { redo(1); return true; } const r = api.next(); if (r) n++; return r; } };
  }

  // ====================================================================== a board the whole team fills in: match every row to a choice
  // o: {id, k, title, over, ask, rows: () => [{id, pic, b, t, ans}], opts: () => [texts], secs, more: html under the clock}
  const known = (id, row, ans) => teams(1).map((_, i) => ((room().done['x-bd-' + id] || {})[i] || {})[row] === ans);
  function board(o) { return function (el) {
    const key = 'x-bd-' + o.id, B = () => store(key), R = o.rows(), O = o.opts(); let st = room().done[key + '-done'] ? 'over' : 'lobby', bots = [], ck = timer(el, o.secs || 180, [120, 180, 240, 300], (s) => paint(s));
    const view = (cid) => { const t = teamOf(cid); if (!t || st !== 'go') return tsay(st === 'over' ? 'Let\'s see how you did.' : 'Get back with your team.'); return { k: 'bd', key: o.id, n: t.i + 1, ask: o.phone, rows: R.map((r) => [r.pic ? abs(r.pic) : '', r.b || '', r.t || '']), opts: O, v: R.map((r) => { const v = (B()[t.i] || {})[r.id]; return v == null ? -1 : v; }) }; };
    const msg = (cid, m) => { const t = teamOf(cid), r = R[m.r]; if (st !== 'go' || m.go !== 'bd' || !t || !r) return; const v = +m.v, b = B()[t.i] = B()[t.i] || {}; if (v >= 0 && v < O.length) b[r.id] = v; else delete b[r.id]; room().save(); room().push(); count(); };
    const n = (i) => Object.keys(B()[i] || {}).length, count = () => el.querySelectorAll('[data-t]').forEach((s) => { const k = n(+s.dataset.t); s.querySelectorAll('u').forEach((u, j) => u.classList.toggle('ok', j < k)); s.classList.toggle('full', k === R.length); });
    const start = () => { room().done[key] = {}; st = 'go'; ck.start(); paint(); room().push();
      teams(1).forEach((t, i) => { const h = t.some((p) => !p.bot), w = t.find((p) => p.bot); if (w) mix(R).slice(0, h ? 2 : 6).forEach((r, j) => bots.push(setTimeout(() => { if ((B()[i] || {})[r.id] == null) msg(w.cid, { go: 'bd', r: R.indexOf(r), v: Math.random() < 0.72 ? r.ans : Math.floor(Math.random() * O.length) }); }, 1200 + j * 900 + Math.random() * 1500))); }); };
    const stop = () => { bots.forEach(clearTimeout); ck.stop(); st = 'over'; room().done[key + '-done'] = 1; if (o.done) o.done(); room().save(); room().push(); paint(); deck().S.game({ view, msg, over: () => true }); };
    const paint = (still) => { el.innerHTML = head(o.k, st === 'over' ? 'Time\'s up' : o.title) + `<div class="abs bd6">${teams(1).map((t, i) => `<section data-t="${i}" class="in" style="--d:${0.1 + i * 0.05}"><h3>Team ${i + 1}</h3><div>${faces(t, 66)}</div><p>${R.map(() => '<u></u>').join('')}</p></section>`).join('')}</div><div class="abs lsk">${ck.html(st === 'over')}${o.more}</div>`; if (still || st !== 'lobby') quiet(el); ck.wire(); count(); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => st === 'over' }); }, leave() { bots.forEach(clearTimeout); ck.stop(); if (st === 'go') { st = 'over'; room().done[key + '-done'] = 1; if (o.done) o.done(); room().save(); } }, room() { if (st === 'lobby') paint(1); },
      next() { if (!teams().length) return false; if (st === 'lobby') { start(); return true; } if (st === 'go') { stop(); return true; } return false; } };
  }; }
  const chips = (a) => `<span class="tcs">${a.map((x, i) => `<i class="${x ? 'ok' : ''}">${i + 1}</i>`).join('')}</span>`;

  // ---- who in Alpha Flight has what going on: each team heard from two people and played two more, so it has to ask other teams about the rest
  const NEED = [3, 0, 6, 5, 2, 7, 1, 4], needs = () => { const a = T.PEOPLE.map((p) => p.short).concat(T.DECOY); return NEED.map((i) => a[i]); }, ansOf = (id) => NEED.indexOf(T.PEOPLE.findIndex((p) => p.id === id));
  const people = board({ id: 'who', k: 'Activity - Put It Together', title: 'What\'s going on with all six?', phone: 'What\'s going on with each of them?', secs: 180,
    rows: () => T.PEOPLE.map((p) => ({ id: p.id, pic: pic(p.id), b: nm(p.id), ans: ansOf(p.id) })), opts: needs,
    more: '<p class="big4">Your team has only met some of them.</p><p>Send one person to another team to trade what you know.</p>', done() { delete room().done['x-found']; } });
  const knows = (i) => T.PEOPLE.filter((p) => known('who', p.id, ansOf(p.id))[i]).map((p) => p.id);
  const found = () => { const f = room().done['x-found']; if (f) return f; if (!room().done['x-bd-who-done']) return ['webb', 'park', 'holt']; return T.PEOPLE.filter((p) => { const k = known('who', p.id, ansOf(p.id)); return k.filter(Boolean).length * 2 >= k.length; }).map((p) => p.id); };
  function heard(el) {
    const did = room().done['x-bd-who-done'], F0 = found(), line = (p, on) => (on ? p.real : 'Most teams didn\'t get this one.');
    el.innerHTML = head('Activity - Put It Together', 'What did you find out?') + `<div class="abs hrd">${T.PEOPLE.map((p, i) => `<button type="button" data-id="${p.id}" class="${F0.includes(p.id) ? 'ok' : 'no'}"><img src="${pic(p.id)}" alt=""><b>${nm(p.id)}</b><q>${p.first}</q><p data-c="${i + 1}"><span>${line(p, F0.includes(p.id))}</span>${did ? chips(known('who', p.id, ansOf(p.id))) : ''}</p></button>`).join('')}</div>`;
    el.querySelectorAll('.hrd button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); b.blur(); if (!b.querySelector('p').classList.contains('on')) { deck().next(); return; } const f = found().slice(), i = f.indexOf(b.dataset.id); i < 0 ? f.push(b.dataset.id) : f.splice(i, 1); room().done['x-found'] = f; room().save(); b.className = i < 0 ? 'ok' : 'no'; b.querySelector('span').textContent = line(T.by(b.dataset.id), i < 0); }; });
    return deck().S.clicky(el);
  }

  // ---- what's wrong with each line of Capt Mercer's text
  const habits = (DRAFT) => { const O = ['Judging', 'Negativity', 'Lying', 'Gossip', 'Complaining', 'Excuses'], rows = () => DRAFT.map((d, i) => ({ id: 'l' + i, t: d[0], ans: O.indexOf(d[1]) }));
    return { play: board({ id: 'text', k: 'Activity - Fix the Text', title: 'What\'s wrong with each line?', phone: 'Match each line to the habit behind it.', secs: 120, rows, opts: () => O, more: '<p class="big4">Six lines, six bad habits.</p><p>Match them up as a team. Capt Mercer never said a word to the commander about the schedule.</p>' }),
      show(el) { el.innerHTML = head('Activity - Fix the Text', 'The habit behind each line') + `<div class="abs hbt">${rows().map((r, i) => `<div class="in" style="--d:${0.1 + i * 0.08}"><p>${r.t}</p><b data-c="${i + 1}">${O[r.ans]}${room().done['x-bd-text-done'] ? chips(known('text', r.id, r.ans)) : ''}</b></div>`).join('')}</div>`; return deck().S.clicky(el); }, O, rows }; };

  // ====================================================================== one message, written by the whole team
  const PART = [['Honesty', () => `Say what's changing. 12-hour Panama Shifts for 60 days, starting ${T.START[cc()]}.`, 'I\'ll be straight with you: we go to Panama Shifts for 60 days.'], ['Authenticity', () => 'Say how you really feel about it, in your own words.', 'I\'m not excited about it either.'], ['Integrity', () => 'Promise one thing, and make it something you\'ll really do.', 'I\'ll work the first weekend with you.'], ['Love', () => 'Show them you care how this goes for them at home.', 'If this is hard on your family, come talk to me.']];
  const parts = (t, m) => (t.length > 4 && m > 3 ? [3] : PART.map((_, i) => i).filter((i) => i % Math.min(4, t.length) === m)), WR = () => store('x-wr');
  function write(el) {
    let st = room().done['x-wr-done'] ? 'over' : 'lobby', bots = [], pT = 0; const ck = timer(el, 180, [120, 180, 240, 300], (s) => paint(s));
    const view = (cid) => { const t = teamOf(cid); if (!t || st !== 'go') return tsay(st === 'over' ? 'Pick somebody on your team to read yours out loud.' : 'You\'re about to write one message as a team.'); const mine = parts(t.all, t.m), w = WR()[t.i] || {};
      return { k: 'wr', n: t.i + 1, mine: mine.map((i) => [i, PART[i][0], PART[i][1](), w[i] || '']), all: PART.map((p, i) => [p[0], w[i] || '', t.all.filter((_, m) => parts(t.all, m).includes(i)).map(last).join(' and '), mine.includes(i) ? 1 : 0]) }; };
    const msg = (cid, m) => { const t = teamOf(cid); if (st !== 'go' || m.go !== 'wr' || !t || !parts(t.all, t.m).includes(m.p)) return; (WR()[t.i] = WR()[t.i] || {})[m.p] = String(m.v || '').replace(/\s+/g, ' ').slice(0, 140); clearTimeout(pT); pT = setTimeout(() => { room().save(); room().push(); count(); }, 350); };
    const count = () => el.querySelectorAll('[data-t]').forEach((s) => { const w = WR()[s.dataset.t] || {}, k = PART.map((_, i) => !!(w[i] || '').trim()); s.querySelectorAll('u').forEach((u, j) => u.classList.toggle('ok', k[j])); s.classList.toggle('full', k.every(Boolean)); });
    const start = () => { room().done['x-wr'] = {}; st = 'go'; ck.start(); paint(); room().push(); teams(1).forEach((t) => t.forEach((p, m) => { if (p.bot) parts(t, m).slice(0, m > 3 ? 0 : 4).forEach((i) => bots.push(setTimeout(() => msg(p.cid, { go: 'wr', p: i, v: PART[i][2] }), 2000 + Math.random() * 7000))); })); };
    const stop = () => { bots.forEach(clearTimeout); clearTimeout(pT); ck.stop(); st = 'over'; room().done['x-wr-done'] = 1; room().save(); };
    const paint = (still) => { el.innerHTML = head('Activity - Fix the Text', st === 'over' ? 'Time\'s up' : 'Write a better one, together') + `<div class="abs bd6">${teams(1).map((t, i) => `<section data-t="${i}" class="in" style="--d:${0.1 + i * 0.05}"><h3>Team ${i + 1}</h3><div>${faces(t, 66)}</div><p class="ltr">${PART.map((p) => `<u>${p[0][0]}</u>`).join('')}</p></section>`).join('')}</div><div class="abs lsk">${ck.html(st === 'over')}<p class="big4">Each of you writes one line.</p><p>Read them out loud to each other and fix them until it sounds like one person.</p></div>`; if (still || st !== 'lobby') quiet(el); ck.wire(); count(); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => st === 'over' }); }, leave() { if (st === 'go') stop(); }, room() { if (st === 'lobby') paint(1); },
      next() { if (!teams().length) return false; if (st === 'lobby') { start(); return true; } if (st === 'go') { stop(); paint(); room().push(); deck().S.game({ view, msg, over: () => true }); return true; } return false; } };
  }
  // one team's message at a time, on a phone, with who wrote each line
  function texts(el) {
    const t = teams(1), W = room().done['x-wr'] || {}, L = t.length && Object.keys(W).length ? t.map((x, i) => [x, W[i] || {}, i]) : [[[0, 1, 2, 3].map((i) => ({ cid: 'x' + i, char: 'pa' + i, name: 'Cadet ' + (i + 1) })), Object.fromEntries(PART.map((p, i) => [i, p[2]])), 0]]; let k = 0;
    const draw = () => { const [tm, w, i] = L[k]; el.innerHTML = head('Activity - Fix the Text', `Team ${i + 1}'s message`) + `<div class="abs txm"><div class="phn"><header>Alpha Flight<small>16 people</small></header>${PART.map((_, j) => ((w[j] || '').trim() ? `<p class="in" style="--d:${0.15 + j * 0.2}">${esc(w[j])}</p>` : '')).join('')}</div><div>${PART.map((p, j) => { const who = tm.filter((_, m) => parts(tm, m).includes(j)); return `<section class="in" style="--d:${0.15 + j * 0.2}"><i>${p[0][0]}</i><b>${p[0]}</b><span>${who.map((x) => face(x, 60)).join('')}${who.map((x) => esc(last(x))).join(' and ')}</span></section>`; }).join('')}</div></div>
      <div class="abs trb" data-stay><span>Team</span>${L.map((x, j) => `<button type="button" data-k="${j}" class="${j === k ? 'on' : ''}">${x[2] + 1}</button>`).join('')}</div>`; el.querySelectorAll('[data-k]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); k = +b.dataset.k; draw(); }; }); };
    draw(); return { next() { if (k >= L.length - 1) return false; k++; draw(); return true; } };
  }

  // ====================================================================== a team decision
  // o: {id, turn (who leads), k, ask: () => prompt, info: () => text, opts: () => [names], subs, ic: [icon html] or pics: () => [src], n: 2 for a pick of two, vals: () => [values], jobs: (team) => [lines], secs, lean, who: portrait}
  const DC = (id) => { const d = store('x-dc-' + id); d.t = d.t || {}; d.lead = d.lead || {}; return d; };
  // how many teams went with each option
  const votes = (id, n) => { const d = room().done['x-dc-' + id], c = Array(n).fill(0); if (d) teams(1).forEach((_, i) => { const x = (d.t || {})[i]; if (x) c[x.v]++; }); return c; };
  function decide(o) { return function (el) {
    const D = () => DC(o.id), V = () => (o.vals ? o.vals() : o.opts().map((_, i) => i)); let st = room().done['x-dc-' + o.id] && D().done ? 'done' : 'read', bots = [], C = T.CARDS[o.id](cc()); const ck = timer(el, o.secs || 90, [60, 90, 120, 180], (s) => paint(s));
    const lead = (i) => { const t = team(i), c = D().lead[i]; return t.find((p) => p.cid === c) || t[o.turn % t.length]; };
    const name = (v) => (Array.isArray(v) ? v.map(nm).join(' and ') : o.opts()[v]);
    const view = (cid) => { const t = teamOf(cid); if (!t || st === 'read' || st === 'done') return tsay(st === 'read' ? 'Your team decides this one together.' : ''); const L = lead(t.i), me = L.cid === cid, x = D().t[t.i], len = t.all.length;
      return { k: 'dc', id: o.id, st, n: t.i + 1, me: me ? 1 : 0, lead: [L.char, last(L)], ask: o.ask(), pick: o.n || 1, cards: C.filter((_, j) => j % len === (t.m + o.turn) % len || (j === (t.m + o.turn) % 4 && len > 4)).map(([w, s]) => [abs(pic(w)), nm(w), s]), opts: o.opts(), subs: o.jobs ? o.jobs(t.i) : o.subs, pics: o.pics().map(abs), v: x ? (o.n ? x.v.map((y) => V().indexOf(y)) : x.v) : null, why: x ? x.why : '' }; };
    const msg = (cid, m) => { const t = teamOf(cid); if (!t || (st !== 'talk' && st !== 'show')) return; if (m.go === 'take') { if (st === 'talk') { D().lead[t.i] = cid; room().save(); room().push(); paint(1); } return; }
      if (m.go !== 'dc' || lead(t.i).cid !== cid) return; const N = V().length; let v = m.v; if (o.n) { v = [...new Set([].concat(v))].filter((i) => i >= 0 && i < N).sort((a, b) => a - b).map((i) => V()[i]); if (v.length !== o.n) return; } else if (!(v >= 0 && v < N)) return; const was = D().t[t.i];
      if (st === 'show' && was && JSON.stringify(was.v) === JSON.stringify(v)) return; D().t[t.i] = { v, by: cid, why: String(m.why || '').replace(/\s+/g, ' ').trim().slice(0, 70), was: st === 'show' && was ? (was.was == null ? was.v : was.was) : null }; room().save(); room().push(); paint(1); };
    const WHY = ['They deserve to hear it from us', 'Nobody gets left out', 'They can ask questions', 'It answers what they\'re worried about'];
    const start = () => { room().done['x-dc-' + o.id] = null; C = T.CARDS[o.id](cc()); st = 'talk'; ck.start(); paint(); room().push();
      teams(1).forEach((t, i) => { const L = lead(i); if (L.bot) bots.push(setTimeout(() => { if (st !== 'talk') return; const w = o.lean || V().map(() => 1), r = () => { let x = Math.random() * w.reduce((a, b) => a + b, 0); return w.findIndex((y) => (x -= y) < 0); }; msg(L.cid, { go: 'dc', v: o.n ? mix(V().map((_, j) => j)).slice(0, o.n) : Math.max(0, r()), why: o.n || Math.random() < 0.4 ? '' : mix(WHY)[0] }); }, 3000 + Math.random() * 7000)); }); };
    const go = (s) => { st = s; bots.forEach(clearTimeout); ck.stop(); if (s === 'done') { D().done = 1; if (o.done) o.done(); } room().save(); paint(); room().push(); if (s === 'done') deck().S.game({ view, msg, over: () => true }); };
    const card = (i) => { const t = team(i), x = D().t[i]; return `<div class="tk"><header><b>Team ${i + 1}</b><span>${faces(t, 40)}</span></header>${o.n ? (x ? `<p class="two2">${x.v.map((k) => `<span><img src="${pic(k)}" alt="">${nm(k)}</span>`).join('')}</p>` : '<p>Still talking</p>') : ''}${x && x.why ? `<q>“${esc(x.why)}”</q>` : ''}${x && x.was != null ? '<small>Changed their mind</small>' : ''}</div>`; };
    const paint = (still) => { const t = teams(1), O = o.opts(), P = o.pics(), S2 = o.jobs ? null : o.subs, show = st === 'show' || st === 'done', out = t.map((_, i) => i).filter((i) => !D().t[i]);
      el.innerHTML = `<div class="abs in" style="left:90px;top:44px;--d:.05"><div class="k">Team decision ${o.turn + 1} of 3</div></div><div class="abs dcq in" style="--d:.1"><img src="${pic(o.who)}" alt=""><div><p>${deck().S.md ? deck().S.md(o.ask()) : o.ask()}</p>${show ? (out.length && st === 'show' ? `<small>Still waiting on ${out.map((i) => 'Team ' + (i + 1)).join(', ')}</small>` : st === 'show' ? '<small>Heard something better? Your lead can still change it.</small>' : '') : `<small>${o.info().split('\n').map(esc).join('<br>')}</small>`}</div></div>`
        + (o.n && show ? `<div class="abs dcg" style="--n:${Math.min(3, t.length)}">${t.map((_, i) => card(i)).join('')}</div>`
          : `<div class="abs dco${show ? ' sh' : ''}${o.n ? ' two' : ''}" style="--n:${O.length > 4 ? 3 : O.length || 1}">${O.map((x, j) => `<section class="in" style="--d:${0.2 + j * 0.08}"><h3><img src="${P[j]}" alt="" class="${o.n ? 'pp' : ''}">${x}</h3>${show ? t.map((_, i) => (D().t[i] && D().t[i].v === j ? card(i) : '')).join('') : S2 ? `<p>${S2[j]}</p>` : ''}</section>`).join('')}</div>`)
        + (show ? ''
          : st === 'talk' ? `<div class="abs dct"><b class="ckn">${clock(ck.left())}</b><div>${t.map((_, i) => `<span class="${D().t[i] ? 'ok' : ''}">${face(lead(i), 64)}<b>Team ${i + 1}</b><small>${D().t[i] ? 'Locked in' : esc(last(lead(i))) + '<i> leads</i>'}</small></span>`).join('')}</div></div>` : `<div class="abs dct rd">${ck.html()}<p>Everyone on your team is about to hear something different.</p></div>`);
      if (still || st !== 'read') quiet(el); ck.wire(); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => st === 'done' }); }, leave() { bots.forEach(clearTimeout); ck.stop(); if (st === 'show') { D().done = 1; if (o.done) o.done(); room().save(); } else if (st === 'talk') st = 'read'; },
      next() { if (!teams().length || st === 'done') return false; if (st === 'read') start(); else go(st === 'talk' ? 'show' : 'done'); return true; } };
  }; }

  Object.assign(L3, { timer, chips, store, pickTeams, people, heard, found, knows, known, ansOf, needs, habits, write, texts, decide, votes, DC, PART, parts, team, faces });
})();
