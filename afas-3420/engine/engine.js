/* AFAS 3420 lesson engine (Captain Russell, 28 Dec 2026): everything a lesson deck needs, so a new lesson is one
 * small file. It grew out of the Financial Readiness and Cyberwarfare decks and keeps their rules: a 1600 x 900 stage,
 * phones that join by QR code, a wheel that picks who reads, Back that steps through a slide's own clicks, no caption
 * band while presenting (C shows it as notes), and E to change any slide's text.
 *
 *   AFAS.lesson({
 *     id: 'leader-of-character',      // the lesson's folder; also names its room and edits
 *     name: 'A Leader of Character',
 *     accent: '#4ea8ff',
 *     photos: ['f22', 'c17', ...],    // the aircraft behind each part, in order (engine/photos/; PHOTOS below by default)
 *     art: 'art/title.webp',          // the lesson's own picture on the title slide, drawn by tools/lesson-title-art.mjs
 *     objectives: [{ kind: 'Affective', text: '...', sob: ['...'], is: '...', ans: ['...'] }],   // text and sob word for word from the lesson plan; is and ans are the short answers recap() shows (leave out any that has none)
 *     parts: (S) => [{ name, sweep, line, take, slides: [S.join(), S.rules(), ...] }],
 *   })
 *   points: true keeps score (fastest right answer, scoreboard() and final()), for factual lessons with clear answers. Without it
 *   (Captain Russell, 28 Dec 2026) nobody sees a point anywhere; use S.answers(id) so what the class says shapes later slides.
 *   stakes: the line under Your answers shape the lesson on the Rules slide, when there is something at stake.
 *   line: the part's row on the Overview slide. take: its row on the Summary. A part with neither stays off both.
 *
 * Ready-made slides (S.*):
 *   join() rules() title(sub) objectives(n) (n: only that one, for a slide each) overview() summary() recap(n) (the objectives again with their short answers, right after summary in every lesson) scoreboard() final() (the last two need points: true)
 *   beats(id, {kicker, title, notes, beats: [[pill, html]]})      one big visual per click
 *   slide(id, {kicker, title, notes, spin, html | build})         anything else; parts with data-c="n" build on click n
 *   ask(id, {type, prompt, ...})                                  a phone activity, one of:
 *     choice  opts, ans, why           a scored question; right and fast scores most
 *     slider  min, max, step, unit, ans, tol, why, ticks           a scored guess; closest scores most
 *     vote    opts, pics, subs, facts  no right answer; the voters' faces land under what they picked. facts: a list per option
 *                                      that stays on the card before and after the vote (start a line with * to mark it new)
 *                                      jobs: each person's job title, under their name before and after the vote and on phones
 *                                      now: a function giving { prompt, opts, subs, pics, jobs } for a vote that depends on earlier picks (lesson 2's branches)
 *     stand   ends: [left, right]      no right answer; faces line up between two ends
 *     words   max, long                everyone types something; it goes up on a wall (click one to take it down)
 *     rate    groups: [no, yes], cards: [[line, what's behind it]], lean      everyone marks every line; clicks then name them, least marked first
 *     signup  opts, caps               first come, first served; a full one greys out on every phone
 *     order   items (in the right order), why                      tap the steps into order
 *     sort    groups, cards: [[text, group index, picture, name]], why   put every card in a group (picture and name: who said it, optional)
 *     deal    groups, cards: [[text, group index, picture, name]], why   like sort, but every phone is dealt just one card to read out and place
 *     pick    opts, n, groups, in (the group of each)              no right answer; everyone picks n in order, and the room's top n light up (S.top(id) gives them)
 *     rank    opts, pics, subs, n, keep, tie, tieBy, info         ranked ballot with an instant runoff (Captain Russell, 29 Dec 2026): everyone ranks their top n;
 *                                      each click then knocks out last place, and its votes move to those voters' next choice, until keep are left (1: a winner).
 *                                      tie(): option numbers, best first, for whoever breaks ties; tieBy(): their name. S.runoff(id).order is every option, best first
 *     link    groups, max                                          type something short and put it under one of the groups
 *   free: true on a scored kind shows the right answer but gives no points and no question number.
 *   recall: ['<ask id>', 'Your word'] shows each phone what that person typed for an earlier words activity, over the question.
 *   key: [['Down', 'Your crew'], ...] is a row of what each term means, over the answers and at the top of phones while they answer (29 Dec 2026).
 *   info may be a function, for something only known on the day.
 *   strip: HTML in place of the kicker (a lesson's own row of steps).
 *   Every ask can take secs (the clock, 30 by default; 0 for none), info, notes and part (points for taking part).
 *   Any slide can take explore: 'id' (Captain Russell, 28 Dec 2026): while it's up and no question is open, phones show that piece of
 *   the lesson's own explore.js, something to tap or slide on their own (the lesson sets explore: <version> to load it).
 *   corner: whoever the question is about, in the top right corner of the slide and beside the question on phones: a picture, a list of them,
 *   or a function giving either. hero: html (or a function giving it) that fills the slide while the question is read out loud, until it opens.
 *   Captain Russell, 30 Dec 2026: a question that names someone shows their face. A pick's pics put a face on
 *   the options that name one; a rank's by puts whoever came up with each option on its picture.
 *   below: true on an ask with explore keeps that piece on phones under the question while it's open (Captain Russell, 29 Dec 2026).
 *   S.game({ view(cid), msg(cid, m) }) hands the phones to a slide's own live game (game: true on that slide): view is what one phone
 *   shows (phone.js game()), msg is what it sends back; the next slide ends it. S.confetti(el) drops confetti (29 Dec 2026, class leader).
 *   sheet: { title, sub } on a signup adds a Print the list button (who has which date, open dates, and who has none).
 *   S.phones(id) opens a piece on phones partway through a slide, so they don't give a reveal away (leave explore off that slide).
 *   S.next (the last slide) puts every question on each phone with what that person said, and the right answer where there is one (mine()).
 *   mine: (cid) => [{p, a}] on the lesson adds what that person's team did, for work that isn't an S.ask question.
 *   S.answers(id) gives [{p, v}] for an earlier ask, so a later slide can use what the class said.
 *
 * The phone side is ../join/. Room codes are a letter, then a digit (../../join/ sends those here).
 * Code organized with help from Claude (Anthropic), Dec 2026.
 */
(function (root) {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const svg = (d, px) => `<svg viewBox="0 0 24 24" width="${px || 64}" height="${px || 64}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const CH = root.AFASChars, Net = root.AFASNet;

  // ---- the page around the stage, the same for every lesson
  const SHELL = `<div id="app"><header id="bar">
    <a class="home" href="../../lessons/#afas-3420" title="Back to Lessons">${svg('<path d="M15 18l-6-6 6-6"/>', 14)}<span>Lessons</span></a>
    <nav id="tabs" aria-label="Parts of the lesson"></nav>
    <div class="ctl"><button type="button" id="roomBadge" data-act="room" title="Show the join QR code (J)"></button><span id="count" aria-live="polite"></span>
      <button type="button" data-act="spin" class="spinbtn" title="Spin the wheel for someone in the room (W)">${svg('<circle cx="12" cy="13" r="8.5"/><path d="M12 4.5v17M3.5 13h17M6 7l12 12M18 7L6 19"/>', 16)}<span>Spin</span></button>
      <button type="button" data-act="full" title="Full screen (F)">${svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', 16)}</button>
      <button type="button" data-act="edit" title="Edit text (E)">${svg('<path d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"/>', 16)}</button>
      <button type="button" data-act="help" title="Keys (H)">?</button></div></header>
    <main id="view"><div id="stage"></div><div id="engage" hidden></div></main>
    <footer id="cap"><div class="txt"><p id="body"></p></div><div class="nav">
      <button type="button" data-act="prev" title="Back (left arrow)">${svg('<path d="M15 18l-6-6 6-6"/>', 18)}</button>
      <button type="button" data-act="next" class="next" title="Next (right arrow, Space)"><span>Next</span>${svg('<path d="M9 18l6-6-6-6"/>', 18)}</button></div>
      <div id="prog"><i></i></div></footer></div>
    <div id="blank" hidden></div>
    <div id="spinPop" hidden><div class="spinwrap"><div class="d250-wheelstage"><div class="d250-needle"></div><canvas width="840" height="840"></canvas></div><div class="spinwho" aria-live="polite"></div></div></div>
    <div id="roomPop" hidden><div class="panel" role="dialog" aria-label="Join this lesson"><div class="qrbox"></div>
      <div class="side"><div class="k">Room code</div><div class="code"></div><div class="lab"></div><div class="n" aria-live="polite"></div>
        <label for="roomLink">Join link</label><input id="roomLink" readonly>
        <div class="link"><button type="button" class="go" data-act="copy">Copy link</button><button type="button" data-act="room">Close</button></div></div></div></div>
    <div id="help" hidden><div class="panel" role="dialog" aria-label="Keys"><h2>Presenting</h2><table>
      <tr><td>Click, → Space</td><td>Next (a clicker works)</td></tr><tr><td>←</td><td>Back</td></tr><tr><td>R</td><td>Replay this slide</td></tr>
      <tr><td>W</td><td>Spin the wheel for someone in the room</td></tr><tr><td>J</td><td>Show the join QR code (or click the room code)</td></tr><tr><td>F</td><td>Full screen</td></tr><tr><td>B</td><td>Black screen</td></tr>
      <tr><td>C</td><td>Show or hide the presenter notes</td></tr><tr><td>E</td><td>Change any text on a slide</td></tr><tr><td>Home / End</td><td>First / last slide</td></tr></table>
      <button type="button" data-act="help">Close</button></div></div>`;

  function lesson(L) {
    document.body.insertAdjacentHTML('afterbegin', SHELL);
    const LN = (L.no ? 'Lesson ' + L.no + ': ' : '') + L.name; // the name with its number
    document.title = LN + ' · Storm HQ';
    if (L.accent) document.documentElement.style.setProperty('--acc', L.accent);
    const stage = $('#stage');
    const scene = backdrop(stage, L.photos || PHOTOS.slice(0, 5), L.art);

    // ====================================================================== the room
    const KEY = (/[?&]practice=1/.test(location.search) ? 'd250-3420-practice-' : 'd250-3420-room-') + L.id;   // practice mode (../practice/) never touches the real class
    const ROOM = (function () {
      const saved = store.get(KEY) || {}, A = 'ABCDEFGHJKMNPQRSTUVWXYZ', D = '23456789', r = (s) => s[Math.floor(Math.random() * s.length)];
      const R = { code: saved.code || r(A) + r(D) + r(A) + r(A), players: saved.players || {}, done: saved.done || {}, spoken: saved.spoken || [], q: null, phase: null, opened: 0, status: 'off', listeners: [] };
      const save = R.save = () => store.set(KEY, { code: R.code, players: R.players, done: R.done, spoken: R.spoken });
      save();
      const changed = R.changed = () => R.listeners.forEach((f) => f());
      R.joinUrl = () => new URL('../join/', location.href.split(/[?#]/)[0]).href + '?room=' + R.code + (/[?&]local=1/.test(location.search) ? '&local=1' : '');
      R.list = () => Object.entries(R.players).filter(([, p]) => p.char).map(([cid, p]) => Object.assign({ cid }, p));
      const taken = () => R.list().map((p) => p.char);
      function view(cid) {
        const p = R.players[cid] || {}, q = R.q, a = q && p.ans && p.ans[q.qid];
        const st = { t: 'state', lesson: LN, accent: L.accent, taken: taken().filter((c) => c !== p.char), phase: R.phase, me: { char: p.char || null, name: p.name || '', score: L.points ? p.score || 0 : null } };
        if (root.SQUADRON) st.patch = root.SQUADRON.patchNow();   // so the portraits on phones wear it too
        if (q) {
          st.q = q.phone; if (q.full) st.full = q.full(); if (q.deal) st.deal = q.deal(cid); st.mine = a ? a.v : null; st.mineText = a ? q.say(a.v) : ''; if (q.recall) st.recall = [q.recall[1], (p.ans[q.recall[0]] || {}).v || null];
          if (R.phase === 'reveal') st.res = { poll: !q.scored || q.free || !L.points, pts: a ? a.pts || 0 : 0, answered: !!a, text: q.scored ? q.answer : a ? q.say(a.v) : '' };
        }
        if (R.x && (!q || q.below || R.phase !== 'open' || a)) st.x = { id: R.x, lesson: L.id, v: L.explore };   // something to look around in; during an open question only with below: true, and then under it
        if (R.g) st.g = R.g.view(cid);
        if (R.all) st.all = ASKS.filter((x) => R.done[x.qid] || (p.ans && p.ans[x.qid])).map((x) => mine(x, (p.ans || {})[x.qid])).concat(L.mine ? L.mine(cid) : []);   // the last slide: everything this phone said
        return st;
      }
      R.push = () => { if (R.net) Object.keys(R.players).forEach((cid) => { if (!R.players[cid].bot) R.net.send(cid, view(cid)); }); };
      R.start = () => {
        R.net = Net.host(R.code, {
          onStatus(s) { R.status = s; changed(); }, onOpen() { R.push(); },
          onMsg(cid, m) {
            if (!m || !m.t) return;
            const p = R.players[cid] || (R.players[cid] = { score: 0, ans: {} }); p.seen = Date.now();
            if (m.t === 'g') { if (R.g && p.char) R.g.msg(cid, m); return; }
            if (m.t === 'pick' && !p.char) {
              const id = String((m.team || [])[0] || ''), c = CH.get(id);
              if (c && !taken().includes(id)) { p.char = id; p.name = c.kind === 'guest' ? String((m.names || [])[0] || '').trim().slice(0, 24) || c.name : c.name; p.joined = Date.now(); save(); R.push(); changed(); return; }
            }
            if (m.t === 'ans' && R.q && R.phase === 'open' && m.qid === R.q.qid && p.char && !p.ans[m.qid]) {
              const v = R.q.clean(m.v);
              if (v != null) { p.ans[m.qid] = { v, t: (performance.now() - R.opened) / 1000 }; save(); changed(); if (R.q.full) { R.push(); return; } }
            }
            R.net.send(cid, view(cid));
          },
        });
      };
      R.open = (q, locked) => { R.q = q; R.phase = R.done[q.qid] ? 'reveal' : locked ? 'locked' : 'open'; if (R.phase === 'open') { R.opened = performance.now(); bots(q); } R.push(); changed(); };
      R.close = () => { T.forEach(clearTimeout); T = []; R.q = null; R.phase = null; R.push(); changed(); };
      R.reveal = () => {
        const q = R.q; if (!q || R.phase === 'reveal') return;
        T.forEach(clearTimeout); T = [];
        Object.values(R.players).forEach((p) => { const a = p.ans && p.ans[q.qid]; if (a) { a.pts = q.score(a.v, a.t); p.score = (p.score || 0) + a.pts; } });
        R.done[q.qid] = 1; R.phase = 'reveal'; save(); R.push(); changed();
      };
      // test players join one by one and answer 2 to 12 seconds after a question opens; they are never sent anything
      let T = [];
      const later = (ms, f) => T.push(setTimeout(f, ms));
      function bots(q) { Object.values(R.players).forEach((p) => { if (p.bot && !p.ans[q.qid]) later(1500 + Math.random() * 9000, () => { if (R.q === q && R.phase === 'open') { const v = q.bot(); if (v == null) return; p.ans[q.qid] = { v, t: (performance.now() - R.opened) / 1000 }; save(); changed(); if (q.full) R.push(); } }); }); }
      R.addBots = (n) => {
        const used = taken(), free = CH.list.filter((c) => !used.includes(c.id)).slice(0, n);
        free.forEach((c, i) => setTimeout(() => { R.players['bot-' + c.id] = { bot: true, char: c.id, name: c.name, score: 0, ans: {}, joined: Date.now() }; save(); changed(); }, i * 90));
      };
      R.removeBots = () => { T.forEach(clearTimeout); T = []; Object.keys(R.players).forEach((k) => { if (R.players[k].bot) delete R.players[k]; }); save(); changed(); };
      R.startOver = () => { try { localStorage.removeItem(KEY); } catch (e) {} location.replace(location.href.split('#')[0] + '#1'); location.reload(); };
      return R;
    })();
    const face = (p, px) => `<img class="pxf" src="${esc(CH.src(p.char))}" alt="" width="${px}" height="${px}" title="${esc(p.name)}">`;
    // the join QR code and the short address, for the join slide and the room code window
    const joinQr = () => { try { const g = root.qrcode(0, 'M'); g.addData(ROOM.joinUrl()); g.make(); return g.createSvgTag({ cellSize: 8, margin: 2, scalable: true }); } catch (e) { return ''; } };
    const joinShort = () => ROOM.joinUrl().replace(/^https?:\/\//, '').replace(/afas-3420\/join\/.*$/, 'join');
    const answers = (qid) => ROOM.list().filter((p) => p.ans && p.ans[qid]).map((p) => ({ p, v: p.ans[qid].v, t: p.ans[qid].t, pts: p.ans[qid].pts || 0 }));

    // ====================================================================== phone activities
    const choiceScore = (ok, t, T) => (ok ? 500 + Math.round(500 * clamp(1 - t / (T || 30), 0, 1)) : 0);
    const rnd = (n) => Math.floor(Math.random() * n);
    const bits = () => Array.from({ length: 140 }, (_, n) => `<i style="left:${rnd(100)}%;background:${['#f1be48', '#3fd69a', '#4ea8ff', '#ff6f7d', '#fff'][n % 5]};--x:${rnd(320) - 160}px;--r:${rnd(720)}deg;animation-delay:${Math.random() * 0.8}s;width:${8 + rnd(8)}px;height:${12 + rnd(10)}px"></i>`).join('');
    const lines = (kick, title) => `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">${esc(kick || '')}</div></div>${title ? `<h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">${esc(title)}</h1>` : ''}`;
    // each kind: scored, what the phone gets, what it accepts, how it scores, how the screen shows it
    const KINDS = {
      choice: (q) => ({ scored: true, send: { opts: q.opts }, clean: (v) => (q.opts[+v] != null ? +v : null), score: (v, t) => choiceScore(v === q.ans, t, q.secs), say: (v) => 'You picked: ' + q.opts[v],
        answer: '**' + q.opts[q.ans] + '.** ' + (q.why || ''), bot: () => (Math.random() < 0.6 ? q.ans : rnd(q.opts.length)),
        draw: (A, rev) => { const n = q.opts.map((_, i) => A.filter((a) => a.v === i).length), mx = Math.max(1, ...n);
          return `<div class="opts">${q.opts.map((o, i) => `<div class="opt${rev ? (i === q.ans ? ' right' : ' wrong') : ''}">${rev ? `<i style="width:${n[i] / mx * 100}%"></i>` : ''}<b>${'ABCDEF'[i]}</b><span>${esc(o)}</span>${rev ? `<em>${n[i]}</em>` : ''}</div>`).join('')}</div>`; } }),
      slider: (q) => ({ scored: true, send: { min: q.min, max: q.max, step: q.step, unit: q.unit || '', start: q.start }, clean: (v) => (isFinite(v) ? clamp(+v, q.min, q.max) : null),
        score: (v) => Math.round(1000 * clamp(1 - Math.abs(v - q.ans) / q.tol, 0, 1)), say: (v) => 'You said ' + v + (q.unit || ''), answer: q.why || '**' + q.ans + (q.unit || '') + '**',
        bot: () => clamp(Math.round((q.ans + (Math.random() * 2 - 1) * q.tol * 1.2) / q.step) * q.step, q.min, q.max),
        draw: (A, rev) => { const x = (v) => 40 + (v - q.min) / (q.max - q.min) * 1340;
          return `<div class="line"><i></i>${(q.ticks || [q.min, q.max]).map((t) => `<span style="left:${x(t)}px">${t}${esc(q.unit || '')}</span>`).join('')}${rev ? pins(A, x) + `<div class="truth" style="left:${x(q.ans)}px"><b>${q.ans}${esc(q.unit || '')}</b></div>` : ''}</div>`; } }),
      vote: (q) => ({ send: { opts: q.opts, jobs: q.jobs, pics: (q.pics || []).map((p) => new URL(p, location.href).href) }, clean: (v) => (q.opts[+v] != null ? +v : null), say: (v) => 'You picked: ' + q.opts[v], bot: () => { let r = Math.random() * (q.lean || q.opts.map(() => 1)).reduce((a, b) => a + b, 0), i = 0; (q.lean || q.opts.map(() => 1)).some((w, k) => { i = k; r -= w; return r <= 0; }); return i; },
        draw: (A, rev) => { const n = q.opts.map((_, i) => A.filter((a) => a.v === i)), mx = Math.max(1, ...n.map((x) => x.length));
          if (q.facts) return `<div class="votes facts">${q.opts.map((o, i) => `<div class="vote${rev && n[i].length === mx ? ' top' : ''}"><header>${q.pics ? `<img src="${esc(q.pics[i])}" alt="">` : ''}<b>${esc(o)}</b>${rev ? `<span class="n">${n[i].length}</span>` : ''}</header><ul>${q.facts[i].map((f) => (f[0] === '*' ? `<li class="new">${esc(f.slice(1))}</li>` : `<li>${esc(f)}</li>`)).join('')}</ul><div class="fs">${rev ? n[i].map((a, k) => face(a.p, 34).replace('<img', `<img style="animation-delay:${(k * 0.06).toFixed(2)}s"`)).join('') : ''}</div></div>`).join('')}</div>`;
          return `<div class="votes" style="height:430px">${q.opts.map((o, i) => `<div class="vote${rev && n[i].length === mx ? ' top' : ''}">${q.pics ? `<img src="${esc(q.pics[i])}" alt="">` : ''}<b>${esc(o)}${q.jobs ? `<small>${esc(q.jobs[i])}</small>` : ''}</b>${q.subs && !rev ? `<small>${esc(q.subs[i])}</small>` : ''}${rev ? `<span class="n">${n[i].length}</span><div class="fs">${n[i].map((a, k) => face(a.p, 38).replace('<img', `<img style="animation-delay:${(k * 0.06).toFixed(2)}s"`)).join('')}</div>` : ''}</div>`).join('')}</div>`; } }),
      stand: (q) => ({ send: { min: 0, max: 100, step: 1, start: 50, ends: q.ends }, clean: (v) => (isFinite(v) ? clamp(Math.round(+v), 0, 100) : null), say: () => 'You\'ve picked your spot.', bot: () => rnd(101),
        draw: (A, rev) => { const x = (v) => 40 + v * 13.4; return `<div class="line"><i></i><strong style="left:40px">${esc(q.ends[0])}</strong><strong style="right:40px;text-align:right">${esc(q.ends[1])}</strong>${rev ? pins(A, x) : ''}</div>`; } }),
      words: (q) => ({ live: true, send: { max: q.max || 16, long: !!q.long }, clean: (v) => String(v || '').replace(/\s+/g, ' ').trim().slice(0, q.max || 16) || null, say: (v) => '“' + v + '”', bot: () => (q.bots || ['Test answer'])[rnd((q.bots || [1]).length)],
        draw: (A) => { const n = A.length, f = q.long ? (n > 18 ? 20 : n > 12 ? 21 : 25) : n > 20 ? 32 : 38; const off = ROOM.done['x-' + q.qid] || {};
          return `<div class="wall${q.long ? ' long' + (n > 18 ? ' four' : '') : ''}" style="--wf:${f}px">${A.filter((a) => !off[a.p.cid]).sort((a, b) => a.t - b.t).map((a) => `<div class="wd" data-cid="${esc(a.p.cid)}">${face(a.p, 40)}<span>${esc(a.v)}</span></div>`).join('')}</div>`; } }),
      signup: (q) => ({ live: true, send: { opts: q.opts }, full: () => q.opts.map((_, i) => answers(q.qid).filter((a) => a.v === i).length >= ((q.caps || [])[i] || 1)),
        clean: (v) => (q.opts[+v] != null && !q.full()[+v] ? +v : null), say: (v) => 'You\'re signed up for ' + q.opts[v] + '.', bot: () => { const o = q.full().map((f, i) => (f ? -1 : i)).filter((i) => i >= 0); return o[rnd(o.length)]; },
        draw: (A) => `<div class="signs">${q.opts.map((o, i) => { const a = A.filter((x) => x.v === i), cap = (q.caps || [])[i] || 1; return `<div class="sg${cap > 1 ? ' big' : ''}${a.length >= cap ? ' full' : ''}"><b>${esc(o)}</b><div>${a.map((x) => `<span>${face(x.p, 34)}${esc(x.p.name)}</span>`).join('')}${a.length < cap ? `<em>${cap > 1 ? cap - a.length + ' open' : 'Open'}</em>` : ''}</div></div>`; }).join('')}</div>` }),
      order: (q) => { const mix = shuffle(q.items.map((_, i) => i)); return { scored: true, send: { items: q.items, mix }, clean: (v) => (Array.isArray(v) && v.length === q.items.length ? v.map(Number) : null),
        score: (v) => Math.round(1000 * v.filter((x, i) => x === i).length / v.length), say: () => 'Your order is in.', answer: q.why || q.items.join(', ') + '.', bot: () => { const o = q.items.map((_, i) => i); if (Math.random() < 0.6) { const k = rnd(o.length - 1); [o[k], o[k + 1]] = [o[k + 1], o[k]]; } return o; },
        draw: (A, rev) => `<div class="ord"${rev ? '' : ' style="grid-template-columns:1fr 1fr"'}>${(rev ? q.items.map((_, i) => i) : mix).map((k, i) => `<div${rev ? '' : ' style="grid-template-columns:1fr"'}>${rev ? `<b>${i + 1}</b>` : ''}<span>${esc(q.items[k])}</span>${rev ? `<em>${A.length ? Math.round(100 * A.filter((a) => a.v[i] === i).length / A.length) : 0}% right</em>` : ''}</div>`).join('')}</div>` }; },
      sort: (q) => { const mix = shuffle(q.cards.map((_, i) => i)), P = q.cards[0][2], one = (c, em) => (P ? `<div class="dl"><img src="${esc(c[2])}" alt=""><p><b>${esc(c[3])}</b>${esc(c[0])}</p>${em}</div>` : `<div class="sc"><span>${esc(c[0])}</span>${em}</div>`); return { scored: true, send: { groups: q.groups, cards: q.cards.map((c) => c[0]), who: q.cards[0][2] && q.cards.map((c) => [c[3], new URL(c[2], location.href).href]), mix }, clean: (v) => (Array.isArray(v) && v.length === q.cards.length ? v.map(Number) : null),
        score: (v) => Math.round(1000 * v.filter((x, i) => x === q.cards[i][1]).length / v.length), say: () => 'Your cards are sorted.', answer: q.why || '', bot: () => q.cards.map((c) => (Math.random() < 0.75 ? c[1] : rnd(q.groups.length))),
        draw: (A, rev) => (rev ? `<div class="sorts${P ? ' deals' : ''}">${q.groups.map((g, i) => `<section><h3>${esc(g)}</h3>${q.cards.map((c, k) => (c[1] === i ? one(c, `<em>${A.length ? Math.round(100 * A.filter((a) => a.v[k] === i).length / A.length) : 0}%${P ? ' right' : ''}</em>`) : '')).join('')}</section>`).join('')}</div>`
          : `${q.key || P ? '' : `<div class="lab" style="font-size:28px;margin-bottom:10px">${q.groups.map((g) => `<b style="color:var(--gold)">${esc(g)}</b>`).join(' or ')}?</div>`}<div class="scs${P ? ' deals' : ''}">${mix.map((k) => (P ? one(q.cards[k], '') : `<div class="sc">${esc(q.cards[k][0])}</div>`)).join('')}</div>`) }; },
      deal: (q) => { const hand = {}; let n = 0, deck = []; const deal = (cid) => { if (hand[cid] == null) { if (!deck.length) deck = shuffle(q.cards.map((_, i) => i)); hand[cid] = deck.pop(); } return hand[cid]; };
        return { scored: true, deal, send: { groups: q.groups, cards: q.cards.map((c) => [c[0], c[3] || '', c[2] ? new URL(c[2], location.href).href : '']) }, clean: (v) => (Array.isArray(v) && q.cards[+v[0]] && q.groups[+v[1]] ? [+v[0], +v[1]] : null),
          score: (v) => (v[1] === q.cards[v[0]][1] ? 1000 : 0), say: (v) => 'You said: ' + q.groups[v[1]], answer: q.why || '', bot: () => { const k = n++ % q.cards.length; return [k, Math.random() < 0.7 ? q.cards[k][1] : rnd(q.groups.length)]; },
          draw: (A, rev) => { const card = (c, k) => { const a = A.filter((x) => x.v[0] === k), ok = a.filter((x) => x.v[1] === c[1]).length; return `<div class="dl">${c[2] ? `<img src="${esc(c[2])}" alt="">` : ''}<p><b>${esc(c[3] || '')}</b>${esc(c[0])}</p>${rev && a.length ? `<em>${ok} of ${a.length}</em>` : ''}</div>`; };
            return rev ? `<div class="sorts deals">${q.groups.map((g, i) => `<section><h3>${esc(g)}</h3>${q.cards.map((c, k) => (c[1] === i ? card(c, k) : '')).join('')}</section>`).join('')}</div>` : `<div class="scs deals">${q.cards.map(card).join('')}</div>`; } }; },
      pick: (q) => ({ send: { opts: q.opts, jobs: q.jobs, n: q.n, groups: q.groups, in: q.in, get pics() { return q.pics && q.pics().map((p) => p && new URL(p, location.href).href); } }, clean: (v) => (Array.isArray(v) && v.length === q.n && new Set(v.map(Number)).size === q.n && v.every((x) => q.opts[+x] != null) ? v.map(Number) : null), say: (v) => 'You picked: ' + v.map((x) => q.opts[x]).join(', '),
        bot: () => { const w = (q.lean || q.opts.map(() => 1)).map((x, i) => [Math.random() ** (1 / x), i]).sort((a, b) => b[0] - a[0]); return w.slice(0, q.n).map((x) => x[1]); },
        draw: (A, rev) => { const T = top(q.qid), c = q.opts.map((_, i) => A.filter((a) => a.v.includes(i)).length), mx = Math.max(1, ...c), F = q.pics ? q.pics() : [], one = (o, i) => { const k = T.indexOf(i); return `<div class="pc${rev && k >= 0 ? ' on' : ''}${rev && k < 0 ? ' off' : ''}">${rev ? `<i style="width:${c[i] / mx * 100}%"></i>` : ''}${rev && k >= 0 ? `<b>${k + 1}</b>` : ''}${F[i] ? `<img src="${esc(F[i])}" alt="">` : ''}<span>${esc(o)}${q.jobs && q.jobs[i] ? `<small>${esc(q.jobs[i])}</small>` : ''}</span>${rev ? `<em>${c[i]}</em>` : ''}</div>`; };
          return q.groups ? `<div class="picks grp" style="grid-template-columns:repeat(${q.groups.length},1fr)">${q.groups.map((g, k) => `<section><h3>${esc(g)}</h3>${q.opts.map((o, i) => (q.in[i] === k ? one(o, i) : '')).join('')}</section>`).join('')}</div>` : `<div class="picks${q.opts.length > 8 ? ' three' : ''}">${q.opts.map(one).join('')}</div>`; } }),
      rank: (q) => ({ send: { opts: q.opts, n: q.n, pics: (q.pics || []).map((p) => new URL(p, location.href).href) }, clean: (v) => (Array.isArray(v) && v.length === q.n && new Set(v.map(Number)).size === q.n && v.every((x) => q.opts[+x] != null) ? v.map(Number) : null), say: (v) => 'Your ballot: ' + v.map((x, i) => `${i + 1}. ${q.opts[x]}`).join(', '),
        bot: () => (q.lean || q.opts.map(() => 1)).map((x, i) => [Math.random() ** (1 / x), i]).sort((a, b) => b[0] - a[0]).slice(0, q.n).map((x) => x[1]),
        draw: (A, rev) => { if (rev) { q.run = runoff(q.qid); if (q.at == null) q.at = q.run.outs.length; }
          return `<div class="votes rank">${q.opts.map((o, i) => `<div class="vote" data-i="${i}">${q.pics ? `<img src="${esc(q.pics[i])}" alt="">` : ''}${q.by ? `<img class="by" src="${esc(q.by[i])}" alt="">` : ''}<b>${esc(o)}</b>${q.subs && !rev ? `<small>${esc(q.subs[i])}</small>` : ''}${rev ? '<span class="n"></span><div class="fs"></div>' : ''}</div>`).join('')}</div>${rev ? '<div class="rkcap"><p></p><div class="fs"></div></div>' : ''}`; },
        after(body) { rankShow(q, body, true); },
        step(body) { if (q.wait) { q.wait(); return true; } if (q.at >= q.run.outs.length) return false; q.at++; rankShow(q, body); return true; } }),
      // everyone marks every line one of two ways; then each click brings up what's behind one of them, the least marked first (Captain Russell, 30 Dec 2026: count up to the top one)
      rate: (q) => { const n = (A, i) => A.filter((a) => a.v[i] === 1).length, by = (A) => q.cards.map((_, i) => i).sort((a, b) => n(A, a) - n(A, b) || b - a);
        return { redraw: true, send: { groups: q.groups, cards: q.cards.map((c) => c[0]), mix: q.cards.map((_, i) => i) }, clean: (v) => (Array.isArray(v) && v.length === q.cards.length && v.every((x) => x === 0 || x === 1) ? v : null), say: (v) => `You marked ${v.filter((x) => x).length} of ${v.length}: ${q.groups[1].toLowerCase()}`,
          bot: () => q.cards.map((_, i) => (Math.random() < ((q.lean || [])[i] || 0.5) ? 1 : 0)),
          draw: (A, rev) => { const o = by(A), N = o.length, k = q.at == null ? N : q.at; return `<div class="rates">${q.cards.map((c, i) => { const r = N - o.indexOf(i), on = rev && r > N - k; return `<div class="rt${on ? ' on' : ''}${on && r === 1 ? ' top' : ''}"><b class="no">${on ? r : ''}</b><p>${esc(c[0])}</p><span class="hb">${on ? `<b>${esc(c[1])}</b>${n(A, i)} of ${A.length}` : ''}</span></div>`; }).join('')}</div>`; },
          step() { if (q.at == null || q.at >= q.cards.length) return false; q.at++; ROOM.push(); q.paint(); return true; } }; },
      link: (q) => ({ live: true, redraw: true, send: { groups: q.groups, max: q.max || 28 }, clean: (v) => { const t = Array.isArray(v) ? String(v[0] || '').replace(/\s+/g, ' ').trim().slice(0, q.max || 28) : ''; return t && q.groups[+v[1]] ? [t, +v[1]] : null; }, say: (v) => '“' + v[0] + '” under ' + q.groups[v[1]],
        bot: () => { const b = (q.bots || [['Test answer', 0]]); return b[rnd(b.length)]; },
        draw: (A) => { const off = ROOM.done['x-' + q.qid] || {}; return `<div class="links" style="grid-template-columns:repeat(${q.groups.length},1fr)">${q.groups.map((g, i) => { const a = A.filter((x) => x.v[1] === i && !off[x.p.cid]).sort((x, y) => x.t - y.t); return `<section class="${a.length > 7 ? 'lots' : ''}"><h3>${esc(g)}</h3><div>${a.map((x) => `<div class="wd" data-cid="${esc(x.p.cid)}">${face(x.p, 32)}<span>${esc(x.v[0])}</span></div>`).join('')}</div></section>`; }).join('')}</div>`; } }),
    };
    // instant runoff: hold[k] is who stands behind each option once k of them are out; outs is who went out, in order, and whether it took a tie-break
    function runoff(qid) {
      const q = ASKS.find((x) => x.qid === qid), A = answers(qid).filter((a) => Array.isArray(a.v)), T = q.tie ? q.tie() : q.opts.map((_, i) => i), keep = q.keep || 1, hold = [], outs = []; let live = q.opts.map((_, i) => i);
      const tally = () => { const h = q.opts.map(() => []); h.used = []; A.forEach((a) => { const c = a.v.find((x) => live.includes(x)); (c == null ? h.used : h[c]).push(a.p); }); return h; };
      for (hold.push(tally()); live.length > keep;) {
        const h = hold[hold.length - 1], lo = Math.min(...live.map((i) => h[i].length)), last = live.filter((i) => h[i].length === lo), i = last.sort((a, b) => T.indexOf(b) - T.indexOf(a))[0];
        outs.push({ i, tied: last.length > 1 && lo > 0, over: last.slice(1) }); live = live.filter((x) => x !== i); hold.push(live.length > 1 ? tally() : h);
      }
      const end = hold[hold.length - 1]; live.sort((a, b) => end[b].length - end[a].length || T.indexOf(a) - T.indexOf(b));
      return { hold, outs, live, order: live.concat(outs.map((o) => o.i).reverse()), votes: A.length };
    }
    // put a ranked vote's cards where they stand after q.at of them are out; the faces of the one that just left travel to their next choice
    function rankShow(q, body, quiet) {
      const R = q.run, k = q.at, h = R.hold[k], gone = R.outs.slice(0, k).map((o) => o.i), end = k === R.outs.length, was = k && R.outs[k - 1], N = q.opts.length, nth = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');
      const card = (i) => $(`.vote[data-i="${i}"]`, body), cap = $('.rkcap p', body), used = $('.rkcap .fs', body), nm = (i) => 'the ' + q.opts[i].toLowerCase(), by = q.tieBy ? q.tieBy() : '';
      q.opts.forEach((_, i) => { const c = card(i), at = gone.indexOf(i), won = end && at < 0; c.classList.toggle('out', at >= 0); c.classList.toggle('top', won); if (at >= 0) $('.n', c).textContent = nth(N - at); });
      const settle = (slide) => {
        const put = (p, box) => { let im = $(`img[data-cid="${CSS.escape(p.cid)}"]`, body); if (im && im.parentNode === box) return; const a = im && im.getBoundingClientRect();
          if (!im) { box.insertAdjacentHTML('beforeend', face(p, 32)); im = box.lastElementChild; im.dataset.cid = p.cid; im.style.animationDelay = (box.children.length * 0.06).toFixed(2) + 's'; if (quiet && k) im.style.animation = 'none'; return; }
          box.appendChild(im); im.style.animation = 'none'; if (!slide || reduce) return;
          const b = im.getBoundingClientRect(), z = body.getBoundingClientRect().width / body.offsetWidth || 1; im.style.position = 'relative'; im.style.zIndex = 9;
          im.animate([{ transform: `translate(${(a.left - b.left) / z}px,${(a.top - b.top) / z}px)` }, { transform: 'none' }], { duration: 900, easing: 'cubic-bezier(.3,.7,.2,1)' }).onfinish = () => { im.style.zIndex = ''; }; };
        q.opts.forEach((_, i) => { const c = card(i); h[i].forEach((p) => put(p, $('.fs', c))); if (!gone.includes(i)) $('.n', c).textContent = h[i].length; });
        h.used.forEach((p) => put(p, used)); used.classList.toggle('on', h.used.length > 0);
      };
      const done = was ? h.used.length - R.hold[k - 1].used.length : 0, n = was ? R.hold[k - 1][was.i].length - done : 0, tie = was && was.tied && by ? `Tied for last, so ${by} drops ${nm(was.i)}.` : '';
      cap.textContent = !was ? 'First choices. Last place goes out, and those votes move to their next choice.'
        : end && R.live.length === 1 ? (was.tied ? `A tie, ${h[R.live[0]].length} to ${h[was.i].length}. ${by} breaks it and picks ${nm(R.live[0])}.` : `${nm(R.live[0]).replace('t', 'T')} wins, ${h[R.live[0]].length} to ${h[was.i].length}.`)
        : `${tie || nm(was.i).replace('t', 'T') + ' is out.'}${n ? (n === 1 ? ` ${done ? 'One' : 'That'} vote moves to its next choice.` : ` ${done ? n : 'Those ' + n} votes move to each voter's next choice.`) : ''}${done ? ` ${done} ${done === 1 ? 'voter has' : 'voters have'} no picks left.` : ''}`;
      if (quiet || !was || reduce) return settle(false);
      const t = setTimeout(() => q.wait && q.wait(), 700); q.wait = () => { clearTimeout(t); q.wait = null; if (!body.isConnected) return; settle(true); if (end && R.live.length === 1 && R.votes) cheer(card(R.live[0])); };
    }
    // the winner of a final vote: its card glows, its picture jumps, and confetti falls over the slide (Captain Russell, 29 Dec 2026)
    function cheer(c) {
      S.confetti(c.closest('.layer')); c.classList.add('cheer');
    }
    // the room's picks for a pick question, best first: an earlier pick counts for more
    function top(qid) { const q = ASKS.find((x) => x.qid === qid), s = q.opts.map(() => 0); answers(qid).forEach((a) => a.v.forEach((x, i) => { s[x] += q.opts.length * 2 - i; })); return s.map((v, i) => [v, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, q.n).map((x) => x[1]); }
    // faces on a line; ones at the same spot stack up, never cover each other
    function pins(A, x) {
      const tiers = [];
      return A.slice().sort((a, b) => a.v - b.v).map((a, n) => { const px = x(a.v); let k = 0; while (tiers[k] !== undefined && px - tiers[k] < 46) k++; tiers[k] = px;
        return `<div class="pin" style="left:${px}px;top:${252 - (k % 6) * 46}px;animation-delay:${n * 0.03}s">${face(a.p, 42)}</div>`; }).join('');
    }
    const ASKS = [];
    function ask(id, q) {
      q.qid = id; q.secs = q.secs == null ? 30 : q.secs;
      const kd = KINDS[q.type](q); Object.assign(q, { scored: false, answer: '', score: () => q.part || 0 }, kd); if (!L.points || q.free) q.score = () => 0;
      q.phone = Object.assign({ qid: id, type: q.type, prompt: q.prompt, get info() { return typeof q.info === 'function' ? q.info() : q.info; }, key: q.key, part: q.part, get faces() { return corner(q).map((p) => new URL(p, location.href).href); } }, kd.send);
      ASKS.push(q);
      return { id, get explore() { return q.explore; }, notes: q.notes || (q.scored ? 'Click once to open it on their phones, again to show the answer.' : 'Click once to open it on their phones, again to show how it came out.'), get spin() { return (ROOM.done[id] && q.spin) || 'Read the question out loud.'; }, get task() { return ROOM.done[id] && q.spin ? q.task || 'Your turn' : 'Read the question'; }, ask: q, keep: true, build: (el) => askSlide(el, q) };
    }
    // one question on a phone's list at the end of the lesson (Captain Russell, 30 Dec 2026): p the prompt, a what they said, r the right answer
    // if there is one, ok whether they had it, why the line under it, rows for a question with parts: [part, what they said, the right one if theirs was wrong]
    function mine(q, ans) {
      if (q.now && !q.set) { try { setNow(q); } catch (e) {} }   // the deck was reloaded since this one was asked
      const v = ans ? ans.v : null, o = { p: q.prompt }, has = v != null, at = (i) => q.opts[i], num = (a) => a.map((x, i) => `${i + 1}. ${at(x)}`).join('\n');
      if (q.type === 'choice') Object.assign(o, { a: has ? at(v) : null, r: at(q.ans), ok: v === q.ans, why: q.why });
      else if (q.type === 'slider') Object.assign(o, { a: has ? v + (q.unit || '') : null, r: q.ans + (q.unit || ''), ok: v === q.ans || null, why: q.why });
      else if (q.type === 'order') Object.assign(o, { a: has ? '' : null, ok: has && v.every((x, i) => x === i), rows: q.items.map((t, i) => ['', has ? `${i + 1}. ${q.items[v[i]]}` : '', has && v[i] === i ? '' : has ? t : `${i + 1}. ${t}`]), why: q.why });
      else if (q.type === 'sort') Object.assign(o, { a: has ? '' : null, ok: has && v.every((x, i) => x === q.cards[i][1]), rows: q.cards.map((c, i) => [c[0], has ? q.groups[v[i]] : '', has && v[i] === c[1] ? '' : q.groups[c[1]]]), why: q.why });
      else if (q.type === 'rate') Object.assign(o, { a: has ? '' : null, rows: has ? q.cards.map((c, i) => [c[0], q.groups[v[i]], '']) : [] });
      else if (q.type === 'deal') { if (has) { const c = q.cards[v[0]]; Object.assign(o, { card: c[0], a: q.groups[v[1]], r: q.groups[c[1]], ok: v[1] === c[1], why: q.why }); } else o.a = null; }
      else o.a = !has ? null : q.type === 'words' ? v : q.type === 'link' ? v[0] + '\nUnder ' + q.groups[v[1]] : q.type === 'stand' ? (v === 50 ? 'Right in the middle' : `${v > 50 ? v : 100 - v}% of the way to ${q.ends[v > 50 ? 1 : 0]}`) : Array.isArray(v) ? num(v) : at(v);
      return o;
    }
    const corner = (q) => [].concat((typeof q.corner === 'function' ? q.corner() : q.corner) || []);
    // a vote whose question depends on what the room did earlier
    function setNow(q) { const n = q.now(); q.set = true; Object.assign(q, n); Object.assign(q.phone, { prompt: q.prompt }, n.opts && { opts: n.opts, jobs: n.jobs }, n.pics && { pics: n.pics.map((p) => new URL(p, location.href).href) }, n.cards && { who: q.cards[0][2] && q.cards.map((c) => [c[3], new URL(c[2], location.href).href]) }); }
    function askSlide(el, q) {
      if (q.now) setNow(q);
      if (typeof q.pics === 'function') q.phone.pics = q.pics().map((p) => p && new URL(p, location.href).href);   // the patch or the commander may have changed
      const cn = corner(q), sm = q.key || cn.length > 1, scoredList = ASKS.filter((x) => x.scored && !x.free), n = scoredList.indexOf(q) + 1;
      el.innerHTML = (q.strip ? `<div class="abs in" style="left:90px;top:44px;--d:.05">${q.strip}</div>` : '') + lines(q.strip ? '' : q.kicker || (n && L.points ? `Question ${n} of ${scoredList.length}` : 'On your phones')) + (cn.length ? `<div class="abs in qcorner${sm ? ' sm' : ''}" style="--d:.3">${cn.map((p) => `<img src="${esc(p)}" alt="">`).join('')}</div>` : '') + `<div class="abs" id="qp" style="left:90px;top:100px;width:1420px;--cut:${cn.length * (sm ? 112 : 150) + (cn.length ? 50 : 0)}px"><div class="in qprompt" style="--d:.15">${md(q.prompt)}</div>${q.info ? `<div class="in qinfo" style="--d:.25">${(typeof q.info === 'function' ? q.info() : q.info).split('\n').map((x) => `<span>${md(x)}</span>`).join('')}</div>` : ''}${q.key ? `<div class="in qkey" style="--d:.25">${q.key.map(([a, b]) => `<p><b>${esc(a)}</b>${esc(b)}</p>`).join('')}</div>` : ''}</div>
        <div class="abs qbody" style="left:90px;width:1420px"></div>
        ${q.hero ? `<div class="abs qhero in" style="--d:.45">${typeof q.hero === 'function' ? q.hero() : q.hero}</div>` : ''}
        <div class="abs answered" style="left:90px;top:790px;width:1290px"><span class="cnt"></span><span class="faces"></span></div>
        <div class="abs qcd" style="left:90px;width:1420px;top:330px" hidden><b></b><span>Get your phones ready</span></div>
        <div class="abs qclock" style="left:1418px;top:762px" hidden><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44"/><circle class="arc" cx="50" cy="50" r="44" pathLength="100"/></svg><b></b></div>`;
      const body = $('.qbody', el), cnt = $('.cnt', el), faces = $('.faces', el), clk = $('.qclock', el), cd = $('.qcd', el);
      if (q.sheet) { el.insertAdjacentHTML('beforeend', '<button type="button" class="abs prt" hidden>Print the list</button>'); $('.prt', el).onclick = (e) => { e.stopPropagation(); e.target.blur(); printSheet(q); }; }
      let hold = true, clkT = 0, cdT = [], go = null, last = '';
      const stopClock = () => { clearInterval(clkT); clk.hidden = true; };
      const startClock = () => {
        stopClock(); if (!q.secs || ROOM.phase !== 'open') return;
        const t0 = performance.now(); clk.hidden = false; clk.classList.remove('low');
        const tick = () => { const left = Math.max(0, q.secs - (performance.now() - t0) / 1000);
          $('b', clk).textContent = Math.ceil(left); $('.arc', clk).style.strokeDashoffset = 100 - left / q.secs * 100; clk.classList.toggle('low', left <= 5);
          if (ROOM.q !== q || ROOM.phase !== 'open') stopClock(); else if (!left) { stopClock(); ROOM.open(q, true); } };
        tick(); clkT = setInterval(tick, 100);
      };
      const paint = () => {
        if (hold || ROOM.q !== q) return;
        const all = ROOM.list().length, A = answers(q.qid), rev = ROOM.phase === 'reveal';
        if (q.sheet) $('.prt', el).hidden = !A.length;
        cnt.textContent = rev ? '' : (ROOM.phase === 'locked' ? 'Time\'s up. ' : '') + `${A.length} of ${all} in`;
        if (rev || q.live) faces.innerHTML = '';   // a live wall already shows who's in
        else { const have = new Set($$('img', faces).map((x) => x.dataset.cid)); A.sort((a, b) => a.t - b.t).forEach((a) => { if (!have.has(a.p.cid)) { faces.insertAdjacentHTML('beforeend', face(a.p, 34)); faces.lastElementChild.dataset.cid = a.p.cid; } }); }
        // only redraw the middle when it would change, so nothing flickers while answers come in
        const key = rev ? 'rev' : q.live ? 'live' : 'open';
        if (q.full || q.redraw) { const h = q.draw(A, rev); if (h !== last) body.innerHTML = last = h; return; }
        if (q.live) { const w = $('.wall', body), h = q.draw(A, rev);
          if (!w || last !== key) { body.innerHTML = h; } else { const t = document.createElement('div'); t.innerHTML = h; const nw = t.firstChild; w.style.cssText = nw.style.cssText; w.className = nw.className; const have = new Set($$('.wd', w).map((x) => x.dataset.cid)), want = new Set($$('.wd', nw).map((x) => x.dataset.cid)); $$('.wd', w).forEach((x) => { if (!want.has(x.dataset.cid)) x.remove(); }); $$('.wd', nw).forEach((x) => { if (!have.has(x.dataset.cid)) w.appendChild(x); }); }
          last = key; return; }
        if (last === key) return;
        last = key; body.innerHTML = q.draw(A, rev); if (rev && q.after) q.after(body);
        if (rev && q.scored) {
          const top = A.filter((a) => a.pts > 0).sort((a, b) => b.pts - a.pts).slice(0, 5), f = q.type === 'choice' ? A.filter((a) => a.v === q.ans).sort((a, b) => a.t - b.t)[0] : null;
          body.insertAdjacentHTML('beforeend', `${q.answer ? `<div class="why">${md(q.answer)}</div>` : ''}${L.points && !q.free ? `<div class="tops">${top.map((a) => `<span>${face(a.p, 40)}+${a.pts}</span>`).join('')}${f ? `<span class="fast">⚡ Fastest right answer ${face(f.p, 40)}${esc(f.p.name)} <em>${f.t.toFixed(1)} s</em></span>` : ''}</div>` : ''}`);
        }
      };
      // a word on the wall comes down with a click (a second look never hurts)
      q.paint = paint;
      body.addEventListener('click', (e) => { const w = e.target.closest('.wd'); if (!w || document.documentElement.classList.contains('editing')) return; e.stopPropagation(); (ROOM.done['x-' + q.qid] = ROOM.done['x-' + q.qid] || {})[w.dataset.cid] = 1; ROOM.save(); w.remove(); last = ''; });
      return {
        room: paint,
        enter() { body.style.top = Math.max(q.facts ? 215 : 270, 100 + $('#qp', el).offsetHeight + 28) + 'px'; hold = !ROOM.done[q.qid]; const hr = $('.qhero', el); if (hr) { hr.style.top = body.style.top; if (!hold) hr.remove(); } if (hold) autoSpin(); else { ROOM.open(q); paint(); } },
        leave() { cdT.forEach(clearTimeout); stopClock(); ROOM.close(); },
        next() {
          if (go) { go(); return true; }                               // a click during 3, 2, 1 opens it at once
          if (hold) {
            const hr = $('.qhero', el); if (hr) hr.remove();
            const open = () => { go = null; cdT.forEach(clearTimeout); cd.hidden = true; hold = false; ROOM.open(q); paint(); startClock(); };
            if (reduce) { open(); return true; }
            cd.hidden = false; go = open;
            [3, 2, 1].forEach((k, i) => cdT.push(setTimeout(() => { const b = $('b', cd); b.textContent = k; b.classList.remove('tick'); void b.offsetWidth; b.classList.add('tick'); }, i * 1000)));
            cdT.push(setTimeout(open, 3000)); return true;
          }
          if (ROOM.phase !== 'reveal') { stopClock(); q.at = 0; ROOM.reveal(); paint(); return true; }
          return typeof q.step === 'function' ? q.step(body) : false;
        },
      };
    }

    // the sign-up as one printed page: every date with its name, a line to write in on an open one, and who still needs one
    function printSheet(q) {
      const R = (root.D250_ROSTER || {}).people || {}, nm = (p) => { const r = R[p.char]; return r ? r[0] + ', ' + r[1] : p.name; }, cl = (p) => ((R[p.char] || [])[2] || '').replace(/^AS/, 'AS '), A = answers(q.qid), has = new Set(A.map((a) => a.p.char));
      const day = (o) => Date.parse(o.replace(/ \(.*\)$/, '').replace(/^\w+ /, '') + ' 2027') || 0;
      const rows = q.opts.map((o, i) => [o, i]).sort((a, b) => day(a[0]) - day(b[0])).map(([o, i]) => { const a = A.filter((x) => x.v === i).map((x) => x.p), n = Math.max(a.length, (q.caps || [])[i] || 1); return Array.from({ length: n }, (_, k) => `<tr><td>${k ? '' : esc(o.replace(/ \(.*\)$/, ''))}</td><td>${a[k] ? esc(nm(a[k])) : ''}</td><td>${a[k] ? esc(cl(a[k])) : ''}</td><td></td></tr>`).join(''); }).join('');
      const no = [...new Set(ROOM.list().filter((p) => !has.has(p.char)).map(nm).concat(Object.keys(R).filter((k) => R[k][2] === 'AS300' && !has.has(k)).map((k) => R[k][0] + ', ' + R[k][1])))].sort(), lead = ROOM.done.leader;
      let d = $('#sheet'); if (!d) { d = document.createElement('div'); d.id = 'sheet'; document.body.appendChild(d); }
      d.innerHTML = `<h1>${esc(q.sheet.title)}</h1><p>${esc(q.sheet.sub)}${lead && lead.name ? ' · Class Leader: ' + esc(lead.name) : ''}</p><table><thead><tr><th>Date</th><th>Name</th><th>Class</th><th>Topic</th></tr></thead><tbody>${rows}</tbody></table>${no.length ? `<p><b>No date yet (${no.length}):</b> ${no.map(esc).join('; ')}</p>` : ''}${ROOM.list().some((p) => p.bot) ? '<p><b>Practice copy: test players are in this list.</b></p>' : ''}`;
      window.print();
    }

    // ====================================================================== ready-made slides
    let PARTS = [], SL = [], RANKS = [];
    const rankOf = (pts) => RANKS.filter((r) => pts >= r.at).pop() || RANKS[0];
    const insig = (r, h) => `<span class="insw"><i class="ins" style="height:${h}px;width:${h * r.ar}px;background-image:url('${r.file}')"></i></span>`;
    // parts with data-c build one per click; data-until="n" fades a part out on click n
    const clicky = (el) => {
      const ps = $$('[data-c]', el), us = $$('[data-until]', el), last = Math.max(0, ...ps.map((p) => +p.dataset.c), ...us.map((p) => +p.dataset.until)); let k = 0;
      const show = () => { ps.forEach((p) => p.classList.toggle('on', +p.dataset.c <= k)); us.forEach((p) => p.classList.toggle('gone', +p.dataset.until <= k)); };
      show(); return { next() { if (k >= last) return false; k++; show(); return true; }, get step() { return k; } };
    };
    const S = {
      ask, answers, top, runoff, face, esc, md, svg, clicky, room: ROOM,
      game(g) { ROOM.g = g; ROOM.push(); engage(); },
      confetti(el) { const d = document.createElement('div'); d.className = 'confetti'; d.innerHTML = bits(); el.appendChild(d); setTimeout(() => d.remove(), 4200); },
      phones(id) { ROOM.x = id || null; ROOM.push(); ROOM.changed(); },
      slide: (id, o) => ({ id, explore: o.explore, notes: o.notes, spin: o.spin, task: o.task, build(el) { el.innerHTML = (o.kicker || o.title ? lines(o.kicker, o.title) : '') + ((typeof o.html === 'function' ? o.html() : o.html) || ''); return o.build ? o.build(el, S) || clicky(el) : clicky(el); } }),
      // the last slide of every lesson: what's next, then the discussion post schedule (post = the number of the one coming due). A Monday lesson has no post: give it think = [question, line under it] instead
      next: (o) => ({ id: 'next', mine: true, notes: o.notes || 'Then take questions.', build(el) {
        el.innerHTML = `<div class="abs k in" style="left:90px;top:62px">Before you go</div><div class="abs nxt"><p class="huge in" style="--d:.1;margin:0">Next time:<br><b>${esc(o.lesson)}</b></p><p class="sub in" style="--d:.2">${esc(o.when)}</p>${(o.due || []).map((t, i) => `<p class="in" style="--d:${0.3 + i * 0.1}">${md(t)}</p>`).join('')}</div>
          ${o.think ? `<div class="abs posts think in" style="--d:.4"><h3>Something to think about</h3><p class="q">${md(o.think[0])}</p>${o.think[1] ? `<p>${md(o.think[1])}</p>` : ''}</div>` : `<div class="abs posts in" style="--d:.4"><h3>Discussion posts</h3><ol>${POSTS.map((d, i) => `<li class="${i + 1 === o.post ? 'on' : o.post && i + 1 < o.post ? 'past' : ''}"><b>#${i + 1}</b>${d}</li>`).join('')}</ol><p>Due 2200 Sunday on Canvas.<br>1 point each. Late posts receive a 50% reduction.</p></div>`}`; return clicky(el);
      } }),
      beats: (id, o) => ({ id, explore: o.explore, notes: o.notes, spin: o.spin, build(el) {
        const at = [], tabs = []; o.beats.forEach((b) => { if (b[0] !== tabs[tabs.length - 1]) tabs.push(b[0]); at.push(tabs.length - 1); }); // beats in a row with the same name share one pill
        el.innerHTML = lines(o.kicker, o.title) + `<div class="abs btdots">${tabs.map((t) => `<i>${esc(t)}</i>`).join('')}</div>` + o.beats.map((b) => `<div class="abs beat">${b[1]}</div>`).join('');
        const bs = $$('.beat', el), ds = $$('.btdots i', el), sub = bs.map(clicky); let k = 0;
        const show = () => { bs.forEach((b, i) => b.classList.toggle('on', i === k)); ds.forEach((d, i) => { d.classList.toggle('on', i === at[k]); d.classList.toggle('done', i < at[k]); }); }; show();
        return { next() { if (sub[k].next()) return true; if (k >= bs.length - 1) return false; k++; show(); return true; } };
      } }),
      join: () => ({ id: 'join', notes: 'Everyone scans the code and joins as themselves. Late joiners can come in any time.', build(el) {
        const qr = joinQr();
        const ST = [['<rect x="6.5" y="2" width="11" height="20" rx="2"/><path d="M9.5 6.5h2v2h-2zM12.5 6.5h2v2h-2zM9.5 9.5h2v2h-2zM13.5 11h1M10.5 18.5h3"/>', 'Scan the code', 'Or go to the address above and type the room code.'],
          ['<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>', 'Sign in', 'Your Storm HQ name and PIN. No account? Continue as guest.'],
          ['<rect x="2" y="4" width="20" height="13" rx="1.5"/><path d="M8 21h8M12 17v4M8.5 10.5l2.5 2.5 4.5-4.5"/>', 'Watch the screen', 'Questions show up on your phone as we go.']];
        el.innerHTML = `<div class="abs in qrbox" style="left:80px;top:90px;--d:.1">${qr}</div>
          <div class="abs in" style="left:560px;top:58px;--d:.2"><div style="font:800 34px var(--font);margin-bottom:12px">AFAS 3420 - ${esc(LN)}</div><div class="k">Room code</div><div class="code">${ROOM.code}</div>
            <div class="lab" style="font-size:24px;margin-top:8px">${esc(joinShort())}</div></div>
          <ol class="abs jsteps" style="left:560px;top:360px;width:980px">${ST.map(([ic, t, d], i) => `<li class="in" style="--d:${0.3 + i * 0.15}"><i>${i + 1}</i>${svg(ic, 72)}<b>${t}</b><span>${d}</span></li>`).join('')}</ol>
          <div class="abs in" style="left:560px;top:614px;width:980px;--d:.35"><div class="k" id="jn"></div><div class="crew" id="crew"></div></div>
          <div class="abs in" style="left:80px;top:570px;width:440px;--d:.5;display:flex;flex-direction:column;align-items:flex-start;gap:10px">
            <button type="button" class="pillbtn" id="bots"></button><button type="button" class="pillbtn" id="rst">Start over with a new room</button></div>`;
        const seen = new Set();
        const paint = () => { const P = ROOM.list().sort((a, b) => a.joined - b.joined), n = P.length, c = $('#crew', el);
          $('#jn', el).textContent = 'Joined: ' + n; c.classList.toggle('many', n > 9 && n <= 16); c.classList.toggle('lots', n > 16);
          c.innerHTML = P.map((p) => `<div class="mate${seen.has(p.cid) ? '' : ' new'}">${face(p, n > 16 ? 48 : n > 9 ? 60 : 80)}<span>${esc(p.name)}</span></div>`).join(''); P.forEach((p) => seen.add(p.cid));
          $('#bots', el).textContent = Object.values(ROOM.players).some((p) => p.bot) ? 'Remove test players' : 'Add test players'; };
        $('#bots', el).onclick = (e) => { e.currentTarget.blur(); if (Object.values(ROOM.players).some((p) => p.bot)) ROOM.removeBots(); else ROOM.addBots(24); };
        let armed = 0; $('#rst', el).onclick = (e) => { const b = e.currentTarget; b.blur(); if (Date.now() - armed < 3000) ROOM.startOver(); else { armed = Date.now(); b.textContent = 'Press again to clear the room'; } };
        return { enter: paint, room: paint };
      } }),
      rules: () => ({ id: 'rules', notes: 'Quick one. Point out the room code for anyone still joining.', build(el) {
        const IT = [L.points ? ['<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>', 'Right and fast scores the most', L.stakes || 'You get 30 seconds on most questions.'] : ['<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', 'Your answers shape the lesson', L.stakes || 'What you say now shows up on later slides.'],
          ['<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>', L.points ? 'Some have no right answer' : 'Most questions have no right answer', 'There will be time to discuss as a class.'],
          ['<path d="M7 2h10v20H7zM11 18h2"/>', 'One phone or laptop for each student', 'For questions: select your choice then press Lock it in.']];
        el.innerHTML = `<h1 class="abs in" style="left:110px;top:70px;font-size:58px;--d:.1">Rules</h1><ol class="abs top3" style="left:110px;top:180px;width:1380px">${IT.map(([ic, a, b], i) => `<li class="in" style="--d:${0.3 + i * 0.25}"><i>${i + 1}</i>${svg(ic, 64)}<div><b>${esc(a)}</b><span>${esc(b)}</span></div></li>`).join('')}</ol>
          <div class="abs in lab" style="left:110px;top:780px;font-size:24px;--d:1.1">Still need to join? Room code <b style="color:var(--gold)">${ROOM.code}</b></div>`;
        return {};
      } }),
      title: () => ({ id: 'title', notes: '', build(el) {
        el.innerHTML = `<div class="abs in" style="left:110px;top:270px;width:800px;--d:.05"><div class="k">AFAS 3420${L.no ? ' - Lesson ' + L.no : ''}</div></div><h1 class="abs in" style="left:110px;top:318px;width:860px;font-size:104px;--d:.15;text-wrap:balance">${esc(L.name)}</h1>
          <div class="abs in lab" style="left:110px;top:700px;font-size:28px;--d:.35">Captain Russell · Det 250 · Spring 2027</div>`;
        return {};
      } }),
      objectives: (n) => ({ id: 'objectives' + (n ? n + 1 : ''), notes: 'The wheel picks someone to read them out loud.', spin: 'Read the objectives out loud.', task: 'Read the objectives', build(el) {
        const O = n == null ? L.objectives : [L.objectives[n]], one = O.length === 1;
        el.innerHTML = lines('Today', O.length > 1 ? 'Lesson Objectives' : 'Lesson Objective' + (n == null ? '' : ` ${n + 1} of ${L.objectives.length}`)) + `<div class="abs objs" style="left:90px;top:190px;width:1420px;height:${one ? 560 : 640}px;grid-template-rows:${O.map((o) => Math.max(o.sob.length, 1.4) + 'fr').join(' ')};${one ? '--lo:38px;--sob:32px' : ''}">
          ${O.map((o, i) => `<div class="o in" style="--d:${0.2 + i * 0.2}"><div class="lo"><em>${esc(o.kind)} objective</em><p>${esc(o.text)}</p></div><ul class="sob">${o.sob.map((s, k) => `<li><i>${k + 1}</i>${esc(s)}</li>`).join('')}</ul></div>`).join('')}</div>`;
        return { enter: autoSpin };
      } }),
      recap: (n) => ({ id: 'answers' + (n ? n + 1 : ''), notes: 'Ask the class first. Each click shows one short answer.', spin: 'How would you answer this one?', task: 'Answer it', build(el) {
        const O = n == null ? L.objectives : [L.objectives[n]], one = O.length === 1; let c = 0; const an = (t) => (t ? `<span class="an" data-c="${++c}">${md(t)}</span>` : '');
        el.innerHTML = lines('What we covered', O.length > 1 ? 'Lesson Objectives' : 'Lesson Objective' + (n == null ? '' : ` ${n + 1} of ${L.objectives.length}`)) + `<div class="abs objs rcp" style="left:90px;top:190px;width:1420px;height:${one ? 600 : 640}px;grid-template-rows:${O.map((o) => Math.max(o.sob.length, 1.4) + 'fr').join(' ')};${one ? '--lo:36px;--sob:28px' : ''}">
          ${O.map((o, i) => `<div class="o in" style="--d:${0.2 + i * 0.2}"><div class="lo"><em>${esc(o.kind)} objective</em><p>${esc(o.text)}</p>${an(o.is)}</div><ul class="sob">${o.sob.map((s, k) => `<li><i>${k + 1}</i><div>${esc(s)}${an((o.ans || [])[k])}</div></li>`).join('')}</ul></div>`).join('')}</div>`;
        return clicky(el);
      } }),
      overview: () => ({ id: 'overview', notes: 'One line on each part.', build: (el) => agenda(el, 'Overview', 'What we\'ll cover', 'line') }),
      summary: () => ({ id: 'summary', notes: 'One line on each part, then questions.', build: (el) => agenda(el, 'Summary', 'What to take with you', 'take') }),
      scoreboard: (id) => ({ id: id || 'board', notes: '', build(el) {
        el.innerHTML = `<h1 class="abs in sbhead" style="left:90px;top:70px;--d:.05">Scoreboard</h1><div class="abs ladder in" style="left:1180px;top:200px;width:330px;--d:.3">${RANKS.slice().reverse().map((r) => `<div>${insig(r, 28)}<span>${r.rank}</span><em>${r.at.toLocaleString()}</em></div>`).join('')}</div><div class="abs board" style="left:90px;top:200px;width:1050px"></div>`;
        const P = ROOM.list().sort((a, b) => (b.score || 0) - (a.score || 0)), mx = Math.max(1, ...P.map((p) => p.score || 0));
        $('.board', el).innerHTML = P.slice(0, 10).map((p, i) => `<div class="row" style="--dl:${i * 0.08}s"><b class="n">${i + 1}</b>${face(p, 44)}<span class="nm">${esc(p.name)}</span>${insig(rankOf(p.score || 0), 32)}<span class="bar"><i style="--w:${(p.score || 0) / mx * 100}%"></i></span><span class="pts">${(p.score || 0).toLocaleString()}</span></div>`).join('') || '<div class="lab">Nobody has joined yet.</div>';
        return {};
      } }),
      final: () => ({ id: 'final', notes: 'Tenth to fourth come in by themselves. Each click then reveals third, second and the winner.', build(el) {
        el.innerHTML = lines('Scoreboard', 'Final standings') + '<div class="abs board fin" style="left:90px;top:190px;width:1420px"></div><div class="confetti"></div>';
        const b = $('.board', el), P = ROOM.list().sort((x, y) => (y.score || 0) - (x.score || 0)).slice(0, 10), top = Math.min(3, P.length); let k = 0;
        const row = (p, i) => { const r = rankOf(p.score || 0); return `<b class="n">${i + 1}</b>${face(p, 44)}<span class="nm">${esc(p.name)}</span>${insig(r, 32)}<span class="rk">${r.rank}</span><span class="pts">${(p.score || 0).toLocaleString()}</span>`; };
        b.innerHTML = P.map((p, i) => (i < top ? `<div class="row sh"><b class="n">${i + 1}</b><span class="sil"></span><span class="nm">? ? ?</span></div>` : `<div class="row" style="--dl:${0.4 + (P.length - 1 - i) * 0.5}s">${row(p, i)}</div>`)).join('') || '<div class="lab">Nobody has joined yet.</div>';
        return { next() { if (k >= top) return false; const i = top - 1 - k++, r = b.children[i]; r.className = 'row up' + (i ? '' : ' champ'); r.innerHTML = row(P[i], i);
          if (!i) $('.confetti', el).innerHTML = bits();
          return true; } };
      } }),
    };
    function agenda(el, k, t, f) {
      const R = PARTS.filter((p) => p[f]);
      el.innerHTML = lines(k, t) + `<ol class="abs agenda" style="left:90px;top:210px;width:1420px;--ah:${Math.min(150, Math.floor(600 / R.length) - 14)}px">${R.map((p, i) => `<li class="in" style="--d:${0.25 + i * 0.15}"><i>${i + 1}</i><b>${esc(p.name)}</b><span>${md(p[f])}</span></li>`).join('')}</ol>`;
      return {};
    }

    // ====================================================================== the slide list
    PARTS = L.parts(S);
    PARTS.forEach((p, i) => p.slides.forEach((s) => SL.push(Object.assign({ sec: i }, s))));
    RANKS = CH.ladder(ASKS.reduce((t, q) => t + (q.scored && !q.free ? 1000 : q.part || 0), 0));

    // ====================================================================== presenting
    let cur = -1, api = null, layer = null, sub = 0, autoT = 0, back = false, sweepNow = null;
    function draw(k) {
      const s = SL[k]; clearTimeout(autoT); sub = 0;
      ROOM.x = s.explore || null; ROOM.g = null; ROOM.all = !!s.mine;
      if (api && api.leave) api.leave();
      scene(s.sec, s.id === 'title');
      const old = layer; if (old) { old.classList.remove('on'); setTimeout(() => old.remove(), 460); }
      layer = document.createElement('section'); layer.className = 'layer s-' + s.id; stage.appendChild(layer);
      api = s.build(layer) || {}; void layer.offsetWidth; layer.classList.add('on');
      if (api.enter) api.enter();
      ROOM.push();
      $('#body').innerHTML = md(s.notes || ''); $('#count').textContent = `${k + 1} / ${SL.length}`; $('#prog i').style.width = (k + 1) / SL.length * 100 + '%';
      $$('#tabs button').forEach((b, i) => { const a = SL.findIndex((x) => x.sec === i), n = PARTS[i].slides.length; b.style.setProperty('--p', clamp((k - a + 1) / n, 0, 1)); b.classList.toggle('on', s.sec === i); b.classList.toggle('done', k >= a + n); });
      $('[data-act=prev]').disabled = !k; $('[data-act=next]').disabled = k === SL.length - 1;
      try { history.replaceState(null, '', '#' + (k + 1)); } catch (e) {}
      engage(); if (root.AFASEdit) root.AFASEdit.apply();
    }
    function engage() { const s = SL[cur], e = $('#engage'), t = !s ? '' : s.id === 'join' ? 'Join on your phone' : s.ask && ROOM.phase === 'open' ? 'Answer on your phone' : s.game && !(ROOM.g && ROOM.g.over && ROOM.g.over()) ? 'Play on your phone' : ROOM.x && !s.ask ? 'Try it on your phone' : s.mine && Object.keys(ROOM.done).length ? 'Your answers are on your phone' : ''; e.hidden = !t; if (t && e.dataset.t !== t) { e.dataset.t = t; e.innerHTML = svg('<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M10.5 18.5h3"/>', 24) + `<span>${t}</span>`; } }
    ROOM.listeners.push(() => { if (api && api.room) api.room(); engage(); badge(); });
    const badge = () => { $('#roomBadge').innerHTML = `<i class="${ROOM.status}"></i>Room <b>${ROOM.code}</b> · ${ROOM.list().length} joined`; };
    function sweep(sec, then) {
      if (reduce) { then(); return; }
      const band = document.createElement('div'); band.className = 'sweep'; band.innerHTML = `<i></i><b><em>PART ${sec}</em><span>${esc(PARTS[sec].sweep || PARTS[sec].name)}</span></b><i></i>`; $('#view').appendChild(band);
      const W = $('#view').clientWidth, a = band.animate([{ transform: `translateX(${W}px) skewX(-12deg)` }, { transform: `translateX(${-W * 0.2}px) skewX(-12deg)`, offset: 0.25 }, { transform: `translateX(${-W * 0.22}px) skewX(-12deg)`, offset: 0.75 }, { transform: `translateX(${-W * 1.6}px) skewX(-12deg)` }], { duration: 2400, easing: 'cubic-bezier(.45,0,.35,1)' });
      let did = false; const fire = () => { if (!did) { did = true; sweepNow = null; then(); } };
      const t = setTimeout(fire, 1100); sweepNow = () => { clearTimeout(t); fire(); a.finish(); }; a.onfinish = () => band.remove();
    }
    function go(k, fwd) { k = clamp(k, 0, SL.length - 1); if (k === cur) return; const from = cur; cur = k; if (fwd && from >= 0 && k === from + 1 && SL[k].sec !== SL[from].sec) sweep(SL[k].sec, () => draw(k)); else draw(k); }
    // a fast click finishes whatever is still moving, so the next click never waits on it
    function finish() { stage.getAnimations({ subtree: true }).forEach((a) => { try { if (isFinite(a.effect.getComputedTiming().endTime)) a.finish(); } catch (e) {} }); }
    function next() { if (sweepNow) { sweepNow(); return; } finish(); if (api && api.next && api.next()) { sub++; return; } go(cur + 1, true); }
    // Back undoes a slide's own clicks first, and lands on the last click of the slide before; phone activities don't rewind
    function seek(n) { back = true; draw(cur); if (!SL[cur].ask && !SL[cur].game) { let i = 0; while ((n < 0 || i < n) && i < 60 && api.next && api.next()) i++; sub = i; } back = false; finish(); }
    function prev() { if (sweepNow) sweepNow(); if (sub > 0 && !SL[cur].ask && !SL[cur].game) { seek(sub - 1); return; } if (cur > 0) { cur--; seek(-1); } }
    function autoSpin() { clearTimeout(autoT); if (back) return; const k = cur; autoT = setTimeout(() => { if (cur === k && ROOM.list().length) spin(); }, 900); }

    // ---- the wheel: nobody is picked twice until everyone has had a turn
    const pop = $('#spinPop'), cv = $('canvas', pop), who = $('.spinwho', pop); let rot = 0, spinning = false, hideT = 0;
    function spin() {
      if (spinning) return; clearTimeout(hideT); pop.hidden = false; pop.classList.remove('out');
      const all = ROOM.list().sort((a, b) => a.name.localeCompare(b.name));
      if (!all.length) { D250Wheel.draw(cv, { labels: [], empty: 'Nobody yet' }); who.innerHTML = '<b>Nobody has joined yet.</b>'; hideT = setTimeout(closeSpin, 2500); return; }
      let P = all.filter((p) => !ROOM.spoken.includes(p.cid)); if (!P.length) { ROOM.spoken = []; P = all; }
      const labels = P.map((p) => p.name), pick = rnd(P.length), s = SL[cur], at = cur; spinning = true; who.innerHTML = '<span>Spinning…</span>';
      D250Wheel.spin({ n: P.length, pick, from: rot, dur: reduce ? 0 : 1000, onFrame(r) { D250Wheel.draw(cv, { labels, rot: r, hi: null }); }, onDone(r) {
        rot = r; spinning = false; const p = P[pick]; ROOM.spoken.push(p.cid); ROOM.save(); D250Wheel.draw(cv, { labels, rot: r, hi: pick });
        who.innerHTML = `${face(p, 64)}<b>${esc(p.name)}</b>${s.spin ? `<span>${esc(s.spin)}</span>` : ''}`; hideT = setTimeout(closeSpin, 1000);
        if (cur === at) { $$('.spk', layer).forEach((n) => n.remove()); layer.insertAdjacentHTML('beforeend', `<div class="spk">${face(p, 50)}<span><em>${esc(s.task || 'Your turn')}</em><b>${esc(p.name)}</b></span></div>`); }
      } });
    }
    function closeSpin() { if (spinning) return; clearTimeout(hideT); pop.classList.add('out'); setTimeout(() => { if (pop.classList.contains('out')) pop.hidden = true; }, 400); }
    pop.onclick = closeSpin;

    // ---- clicks, keys, fit
    stage.addEventListener('click', (e) => { if (!e.target.closest('input, button, select, textarea, a, label, [data-stay]')) next(); });
    $('#tabs').innerHTML = PARTS.map((p, i) => `<button type="button" data-sec="${i}" title="${esc(p.name)}"><b>${i}</b><span>${esc(p.name)}</span><i></i></button>`).join('');
    $('#tabs').onclick = (e) => { const b = e.target.closest('button'); if (b) { b.blur(); go(SL.findIndex((s) => s.sec === +b.dataset.sec)); } };
    const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => {}); };
    const help = () => { $('#help').hidden = !$('#help').hidden; };
    // the room code in the bar opens the QR code and a link to copy, for late joiners (Captain Russell, 29 Dec 2026)
    const rp = $('#roomPop'), rl = $('#roomLink'), cp = $('.go', rp); let cpT = 0;
    const joined = () => { const n = ROOM.list().length; $('.n', rp).textContent = n + ' joined'; };
    const room = () => {
      if (!rp.hidden) { rp.hidden = true; return; }
      $('.qrbox', rp).innerHTML = joinQr(); $('.code', rp).textContent = ROOM.code; $('.lab', rp).textContent = joinShort(); rl.value = ROOM.joinUrl().replace('afas-3420/join/', 'join/'); cp.textContent = 'Copy link'; joined(); rp.hidden = false;
    };
    const copy = async () => {
      let ok = false; try { await navigator.clipboard.writeText(rl.value); ok = true; } catch (e) { rl.select(); try { ok = document.execCommand('copy'); } catch (e2) {} }
      if (!ok) rl.select(); cp.textContent = ok ? 'Copied' : 'Press Ctrl+C'; clearTimeout(cpT); cpT = setTimeout(() => { cp.textContent = 'Copy link'; }, 2000);
    };
    rl.onfocus = () => rl.select(); rp.onclick = (e) => { if (e.target === rp) rp.hidden = true; }; ROOM.listeners.push(joined);
    document.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (!b) return; b.blur(); ({ next, prev, full, help, spin, room, copy, edit: () => root.AFASEdit && root.AFASEdit.toggle() })[b.dataset.act](); });
    $('#blank').onclick = () => { $('#blank').hidden = true; };
    addEventListener('keydown', (e) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.target.closest('#afedit, input:not([type=range]), textarea')) return;
      const k = e.key.toLowerCase();
      if (!rp.hidden) { if ((k === 'enter' || k === ' ') && e.target.closest('#roomPop button')) return; rp.hidden = true; if (k === 'escape' || k === 'j') { e.preventDefault(); return; } }   // a clicker closes the window and moves on
      if (!$('#blank').hidden) { e.preventDefault(); $('#blank').hidden = true; return; }
      if (k === 'escape') { $('#help').hidden = true; closeSpin(); return; }
      if (['arrowright', 'pagedown', ' ', 'n', 'enter'].includes(k)) { e.preventDefault(); next(); } else if (['arrowleft', 'pageup', 'p', 'backspace'].includes(k)) { e.preventDefault(); prev(); }
      else if (k === 'home') go(0); else if (k === 'end') go(SL.length - 1); else if (k === 'r') draw(cur); else if (k === 'f') full(); else if (k === 'b' || k === '.') $('#blank').hidden = false;
      else if (k === 'h' || k === '?') help(); else if (k === 'w') spin(); else if (k === 'j') room(); else if (k === 'c') { document.documentElement.classList.toggle('notes'); fit(); } else if (k === 'e' && root.AFASEdit) { e.preventDefault(); root.AFASEdit.toggle(); }
    });
    function fit() { const v = $('#view'), pad = innerWidth < 700 ? 6 : 14, s = Math.min((v.clientWidth - pad * 2) / 1600, (v.clientHeight - pad * 2) / 900); stage.style.transform = `translate(-50%, -50%) scale(${s})`; }
    addEventListener('resize', fit); fit();
    addEventListener('hashchange', () => { const n = parseInt(location.hash.slice(1), 10); if (n && n - 1 !== cur) go(n - 1); });
    root.AFASDeck = { S, id: L.id, name: L.name, stage, esc, slideId: () => SL[cur] && SL[cur].id, num: () => cur + 1, room: ROOM, go, next, prev, slides: SL };
    ROOM.start(); badge(); go((parseInt(location.hash.slice(1), 10) || 1) - 1);
    if (root.AFASEdit) root.AFASEdit.start(root.AFASDeck);
  }

  // Spring 2027 discussion posts, each due the Sunday before the week the syllabus lists it under (Captain Russell, 29 Dec 2026)
  const POSTS = ['24 January', '31 January', '7 February', '14 February', '21 February', '28 February', '7 March', '14 March', '21 March', '28 March'];

  // the backdrop: an Air Force aircraft per part (Captain Russell, 29 Dec 2026), from engine/photos/ (his Storm Front pictures)
  const PHOTOS = ['f22', 'c17', 'hangar', 'tanker', 'b2', 'f35', 'kc46', 'rq4'];
  // art: the lesson's own picture, on the title slide in place of an aircraft (tools/lesson-title-art.mjs draws it)
  function backdrop(stage, list, art) {
    stage.innerHTML = `<div class="photos" aria-hidden="true">${list.map((n) => `<img src="../engine/photos/${n}.webp" alt="">`).join('')}<i></i>${art ? `<img class="ta" src="${art}" alt="">` : ''}<b></b></div>`;
    const el = stage.firstChild, im = [...el.querySelectorAll('img:not(.ta)')]; if (art) el.classList.add('art');
    return (sec, title) => { im.forEach((x, i) => x.classList.toggle('on', i === sec % im.length)); el.classList.toggle('title', !!title); };
  }
  root.AFAS = { lesson };
})(this);
