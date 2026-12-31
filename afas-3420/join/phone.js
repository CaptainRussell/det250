/* The phone side of every AFAS 3420 lesson: join the room, answer whatever the deck has open, and see your points if the lesson keeps score.
 * One screen per kind of activity in ASK below, matching KINDS in ../engine/engine.js. ?cid=<name> with ?local=1 opens
 * several players in one browser for testing.
 * Code organized with help from Claude (Anthropic), Dec 2026. */
(function () {
  'use strict';
  const $ = (s) => document.querySelector(s), $$ = (s) => Array.from(document.querySelectorAll(s));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
  const P = new URLSearchParams(location.search), LOCAL = P.get('local') === '1';
  let code = String(P.get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4), S = null, net = null, status = 'connecting', since = Date.now(), draft = {}, shown = '', lock = null;
  let cid = LOCAL && P.get('cid'); if (!cid) { try { cid = localStorage.getItem('d250-3420-cid'); } catch (e) {} if (!cid) { cid = Math.random().toString(36).slice(2, 12); try { localStorage.setItem('d250-3420-cid', cid); } catch (e) {} } }

  function connect() {
    since = Date.now(); $('#roomLab').textContent = 'Room ' + code;
    net = AFASNet.join(code, cid, { onStatus(s) { status = s; $('#dot').className = 'dot ' + s; if (!S) render(); }, onOpen() { net.send({ t: 'hi' }); },
      onMsg(m) { if (!m || m.t !== 'state') return; const k = JSON.stringify(m); if (k === shown) return;   // a ping never interrupts a tap
        if ((m.q && m.q.qid) !== (S && S.q && S.q.qid)) draft = {}; shown = k; S = m; if (m.lesson) $('#title').textContent = m.lesson; render(); } });
    setTimeout(() => net.send({ t: 'hi' }), 50);
    setInterval(() => { if (!S) render(); }, 5000);
    const awake = () => { if (document.visibilityState === 'visible' && navigator.wakeLock) navigator.wakeLock.request('screen').then((l) => { lock = l; }, () => {}); }; awake(); document.addEventListener('visibilitychange', awake);
  }
  const who = D250Join.make({ chars: AFASChars, send: (m) => net && net.send(m), redraw: () => render() });

  // each kind draws itself from the draft; v() is the answer once it's ready, null until then
  const ASK = {
    choice: { html: (q) => `<div class="opts${q.pics && q.pics.length > 6 ? ' two' : ''}">${q.opts.map((o, i) => `<button data-i="${i}" class="${draft.i === i ? 'on' : ''}">${q.pics && q.pics[i] ? `<img src="${esc(q.pics[i])}" alt="">` : `<i>${'ABCDEF'[i]}</i>`}<span>${esc(o)}${q.jobs ? `<small>${esc(q.jobs[i])}</small>` : ''}</span></button>`).join('')}</div>`, v: () => (draft.i == null ? null : draft.i) },
    slider: { html: (q) => { if (draft.n == null) draft.n = q.start != null ? q.start : q.min; return `<div class="slider">${q.ends ? '' : `<div class="v" id="sv">${draft.n}${esc(q.unit)}</div>`}<input type="range" id="sr" aria-label="Your answer" min="${q.min}" max="${q.max}" step="${q.step}" value="${draft.n}">${q.ends ? `<div class="ends"><span>${esc(q.ends[0])}</span><span>${esc(q.ends[1])}</span></div>` : ''}</div>`; }, v: () => draft.n },
    words: { html: (q) => (q.long ? `<textarea id="wt" maxlength="${q.max}" aria-label="Your answer"></textarea>` : `<input class="name" id="wt" maxlength="${q.max}" autocomplete="off" aria-label="Your answer">`), v: () => (draft.w || '').trim() || null },
    order: { html: (q) => { const o = draft.o = draft.o || []; return `<p>Tap them in order. Tap one again to take it back.</p><div class="opts">${q.mix.map((k) => `<button data-o="${k}" class="${o.includes(k) ? 'on' : ''}"><i>${o.includes(k) ? o.indexOf(k) + 1 : ''}</i><span>${esc(q.items[k])}</span></button>`).join('')}</div>`; }, v: (q) => (draft.o.length === q.items.length ? draft.o : null) },
    sort: { html: (q) => { const s = draft.s = draft.s || q.cards.map(() => null); return q.mix.map((k) => `<div class="call">${q.who ? `<div class="said"><img src="${esc(q.who[k][1])}" alt=""><div class="t"><b>${esc(q.who[k][0])}</b>${esc(q.cards[k])}</div></div>` : `<div class="t">${esc(q.cards[k])}</div>`}<div class="seg">${q.groups.map((g, i) => `<button data-k="${k}" data-g="${i}" class="${s[k] === i ? 'on' : ''}">${esc(g)}</button>`).join('')}</div></div>`).join(''); }, v: () => (draft.s.every((x) => x != null) ? draft.s : null) },
  };
  ASK.signup = { html: (q) => { if (draft.i != null && S.full[draft.i]) draft.i = null; return `<div class="opts two">${q.opts.map((o, i) => `<button data-i="${i}" class="${draft.i === i ? 'on' : ''}"${S.full[i] ? ' disabled' : ''}><span>${esc(o)}</span></button>`).join('')}</div>`; }, v: ASK.choice.v };
  // one card dealt to this phone: read it out, then say which kind it is
  ASK.deal = { html: (q) => { const c = q.cards[S.deal]; return `<div class="call dealt">${c[2] ? `<img src="${esc(c[2])}" alt="">` : ''}<div class="t"><b>${esc(c[1])}</b>${esc(c[0])}</div></div><div class="opts">${q.groups.map((g, i) => `<button data-i="${i}" class="${draft.i === i ? 'on' : ''}"><span>${esc(g)}</span></button>`).join('')}</div>`; }, v: () => (draft.i == null ? null : [S.deal, draft.i]) };
  ASK.pick = { html: (q) => { const o = draft.o = draft.o || [], full = o.length >= q.n, b = (k) => `<button data-o="${k}" class="${o.includes(k) ? 'on' : ''}"${full && !o.includes(k) ? ' disabled' : ''}><i>${o.includes(k) ? o.indexOf(k) + 1 : ''}</i>${q.pics && q.pics[k] ? `<img src="${esc(q.pics[k])}" alt="">` : ''}<span>${esc(q.opts[k])}${q.jobs && q.jobs[k] ? `<small>${esc(q.jobs[k])}</small>` : ''}</span></button>`;
    return `<p>Tap ${q.n}, most important first. ${o.length} of ${q.n} picked.</p>${q.groups ? q.groups.map((g, i) => `<h3 class="gh">${esc(g)}</h3><div class="opts pk">${q.opts.map((_, k) => (q.in[k] === i ? b(k) : '')).join('')}</div>`).join('') : `<div class="opts pk">${q.opts.map((_, k) => b(k)).join('')}</div>`}`; }, v: (q) => (draft.o.length === q.n ? draft.o : null) };
  ASK.rank = { html: (q) => { const o = draft.o = draft.o || [], full = o.length >= q.n;
    return `<p>Tap your top ${q.n}, best first. Tap one again to take it back.</p><div class="opts pk rk">${q.opts.map((t, k) => `<button data-o="${k}" class="${o.includes(k) ? 'on' : ''}"${full && !o.includes(k) ? ' disabled' : ''}>${q.pics[k] ? `<img src="${esc(q.pics[k])}" alt="">` : ''}<span>${esc(t)}</span><i>${o.includes(k) ? o.indexOf(k) + 1 : ''}</i></button>`).join('')}</div>`; }, v: ASK.pick.v };
  ASK.link = { html: (q) => `<input class="name" id="wt" maxlength="${q.max}" autocomplete="off" aria-label="Your answer"><div class="opts" style="margin-top:12px">${q.groups.map((g, i) => `<button data-i="${i}" class="${draft.i === i ? 'on' : ''}"><span>${esc(g)}</span></button>`).join('')}</div>`, v: () => ((draft.w || '').trim() && draft.i != null ? [draft.w.trim(), draft.i] : null) };
  ASK.vote = ASK.choice; ASK.stand = ASK.slider; ASK.rate = ASK.sort;

  // something to look around in on their own: ../<lesson>/explore.js draws it once, and it stays put while the room's news comes in
  const X = window.AFAS_X = {}, xs = {}; let xn = null;
  const load = (src) => new Promise((ok, no) => { const e = document.createElement('script'); e.src = src; e.onload = ok; e.onerror = no; document.head.appendChild(e); });
  function explore(x) {
    if (!/^[a-z0-9-]+$/.test(x.lesson)) return null;
    const dir = '../' + x.lesson + '/', L = xs[x.lesson] = xs[x.lesson] || { nodes: {}, ready: 0 };
    if (!L.ready) { L.ready = 1; load(dir + 'explore.js?v=' + (+x.v || 1)).then(async () => { for (const n of X[x.lesson].needs || []) await load(dir + n); const st = document.createElement('style'); st.textContent = X[x.lesson].css || ''; document.head.appendChild(st); L.ready = 2; render(); }, () => { L.ready = 0; }); }
    if (L.ready < 2 || !X[x.lesson].make[x.id]) return null;
    if (!L.nodes[x.id]) { const d = document.createElement('div'); d.className = 'xp'; X[x.lesson].make[x.id](d, dir); L.nodes[x.id] = d; }
    return L.nodes[x.id];
  }

  // the class leader game (../leader-of-character/leader.js): a crowd of faces, timed here from the moment it shows up
  let gt = { n: 0 }; const seen = {};
  function game(app, g) {
    const bot = `<div class="mebot"><div class="me"><img src="${esc(AFASChars.src(S.me.char))}" alt=""><span>${esc(S.me.name)}</span></div></div>`, msg = (a, b) => { app.innerHTML = `<div class="wait"><div class="big">${a}</div><p>${b}</p></div>${bot}`; };
    if (g.k === 'tb') return tb(app, g, msg, bot);
    if (g.k === 'say') return msg(esc(g.a), g.b ? esc(g.b) : '');
    if (g.k === 'sp') { app.innerHTML = `<h1>You start Team ${g.n}</h1><p>${g.with.length ? 'You have:' : 'Spin the wheel to find out who\'s with you.'}</p>${crew(g.with)}<button class="big-btn spinit" id="sp"${g.busy ? ' disabled' : ''}>${g.busy ? 'Spinning' : 'Spin the wheel'}</button>${bot}`; $('#sp').onclick = () => { $('#sp').disabled = true; net.send({ t: 'g', go: 'spin' }); }; return; }
    if (g.k === 'of') return office(app, g, msg);
    if (g.k === 'em') return inbox(app, g);
    if (g.k === 'cu') return cutdown(app, g);
    if (g.k === 'md') return mood(app, g, bot);
    if (g.k === 'ls') return talk(app, g, bot);
    if (g.k === 'tm') { app.innerHTML = `<h1>You're on Team ${g.n}</h1><p>${g.with.length ? 'Go sit with:' : 'Your teammates are next.'}</p>${crew(g.with)}${bot}`; return; }
    if (g.k === 'bd') return shared(app, g);
    if (g.k === 'wr') return write(app, g, bot);
    if (g.k === 'dc') return decide(app, g);
    if (g.s === 'lobby') gt = { n: 0 };
    if (g.me === 'watch') return msg('Watch the screen', 'You\'re not in the running for class leader.');
    if (g.me === 'leader') return msg('You\'re the class leader', 'Congratulations. Your duties are on the screen.');
    if (g.me === 'safe') return msg('You\'re safe', g.s === 'end' ? esc(g.name) + ' is the class leader.' : 'You found the right face in time. Watch the rest.');
    if (g.s === 'lobby') {
      app.innerHTML = `<h1>Who's the class leader?</h1><div class="info">Each round, Captain Russell names one cadet and shows their photo on the big screen. Tap that cadet's face on your phone, fast. The fastest half is safe. A wrong face keeps you in for the next round.</div>${bot}`;
      (g.pool || []).forEach((k) => { if (!seen[k]) { seen[k] = new Image(); seen[k].src = AFASChars.src(k); } });   // load the faces now, so a slow phone doesn't lose time later
      return;
    }
    if (g.n !== gt.n) gt = { n: g.n };
    if (!g.grid.length || g.s === 'wait') return msg(g.s === 'wait' ? 'You\'re still in' : 'Look at the screen', 'Someone\'s name and photo are coming up next.');
    if (!gt.order) gt.order = g.grid.map((k) => [Math.random(), k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);   // everyone's crowd is in a different order
    const m = g.mine, over = g.s !== 'go', cls = (k) => (k === g.right ? 'ok' : k === gt.pick ? (m ? (m.ms == null ? 'no' : 'ok') : 'on') : '');
    const say = m && m.ms != null ? `Right, in ${(m.ms / 1000).toFixed(2)} seconds` : m && !m.none ? 'Wrong face. You\'re still in.' : over ? 'Out of time. You\'re still in.' : gt.pick ? 'Locked in' : '';
    app.innerHTML = `<div class="order find">Find ${esc(g.name)}</div><div class="crowd" style="--r:${Math.ceil(gt.order.length / 4)}">${gt.order.map((k, i) => `<button data-k="${k}" class="${cls(k)}" aria-label="Face ${i + 1}"${gt.pick || over ? ' disabled' : ''}><img src="${esc(AFASChars.src(k))}" alt=""></button>`).join('')}</div><p class="gsay">${say}</p>${bot}`;
    if (!gt.t0) { gt.t0 = performance.now(); scrollTo(0, 0); }
    $$('.crowd button').forEach((b) => { b.onclick = () => { if (gt.pick) return; gt.pick = b.dataset.k; net.send({ t: 'g', go: 'pick', n: g.n, v: gt.pick, ms: Math.round(performance.now() - gt.t0) }); render(); }; });
  }

  // one busy afternoon (../communication/office-phone.js), loaded the first time it shows up
  let ofs = 0;
  function office(app, g, msg) {
    if (window.AFASOffice) return AFASOffice.phone(app, g, (m) => net.send(m));
    if (!ofs) { ofs = 1; (async () => { const d = '../communication/'; if (!window.SQUADRON) await load('../squadron/squadron.js?v=8'); await load(d + 'office-data.js?v=1'); await load(d + 'office-phone.js?v=1'); render(); })().catch(() => { ofs = 0; }); }
    msg('Getting your desk ready', 'One second.');
  }

  // the incident lead's one override (../leadership/lesson.js)
  let tbi = null;
  function tb(app, g, msg, bot) {
    if (g.st !== 'pick') tbi = null;
    if (g.st === 'done') return msg('Override used', `You picked: ${esc(g.pick)}`);
    if (g.st === 'kept') return msg('Watch the screen', 'You still have your override.');
    if (g.st === 'ask') { app.innerHTML = `<h1>Do you override this vote?</h1><div class="info">You can override one vote tonight. If you do it now, you pick the winner, and it can be any option. If you want to save it, just watch the screen.</div><button class="big-btn" id="tbu">Use my override</button>${bot}`; $('#tbu').onclick = () => net.send({ t: 'g', go: 'tb' }); return; }
    app.innerHTML = `<h1>Pick the winner</h1><div class="opts">${g.opts.map((o, i) => `<button data-tb="${i}" class="${i === tbi ? 'on' : ''}"><span style="flex:1">${esc(o)}</span><small>${g.c[i]} vote${g.c[i] === 1 ? '' : 's'}</small></button>`).join('')}</div><button class="big-btn" id="tbl"${tbi == null ? ' disabled' : ''}>Lock it in</button>${bot}`;
    $$('[data-tb]').forEach((b) => { b.onclick = () => { tbi = +b.dataset.tb; render(); }; }); $('#tbl').onclick = () => { if (tbi != null) net.send({ t: 'g', go: 'tb', v: tbi }); };
  }

  // lesson 3, read the mood: one phone says the line in the mood it shows, and everyone else guesses
  const MOOD = { angry: '<path d="M27 38l16 8M73 38l-16 8M34 72q16-14 32 0"/>', nervous: '<path d="M28 42q7-7 14-3M72 42q-7-7-14-3M32 68q6-7 12 0t12 0 12 0"/>', bored: '<path d="M27 42h16M57 42h16M34 68h32"/>', excited: '<path d="M27 40q8-10 16 0M57 40q8-10 16 0M30 60q20 28 40 0z"/>', 'worn out': '<path d="M27 40l16 6M73 40l-16 6M28 55q7 5 14 0M58 55q7 5 14 0M36 74q14-8 28 0"/>' };
  const mface = (m) => `<svg class="mf" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="50" cy="50" r="44"/>${MOOD[m]}${m === 'worn out' ? '' : '<path d="M35 53v.1M65 53v.1" stroke-width="9"/>'}</svg>`;
  function mood(app, g, bot) {
    if (g.me === 'read') { app.innerHTML = `<h1>${g.over ? 'You were' : 'Say it like you\'re'} ${esc(g.mood)}</h1><div class="moodme">${mface(g.mood)}</div><div class="info msgin">“${esc(g.line)}”</div><p class="gsay">${g.over ? '' : 'Say it out loud, just those words. Don\'t tell anyone the mood.'}</p>${bot}`; return; }
    app.innerHTML = `<h1>${g.over ? 'It was ' + esc(g.mood) : 'How does ' + esc(g.who) + ' feel?'}</h1><div class="moods">${g.all.map((m) => `<button data-m="${m}" class="${g.over && m === g.mood ? 'ok' : m === g.mine ? (g.over ? 'no' : 'on') : ''}"${g.over ? ' disabled' : ''}>${mface(m)}<span>${m[0].toUpperCase() + m.slice(1)}</span></button>`).join('')}</div>${bot}`;
    $$('[data-m]').forEach((b) => { b.onclick = () => net.send({ t: 'g', go: 'mood', v: b.dataset.m }); });
  }
  // lesson 3, the listening rounds: a card to talk from, or what to listen for
  const crew = (a) => `<div class="meet">${a.map((p) => `<span><img src="${esc(AFASChars.src(p[0]))}" alt=""><em>${esc(p[1])}${p[2] ? `<small>${esc(p[2])}</small>` : ''}</em></span>`).join('')}</div>`;
  function talk(app, g, bot) {
    if (g.me === 'card') { app.innerHTML = `<h1>You're ${esc(g.name)}</h1><p>Find:</p>${crew(g.with)}<div class="card3"><img src="${esc(g.pic)}" alt=""><div><small>Start with this</small><b>“${esc(g.first)}”</b></div></div><div class="info"><small>What's really going on</small>${esc(g.real)}</div><p class="gsay">Only say this part if they've earned it. If they talk over you or fix it too fast, keep it to yourself.</p>${bot}`; return; }
    app.innerHTML = `<h1>You're Capt Mercer</h1><p>Find:</p>${crew(g.with)}<div class="info">They'll play ${esc(g.name)}. Ask how the new schedule is going to work for them, then listen. Your team needs what they tell you.</div><div class="rasa">${[['Receive', 'Phone down. Look at them.'], ['Appreciate', 'Nod. “Okay.” “Tell me more.”'], ['Summarize', '“So what you\'re saying is…”'], ['Ask', 'Ask about what they just said.']].map(([a, b]) => `<p><b>${a}</b>${b}</p>`).join('')}</div>${bot}`;
  }
  // lesson 3's team jobs (../communication/teams.js). A teammate's change only updates what changed, so nobody loses their place or an open list
  let bk = '';
  function shared(app, g) {
    const box = $('#bd');
    if (!box || bk !== g.key) { bk = g.key;
      app.innerHTML = `<h1>${esc(g.ask)}</h1><p>Everyone on Team ${g.n} is filling in this same list.</p><div id="bd">${g.rows.map((r, i) => `<div class="bdr">${r[0] ? `<img src="${esc(r[0])}" alt="">` : ''}<div>${r[1] ? `<b>${esc(r[1])}</b>` : ''}${r[2] ? `<p>${esc(r[2])}</p>` : ''}<select data-r="${i}" aria-label="${esc(r[1] || r[2])}"><option value="-1">Not sure yet</option>${g.opts.map((o, j) => `<option value="${j}">${esc(o)}</option>`).join('')}</select></div></div>`).join('')}</div>`;
      $$('#bd select').forEach((s) => { s.onchange = () => { s.classList.toggle('on', s.value >= 0); net.send({ t: 'g', go: 'bd', r: +s.dataset.r, v: +s.value }); }; }); scrollTo(0, 0); }
    $$('#bd select').forEach((s, i) => { if (+s.value !== g.v[i]) s.value = g.v[i]; s.classList.toggle('on', g.v[i] >= 0); });
  }
  // Capt Mercer's inbox (../communication/emails.js): your email, and two questions about somebody else's
  let ek = '', uk = '';
  function inbox(app, g) {
    if (!$('#em') || ek !== g.key) { ek = g.key;
      app.innerHTML = `<h1>Your two questions</h1><p>The answers are in a teammate's email. Ask out loud.</p><div id="em">${g.qs.map((q) => `<div class="bdr"><img src="${esc(q[1])}" alt=""><div><p>${esc(q[2])}</p><select data-q="${q[0]}" aria-label="${esc(q[2])}"><option value="-1">Not yet</option>${q[3].map((o, j) => `<option value="${j}">${esc(o)}</option>`).join('')}</select></div></div>`).join('')}</div><h2 class="gh">Your email${g.mails.length > 1 ? 's' : ''}</h2><p class="small2">Today is ${esc(g.now)}.</p>${g.mails.map((m) => `<article class="eml"><header><img src="${esc(m[0])}" alt=""><div><b>${esc(m[2])}</b><span>${esc(m[1])} · ${esc(m[3])}</span></div></header>${m[4].map((p) => `<p>${esc(p)}</p>`).join('')}</article>`).join('')}`;
      $$('#em select').forEach((s) => { s.onchange = () => { s.classList.toggle('on', s.value >= 0); net.send({ t: 'g', go: 'em', q: +s.dataset.q, v: +s.value }); }; }); scrollTo(0, 0); }
    $$('#em select').forEach((s, i) => { if (+s.value !== g.qs[i][4]) s.value = g.qs[i][4]; s.classList.toggle('on', g.qs[i][4] >= 0); });
  }
  // the long email: cross out your own sentences, and watch your team's
  function cutdown(app, g) {
    if (!$('#cu') || uk !== g.key) { uk = g.key;
      app.innerHTML = `<div class="cuw"><b></b><span>words left<small>Team ${g.n} needs ${g.goal} or fewer</small></span></div><p>Tap one of your sentences to cross it out. The gray ones belong to your teammates.</p><div id="cu">${g.lines.map((l, i) => `<button type="button" data-u="${i}"${g.mine[i] ? '' : ' disabled'}>${esc(l)}</button>`).join('')}</div>`;
      $$('#cu button').forEach((b) => { b.onclick = () => { const v = b.classList.toggle('cut') ? 1 : 0; net.send({ t: 'g', go: 'cu', i: +b.dataset.u, v }); }; }); scrollTo(0, 0); }
    $$('#cu button').forEach((b, i) => { b.classList.toggle('cut', g.cut.includes(i)); b.setAttribute('aria-pressed', g.cut.includes(i)); });
    $('.cuw b').textContent = g.words; $('.cuw').classList.toggle('ok', g.words <= g.goal);
  }
  let wk = '';
  function write(app, g, bot) {
    const k = g.n + ':' + g.mine.map((m) => m[0]).join();
    if (!$('#wr') || wk !== k) { wk = k;
      app.innerHTML = `<h1>Write your line</h1>${g.mine.map((m) => `<div class="info"><small>${esc(m[1])}</small>${esc(m[2])}</div><textarea data-p="${m[0]}" maxlength="140" aria-label="${esc(m[1])}"></textarea>`).join('')}<h2 class="gh">Team ${g.n}'s message</h2><div id="wr"></div>${bot}`;
      $$('[data-p]').forEach((t, i) => { let w = 0; t.value = g.mine[i][3]; t.oninput = () => { clearTimeout(w); w = setTimeout(() => net.send({ t: 'g', go: 'wr', p: +t.dataset.p, v: t.value }), 500); }; }); scrollTo(0, 0); }
    $('#wr').innerHTML = g.all.map((a) => `<p class="wl${a[3] ? ' me2' : ''}"><small>${esc(a[0])} · ${a[3] ? 'you' : esc(a[2])}</small>${esc(a[1]) || '…'}</p>`).join('');
  }
  let dk = {};
  function decide(app, g) {
    const key = g.id + g.st; if (dk.key !== key) dk = { key, v: g.v == null ? [] : [].concat(g.v), why: g.why || '' };
    const show = g.st === 'show', locked = g.v != null, same = locked && JSON.stringify([].concat(g.v)) === JSON.stringify(dk.v), on = g.me ? dk.v : locked ? [].concat(g.v) : [], edit = g.me && (show || !locked || dk.edit), full = g.pick > 1 && dk.v.length >= g.pick;
    app.innerHTML = `<h1>${md(g.ask)}</h1>${show ? `<p>${g.me ? 'You\'ve heard the other teams. Change it if your team wants to.' : `You've heard the other teams. ${esc(g.lead[1])} can still change your team's pick.`}</p>`
      : `${g.cards.map((c) => `<div class="card3 only"><img src="${esc(c[0])}" alt=""><div><small>Only you heard this from ${esc(c[1])}</small><b>“${esc(c[2])}”</b></div></div>`).join('')}<div class="ld"><img src="${esc(AFASChars.src(g.lead[0]))}" alt=""><span>${g.me ? '<b>You\'re the lead.</b> Ask what everyone heard, then lock one in for Team ' + g.n + '.' : `<b>${esc(g.lead[1])} is the lead.</b> Tell your team what you heard, out loud.`}</span></div>`}
      <div class="opts${g.me ? '' : ' look'}">${g.opts.map((o, i) => `<button data-d="${i}" class="${on.includes(i) ? 'on' : ''}"${!edit || (full && !on.includes(i)) ? ' disabled' : ''}><img src="${esc(g.pics[i])}" alt=""><span>${esc(o)}${g.subs ? `<small>${esc(g.subs[i])}</small>` : ''}</span></button>`).join('')}</div>
      ${edit ? `<input class="name" id="dw" maxlength="70" autocomplete="off" placeholder="Why? A few words" aria-label="Why? A few words"><button class="big-btn" id="dl"${dk.v.length !== g.pick || (show && same) ? ' disabled' : ''}>${show ? (same ? 'Keeping it' : 'Change it') : `Lock it in for Team ${g.n}`}</button>` : `<p class="gsay">${locked ? 'Locked in' : ''}</p>`}${!g.me && !locked && !show ? '<p class="small"><button id="dt">Our lead can\'t do it. Let me lock it in.</button></p>' : ''}`;
    $$('[data-d]').forEach((b) => { b.onclick = () => { const i = +b.dataset.d; if (g.pick > 1) dk.v = dk.v.includes(i) ? dk.v.filter((x) => x !== i) : dk.v.concat(i); else dk.v = [i]; render(); }; });
    const w = $('#dw'); if (w) { w.value = dk.why; w.oninput = () => { dk.why = w.value; }; }
    if ($('#dl')) $('#dl').onclick = () => net.send({ t: 'g', go: 'dc', v: g.pick > 1 ? dk.v : dk.v[0], why: dk.why });
    if ($('#dt')) $('#dt').onclick = () => net.send({ t: 'g', go: 'take' });
  }

  // the end of the lesson: everything this person said, with the right answer where there is one (mine() in ../engine/engine.js)
  function review(app) {
    const right = (t) => `<p class="rt"><small>Right answer</small>${esc(t)}</p>`, ln = (t) => esc(t).replace(/\n/g, '<br>');
    app.innerHTML = `<h1>Your answers today</h1><p>Take a screenshot if you want to keep them.</p>${S.all.map((x) => { const scored = x.ok != null, none = x.a == null;
      return `<section class="rv"><h2>${md(x.p)}</h2>${x.card ? `<p class="cd">“${esc(x.card)}”</p>` : ''}${none ? '<p class="none">You didn\'t answer this one.</p>' : x.rows ? '' : `<p class="${scored ? (x.ok ? 'ok' : 'no') : 'you'}"><small>${scored && x.ok ? 'You got it right' : 'You said'}</small>${ln(x.a)}</p>`}${x.rows ? `<ul>${x.rows.map(([t, a, r]) => `<li class="${x.ok == null ? '' : !r ? 'ok' : none ? '' : 'no'}">${t ? `<span>${esc(t)}</span>` : ''}<div>${a ? `<b>${esc(a)}</b>` : ''}${r ? `<em>${none ? '' : 'Right answer: '}${esc(r)}</em>` : ''}</div></li>`).join('')}</ul>` : x.r != null && !x.ok ? right(x.r) : ''}${x.why ? `<p class="wy">${md(x.why)}</p>` : ''}</section>`; }).join('')}
      <div class="mebot"><div class="me"><img src="${esc(AFASChars.src(S.me.char))}" alt=""><span>${esc(S.me.name)}</span>${S.me.score == null ? '' : `<span class="s">${S.me.score.toLocaleString()}<small>POINTS</small></span>`}</div></div>`;
  }

  function render() {
    const app = $('#app'); if (window.AFASOffice && !(S && S.g && S.g.k === 'of')) AFASOffice.close();
    if (S && window.SQUADRON_PATCH !== S.patch) { window.SQUADRON_PATCH = S.patch; Object.values(xs).forEach((l) => { l.nodes = {}; }); }   // a new patch: draw the portraits again
    if (code.length < 4) {
      app.innerHTML = '<h1>Join the lesson</h1><p>Type the 4-character room code on the screen.</p><input class="code" id="code" maxlength="4" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Room code"><button class="big-btn" id="go">Join</button>';
      const go = () => { const v = $('#code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (v.length === 4) { code = v; connect(); render(); } };
      $('#go').onclick = go; $('#code').onkeydown = (e) => { if (e.key === 'Enter') go(); }; $('#code').focus(); return;
    }
    if (!S) { const slow = Date.now() - since > 15000;
      app.innerHTML = `<div class="wait"><div class="big">${slow ? 'Can\'t reach the room yet' : 'Connecting…'}</div><p>${slow ? 'It keeps trying. Check the room code, then turn Wi-Fi off and use cellular data.' : 'Room ' + esc(code)}</p></div><p class="small"><button id="other">Use a different code</button></p>`;
      $('#other').onclick = () => { location.search = ''; }; return; }
    if (!S.me.char) return who.render(app, S);
    who.reset();
    if (S.g) { xn = null; return game(app, S.g); }
    if (S.all && S.all.length) { xn = null; return review(app); }
    const q = S.q; let h;
    if (q && S.phase === 'open' && S.mine == null) h = `${q.faces && q.faces.length ? `<div class="ask"><h1>${md(q.prompt)}</h1>${q.faces.map((p) => `<img src="${esc(p)}" alt="">`).join('')}</div>` : `<h1>${md(q.prompt)}</h1>`}${q.info ? `<div class="info">${md(q.info).replace(/\n/g, '<br>')}</div>` : ''}${q.key ? `<div class="key">${q.key.map(([a, b]) => `<p><b>${esc(a)}</b>${esc(b)}</p>`).join('')}</div>` : ''}${S.recall ? `<div class="recall"><small>${esc(S.recall[0])}</small>${S.recall[1] ? `<b>${esc(S.recall[1])}</b>` : '<span>You didn\'t send one earlier, so think of one now.</span>'}</div>` : ''}${ASK[q.type].html(q)}<button class="big-btn" id="lock">Lock it in</button>`;
    else if (q && S.phase !== 'reveal') h = `<div class="wait"><div class="big">${S.mine != null ? 'Locked in' : 'Time\'s up'}</div><p>${esc(S.mineText || 'You didn\'t get one in this time.')}</p></div>`;
    else if (q && S.res) h = `<div class="res ${S.res.pts ? 'ok' : S.res.poll ? '' : 'no'}">${S.res.poll && !S.res.pts ? '' : `<div class="p">+${S.res.pts.toLocaleString()}</div>`}<div class="a">${S.res.answered ? '' : 'You didn\'t get one in this time. '}${md(S.res.text)}</div></div>`;
    else h = '<div class="wait"><div class="big">Watch the screen</div><p>Questions show up here as we go.</p></div>';
    const node = S.x && explore(S.x), bot = `<div class="mebot"><div class="me"><img src="${esc(AFASChars.src(S.me.char))}" alt=""><span>${esc(S.me.name)}</span>${S.me.score == null ? '' : `<span class="s">${S.me.score.toLocaleString()}<small>POINTS</small></span>`}</div></div>`;
    const below = node && q && S.phase === 'open' && S.mine == null;
    if (node && !below) { // keep the same piece on the page, so nothing they opened closes; what they answered goes in one line over it
      const top = q ? `<p class="mine">${esc(S.mineText || 'Watch the screen')}</p>` : '';
      if (xn !== node || node.parentNode !== app) { app.innerHTML = `<div id="xtop"></div><div id="xbot"></div>`; app.insertBefore(node, $('#xbot')); scrollTo(0, 0); }
      xn = node; $('#xtop').innerHTML = top; $('#xbot').innerHTML = bot; return;
    }
    xn = null; app.innerHTML = h + (below ? '<div id="below"><h2>Look back before you pick</h2></div>' : '') + bot; if (below) $('#below').append(node);   // the same piece, so what they had open stays open
    if (!q || !$('#lock')) return;
    const K = ASK[q.type], btn = $('#lock'), ready = () => { btn.disabled = K.v(q) == null; }; ready();
    const send = () => { const v = K.v(q); if (v != null) net.send({ t: 'ans', qid: q.qid, v }); };
    btn.onclick = send;
    $$('.opts [data-i]').forEach((b) => { b.onclick = () => { draft.i = +b.dataset.i; render(); }; });
    $$('.opts [data-o]').forEach((b) => { b.onclick = () => { const k = +b.dataset.o; draft.o = draft.o.includes(k) ? draft.o.filter((x) => x !== k) : draft.o.concat(k); render(); }; });
    $$('.seg button').forEach((b) => { b.onclick = () => { draft.s[+b.dataset.k] = +b.dataset.g; $$(`.seg [data-k="${b.dataset.k}"]`).forEach((x) => x.classList.toggle('on', x === b)); ready(); }; });
    const r = $('#sr'); if (r) r.oninput = () => { draft.n = +r.value; if ($('#sv')) $('#sv').textContent = r.value + (q.unit || ''); };
    const w = $('#wt'); if (w) { w.value = draft.w || ''; w.oninput = () => { draft.w = w.value; ready(); }; w.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); send(); } }; if (q.type !== 'link' || draft.i == null) w.focus({ preventScroll: true }); }
  }
  if (code.length === 4) connect();
  render();
})();
