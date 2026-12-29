/* Picking the class leader (Captain Russell, 29 Dec 2026): nobody wants the job, so it's the old joke about volunteering.
 * Colonel Frank asks for a volunteer and everyone else takes one step back. Each round he names one cadet, whose photo comes up
 * on the big screen, and every phone fills with faces: tap that cadet's face, fast. The fastest half of the right answers is
 * safe; a wrong face, or none, stays in for the next round, and the last one standing is the class leader. The crowd grows
 * each round. Anyone can volunteer before it starts, which ends it. Everyone in the room plays (guests and cadre too, so he can
 * try it as himself), and he clicks a face to leave someone out; whoever usually can't have the job is tagged. Each phone times
 * its own answer, so a slow network costs nobody. The phone side is game() in ../join/phone.js; the engine's S.game() carries
 * the messages. The pick is kept in the room (ROOM.done.leader) and in AFASStory 'leader'. */
window.ClassLeader = function (el) {
  'use strict';
  const S = window.AFASDeck.S, room = S.room, R = (window.D250_ROSTER || {}).people || {}, esc = S.esc, $ = (s) => el.querySelector(s);
  const LIMIT = 12000, CROWD = [12, 16, 20, 24];
  const DUTIES = [['Room to attention', 'Assign a cadet to call it every class, with an alternate ready.'], ['Attendance roster', 'Everyone present signs it every class. Nobody signs for someone else.'], ['Counseling and feedback', 'Coordinate sign-ups for Term Counseling and Term Cadet Feedback.'], ['Communication', 'Pass announcements and deadlines to the class, distance learners included, and bring issues to me early.']];
  const today = new Date().toDateString(), out = new Set(), last = (p) => (R[p.char] || [p.name])[0], shuffle = (a) => a.map((x) => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map((x) => x[1]);
  // everyone in the room plays; this only labels the ones he'd usually leave out
  const tag = (p) => { const r = R[p.char]; return !r ? 'Guest' : r[2] === 'Cadre' ? 'Cadre' : r[2] === 'AS500' ? 'AS 500' : !p.bot && new Date(p.seen || 0).toDateString() !== today ? 'Not here today' : ''; };
  // the faces on the phones: the class and the AS 400s
  const FACES = Object.keys(R).filter((k) => ['AS300', 'AS400', 'AS500'].includes(R[k][2]));
  let st = 'lobby', n = 0, live = [], safe = [], taps = {}, say = '', aim = '', grid = [], used = [], T = [], won = null, full = false;
  const later = (ms, f) => T.push(setTimeout(f, ms)), stop = () => { T.forEach(clearTimeout); T = []; };
  const all = () => room.list(), who = (cid) => room.list().find((p) => p.cid === cid);
  const push = () => S.game(game);

  // what each phone shows, and what it can send back
  const game = {
    over: () => st === 'end',
    view(cid) {
      const p = who(cid); if (!p || out.has(cid)) return { me: 'watch', s: st };
      if (st === 'end') return { me: won && won.cid === cid ? 'leader' : 'safe', s: st, name: won ? won.name : '' };
      if (st === 'lobby') return { me: 'in', s: st, pool: FACES };
      if (!live.includes(cid)) return { me: safe.includes(cid) ? 'safe' : 'watch', s: 'on' };
      return { me: 'in', s: st, n, name: aim && nm(aim), grid, mine: taps[cid] || null, right: st === 'res' ? aim : '' };
    },
    msg(cid, m) {
      const p = who(cid); if (!p || out.has(cid)) return;
      if (m.go === 'vol' && st === 'lobby') return finish(cid, 'Volunteered');
      if (m.go !== 'pick' || m.n !== n || st !== 'go' || !live.includes(cid) || taps[cid] || !grid.includes(m.v)) return;
      tap(cid, m.v === aim ? Math.max(150, Math.min(+m.ms || LIMIT, LIMIT)) : null); push();
    },
  };
  const nm = (k) => R[k][1] + ' ' + R[k][0];
  function tap(cid, ms) { taps[cid] = { ms }; draw(); if (live.every((c) => taps[c])) { stop(); later(700, settle); } }

  function round() {
    stop(); st = 'ready'; n++; taps = {}; aim = ''; grid = []; say = `Round ${n}. Look up here.`; push(); draw();
    later(3000, () => {
      // never someone still in the running, since they'd spot themselves first; a classmate when there is one
      const chars = live.map((c) => (who(c) || {}).char), can = FACES.filter((k) => !chars.includes(k) && !used.includes(k)), mates = can.filter((k) => R[k][2] !== 'AS400');
      aim = shuffle(mates.length ? mates : can.length ? can : FACES)[0]; used.push(aim);
      grid = shuffle([aim].concat(shuffle(FACES.filter((k) => k !== aim)).slice(0, CROWD[Math.min(n, CROWD.length) - 1] - 1)));
      st = 'go'; say = `Find ${nm(aim)}.`; push(); draw();
      live.forEach((c) => { const p = who(c); if (p && p.bot) { const ms = 1300 + Math.random() * 4200; later(ms, () => { if (!taps[c]) tap(c, Math.random() < 0.15 ? null : ms); }); } });
      later(LIMIT + 400, settle);
    });
  }
  // the fastest half of the right answers steps back; a wrong face, or none, can't
  function settle() {
    stop(); st = 'res';
    const good = shuffle(live).filter((c) => taps[c] && taps[c].ms != null).sort((a, b) => taps[a].ms - taps[b].ms), go = good.slice(0, Math.min(Math.ceil(live.length / 2), live.length - 1));
    live.forEach((c) => { if (!taps[c]) taps[c] = { ms: null, none: 1 }; });
    say = go.length ? '' : 'Nobody found them. Go again.'; push(); draw();
    later(2200, () => { live = live.filter((c) => !go.includes(c)); safe = safe.concat(go); if (live.length === 1) { draw(); later(1500, () => finish(live[0], 'Last one standing')); } else { st = 'wait'; push(); draw(); } });
  }
  function finish(cid, how) {
    stop(); const p = who(cid); won = { cid, char: p.char, name: p.name, how }; st = 'end'; full = false;
    room.done.leader = won; room.save(); if (window.AFASStory && !p.bot) AFASStory.set('leader', { key: p.char, name: p.name });
    push(); draw(); S.confetti(el);
  }

  // faces in formation up front, everyone who stepped back in a row behind them
  function spots() {
    const P = st === 'lobby' ? all() : live.map(who).filter(Boolean), many = P.length, rows = many > 13 ? 2 : 1, per = Math.ceil(many / rows) || 1, w = many > 10 ? 96 : many > 5 ? 112 : many > 2 ? 150 : 190, step = Math.min(w + 70, 1420 / per), at = {};
    P.forEach((p, i) => { const r = Math.floor(i / per), inRow = r === rows - 1 ? many - per * r : per; at[p.cid] = { w, x: 710 + ((i % per) - (inRow - 1) / 2) * step - w / 2, y: rows === 2 ? 225 + r * 160 : 250, on: 1 }; });
    safe.forEach((c, i) => { at[c] = { w: 46, x: 170 + i * 52, y: 128 }; });
    return at;
  }
  const els = {};
  function draw() {
    const end = st === 'end', box = $('.form'), at = end ? {} : spots();
    el.classList.toggle('ended', end);
    $('.order').textContent = st === 'lobby' ? 'I need a volunteer. Everyone else, take one step back.' : say || (st === 'res' || st === 'wait' ? (live.length > 1 ? `${live.length} still standing.` : '') : '');
    const hunt = !!aim && (st === 'go' || st === 'res'), T1 = $('.tgt'); $('.frank').classList.toggle('real', hunt); T1.hidden = !hunt; if (hunt && T1.dataset.k !== aim) { T1.dataset.k = aim; T1.src = AFASChars.src(aim); }
    $('.back').hidden = !safe.length || end;
    Object.keys(els).forEach((c) => { if (!at[c]) { els[c].remove(); delete els[c]; } });
    Object.entries(at).forEach(([c, a]) => {
      const p = who(c); if (!p) return; let d = els[c];
      if (!d) { d = els[c] = document.createElement('button'); d.type = 'button'; d.className = 'cdt'; d.innerHTML = `<img src="${esc(AFASChars.src(p.char))}" alt=""><b>${esc(last(p))}</b><em></em>`; d.onclick = (e) => { e.stopPropagation(); d.blur(); if (st !== 'lobby') return; if (out.has(c)) out.delete(c); else out.add(c); push(); draw(); }; box.appendChild(d); }
      d.style.cssText = `left:${a.x}px;top:${a.y}px;--w:${a.w}px`; d.classList.toggle('bk', !a.on); d.classList.toggle('sm', a.w < 100 && last(p).length > 9); d.classList.toggle('no', out.has(c));
      const t = taps[c], m = d.querySelector('em'), show = a.on && t && st !== 'lobby' && st !== 'wait'; m.textContent = out.has(c) ? 'Not playing' : st === 'lobby' ? tag(p) : !show ? '' : t.none ? 'No answer' : t.ms == null ? 'Wrong face' : (t.ms / 1000).toFixed(2) + ' s'; m.className = st === 'lobby' ? 'tag' : show && t.ms == null ? 'bad' : '';
    });
    const N = all().filter((p) => !out.has(p.cid)).length;
    $('.foot').innerHTML = st === 'lobby' ? (N ? `<b>${N} in the running.</b> Find the right face. The fastest half is safe, and a wrong face keeps you in.<br>Have to leave class early this semester? Say so now, and we'll take you out with a click on your face.` : '<b>Nobody is in the running yet.</b>') : '';
    $('.cl').hidden = !end;
    if (end) { $('.cl').innerHTML = `<div class="top"><img src="${esc(AFASChars.src(won.char))}" alt=""><small>${esc(won.how)}</small><h2>${esc(won.name)}</h2><button type="button" class="again">Pick again</button></div><div class="dt${full ? ' on' : ''}">${DUTIES.map((d, i) => `<div style="--i:${i}"><b>${d[0]}</b><span>${d[1]}</span></div>`).join('')}<p>You can delegate any of these, but you're still accountable for them.</p></div>`;
      $('.again').onclick = (e) => { e.stopPropagation(); delete room.done.leader; room.save(); won = null; st = 'lobby'; n = 0; live = []; safe = []; taps = {}; say = aim = ''; used = []; push(); draw(); }; }
  }

  el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">One more job to fill</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Class Leader</h1>
    <div class="abs frank" style="left:470px;top:62px;width:1040px"><img src="../squadron/art/frank.svg" alt="Colonel Frank"><p class="order" aria-live="polite"></p><img class="tgt" alt="" hidden></div>
    <div class="abs form" style="left:90px;top:200px;width:1420px;height:580px"><span class="back" hidden>Safe</span></div><div class="abs foot" style="left:90px;top:800px;width:1300px"></div><div class="abs cl" style="left:90px;top:220px;width:1420px" hidden></div>`;
  if (room.done.leader && room.done.leader.name) { won = room.done.leader; st = 'end'; }
  draw();
  return {
    enter: push, leave() { stop(); }, room() { if (st === 'lobby') draw(); },
    next() {
      if (st === 'end') { if (full) return false; full = true; $('.dt').classList.add('on'); return true; }
      if (['ready', 'go', 'res'].includes(st)) return true;                       // a click never cuts a round short
      if (st === 'lobby') { live = shuffle(all().filter((p) => !out.has(p.cid)).map((p) => p.cid)); if (!live.length) return false; if (live.length === 1) { finish(live[0], 'Only one in the running'); return true; } }
      round(); return true;
    },
  };
};
