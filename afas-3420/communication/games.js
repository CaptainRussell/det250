/* Lesson 3's live activities: pass a message down the chain, read a mood, and the listening rounds. Each one runs on the phones through the
 * engine's S.game (view = what one phone shows, drawn in ../join/phone.js; msg = what it sends back) and leaves its results in room().done:
 *   x-chain {teams: [[{cid, char, name}]], log: [team][message][{i, text}]}, x-lost {team: {fact: 1 or 0}}, x-mood [{char, name, mood, right, n}],
 *   x-ls {1: {pairs}, 2: {pairs}} where a pair is {l: [cid], c: [cid], who: {cid: member}, told: {cid: 1 or 0}}, x-found [member ids].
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
    const mk = () => { const l = mix(room().list()), n = Math.max(1, Math.ceil(l.length / 4)), t = Array.from({ length: n }, () => []); l.forEach((p, i) => t[i % n].push(slim(p))); return { teams: t.filter((x) => x.length), r: 0, st: 'lobby' }; };
    const at = (cid) => { for (let t = 0; t < c.teams.length; t++) { const m = c.teams[t].findIndex((p) => p.cid === cid); if (m >= 0) return [t, m]; } return null; };
    const has = (t, m) => (c.r < c.teams[t].length ? (m - c.r + c.teams[t].length) % c.teams[t].length : -1);   // which message this person holds this round
    const now = (t, k) => (c.log[t][k].length ? c.log[t][k][c.log[t][k].length - 1].text : M[k].text);
    const view = (cid) => {
      if (old() && !c) return { k: 'say', a: 'Watch the screen', b: 'Let\'s see what\'s left of each message.' };
      const x = c && c.st !== 'lobby' && at(cid); if (!c || c.st === 'lobby') { const a = c && at(cid); return { k: 'say', a: a ? 'You\'re on Team ' + (a[0] + 1) : 'Watch the screen', b: 'A message is about to show up here. Read it, then pass it on from memory. No screenshots.' }; }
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
  function mood(el) {
    let r = null, t = 0, extra = 0, bots = []; const log = () => room().done['x-mood'] || (room().done['x-mood'] = []);
    const view = (cid) => (!r || r.spin ? { k: 'say', a: 'Watch the screen', b: 'One person is about to read a line out loud.' } : r.who.cid === cid ? { k: 'md', me: 'read', mood: r.mood, line: LINE, over: r.over ? 1 : 0 } : { k: 'md', me: 'guess', who: last(r.who), all: MOODS, mine: r.v[cid] || '', over: r.over ? 1 : 0, mood: r.over ? r.mood : '' });
    const msg = (cid, m) => { if (!r || r.spin || r.over || cid === r.who.cid || !MOODS.includes(m.v)) return; r.v[cid] = m.v; room().push(); cnt(); };
    const cnt = () => { const c = el.querySelector('.mdc'); if (c) c.textContent = `${Object.keys(r.v).length} of ${Math.max(0, room().list().length - 1)} in`; };
    const go = () => { const all = room().list(); if (!all.length) return; const was = log().map((x) => x.cid), f = [(p) => !p.bot && !was.includes(p.cid) && !room().spoken.includes(p.cid), (p) => !p.bot && !was.includes(p.cid), (p) => !was.includes(p.cid), () => true].map((g) => all.filter(g)).find((l) => l.length), who = f[Math.floor(Math.random() * f.length)], ms = MOODS.filter((m) => !log().some((x) => x.mood === m));
      r = { who: slim(who), mood: (ms.length ? ms : MOODS)[Math.floor(Math.random() * (ms.length || 5))], v: {}, spin: 1 }; paint(); room().push(); let n = reduce ? 0 : 14; const box = () => el.querySelector('.mdw');
      const tick = () => { if (!r) return; if (n-- > 0) { box().innerHTML = face(all[Math.floor(Math.random() * all.length)], 380); t = setTimeout(tick, 60 + (14 - n) * 12); return; } r.spin = 0; room().spoken.push(who.cid); room().save(); paint(); room().push();
        bots = all.filter((p) => p.bot && p.cid !== who.cid).map((p) => setTimeout(() => msg(p.cid, { v: Math.random() < 0.5 && r ? r.mood : MOODS[Math.floor(Math.random() * 5)] }), 1500 + Math.random() * 6000)); }; tick(); };
    const show = () => { bots.forEach(clearTimeout); r.over = 1; const v = Object.values(r.v); log().push({ ...r.who, mood: r.mood, right: v.filter((x) => x === r.mood).length, n: v.length }); room().save(); room().push(); paint(); };
    const paint = () => { const L = log(), i = L.length + (r && r.over ? 0 : 1), v = r ? Object.values(r.v) : [];
      el.innerHTML = head('Activity - Read the Mood', r && r.over ? `${esc(last(r.who))} was ${r.mood}` : `“${LINE}”`)
        + (!r ? `<div class="abs mdl">${MOODS.map((m, j) => `<div class="in" style="--d:${0.2 + j * 0.12}">${mface(m, 190)}<b>${m[0].toUpperCase() + m.slice(1)}</b></div>`).join('')}</div><p class="abs mdn">${L.length ? L.map((x) => `<span>${face(x, 54)}${mface(x.mood, 54)}${x.right} of ${x.n} got it</span>`).join('') : 'One of you reads the line in the mood on your phone. Everyone else guesses which one it is.'}</p>`
          : r.over ? `<div class="abs mdr"><div class="mdw">${face(r.who, 300)}${mface(r.mood, 230)}</div><div class="mdb">${MOODS.map((m) => { const n = v.filter((x) => x === m).length; return `<p class="${m === r.mood ? 'ok' : ''}">${mface(m, 60)}<span>${m[0].toUpperCase() + m.slice(1)}</span><i><u style="width:${v.length ? n / v.length * 100 : 0}%"></u></i><b>${n}</b></p>`; }).join('')}</div></div>`
          : `<div class="abs mds"><div class="mdw">${face(r.who, 380)}</div><p class="huge">${r.spin ? 'Who\'s reading?' : `${esc(last(r.who))} reads`}</p>${r.spin ? '' : '<p class="sub">Say the line out loud in the mood on your phone.</p><p class="sub mdc"></p>'}</div>`)
        + `<div class="abs mdk">${r ? `Reader ${i}${i <= 3 ? ' of 3' : ''}` : ''}${(L.length >= 3 && (!r || r.over)) ? ' <button type="button" data-stay>One more reader</button>' : ''}</div>`;
      const b = el.querySelector('.mdk button'); if (b) b.onclick = (e) => { e.stopPropagation(); extra++; go(); }; if (r && !r.spin && !r.over) cnt(); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => !!r && !!r.over && log().length >= 3 }); }, leave() { clearTimeout(t); bots.forEach(clearTimeout); r = null; },
      next() { if (r && r.spin) return true; if (r && !r.over) { show(); return true; } if (log().length < 3 && room().list().length) { go(); return true; } return false; } };
  }

  // ====================================================================== the listening rounds
  const LS = () => room().done['x-ls'] || (room().done['x-ls'] = {});
  function pairUp(n) {
    const l = room().list(), was = LS()[1];
    let L, C; if (n === 2 && was) { L = was.pairs.flatMap((p) => p.c); C = was.pairs.flatMap((p) => p.l); const in1 = L.concat(C); l.forEach((p) => { if (!in1.includes(p.cid)) (L.length <= C.length ? L : C).push(p.cid); }); C = C.slice(1).concat(C.slice(0, 1)); } else { const m = mix(l.map((p) => p.cid)); C = m.slice(0, m.length >> 1); L = m.slice(m.length >> 1); }
    if (!L.length || !C.length) return { pairs: [], told: {} };
    const N = Math.min(L.length, C.length), pairs = Array.from({ length: N }, () => ({ l: [], c: [], who: {} })), ids = T.PEOPLE.map((p) => p.id); L.forEach((x, i) => pairs[i % N].l.push(x)); C.forEach((x, i) => { pairs[i % N].c.push(x); pairs[i % N].who[x] = ids[(i + (n === 2 ? 3 : 0)) % 6]; });
    return { pairs, told: {} };
  }
  function round(n) { return function (el) {
    let o = LS()[n], st = o ? 'over' : 'lobby', secs = 120, end = 0, timer = 0, bots = []; if (!o) o = pairUp(n);
    const pl = (cid) => room().players[cid] || { char: 'pa0', name: 'Cadet' }, seat = (cid) => o.pairs.find((p) => p.l.includes(cid) || p.c.includes(cid));
    const view = (cid) => { const p = seat(cid); if (!p) return { k: 'say', a: 'Watch the screen', b: 'Join in with any pair and listen.' }; const isC = p.c.includes(cid), w = T.by(p.who[isC ? cid : p.c[0]]), wi = (isC ? p.l : p.c).concat((isC ? p.c : p.l).filter((x) => x !== cid)).map((x) => [pl(x).char, pl(x).name]);
      return isC ? { k: 'ls', me: 'card', st, name: nm(w.id), pic: new URL(pic(w.id), location.href).href, first: w.first, real: w.real, with: wi, told: o.told[cid] == null ? null : o.told[cid] } : { k: 'ls', me: 'listen', st, name: p.c.map((x) => nm(p.who[x])).join(' and '), with: wi }; };
    const msg = (cid, m) => { const p = seat(cid); if (m.go !== 'told' || !p || !p.c.includes(cid)) return; o.told[cid] = m.v ? 1 : 0; if (LS()[n]) room().save(); room().push(); cnt(); };
    const need = () => o.pairs.flatMap((p) => p.c), cnt = () => { const e = el.querySelector('.lsn'); if (e) e.textContent = `${need().filter((x) => o.told[x] != null).length} of ${need().length} marked`; };
    const start = () => { LS()[n] = o; delete room().done['x-found']; room().save(); st = 'go'; end = Date.now() + secs * 1000; paint(); room().push(); bots = need().filter((x) => pl(x).bot).map((x) => setTimeout(() => msg(x, { go: 'told', v: Math.random() < 0.65 ? 1 : 0 }), 2000 + Math.random() * 6000));
      timer = setInterval(() => { const s = Math.max(0, Math.ceil((end - Date.now()) / 1000)), b = el.querySelector('.ckn'); if (b) { b.textContent = clock(s); b.classList.toggle('low', s <= 10); } if (!s) stop(); }, 250); };
    const stop = () => { clearInterval(timer); st = 'over'; room().save(); room().push(); paint(); };
    const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const paint = () => { el.innerHTML = head(`Activity - Listening, round ${n} of 2`, st === 'lobby' ? (n === 1 ? 'Find your partner' : 'New partner, new job') : st === 'go' ? 'Listen to them' : 'Time') + `<div class="abs lsp${o.pairs.length > 9 ? ' many' : ''}">${o.pairs.map((p, i) => `<section class="${st === 'lobby' ? 'in' : ''}" style="--d:${0.1 + i * 0.05}"><div>${p.l.map((x) => face(pl(x), 64)).join('')}<span>${p.l.map((x) => esc(last(pl(x)))).join(', ')}<small>Capt Mercer</small></span></div><div>${p.c.map((x) => `<img src="${pic(p.who[x])}" alt="">`).join('')}<span>${p.c.map((x) => esc(last(pl(x)))).join(', ')}<small>${p.c.map((x) => nm(p.who[x])).join(', ')}</small></span></div></section>`).join('') || '<p class="sub">It takes at least two people. Add test players on the join slide to try this.</p>'}</div>
        <div class="abs lsk">${st === 'lobby' ? `<b class="ckn">${clock(secs)}</b><div data-stay>${[1, 2, 3].map((m) => `<button type="button" data-m="${m}" class="${secs === m * 60 ? 'on' : ''}">${m} min</button>`).join('')}</div><p>Stand up and find your partner. Your phone says who you are.</p>` : st === 'go' ? `<b class="ckn">${clock(Math.max(0, Math.ceil((end - Date.now()) / 1000)))}</b><p>Ask how the new schedule is going to work for them.</p>` : `<b class="ckn">0:00</b><p>If you had a card, did you tell them what's really going on? Tap Yes or No.</p><p class="lsn"></p>`}</div>`;
      el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); secs = +b.dataset.m * 60; paint(); }; }); cnt(); };
    return { enter() { paint(); deck().S.game({ view, msg, over: () => false }); }, leave() { clearInterval(timer); bots.forEach(clearTimeout); if (st === 'go') st = 'over'; },
      room() { if (st === 'lobby') { const a = o.pairs.flatMap((p) => p.l.concat(p.c)), l = room().list(); if (l.length > 1 && (a.length !== l.length || l.some((p) => !a.includes(p.cid)))) { o = pairUp(n); paint(); room().push(); } } },
      next() { if (!o.pairs.length) return false; if (st === 'lobby') { start(); return true; } if (st === 'go') { stop(); return true; } return false; } };
  }; }
  // who the class got the real answer from: at least half of the people who played them said yes. He can tap a card to change it
  const tallyOf = (id) => { let y = 0, n = 0; Object.values(LS()).forEach((r) => r.pairs.forEach((p) => p.c.forEach((x) => { if (p.who[x] === id && r.told[x] != null) { n++; y += r.told[x]; } }))); return [y, n]; };
  const found = () => { const f = room().done['x-found']; if (f) return f; const any = T.PEOPLE.some((p) => tallyOf(p.id)[1]); return any ? T.PEOPLE.filter((p) => { const [y, n] = tallyOf(p.id); return n && y * 2 >= n; }).map((p) => p.id) : ['webb', 'park', 'holt']; };
  function heard(el) {
    const draw = () => { const F = found(); el.innerHTML = head('Activity - Listening', 'What did they tell you?') + `<div class="abs hrd">${T.PEOPLE.map((p, i) => { const on = F.includes(p.id), [y, n] = tallyOf(p.id); return `<button type="button" data-id="${p.id}" class="${on ? 'ok' : 'no'}"><img src="${pic(p.id)}" alt=""><b>${nm(p.id)}</b><q>${p.first}</q><p data-c="${i + 1}">${on ? p.real : y ? 'Most of you only got that far.' : 'Nobody got more than that.'}${n ? `<small>${y} of ${n} heard it</small>` : ''}</p></button>`; }).join('')}</div>`;
      el.querySelectorAll('.hrd button').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); if (!b.querySelector('p').classList.contains('on')) { deck().next(); return; } const f = found().slice(), i = f.indexOf(b.dataset.id); i < 0 ? f.push(b.dataset.id) : f.splice(i, 1); room().done['x-found'] = f; room().save(); const p = T.by(b.dataset.id), on = i < 0; b.className = on ? 'ok' : 'no'; b.querySelector('p').firstChild.textContent = on ? p.real : tallyOf(p.id)[0] ? 'Most of you only got that far.' : 'Nobody got more than that.'; b.blur(); }; }); };
    draw(); const api = deck().S.clicky(el); return { next: api.next, enter() { if (!room().done['x-found'] && T.PEOPLE.some((p) => tallyOf(p.id)[1])) { room().done['x-found'] = found(); room().save(); } } };
  }

  window.L3 = { deck, room, esc, face, pic, nm, cc, head, chain, travel, lost, mood, round, heard, found, mface, mark, last, reduce };
})();
