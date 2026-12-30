/* Lesson 3's live activities, all done in the same teams of about four: pass a message down the chain, read a mood, and the listening rounds,
 * where one team visits another. teams.js holds the team jobs that come after them. Each one runs on the phones through the engine's S.game
 * (view = what one phone shows, drawn in ../join/phone.js; msg = what it sends back) and leaves its results in room().done:
 *   x-teams {t: [[cid]], fixed}, x-chain {teams: [[{cid, char, name}]], log: [team][message][{i, text}]}, x-lost {team: {fact: 1 or 0}},
 *   x-mood [round][team] = {cid, mood, right, n}, x-ls {1: {pairs}, 2: {pairs}} where a pair is {l: [cid], c: [cid], who: {cid: member}}.
 */
(function () {
  'use strict';
  const T = AFASTalk, Q = SQUADRON, P = Q.people, ST = AFASStory, ART = '../squadron/art/';
  const deck = () => window.AFASDeck, room = () => deck().room, esc = (s) => deck().esc(s), face = (p, px) => deck().S.face(p, px);
  const pic = (k, v) => ART + (v ? Q.pic(k).replace('.svg', '-' + v + '.svg') : Q.pic(k)), nm = (k) => `${P[k].rank} ${P[k].last}`, cc = () => ST.get('cc') || 'hayes';
  const head = (k, t) => `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">${k}</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">${t}</h1>`;
  const mix = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const slim = (p) => ({ cid: p.cid, char: p.char, name: p.name }), last = (p) => { const r = (((window.D250_ROSTER || {}).people || {})[p.char] || [])[0]; return r || p.name; };
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ====================================================================== the teams: about four people each, the same ones all lesson
  const pl = (cid) => { const p = room().players[cid] || { char: 'pa0', name: 'Cadet' }; return { cid, char: p.char, name: p.name, bot: p.bot }; };
  const deal = (l) => { const n = Math.max(1, Math.ceil(l.length / 4)), t = Array.from({ length: n }, () => []); mix(l).forEach((x, i) => t[i % n].push(x)); return t; };
  // fix: something has used the teams, so from now on a late joiner goes to the smallest one and nobody gets moved
  function teams(fix) {
    const l = room().list().map((p) => p.cid); let d = room().done['x-teams']; if (!l.length) return [];
    const got = d ? d.t.flat() : [], gone = got.some((x) => !l.includes(x)), late = l.filter((x) => !got.includes(x)); let ch = 0;
    if (!d || (!d.fixed && (gone || late.length))) { d = room().done['x-teams'] = { t: deal(l) }; ch = 1; }
    else if (gone || late.length) { d.t = d.t.map((t) => t.filter((x) => l.includes(x))).filter((t) => t.length); late.forEach((x) => { const m = d.t.slice().sort((a, b) => a.length - b.length)[0]; m && m.length < 5 ? m.push(x) : d.t.push([x]); }); ch = 1; }
    if (fix && !d.fixed) { d.fixed = 1; ch = 1; }
    if (ch) room().save(); return d.t.map((t) => t.map(pl));
  }
  const teamOf = (cid) => { const t = teams(1), i = t.findIndex((x) => x.some((p) => p.cid === cid)); return i < 0 ? null : { i, all: t[i], m: t[i].findIndex((p) => p.cid === cid) }; };
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  // ====================================================================== pass it down
  const MSG = () => { const st = T.START[cc()].replace('Monday, ', '');
    return [
      { name: 'The new schedule', text: `Starting Monday, ${st}, Alpha Flight works 12-hour shifts, 0600 to 1800 or 1800 to 0600, for 60 days. You'll work every other weekend. Ask MSgt Banks about leave.`,
        facts: [['Starts ' + st, cc() === 'cole' ? /\b0?1(st)?\b.{0,4}mar|mar\w*\.? 0?1(st)?\b|3\/0?1\b/i : /\b15/], ['12-hour shifts', /\b12\b|twelve/i], ['0600 and 1800', /0?6(:?00)?\s*(am)?\s*(-|to|until|till|and)\s*(18|6)/i], ['For 60 days', /60|sixty|two months|2 months/i], ['Every other weekend', /other week|weekend/i], ['Ask MSgt Banks about leave', /bank/i]] },
      { name: 'The server room', text: 'The server room is closed Thursday from 0800 to 1100. TSgt Cross needs two people to help move racks. Wear steel toe boots, and leave your phone outside.',
        facts: [['Closed Thursday', /thur/i], ['0800 to 1100', /0?8.{0,12}11/i], ['TSgt Cross', /cross/i], ['Needs two people', /\btwo\b|\b2\b/i], ['Steel toe boots', /boot|steel/i], ['Phone outside', /phone|cell/i]] },
      { name: 'Colonel Frank\'s visit', text: 'Colonel Frank visits Wednesday at 1400 in room 210. He wants to hear about the night crew. Everyone brings one example of their work and gets five minutes.',
        facts: [['Colonel Frank', /frank/i], ['Wednesday', /wed/i], ['1400', /14:?00|\b2\s*pm/i], ['Room 210', /210/], ['One example each', /example/i], ['Five minutes', /\bfive\b|\b5\b/i]] },
      { name: 'Flu shots', text: 'Flu shots are Tuesday from 0730 to 0930 at the clinic. Bring your ID card and wear short sleeves. If you\'re on shift, go with SSgt Nash at 0900.',
        facts: [['Tuesday', /tue/i], ['0730 to 0930', /0?7:?30.{0,12}9:?30/i], ['ID card', /\bid\b/i], ['Short sleeves', /sleeve/i], ['On shift: SSgt Nash', /nash/i], ['At 0900', /0?9:?00/]] }]; };
  const READ = 20, TYPE = 45;
  // what a test player remembers: most of it
  const fuzzy = (t) => { let s = t.split(/(?<=\.)\s+/); if (s.length > 1 && Math.random() < 0.45) s.splice(Math.floor(Math.random() * s.length), 1); t = s.join(' '); if (Math.random() < 0.3) t = t.replace(/\b(\d+)-hour|\d{3,4}/, (x) => (x.includes('-') ? 'longer' : 'early')); return t; };
  function chain(el) {
    let c = null, timer = 0, bots = [];
    const old = () => room().done['x-chain'], M = MSG();
    const mk = () => ({ teams: teams(1).map((t) => t.map(slim)), r: 0, st: 'lobby' });
    const at = (cid) => { for (let t = 0; t < c.teams.length; t++) { const m = c.teams[t].findIndex((p) => p.cid === cid); if (m >= 0) return [t, m]; } return null; };
    const has = (t, m) => (c.r < c.teams[t].length ? (m - c.r + c.teams[t].length) % c.teams[t].length : -1);   // which message this person holds this round
    const now = (t, k) => (c.log[t][k].length ? c.log[t][k][c.log[t][k].length - 1].text : M[k].text);
    const view = (cid) => {
      if (old() && !c) return { k: 'say', a: 'Watch the screen', b: 'Let\'s see what\'s left of each message.' };
      const x = c && c.st !== 'lobby' && at(cid); if (!c || c.st === 'lobby') { const a = c && at(cid); return { k: 'say', a: a ? 'Team ' + (a[0] + 1) + ', get ready' : 'Watch the screen', b: 'A message is about to show up here. Read it, then pass it on from memory. No screenshots.' }; }
      if (!x) return { k: 'say', a: 'Watch the screen', b: 'The teams have already started.' };
      const [t, m] = x, k = has(t, m), tm = c.teams[t], n = tm.length; if (k < 0) return { k: 'say', a: 'Your team is done', b: 'Waiting for the other teams.' };
      return { k: 'ch', st: c.st, r: c.r, s: c.st === 'read' ? READ : TYPE, from: c.r ? last(tm[(m - 1 + n) % n]) : '', to: c.r + 1 < n ? last(tm[(m + 1) % n]) : 'the big screen', text: c.st === 'read' ? now(t, k) : '', sent: !!c.sent[cid] };
    };
    const msg = (cid, m) => { if (!c || c.st !== 'type' || m.r !== c.r || !at(cid)) return; const v = String(m.v || '').replace(/\s+/g, ' ').trim().slice(0, 320); if (c.sent[cid]) return; if (v) c.draft[cid] = v; if (m.go === 'send') { c.sent[cid] = 1; room().push(); paint(); allIn(); } };
    const live = () => c.teams.flatMap((tm, t) => tm.filter((_, m) => has(t, m) >= 0));
    const allIn = () => { if (live().every((p) => c.sent[p.cid] || !room().players[p.cid])) close(); };
    const phase = (st) => { bots.forEach(clearTimeout); bots = []; clearInterval(timer); c.st = st; c.end = Date.now() + (st === 'read' ? READ : TYPE) * 1000; if (st === 'type') { c.draft = {}; c.sent = {}; }
      room().push(); paint(); timer = setInterval(() => { const n = Math.ceil((c.end - Date.now()) / 1000), b = el.querySelector('.ckn'); if (b) { b.textContent = Math.max(0, n); b.classList.toggle('low', n <= 5); } if (n <= -1) st === 'read' ? phase('type') : close(); }, 200);
      if (st === 'type') live().forEach((p) => { const q = room().players[p.cid]; if (q && q.bot) bots.push(setTimeout(() => { if (!c || c.st !== 'type') return; const [t, m] = at(p.cid); msg(p.cid, { go: 'send', r: c.r, v: fuzzy(now(t, has(t, m))) }); }, 1500 + Math.random() * 9000)); }); };
    const close = () => { clearInterval(timer); bots.forEach(clearTimeout); c.teams.forEach((tm, t) => tm.forEach((p, m) => { const k = has(t, m); if (k >= 0) c.add.push([t, k, { i: m, text: c.draft[p.cid] || now(t, k), same: c.draft[p.cid] ? 0 : 1 }]); })); c.add.forEach(([t, k, x]) => c.log[t][k].push(x)); c.add = [];
      if (++c.r < Math.max(...c.teams.map((x) => x.length))) return phase('read');
      room().done['x-chain'] = { teams: c.teams, log: c.log, cc: cc() }; delete room().done['x-lost']; room().save(); c = null; paint(); deck().S.game({ view, msg, over: () => !c }); };
    const start = () => { if (!c.teams.length) return; c.add = []; c.sent = {}; c.draft = {}; c.log = c.teams.map((t) => t.map(() => [])); phase('read'); };
    const paint = () => {
      const run = c && c.st !== 'lobby', o = old(), tms = c ? c.teams : o ? o.teams : [], R = Math.max(1, ...tms.map((x) => x.length));
      el.innerHTML = head('Activity - Pass It Down', run ? (c.st === 'read' ? 'Read it' : 'Type it from memory') : c ? 'Four messages, passed from memory' : 'All the messages are in')
        + `<div class="abs cht ${tms.length > 4 ? 'six' : ''}">${tms.map((tm, t) => `<section class="in" style="--d:${0.15 + t * 0.07}"><h3>Team ${t + 1}</h3><div>${tm.map((p) => `<span class="${run && (c.st === 'read' ? '' : c.sent[p.cid] || c.r >= tm.length ? 'ok' : '')}">${face(p, 74)}<b${last(p).length > 10 ? ' style="font-size:15px;overflow:visible"' : ''}>${esc(last(p))}</b></span>`).join('')}</div></section>`).join('') || '<p class="sub">Nobody has joined yet. Add test players on the join slide to try this.</p>'}</div>`
        + (run ? `<div class="abs ckb"><b class="ckn">${Math.max(0, Math.ceil((c.end - Date.now()) / 1000))}</b><span>Pass ${c.r + 1} of ${R}</span></div>` : c ? `<div class="abs how3">${[['Read', 'You get 20 seconds with a message.'], ['Type', 'It disappears. Type what you remember.'], ['Pass', 'The next person on your team only sees your version.']].map(([a, b], i) => `<p class="in" style="--d:${0.6 + i * 0.15}"><i>${i + 1}</i><b>${a}</b>${b}</p>`).join('')}</div>` : '');
      if (run) el.querySelectorAll('.in').forEach((x) => { x.style.animation = 'none'; x.style.opacity = 1; x.style.transform = 'none'; });
    };
    return { enter() { if (!old()) c = mk(); paint(); deck().S.game({ view, msg, over: () => !c }); },
      room() { if (c && c.st === 'lobby') { const n = c.teams.flat().map((p) => p.cid), l = room().list().map((p) => p.cid); if (n.length !== l.length || l.some((x) => !n.includes(x))) { c = mk(); paint(); room().push(); } } },
      leave() { clearInterval(timer); bots.forEach(clearTimeout); c = null; },
      next() { if (!c || !c.teams.length) return false; if (c.st === 'lobby') start(); else if (c.st === 'read') phase('type'); else close(); return true; } };
  }

  // one message from start to finish, one person per click
  const demo = () => { const t = MSG(), one = t[0].text, a = one.replace(/, 0600.*?0600,/, ''), b = a.replace(' You\'ll work every other weekend.', ''), c = b.replace(/Starting.*?, Alpha/, 'Soon, Alpha'); return { teams: [['Cadet 1', 'Cadet 2', 'Cadet 3', 'Cadet 4'].map((name) => ({ cid: name, char: 'pa0', name }))], log: [[[one, a, b, c].map((text, i) => ({ i, text }))]], demo: 1 }; };
  const got = () => { const d = room().done['x-chain']; return d && d.teams.length ? d : demo(); };
  function travel(el) {
    const D = got(), M = MSG(); let t = 0, k = 0, n = 0;
    const draw = (still) => { const L = D.log[t][k], tm = D.teams[t], F = M[k].facts, card = (x, i) => { const text = i ? x.text : M[k].text; return `<section class="${i <= n ? 'on' : ''}${i === n && !still ? ' new' : ''}">${i ? `<header>${face(tm[x.i], 66)}<b>${esc(last(tm[x.i]))}</b></header>` : `<header><i>${env}</i><b>The message</b></header>`}<p>${esc(text)}</p>${x.same ? '<small>Ran out of time, so it went on as it was.</small>' : ''}<div class="fd" aria-label="${F.filter((f) => f[1].test(text)).length} of ${F.length} facts left">${F.map((f) => `<u class="${f[1].test(text) ? 'ok' : ''}"></u>`).join('')}</div></section>`; };
      el.innerHTML = head(`Team ${t + 1} · ${esc(M[k].name)}`, 'What happened to one message') + `<div class="abs trv" style="--n:${L.length + 1}">${[{}].concat(L).map(card).join('')}</div><div class="abs trb" data-stay>${D.teams.length > 1 ? `<span>Team</span>${D.teams.map((_, i) => `<button type="button" data-t="${i}" class="${i === t ? 'on' : ''}">${i + 1}</button>`).join('')}` : ''}${D.log[t].length > 1 ? `<span>Message</span>${D.log[t].map((_, i) => `<button type="button" data-k="${i}" class="${i === k ? 'on' : ''}">${esc(M[i].name)}</button>`).join('')}` : ''}</div>`;
      el.querySelectorAll('.trb button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); b.blur(); if (b.dataset.t) { t = +b.dataset.t; k = Math.min(k, D.log[t].length - 1); } else k = +b.dataset.k; n = 9; draw(1); }; }); };
    draw(1);
    return { next() { if (n >= D.log[t][k].length) return false; n++; draw(); return true; } };
  }
  const env = '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="1.800" stroke-linejoin="round" aria-hidden="true"><rect x="2.500" y="5" width="19" height="14" rx="2"/><path d="M3 6l9 7 9-7"/></svg>';
  // the schedule message, fact by fact: which teams still had it at the end. A tap corrects a mark
  function lost(el) {
    const D = got(), F = MSG()[0].facts, end = D.log.map((l) => l[0][l[0].length - 1].text), fix = () => room().done['x-lost'] || (room().done['x-lost'] = {}), ok = (t, f) => { const x = (fix()[t] || {})[f]; return x == null ? F[f][1].test(end[t]) : !!x; };
    const draw = (first) => { const N = F.map((_, f) => end.filter((_, t) => ok(t, f)).length);
      el.innerHTML = head('Activity - Pass It Down', 'What made it to the end?') + `<table class="abs lst${first ? ' go' : ''}"><thead><tr><th></th>${end.map((_, t) => `<th>Team ${t + 1}</th>`).join('')}</tr></thead><tbody>${F.map((f, i) => `<tr style="--d:${0.2 + i * 0.12}s"><th>${esc(f[0])}</th>${end.map((_, t) => `<td><button type="button" data-t="${t}" data-f="${i}" class="${ok(t, i) ? 'ok' : 'no'}" aria-label="${ok(t, i) ? 'Kept' : 'Lost'}">${mark(ok(t, i))}</button></td>`).join('')}</tr>`).join('')}</tbody></table>`
        + `<p class="abs up4" data-c="1" style="top:730px">One message, passed through three or four people. <b>Alpha Flight has fifteen.</b></p>`;
      el.querySelectorAll('.lst button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const { t, f } = b.dataset, v = ok(+t, +f), d = fix(); (d[t] = d[t] || {})[f] = v ? 0 : 1; room().save(); b.className = v ? 'no' : 'ok'; b.innerHTML = mark(!v); b.blur(); }; }); };
    draw(1); return deck().S.clicky(el);
  }
  const mark = (ok) => `<svg viewBox="0 0 24 24" width="40" height="40" fill="none" stroke="currentColor" stroke-width="2.800" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ok ? '<path d="M5 13l4.500 4.500L19 7.500"/>' : '<path d="M6.500 6.500l11 11M17.500 6.500l-11 11"/>'}</svg>`;

  // ====================================================================== read the mood
  const MOODS = ['angry', 'nervous', 'bored', 'excited', 'worn out'], LINE = 'We\'re going to 12-hour shifts.';
  const MF = { angry: '<path d="M27 38l16 8M73 38l-16 8M34 72q16-14 32 0"/>', nervous: '<path d="M28 42q7-7 14-3M72 42q-7-7-14-3M32 68q6-7 12 0t12 0 12 0"/>', bored: '<path d="M27 42h16M57 42h16M34 68h32"/>', excited: '<path d="M27 40q8-10 16 0M57 40q8-10 16 0M30 60q20 28 40 0z"/>', 'worn out': '<path d="M27 40l16 6M73 40l-16 6M28 55q7 5 14 0M58 55q7 5 14 0M36 74q14-8 28 0"/>' };
  const mface = (m, px) => `<svg class="mfc" viewBox="0 0 100 100" width="${px}" height="${px}" fill="none" stroke="currentColor" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="50" cy="50" r="44"/>${MF[m]}${m === 'worn out' ? '' : '<path d="M35 53v.1M65 53v.1" stroke-width="9"/>'}</svg>`;
  // four rounds, every team at once: one person reads the line, and the rest of the team guesses
  function mood(el) {
    const N = 4, log = () => room().done['x-mood'] || (room().done['x-mood'] = []); let r = null, bots = [];
    const seat = (cid) => { const t = teamOf(cid); return t && r.rd[t.i] ? [t, r.rd[t.i]] : null; };
    const view = (cid) => { const x = r && seat(cid); if (!x) return { k: 'say', a: 'Watch the screen', b: 'Somebody on your team is about to read a line out loud.' }; const [t, d] = x, over = r.over ? 1 : 0;
      return d.cid === cid ? { k: 'md', me: 'read', mood: d.mood, line: LINE, over } : { k: 'md', me: 'guess', who: last(pl(d.cid)), all: MOODS, mine: d.v[cid] || '', over, mood: over ? d.mood : '' }; };
    const msg = (cid, m) => { const x = r && !r.over && seat(cid); if (!x || x[1].cid === cid || !MOODS.includes(m.v)) return; x[1].v[cid] = m.v; room().push(); paint(1); };
    const go = () => { const t = teams(1); if (!t.length) return false; const n = log().length;
      r = { n, rd: t.map((tm, i) => { const was = log().map((x) => (x[i] || {}).mood), left = MOODS.filter((m) => !was.includes(m)); return { cid: tm[n % tm.length].cid, mood: mix(left)[0], v: {} }; }) }; paint(); room().push();
      bots = t.flatMap((tm, i) => tm.filter((p) => p.bot && p.cid !== r.rd[i].cid).map((p) => setTimeout(() => r && msg(p.cid, { v: Math.random() < 0.55 ? r.rd[i].mood : mix(MOODS)[0] }), 1500 + Math.random() * 6000))); return true; };
    const show = () => { bots.forEach(clearTimeout); r.over = 1; log()[r.n] = r.rd.map((d) => { const v = Object.values(d.v); return { cid: d.cid, mood: d.mood, right: v.filter((x) => x === d.mood).length, n: v.length }; }); room().save(); room().push(); paint(1); };
    const paint = (still) => { const t = teams(1), L = log(), sum = (i) => L.reduce((a, x) => (x[i] ? [a[0] + x[i].right, a[1] + x[i].n] : a), [0, 0]);
      el.innerHTML = head('Activity - Read the Mood', r ? `“${LINE}”` : L.length >= N ? 'How well did your team read each other?' : 'The same line, five moods')
        + (r ? `<div class="abs mt6">${t.map((tm, i) => { const d = r.rd[i]; if (!d) return ''; const g = Object.keys(d.v).length, ok = Object.values(d.v).filter((x) => x === d.mood).length; return `<section class="in${r.over ? ' ov' : ''}" style="--d:${i * 0.06}"><h3>Team ${i + 1}</h3><div>${face(pl(d.cid), 150)}${r.over ? mface(d.mood, 120) : ''}</div><b>${esc(last(pl(d.cid)))} ${r.over ? 'was ' + d.mood : 'reads'}</b><span>${r.over ? `${g ? ok + ' of ' + g + ' got it' : 'Nobody guessed'}` : `${g} of ${tm.length - 1} guessed`}</span></section>`; }).join('')}</div>`
          : L.length >= N ? `<div class="abs mt6">${t.map((tm, i) => { const [a, b] = sum(i); return `<section class="in" style="--d:${i * 0.1}"><h3>Team ${i + 1}</h3><div>${tm.slice(0, 5).map((p) => face(p, 62)).join('')}</div><em>${b ? Math.round(a / b * 100) : 0}%</em><span>${a} of ${b} guesses right</span></section>`; }).join('')}</div>`
          : `<div class="abs mdl">${MOODS.map((m, j) => `<div class="in" style="--d:${0.2 + j * 0.12}">${mface(m, 190)}<b>${m[0].toUpperCase() + m.slice(1)}</b></div>`).join('')}</div><p class="abs mdn">One of you says the line in the mood on your phone.<br>The rest of your team guesses which one it is.</p>`)
        + (r ? `<div class="abs mdk">Reader ${r.n + 1} of ${N}</div>` : '');
      if (still) quiet(el); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => !r && log().length >= N }); }, leave() { bots.forEach(clearTimeout); r = null; }, room() { if (!r) paint(1); },
      next() { if (r && !r.over) { show(); return true; } if (log().length < N) return go(); if (r) { r = null; paint(); room().push(); deck().S.game({ view, msg, over: () => true }); return true; } return false; } };
  }
  const quiet = (el) => el.querySelectorAll('.in').forEach((x) => { x.style.animation = 'none'; x.style.opacity = 1; x.style.transform = 'none'; });

  // ====================================================================== the listening rounds
  // Round 1: the first half of the teams each visit one of the others. Round 2: the teams that were visited go to a different team. A team plays two
  // of the six people and hears from two others, so it takes a third team to fill in the last two.
  const LS = () => room().done['x-ls'] || (room().done['x-ls'] = {});
  const DUO = [['webb', 'marsh'], ['diaz', 'park'], ['holt', 'long']];
  function pairUp(n) {
    const t = teams(1).map((x) => x.map((p) => p.cid)); let H = [], V = [], go = [];
    if (t.length < 2) { const a = t[0] || [], k = a.length >> 1, x = a.slice(0, k), y = a.slice(k); [H, V] = n === 1 ? [[y], [x]] : [[x], [y]]; if (!x.length) return { pairs: [], go }; const duo = DUO[n - 1]; return mk2([[H[0], V[0], duo]], []); }
    const h = Math.ceil(t.length / 2), A = t.map((_, i) => i).filter((i) => i % 2 === 0), B = t.map((_, i) => i).filter((i) => i % 2), duo = {}, heard = {};
    A.forEach((a, i) => { const b = B[i % B.length]; duo[b] = B.indexOf(b) % 3; heard[a] = duo[b]; });
    B.forEach((b, i) => { const a = A[(i + 1) % h]; if (duo[a] == null) duo[a] = [0, 1, 2].find((d) => d !== duo[b] && d !== heard[a]); });
    A.forEach((a) => { if (duo[a] == null) duo[a] = (heard[a] + 1) % 3; });
    const meet = n === 1 ? A.map((a, i) => [a, B[i % B.length]]) : A.map((a) => { const i = B.findIndex((_, j) => A[(j + 1) % h] === a); return [B[i < 0 ? A.indexOf(a) % B.length : i], a]; });
    // two teams can end up at the same one when there's an odd number of teams
    const by = {}; meet.forEach(([l, c]) => { const k = n === 1 ? c : l; (by[k] = by[k] || { l: [], c: [] }); if (!by[k].l.includes(l)) by[k].l.push(l); if (!by[k].c.includes(c)) by[k].c.push(c); });
    return mk2(Object.values(by).map((g) => [g.l.flatMap((i) => t[i]), g.c.flatMap((i) => t[i]), g.c.flatMap((i) => DUO[duo[i]])]), Object.values(by).map((g) => [g.l.map((i) => i + 1), g.c.map((i) => i + 1)]));
  }
  function mk2(G, go) { const pairs = []; G.forEach(([L, C, ids]) => { const N = Math.min(L.length, C.length), P = Array.from({ length: N }, () => ({ l: [], c: [], who: {} })); L.forEach((x, i) => P[i % N].l.push(x)); C.forEach((x, i) => { P[i % N].c.push(x); P[i % N].who[x] = ids[i % ids.length]; }); pairs.push(...P); }); return { pairs, go }; }
  function round(n) { return function (el) {
    let o = LS()[n], st = o ? 'over' : 'lobby', secs = 120, end = 0, timer = 0; if (!o) o = pairUp(n);
    const seat = (cid) => o.pairs.find((p) => p.l.includes(cid) || p.c.includes(cid)), tn = (cid) => { const t = teamOf(cid); return t ? 'Team ' + (t.i + 1) : ''; };
    const view = (cid) => { const p = seat(cid); if (!p) return { k: 'say', a: 'Watch the screen', b: 'Join in with any pair and listen.' }; if (st === 'over') return { k: 'say', a: 'Go back to your team', b: n === 1 ? 'Hang on to what you heard. You\'ll need it.' : 'Your team is about to need everything you heard.' };
      const isC = p.c.includes(cid), w = T.by(p.who[isC ? cid : p.c[0]]), wi = (isC ? p.l : p.c).concat((isC ? p.c : p.l).filter((x) => x !== cid)).map((x) => [pl(x).char, pl(x).name, tn(x)]);
      return isC ? { k: 'ls', me: 'card', st, name: nm(w.id), pic: new URL(pic(w.id), location.href).href, first: w.first, real: w.real, with: wi } : { k: 'ls', me: 'listen', st, name: p.c.map((x) => nm(p.who[x])).join(' and '), with: wi }; };
    const start = () => { LS()[n] = o; ['x-found', 'x-bd-who','x-bd-who-done'].forEach((k) => delete room().done[k]); room().save(); st = 'go'; end = Date.now() + secs * 1000; paint(); room().push();
      timer = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), b = el.querySelector('.ckn'); if (b) { b.textContent = clock(s); b.classList.toggle('low', s <= 10); } if (!s) stop(); }, 250); };
    const stop = () => { clearInterval(timer); st = 'over'; paint(); room().push(); deck().S.game({ view, msg() {}, over: () => true }); };
    const tl = (a) => a.length > 1 ? `Teams ${a.join(' and ')}` : `Team ${a[0]}`;
    const paint = () => { el.innerHTML = head(`Activity - Listening, round ${n} of 2`, st === 'lobby' ? (n === 1 ? 'Go visit another team' : 'Trade jobs') : st === 'go' ? 'Listen to them' : 'Back to your teams') + `<div class="abs lsp${o.pairs.length > 12 ? ' many' : ''}">${o.pairs.map((p, i) => `<section class="${st === 'lobby' ? 'in' : ''}" style="--d:${0.1 + i * 0.05}"><div>${p.l.map((x) => face(pl(x), 64)).join('')}<span>${p.l.map((x) => esc(last(pl(x)))).join(', ')}<small>${tn(p.l[0])}, listening</small></span></div><div>${p.c.map((x) => `<img src="${pic(p.who[x])}" alt="">`).join('')}<span>${p.c.map((x) => esc(last(pl(x)))).join(', ')}<small>${tn(p.c[0])}, ${p.c.map((x) => nm(p.who[x])).join(', ')}</small></span></div></section>`).join('') || '<p class="sub">It takes at least two people. Add test players on the join slide to try this.</p>'}</div>
        <div class="abs lsk">${st === 'over' ? '' : `<b class="ckn">${clock(st === 'go' ? Math.max(0, Math.ceil((end - Date.now()) / 1000)) : secs)}</b>`}${st === 'lobby' ? `<div data-stay>${[1, 2, 3].map((m) => `<button type="button" data-m="${m}" class="${secs === m * 60 ? 'on' : ''}">${m} min</button>`).join('')}</div>${o.go.map(([a, b]) => `<p class="vis"><b>${tl(a)}</b><i>${arrow}</i><b>${tl(b)}</b></p>`).join('')}<p>Your phone says who to find.</p>` : st === 'go' ? '<p>Ask how the new schedule is going to work for them.</p>' : `<p class="big4">${n === 1 ? 'Now the teams that were visited do the visiting.' : 'Nobody on your team heard the same things you did.'}</p>`}</div>`;
      el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); secs = +b.dataset.m * 60; paint(); quiet(el); }; }); };
    return { enter() { paint(); deck().S.game({ view, msg() {}, over: () => st === 'over' }); }, leave() { clearInterval(timer); if (st === 'go') st = 'over'; },
      room() { if (st === 'lobby') { const a = o.pairs.flatMap((p) => p.l.concat(p.c)), l = room().list(); if (l.length > 1 && (a.length !== l.length || l.some((p) => !a.includes(p.cid)))) { o = pairUp(n); paint(); quiet(el); room().push(); } } },
      next() { if (!o.pairs.length) return false; if (st === 'lobby') { start(); return true; } if (st === 'go') { stop(); return true; } return false; } };
  }; }
  const arrow = '<svg viewBox="0 0 24 24" width="44" height="44" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12h17M14 6l6 6-6 6"/></svg>';

  window.L3 = { deck, room, esc, face, pic, nm, cc, head, chain, travel, lost, mood, round, mface, mark, last, reduce, mix, pl, deal, teams, teamOf, clock, quiet };
})();
