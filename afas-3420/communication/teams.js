/* Lesson 3's team jobs (Captain Russell, 30 Dec 2026: heavy on teamwork, since wargaming comes next): the teams slide, a list a team fills in together,
 * and the team decisions, where no phone shows enough to do the job alone and a different person locks in each time. Phone pages are in ../join/phone.js (tm, bd, dc). Results in room().done:
 *   x-bd-<id> {team: {row: choice}}, x-dc-<id> {t: {team: {v, why, by, was}}, lead: {team: cid}, done}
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
  // o: {id, k, title, phone, rows: () => [{id, pic, b, t, ans, o}], opts: () => [texts], secs, more: html under the clock}. A row with its own choices lists them in o.
  const known = (id, row, ans) => teams(1).map((_, i) => ((room().done['x-bd-' + id] || {})[i] || {})[row] === ans);
  function board(o) { return function (el) {
    const key = 'x-bd-' + o.id, B = () => store(key), R = o.rows(), O = o.opts ? o.opts() : [], of = (r) => r.o || O; let st = room().done[key + '-done'] ? 'over' : 'lobby', bots = [], ck = timer(el, o.secs || 180, [120, 180, 240, 300], (s) => paint(s));
    const view = (cid) => { const t = teamOf(cid); if (!t || st !== 'go') return tsay(st === 'over' ? 'Let\'s see how you did.' : 'Get back with your team.'); return { k: 'bd', key: o.id, n: t.i + 1, ask: o.phone, rows: R.map((r) => [r.pic ? abs(r.pic) : '', r.b || '', r.t || ''].concat(r.o ? [r.o] : [])), opts: O, v: R.map((r) => { const v = (B()[t.i] || {})[r.id]; return v == null ? -1 : v; }) }; };
    const msg = (cid, m) => { const t = teamOf(cid), r = R[m.r]; if (st !== 'go' || m.go !== 'bd' || !t || !r) return; const v = +m.v, b = B()[t.i] = B()[t.i] || {}; if (v >= 0 && v < of(r).length) b[r.id] = v; else delete b[r.id]; room().save(); room().push(); count(); };
    const n = (i) => Object.keys(B()[i] || {}).length, count = () => el.querySelectorAll('[data-t]').forEach((s) => { const k = n(+s.dataset.t); s.querySelectorAll('u').forEach((u, j) => u.classList.toggle('ok', j < k)); s.classList.toggle('full', k === R.length); });
    const start = () => { room().done[key] = {}; st = 'go'; ck.start(); paint(); room().push();
      teams(1).forEach((t, i) => { const h = t.some((p) => !p.bot), w = t.find((p) => p.bot); if (w) mix(R).slice(0, h ? 2 : 6).forEach((r, j) => bots.push(setTimeout(() => { if ((B()[i] || {})[r.id] == null) msg(w.cid, { go: 'bd', r: R.indexOf(r), v: Math.random() < 0.72 ? r.ans : Math.floor(Math.random() * of(r).length) }); }, 1200 + j * 900 + Math.random() * 1500))); }); };
    const stop = () => { bots.forEach(clearTimeout); ck.stop(); st = 'over'; room().done[key + '-done'] = 1; if (o.done) o.done(); room().save(); room().push(); paint(); deck().S.game({ view, msg, over: () => true }); };
    const paint = (still) => { el.innerHTML = head(o.k, st === 'over' ? 'Time\'s up' : o.title) + `<div class="abs bd6">${teams(1).map((t, i) => `<section data-t="${i}" class="in" style="--d:${0.1 + i * 0.05}"><h3>Team ${i + 1}</h3><div>${faces(t, 66)}</div><p>${R.map(() => '<u></u>').join('')}</p></section>`).join('')}</div><div class="abs lsk">${ck.html(st === 'over')}${o.more}</div>`; if (still || st !== 'lobby') quiet(el); ck.wire(); count(); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => st === 'over' }); }, leave() { bots.forEach(clearTimeout); ck.stop(); if (st === 'go') { st = 'over'; room().done[key + '-done'] = 1; if (o.done) o.done(); room().save(); } }, room() { if (st === 'lobby') paint(1); },
      next() { if (!teams().length) return false; if (st === 'lobby') { start(); return true; } if (st === 'go') { stop(); return true; } return false; } };
  }; }
  const chips = (a) => `<span class="tcs">${a.map((x, i) => `<i class="${x ? 'ok' : ''}">${i + 1}</i>`).join('')}</span>`;

  // ---- listening: three things you could say back to each of the six, and only one of them gets the real answer. What a team gets right is what it knows later on
  const ansOf = (id) => T.by(id).say.findIndex((x) => !x[1]), replies = () => T.PEOPLE.map((p) => ({ id: p.id, pic: pic(p.id), b: nm(p.id), t: `“${p.first}”`, o: p.say.map((x) => x[0]), ans: ansOf(p.id) }));
  const people = board({ id: 'who', k: 'Activity - What Do You Say Back?', title: 'Get the real answer out of them', phone: 'You\'re Capt Mercer. You asked six people how 60 days of 12-hour Panama Shifts will work for them. What do you say back?', secs: 180, rows: replies,
    more: '<p class="big4">You asked six people how the 12-hour Panama Shifts will work for them.</p><p>None of them told you everything. Pick what you\'d say back to each one.</p>', done() { delete room().done['x-found']; } });
  const knows = (i) => T.PEOPLE.filter((p) => known('who', p.id, ansOf(p.id))[i]).map((p) => p.id);
  const found = () => { const f = room().done['x-found']; if (f) return f; if (!room().done['x-bd-who-done']) return ['webb', 'park', 'holt']; return T.PEOPLE.filter((p) => { const k = known('who', p.id, ansOf(p.id)); return k.filter(Boolean).length * 2 >= k.length; }).map((p) => p.id); };
  // one person per click: what they said, the three replies with what's wrong with two of them, and what the good one gets them to say. The row on top keeps count of what
  // the class knows from here on (at least half the teams got it), and a tap on somebody there changes it
  function heard(el) {
    const did = room().done['x-bd-who-done'], mk = (ok) => L3.mark(ok); let n = -1;
    const draw = (still) => { const F = found(), p = T.PEOPLE[n];
      el.innerHTML = head('Activity - What Do You Say Back?', n < 0 ? 'What did you find out?' : `“${p.first}”`) + `<div class="abs hw6">${T.PEOPLE.map((x, i) => { const on = i <= n, ok = F.includes(x.id); return `<button type="button" data-id="${x.id}" class="${i === n ? 'cur ' : ''}${on ? (ok ? 'ok' : 'no') : ''}"><img src="${pic(x.id)}" alt=""><b>${nm(x.id)}</b><span>${on ? (ok ? x.need : 'You never found out') : ''}</span></button>`; }).join('')}</div>`
        + (n < 0 ? `<div class="abs hq6">${T.PEOPLE.map((x, i) => `<q class="in" style="--d:${0.15 + i * 0.08}">“${x.first}”</q>`).join('')}</div>`
          : `<div class="abs hwd"><img class="in" src="${pic(p.id)}" alt="" style="--d:.05"><div>${p.say.map(([t, bad], i) => `<p class="in ${bad ? 'no' : 'ok'}" style="--d:${0.1 + i * 0.12}">${mk(!bad)}<span>“${t}”${bad ? `<small>${bad}</small>` : ''}</span></p>`).join('')}</div>
          <section class="in ${F.includes(p.id) ? 'ok' : 'no'}" style="--d:.6"><small>${nm(p.id)}</small><q>${F.includes(p.id) ? `“${p.real}”` : 'Most teams picked something else, so you never found out.'}</q>${did ? `<div><small>Teams that got it</small>${chips(known('who', p.id, ansOf(p.id)))}</div>` : ''}</section></div>`);
      if (still) quiet(el);
      el.querySelectorAll('.hw6 button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const i = T.PEOPLE.findIndex((x) => x.id === b.dataset.id); if (i > n) { deck().next(); return; } const f = found().slice(), j = f.indexOf(b.dataset.id); j < 0 ? f.push(b.dataset.id) : f.splice(j, 1); room().done['x-found'] = f; room().save(); draw(1); }; }); };
    draw(); return { next() { if (n >= T.PEOPLE.length - 1) return false; n++; draw(); el.querySelectorAll('.hw6 *').forEach((x) => { x.style.animation = 'none'; }); return true; } };
  }

  // ---- what's wrong with each line of Capt Mercer's text
  const habits = (DRAFT) => { const O = ['Judging', 'Negativity', 'Lying', 'Gossip', 'Complaining', 'Excuses'], rows = () => DRAFT.map((d, i) => ({ id: 'l' + i, t: d[0], ans: O.indexOf(d[1]) }));
    return { play: board({ id: 'text', k: 'Activity - Fix the Text', title: 'What\'s wrong with each line?', phone: 'Match each line to the habit behind it.', secs: 120, rows, opts: () => O, more: '<p class="big4">Six lines, six bad habits.</p><p>Match them up as a team. Capt Mercer never said a word to the commander about the schedule.</p>' }),
      show(el) { el.innerHTML = head('Activity - Fix the Text', 'The habit behind each line') + `<div class="abs hbt">${rows().map((r, i) => `<div class="in" style="--d:${0.1 + i * 0.08}"><p>${r.t}</p><b data-c="${i + 1}">${O[r.ans]}${room().done['x-bd-text-done'] ? chips(known('text', r.id, r.ans)) : ''}</b></div>`).join('')}</div>`; return deck().S.clicky(el); }, O, rows }; };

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

  Object.assign(L3, { timer, chips, store, pickTeams, people, heard, found, knows, known, ansOf, replies, habits, decide, votes, DC, team, faces });
})();
