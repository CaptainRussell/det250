/* AFAS 3420 lesson 3, Wed 27 Jan 2027: Communication (Captain Russell). Two weeks after the storm, Alpha Flight goes to 12-hour shifts for
 * 60 days, and the class is Capt Mercer, who has to tell them. It's a team lesson (his ask, 30 Dec 2026: the first two were each cadet voting alone, and
 * wargaming comes right after this one): the class is in teams of about four from the first activity on, and the four decisions about the announcement
 * belong to the teams. Every phone on a team shows something different, so they have to say it out loud. What most teams pick is what happens.
 * talk.js holds the story and works out the results; games.js holds the live activities, teams.js the team jobs, and office.js the afternoon where everyone plays one member of the squadron. No points.
 * The last lesson of Block 1 in the 250th's story: it closes here, and it can be picked up again.
 * The objective and samples of behavior are word for word from the AY26-27 lesson plan.
 */
(function () {
  'use strict';
  const { deck, room, esc, face, pic, nm, cc, head, mface, mark } = L3, T = AFASTalk, Q = SQUADRON, P = Q.people, ST = AFASStory, PATHS = AFASPaths;
  const ic = (d, px) => `<svg viewBox="0 0 24 24" width="${px || 56}" height="${px || 56}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const pim = (d) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 36 36" fill="none" stroke="#f1be48" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`);
  const I = {
    all: '<circle cx="12" cy="7" r="3"/><circle cx="4.500" cy="9" r="2.200"/><circle cx="19.500" cy="9" r="2.200"/><path d="M6.500 20a5.500 5.500 0 0 1 11 0M1.500 18a3.500 3.500 0 0 1 4-3.500M22.500 18a3.500 3.500 0 0 0-4-3.500"/>',
    two: '<circle cx="7" cy="7" r="3"/><path d="M2 19a5 5 0 0 1 8.500-3.500"/><circle cx="17" cy="7" r="3"/><path d="M22 19a5 5 0 0 0-8.500-3.500M12 3v18" />',
    pass: '<circle cx="5" cy="8" r="3"/><circle cx="19" cy="8" r="3"/><path d="M1.500 20a4 4 0 0 1 7 0M15.500 20a4 4 0 0 1 7 0M9.500 8h5M12.500 6l2 2-2 2"/>',
    text: '<rect x="6" y="2" width="12" height="20" rx="2.500"/><path d="M9 7h6M9 10.500h6M9 14h3.500M11 19h2"/>',
    cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M8 14h.1M12 14h.1M16 14h.1M8 17.500h.1M12 17.500h.1"/>',
    why: '<circle cx="12" cy="12" r="9.500"/><path d="M9 9.500a3 3 0 1 1 4 2.800c-.8.400-1 1-1 1.700M12 17.200v.1"/>',
    home: '<path d="M3 11l9-8 9 8M5.500 9.500V21h13V9.500"/><path d="M12 17.500c-3-2-3.500-3.300-3.500-4.300a1.700 1.700 0 0 1 3.500-.4 1.700 1.700 0 0 1 3.500.4c0 1-.5 2.300-3.500 4.300z"/>',
    joke: '<circle cx="12" cy="12" r="9.500"/><path d="M7 13.500q5 6.500 10 0zM7.500 9l2 .8M16.500 9l-2 .8"/>',
    up: '<circle cx="12" cy="17" r="3.500"/><path d="M12 11V2.500M8 6.500l4-4 4 4"/>', back: '<path d="M4 13l5 5L20 6"/>', mine: '<circle cx="12" cy="7" r="4"/><path d="M4.500 21a7.500 7.500 0 0 1 15 0M12 14v4M10.500 16.500L12 18l1.500-1.500"/>', find: '<circle cx="10.500" cy="10.500" r="7"/><path d="M15.500 15.500L21 21"/>',
    ear: '<path d="M7 9a5.500 5.500 0 0 1 11 0c0 4-3.500 4.500-3.500 8a3.500 3.500 0 0 1-6.500 1.800M10 9.500a2.500 2.500 0 0 1 5 0c0 1.800-2 2-2 4"/>', mouth: '<path d="M4 5h16v11H11l-4.500 4V16H4zM8 9h8M8 12h5"/>', nod: '<path d="M4 5h16v11H11l-4.500 4V16H4zM8.500 10.500l2.500 2.500 4.500-5"/>', sum: '<path d="M4 6h16M4 11h16M4 16h9M16 18l2 2 4-5"/>',
    msg: '<path d="M3 5h18v13H3zM3.500 6l8.500 7 8.500-7"/>', trust: '<path d="M8 12l3 3 7-7M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z"/>', shift: '<circle cx="12" cy="12" r="9.500"/><path d="M12 6v6l4 2"/>', door: '<path d="M5 21V3h11v18M3 21h18M13 12v.1"/>', eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', vol: '<path d="M4 9.500v5h3.500L13 19V5L7.500 9.500zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11"/>' };
  const HIC = [I.all, I.two, I.pass, I.text], FIC = [I.cal, I.why, I.home, I.joke], SIC = [I.up, I.back, I.mine, I.find], OIC = [I.msg, I.trust, I.home, I.shift];
  const DIM = [['The Person', 'How you handle yourself', '<circle cx="12" cy="8" r="4.500"/><path d="M4 21a8 8 0 0 1 16 0"/>'], ['The Situation', 'What\'s happening, and what to do about it', '<path d="M7 15a4.500 4.500 0 0 1 .5-9 6 6 0 0 1 11.500 2 3.500 3.500 0 0 1-1 7M13 11l-3 5h4l-2.500 5"/>'], ['Connectivity', 'Who you lead: down, up, across and beyond', '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="3.500" r="1.800"/><circle cx="4" cy="17" r="1.800"/><circle cx="20" cy="17" r="1.800"/><path d="M12 5.300V9M5.500 16l4-2.300M18.500 16l-4-2.300"/>']];
  const DAY = ['quinn', 'ford', 'mills', 'marsh', 'park', 'webb', 'hunt'], NIGHT = ['blake', 'diaz', 'nash', 'long', 'lind', 'snow', 'holt'], ALPHA = ['cruz', ...DAY, ...NIGHT];
  const big = (k) => `<img src="${pic(k)}" alt="">`, tag = (d, t) => `<div class="htag">${ic(d, 190)}<b>${t}</b></div>`, boss = () => `Lt Col ${P[cc()].last}`, HE = (id) => nm(id), day0 = () => T.START[cc()];

  // ---- what the class picked. A tied vote goes to 1st Lt Cruz, Mercer's deputy
  const tally = (q, n) => { const c = Array(n).fill(0); room().list().forEach((p) => { if (p.ans[q]) c[p.ans[q].v]++; }); const m = Math.max(...c), t = c.map((x, i) => (x === m ? i : -1)).filter((i) => i >= 0); return { c, top: t[0], tie: m > 0 && t.length > 1, any: m > 0 }; };
  // the four decisions are the teams': one vote for each team
  const teamT = (q) => { const c = L3.votes(q, 4), m = Math.max(...c), t = c.map((x, i) => (x === m ? i : -1)).filter((i) => i >= 0); return { c, top: t[0], tie: m > 0 && t.length > 1, any: m > 0 }; };
  const pick = (q, d) => { const t = teamT(q); return t.any ? t.top : d; };
  const base = () => ({ cc: cc(), how: pick('how', 0), found: L3.found() });
  const exT = () => { const d = room().done['x-dc-ex']; return d && d.t ? Object.values(d.t) : []; };
  const offer = () => { const c = T.covered(base()); return T.PEOPLE.map((p) => p.id).filter((x) => !c.includes(x)); };
  const exc = () => { const o = offer(), n = {}; exT().forEach((x) => x.v.forEach((k) => { n[k] = (n[k] || 0) + 1; })); return o.slice().sort((a, b) => (n[b] || 0) - (n[a] || 0) || o.indexOf(a) - o.indexOf(b)).slice(0, 2); };
  const all = () => Object.assign(base(), { first: pick('first', 0), snow: pick('snow', 1), ex: exc() });
  // one team's own version: what it picked and what it knew, or the class's where it didn't pick
  const teamO = (i) => { const o = all(), v = (q) => { const x = ((room().done['x-dc-' + q] || {}).t || {})[i]; return x ? x.v : o[q]; }; return { cc: o.cc, how: v('how'), first: v('first'), snow: v('snow'), ex: v('ex'), found: room().done['x-bd-who-done'] ? L3.knows(i) : o.found }; };
  const omk = (i, ok, px) => `<u class="om ${ok ? 'ok' : 'no'}" style="--om:${px || 44}px" role="img" aria-label="${T.OUT[i]}: ${ok ? 'went well' : 'didn\'t go well'}">${ic(OIC[i])}</u>`;
  const save = () => { const o = all(), r = T.run(o); ST.set('talk', { ...o, ok: r.four.map((x) => x[0]), helped: r.help }); return [o, r]; };

  // ---- how the storm ended, from lesson 2 on this computer. A tap corrects any of the four
  const storm = () => { const s = ST.get('storm'), sig = s ? JSON.stringify(s) : '', f = ST.get('storm4'); if (f && f.sig === sig) return f.v; if (!s || s.decide == null) return [true, true, false, false]; try { return PATHS.four(s.cc || cc(), s.decide, s.fork, s.frank, s.calls || []).map((x) => !!x[0]); } catch (e) { return [true, true, false, false]; } };
  const SAY = [['The mission got done.', 'The mission didn\'t get done.'], ['The servers made it.', 'The servers went down.'], ['Your crew was okay.', 'Your crew was worn out.'], ['Colonel Frank was happy with you.', 'Colonel Frank wasn\'t happy with you.']], frankIn = () => !storm()[3];
  const WIC = ['<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>', '<rect x="4" y="4" width="16" height="7" rx="1.500"/><rect x="4" y="13" width="16" height="7" rx="1.500"/><path d="M7.500 7.500h.01M7.500 16.500h.01"/>', I.all];

  // ---- the draft text everyone marks, and the habit behind each line
  const DRAFT = [['This is going to be a miserable 60 days.', 'Negativity'], ['Nobody asked me, and now I\'m stuck with it too.', 'Complaining'], ['I would\'ve told you sooner, but I\'ve been busy.', 'Excuses'], ['Don\'t repeat this, but I heard Ford already asked to leave.', 'Gossip'], ['If you can\'t handle nights, maybe this isn\'t the job for you.', 'Judging'], ['I fought this as hard as I could.', 'Lying']];
  const RASA = [['Receive', 'Put your phone down and look at them.', I.ear], ['Appreciate', 'Nod. Say “okay” or “tell me more.”', I.nod], ['Summarize', '“So what you\'re saying is…”', I.sum], ['Ask', 'Ask about what they just told you.', I.why]];
  const ask1 = () => ['Everyone\'s in the room. **What do you say first?**', 'The day crew is here at 0600, and the night crew is next. **What do you say first?**', 'MSgt Banks asks what to open with. **What do you tell them?**', 'You\'re typing the text. **What goes first?**'][pick('how', 0)];
  const ask2 = () => [`${HE('snow')} raises her hand. “**Whose idea was this?**”`, `It's the night crew's turn, and ${HE('snow')} speaks up. “**Whose idea was this?**”`, `An hour later, ${HE('snow')} walks into your office. “**Whose idea was this?**”`, `${HE('snow')} replies to the whole group. “**Whose idea was this?**”`][pick('how', 0)];

  const H = L3.habits(DRAFT), HOWP = HIC.map(pim), FIRP = FIC.map(pim), SNOP = SIC.map(pim);
  const how = L3.decide({ id: 'how', turn: 0, who: 'mercer', ask: () => 'How do you tell Alpha Flight?', info: () => `The schedule starts ${day0()}.\n${T.CC[cc()].help[0]}.\n${T.CC[cc()].hurt[0]}.`, opts: () => T.HOW.map((h) => h[0]), subs: T.HOW.map((h) => h[1]), pics: () => HOWP, lean: [5, 4, 1, 1] });
  const first = L3.decide({ id: 'first', turn: 1, who: 'mercer', ask: ask1, info: () => `${T.CC[cc()].help[0]}.\n${T.CC[cc()].hurt[0]}.`, opts: () => T.FIRST.map((h) => h[0]), subs: T.FIRST.map((f) => `“${f[1]}”`), pics: () => FIRP, lean: [3, 4, 4, 1] });
  const snow = L3.decide({ id: 'snow', turn: 2, who: 'snow', ask: () => ask2() + ' What do you say?', info: () => 'The commander made the call. You weren\'t asked.', opts: () => T.SNOW.map((h) => h[0]), subs: T.SNOW.map((f) => `“${f[1]}”`), pics: () => SNOP, lean: [1, 5, 1, 3], secs: 60 });
  const ex = L3.decide({ id: 'ex', turn: 3, who: 'banks', n: 2, ask: () => 'MSgt Banks can change the schedule for two people. **Which two?**', info: () => covers(), vals: offer, opts: () => offer().map(nm), jobs: (i) => { const k = L3.knows(i); return offer().map((id) => (k.includes(id) ? T.by(id).need : 'Your team doesn\'t know')); }, pics: () => offer().map((id) => pic(id)), secs: 120 });

  AFAS.lesson({
    stakes: 'You\'ll decide most of it as a team, not on your own.',
    mine: (cid) => { const t = L3.teamOf(cid), D = room().done; if (!t) return []; const o = [], dc = (q, p, f) => { const x = ((D['x-dc-' + q] || {}).t || {})[t.i]; if (x) o.push({ p, a: f(x.v) + (x.why ? `\n“${x.why}”` : '') }); };
      const bd = (id, p, rows, O) => { const b = (D['x-bd-' + id] || {})[t.i]; if (D['x-bd-' + id + '-done'] && b) o.push({ p, a: '', ok: rows.every((r) => b[r.id] === r.ans), rows: rows.map((r) => [r.b || r.t, b[r.id] == null ? 'Not sure' : O[b[r.id]], b[r.id] === r.ans ? '' : O[r.ans]]) }); };
      const N = `Team ${t.i + 1}: `, E = L3.emails, em = (D['x-em'] || {})[t.i] || {}; if (D['x-em-done']) o.push({ p: N + 'eight answers from four emails', a: '', ok: E.ASK.every((q, i) => em[i] && em[i].v === q.ok), rows: E.ASK.map((q, i) => [q.q, em[i] ? q.o[em[i].v] : 'No answer', em[i] && em[i].v === q.ok ? '' : q.o[q.ok]]) });
      if (D['x-cut-done']) o.push({ p: N + '1st Lt Kemp\'s email', a: `${E.words(E.KEMP.join(' '))} words down to ${E.wc(t.i)}` }); bd('who', N + 'what\'s going on with each of them?', T.PEOPLE.map((p) => ({ id: p.id, b: nm(p.id), ans: L3.ansOf(p.id) })), L3.needs()); bd('text', N + 'the habit behind each line', H.rows(), H.O);
      const w = (D['x-wr'] || {})[t.i]; if (w) o.push({ p: N + 'your message to Alpha Flight', a: [0, 1, 2, 3].map((i) => w[i]).filter(Boolean).join('\n') });
      o.push(...L3.office.mine(cid)); dc('how', N + 'how do you tell them?', (v) => T.HOW[v][0]); dc('first', N + 'what do you say first?', (v) => T.FIRST[v][0]); dc('snow', N + `what do you tell ${nm('snow')}?`, (v) => T.SNOW[v][0]); dc('ex', N + 'who gets help?', (v) => v.map(nm).join('\n')); return o; },
    id: 'communication',
    no: 3,
    name: 'Communication',
    explore: 1,
    accent: '#7ee0c3',
    photos: ['c17', 'hangar', 'f35', 'rq4', 'f22', 'kc46', 'b2'],
    objectives: [{ kind: 'Affective', text: 'Respond to the importance of effective communication for military leaders.', sob: ['Discuss how emotional intelligence impacts leadership and effective communication.', 'Actively participate in class discussion on listening and speaking effectively.'],
      ans: ['Your mood spreads to your people, and theirs changes what they hear. Know your own mood, manage it, read theirs, then talk.', 'You did it with your team today. **To listen:** Receive, Appreciate, Summarize, Ask. **To speak:** Honesty, Authenticity, Integrity, Love.'] }],
    parts: (S) => [
      { name: 'Start', slides: [S.join(), S.rules(), S.title(), S.objectives(), S.overview()] },

      { name: 'The New Schedule', line: 'How the storm ended, and why Alpha Flight is changing shifts', take: 'The same news is harder on some people than others', slides: [
        { id: 'recap', notes: 'Their commander, their patch, and how the storm came out. If something is wrong, tap the right commander or patch, or tap one of the four results to flip it.', build: recap },
        S.slide('monday', { kicker: 'From Monday', title: 'Which one will be the hardest for you?', notes: 'The question they left with on Monday. Hear from three or four people, and ask what they changed their mind about.', spin: 'Which dimension will be hardest for you, and why?', task: 'Which one, and why?', html: () => `<div class="abs dim3">${DIM.map((d, i) => `<div class="in" style="--d:${0.2 + i * 0.15}">${ic(d[2], 170)}<b>${d[0]}</b><span>${d[1]}</span></div>`).join('')}</div>` }),
        S.slide('mercer', { get explore() { return 'org-' + cc(); }, kicker: 'Monday, 8 February', title: 'You\'re Capt Mercer', notes: 'Everyone plays Mercer from here on. Click for MSgt Banks, then for the rest of Alpha Flight. The org chart on their phones says more about each person.', html: () => `<div class="abs mer"><img class="in" src="${pic('mercer')}" alt="" style="--d:.15"><div><p class="huge in" style="--d:.3">You lead <b>Alpha Flight.</b></p><p class="sub in" style="--d:.45">Everybody likes you. You leave the hard conversations to somebody else.</p><p class="bnk" data-c="1"><img src="${pic('banks')}" alt=""><span><b>${nm('banks')}</b>Your flight chief. He usually has those conversations for you.</span></p></div></div><div class="abs al15" data-c="2">${ALPHA.map((k) => `<span><img src="${pic(k)}" alt="">${P[k].last}</span>`).join('')}</div>` }),
        S.slide('why', { kicker: 'Two weeks after the storm', title: 'Why the schedule is changing', notes: 'First click: the intruder is gone. Second click: they left other ways back in. Third click: somebody has to watch every one of them until it\'s closed.', html: () => net() }),
        S.slide('sched', { kicker: 'Alpha Flight', title: 'The new schedule', notes: 'First what they work now, then one click fills in the new one. Click again for the numbers. Twelve hours at a time, day or night, every other weekend, and the crews trade days and nights halfway through.', spin: 'What would this change for you?', task: 'What would change?', html: () => cal() }),
        { id: 'already', notes: 'Their commander did this before Mercer got to say a word. Click for what helps, then for what gets in the way. The announcement has to work around the second one, but let them find that out.', spin: 'What do you do about it?', task: 'Now what?', build: already },
        S.ask('whatif', { corner: () => pic('mercer'), hero: () => big('mercer') + tag(I.vol, 'Fifteen people to tell'), type: 'vote', kicker: 'What would you do?', prompt: 'If this were you, **how would you tell Alpha Flight?**', info: 'This one is only a what if, and it\'s just you. Later you\'ll decide it as a team.', opts: T.HOW.map((h) => h[0]), subs: T.HOW.map((h) => h[1]), pics: HIC.map(pim), lean: [4, 3, 1, 3], secs: 45, spin: 'Why that way?', task: 'Why that way?', notes: 'Their first instinct, before any of the lesson. The wrap-up puts it beside what the teams pick.' }),
      ] },

      { name: 'Activity - Capt Mercer\'s Inbox', line: 'Meet your team, then get what you need out of four emails', take: 'Ask first, then who, what and when', slides: [
        { id: 'teams', game: true, notes: 'Click once and the wheel picks the first person on Team 1. A button comes up on that person\'s phone, and they spin for the rest of their team. Then it moves to the next team by itself. A click on the slide also spins, and Spin faster finishes the rest quickly. When the teams are set, click to see them, have everyone move and sit together, then click for each of the three rules. Tap two faces to trade them.', build: L3.pickTeams },
        S.slide('inbox', { kicker: 'Monday, 1300', title: 'Four emails before lunch is over', notes: 'What Capt Mercer sees before he opens anything. Ask which one they\'d open first and which one they\'d skip.', spin: 'Which one do you open first, and why?', task: 'Which one first?', html: () => L3.emails.box() }),
        { id: 'emails', game: true, notes: 'Everyone on a team has a different email, and two questions they can only answer from somebody else\'s. Click to start the clock, and again to end it. The time shows once a team has all eight answers. Four of the eight can\'t be answered from the email, so don\'t help.', build: L3.emails.sort },
        { id: 'r-emails', notes: 'One email per click: how long it took the teams on average to get both answers, and which teams got them right. For 1st Lt Quinn and TSgt Rowe the right answer was that you can\'t tell.', spin: 'What made that one hard?', task: 'What made it hard?', build: L3.emails.took },
        { id: 'cut', game: true, notes: 'The long one. Each person can only cross out their own sentences, so they have to agree on what stays. Click to start, and again to end it.', build: L3.emails.cut },
        { id: 'r-cut', notes: 'The more teams cut a sentence, the more it fades. The three marks beside each team are the three things Capt Mercer needs: two people Wednesday at 0700, steel toe boots, and names by 1500. First click highlights them. Second click is the short version.', spin: 'Which sentence did your team argue about?', task: 'What did you argue about?', build: L3.emails.cutR },
        S.slide('vague', { kicker: '1st Lt Quinn\'s email', title: 'Short, but what does Quinn need?', notes: 'One question and answer per click: six more emails and more than an hour. The last click is the email that would have done it the first time.', spin: 'When have you gotten one like this?', html: () => L3.emails.vague() }),
        S.slide('mixup', { kicker: 'TSgt Rowe\'s email', title: 'What day do you send them?', notes: 'First click is the date, second is the list that isn\'t there, third is the same email after somebody checked it.', spin: 'What would you do if you got this?', html: () => L3.emails.mixup() }),
        S.slide('good', { kicker: 'TSgt Wells\' email', title: 'The one that worked', notes: 'One reason per click. The Air Force calls the second one bottom line up front, or BLUF. The Tongue and Quill (AFH 33-337) covers all of this, and it\'s on Storm HQ under Documents and Policy.', spin: 'Which of the four do you skip the most?', task: 'Which one do you skip?', html: () => L3.emails.good() }),
      ] },

      { name: 'Activity - One Busy Afternoon', line: 'Everyone plays one person in the squadron', take: 'Say who, what, when and why it matters', slides: [
        S.slide('of-how', { kicker: 'Activity - One Busy Afternoon', title: 'How it works', notes: 'One step per click: the goal, a question to somebody who can look it up, the answer, the request, and the yes. Some requests need two people to say yes. The right side is the five buttons on their phones. Tell them talking is fine, and People shows which cadet has each person.', html: () => L3.office.how() }),
        { id: 'office', game: true, notes: 'Everyone is one person in the squadron. They can talk out loud and walk around, but every request and approval has to go through the phone. Pick the time, then click to start. The gold number on a portrait is how many requests are waiting on them. The computer covers anyone nobody plays. If somebody\'s phone dies, tap their portrait and the computer covers them. Two clicks end it early.', build: L3.office.play },
        { id: 'of-six', notes: 'One per click. Each of these said on their phone that it matters most, but the approvers couldn\'t see that. Ask the person if they told anybody.', spin: 'Did you tell anyone yours mattered most?', task: 'Did you tell them?', build: L3.office.mattered },
        { id: 'of-stuck', notes: 'When the goals got finished. Click for the busiest approvers. Ask one of them how they picked.', spin: 'Who were you waiting on?', task: 'Who were you waiting on?', build: L3.office.stuck },
        { id: 'of-wrote', notes: 'Real requests from today, cadets\' own first. First click is what came back, second is what went through. Ask what the difference is.', spin: 'What\'s missing from this one?', task: 'What\'s missing?', build: L3.office.wrote },
      ] },

      { name: 'Emotional Intelligence', line: 'Reading a mood, and managing your own', take: 'Know your own mood and read theirs before you talk', slides: [
        { id: 'mood', game: true, notes: 'Every team plays at the same time, so it gets loud. Each click picks a reader on every team, and their phone gives them a mood to say the line in. Their team guesses. Click for the answers, and again for the next reader. Four rounds, so everyone reads.', build: L3.mood },
        { id: 'four', notes: 'One part per click, and the picture plays it out. Mercer is in a bad mood and it spreads through the flight, then he notices, gets a hold of it, and sees that SSgt Marsh is having a harder day than he is. The four parts come from Daniel Goleman.', spin: 'Which of the four is hardest for you?', task: 'Which is hardest?', build: four },
      ] },

      { name: 'Listening', line: 'Six people have something to tell you, and no team hears it all', take: 'Receive, Appreciate, Summarize, Ask', slides: [
        { id: 'twice', notes: 'The same conversation two ways. One line per click. In the first one Mercer keeps looking at his phone. In the second one he puts it down, and SrA Lind tells him what she saw.', spin: 'What did he do differently?', task: 'What changed?', build: twice },
        S.slide('rasa', { explore: 'rasa', kicker: 'How to listen', title: 'RASA: four things a good listener does', notes: 'One per click. This comes from Julian Treasure. It stays on their phones during the listening rounds.', html: `<div class="abs ras">${RASA.map((r, i) => `<div data-c="${i + 1}"><i>${r[0][0]}</i>${ic(r[2], 100)}<b>${r[0]}</b><span>${r[1]}</span></div>`).join('')}</div>` }),
        { id: 'round1', game: true, notes: 'Half the teams get up and visit another team. Visitors are Capt Mercer and listen. The team they visit plays people in Alpha Flight, and only gives up the real answer if the listener earns it. Pick the time, then click to start. A click ends it early.', build: L3.round(1) },
        { id: 'round2', game: true, notes: 'Now the teams that were visited go visit a different team. Same rules.', build: L3.round(2) },
        { id: 'together', game: true, notes: 'Each team has only met four of the six people at most, so they have to send somebody to another team to find out about the rest. The whole team fills in one list, and two of the answers don\'t belong to anybody. Click to start, and again to end it.', build: L3.people },
        { id: 'heard', notes: 'One person per click. The numbers are the teams that got it right. A green edge means at least half of them did, and that\'s what the class knows from here on. Tap a card to change it.', spin: 'What did your listener do that made you open up?', task: 'What made you open up?', build: L3.heard },
      ] },

      { name: 'Speaking', line: 'Capt Mercer drafts a text', take: 'Honesty, Authenticity, Integrity, Love', slides: [
        S.slide('draft', { kicker: 'Monday, 1640', title: 'Capt Mercer starts a text', notes: 'He hasn\'t sent it. Give them time to read it, then go to the question.', spin: 'Read it out loud like you\'re him.', task: 'Read it out loud', html: () => `<div class="abs dft"><img class="in" src="${pic('mercer')}" alt="" style="--d:.1">${phone(DRAFT.map((d) => d[0]), 'in')}</div>` }),
        { id: 'habits', game: true, notes: 'One list for the whole team: match each line to the habit behind it. Click to start, and again to end it. Julian Treasure has seven of these habits. The seventh is dogmatism, which means treating your opinion like it\'s a fact.', build: H.play },
        { id: 'r-habits', notes: 'One line per click, with the teams that got it.', spin: 'Which one would bother you the most?', task: 'Which one bothers you most?', build: H.show },
        S.slide('hail', { kicker: 'How to speak', title: 'HAIL', notes: 'One per click. Also from Julian Treasure. In a minute each person on a team gets one of these four and writes that line.', spin: 'Which one do you hear the least?', html: () => `<div class="abs hal"><div class="hl4">${[['Honesty', 'Be clear and straight with people.'], ['Authenticity', 'Be yourself.'], ['Integrity', 'Do what you said you\'d do.'], ['Love', 'Want good things for them.']].map(([a, b], i) => `<p data-c="${i + 1}"><i>${a[0]}</i><b>${a}</b><span>${b}</span></p>`).join('')}</div>${phone(DRAFT.map((d) => d[0]), 'in')}</div>` }),
        { id: 'write', game: true, notes: 'Each person writes one line, and sees the rest of the team\'s lines as they\'re typed. Push them to read it out loud together before time runs out. Click to start, and again to end it.', build: L3.write },
        { id: 'texts', notes: 'One team per click. Somebody on that team reads it out loud, all four lines.', spin: 'Which line would you want to hear?', task: 'Which line would you keep?', build: L3.texts },
      ] },

      { name: 'Activity - The Announcement', line: 'Four team decisions on how you tell them', take: 'Everyone on your team knew something you didn\'t', slides: [
        { id: 'how', game: true, notes: 'Click to start the clock. Every phone on a team has one thing the others don\'t. Click for what each team picked, then have two teams that disagree make their case. Leads can still change their pick until the next click. Most teams win, and 1st Lt Cruz breaks a tie. If the storm ended badly with Colonel Frank, he sits in the back for this one.', spin: 'Make the case for your team.', task: 'Make the case', build: how },
        { id: 'r-how', notes: 'Fifteen faces, reacting to what the class picked.', spin: 'What would you be thinking?', build: (el) => react(el, 'how') },
        { id: 'first', game: true, notes: 'New lead on every team. Which one works depends on what their commander already did, so point at the reminder under the question. Click for the picks, then let two teams make their case.', spin: 'Say it like you would to them.', task: 'Say it out loud', build: first },
        { id: 'r-first', notes: 'Ask why it landed the way it did.', spin: 'What would you be thinking?', build: (el) => react(el, 'first') },
        { id: 'snow', game: true, notes: 'New lead again, and only a minute, because she\'s standing there. The commander made the call. Mercer doesn\'t love it.', spin: 'Say it to her.', task: 'Say it to her', build: snow },
        { id: 'r-snow', notes: 'If Colonel Frank is in the back, look at his face too.', spin: 'What would you be thinking?', build: (el) => react(el, 'snow') },
        { id: 'ex', game: true, notes: 'The last lead. A team only sees what it got right in Put It Together, so some teams know more than others. Anyone who already has an answer isn\'t on the list. The two that most teams picked get the help.', spin: 'Who did you leave out, and why?', task: 'Who got left out?', build: ex },
      ] },

      { name: 'Wrap-up', slides: [
        { id: 'sixty', notes: 'One person per click. Now they find out what was going on with anyone they didn\'t hear from.', spin: 'Who do you wish you\'d talked to?', build: sixty },
        { id: 'turned', notes: 'One result per click. All of it comes from what they heard, what they picked and who their commander is.', spin: 'What would you do differently?', build: turned },
        { id: 'change', explore: 'try', notes: 'Tap anything to change it and see how the 60 days would have gone. On their phones they can do the same thing.', spin: 'What would you change?', task: 'Change one thing', build: change },
        { id: 'three', notes: 'Their own commander first, then one per click, with the same votes. Words only show where the commander made a difference.', spin: 'Would you still hire the same commander?', task: 'Same hire?', build: three },
        { id: 'flights', notes: 'If every team had run its own flight with its own picks and what it knew. One click for how they all came out. The gold row is what the class did together.', spin: 'What did your team do differently?', task: 'What did you do differently?', build: flights },
        { id: 'noone', notes: 'There are 48 ways to tell them: four ways, four first sentences, three commanders. Green ones can go right on all four. The same 48 three times: if they hadn\'t listened to anyone, with what they heard, and if they\'d heard all six.', spin: 'What does listening first get you?', build: noone },
        { id: 'thennow', notes: 'What they\'d have done alone, beside what the teams decided.', spin: 'Did your team change your mind?', build: thennow },
        { id: 'block', notes: 'The end of Block 1 at the 250th: the hire, the patch, the storm and the announcement. Every one of them was their call.', spin: 'Which one would you take back?', task: 'Which would you take back?', build: block },
        S.summary(), S.recap(),
        S.ask('need', { corner: () => pic('mercer'), hero: () => tag(I.ear, 'Listening') + tag(I.mouth, 'Speaking'), type: 'vote', kicker: 'On your phones', prompt: 'Which do you need to work on more?', opts: ['Listening', 'Speaking'], pics: [pim(I.ear), pim(I.mouth)], secs: 30, spin: 'Which one, and why?', task: 'Which one, and why?', notes: 'Leads into the discussion post, so hear from one or two people and save the rest for that.' }),
        S.next({ lesson: 'Wargaming', when: 'Monday 1 February', post: 2, due: ['**Discussion post #2:** Which do you need to work on more, listening or speaking? Explain why, and name one thing you\'ll do about it this semester. Due Sunday 31 January.', 'Block 1 finishes with **wargaming**, on Monday 1 and Wednesday 3 February. You\'ll be on a team again, and every seat will know something the others don\'t.'] }),
      ] },
    ],
  });

  // ====================================================================== the pictures
  function man(c) { return `<svg class="man ${c}" viewBox="0 0 24 40" width="${c ? 190 : 38}" height="${c ? 190 : 62}" fill="currentColor" aria-hidden="true">${c ? '<path d="M3 38V6h2v32zM21 38V6h2v32zM3 4h20v2H3z" opacity=".35"/><circle cx="14" cy="20" r="3.200"/><path d="M8 24l6-1 3 5-2 6 5 3H7z"/>' : '<circle cx="12" cy="6" r="5"/><path d="M4 14h16v13h-3v12H7V27H4z"/>'}</svg>`; }
  function phone(lines, m) { return `<div class="phn"><header>Alpha Flight<small>16 people</small></header>${lines.map((l, i) => `<p ${m === 'in' ? `class="in" style="--d:${0.4 + i * 0.45}"` : `data-c="${i + 1}"`}>${l}</p>`).join('')}${m === 'in' ? '<footer>Not sent</footer>' : ''}</div>`; }

  // the commander, the patch and how the storm came out, each with a way to change it if this computer doesn't know
  function recap(el) {
    const draw = (still) => { const k = ST.get('cc'), p = k && P[k], v = storm();
      el.innerHTML = head('Last time at the 250th', k ? 'The night of the storm' : 'Who did you hire?') + (k ? `<div class="abs lst2"><div class="cmd in" style="--d:.15"><img src="${pic(k)}" alt=""><b>Lt Col ${p.last}</b><span>Your commander</span></div><div class="st4" data-stay>${SAY.map((s, i) => `<button type="button" data-s="${i}" class="in ${v[i] ? 'ok' : 'no'}" style="--d:${0.3 + i * 0.15}">${i < 3 ? ic(WIC[i], 60) : `<img src="${pic('frank')}" alt="">`}<span>${s[v[i] ? 0 : 1]}</span>${mark(v[i])}</button>`).join('')}</div></div>
        <div class="abs pts2" data-stay><span>${Q.patchNow() ? '' : 'Which patch did you pick?'}</span>${Object.keys(Q.patches).map((c) => `<button type="button" data-pt="${c}" class="${c === Q.patchNow() ? 'on' : ''}" aria-label="${Q.patches[c].name}"><img src="../squadron/art/patch-${c}.svg" alt=""></button>`).join('')}</div>` : '')
        + `<div class="abs ccs${k ? ' small' : ''}" data-stay>${Q.ccs.map((c) => `<button type="button" data-cc="${c}" class="${c === k ? 'on' : ''}"><img src="${pic(c)}" alt=""><span>Lt Col ${P[c].last}</span></button>`).join('')}</div>`;
      if (still) el.querySelectorAll('.in').forEach((x) => { x.style.animation = 'none'; x.style.opacity = 1; x.style.transform = 'none'; });
      const on = (q, f) => el.querySelectorAll(q).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(b.dataset); draw(1); room().push(); }; });
      on('[data-cc]', (d) => ST.set('cc', d.cc)); on('[data-pt]', (d) => ST.set('patch', d.pt));
      on('[data-s]', (d) => { const s = ST.get('storm'), x = storm().slice(); x[d.s] = !x[d.s]; ST.set('storm4', { sig: s ? JSON.stringify(s) : '', v: x }); }); };
    draw(); return {};
  }

  // the network after the storm: the intruder goes, the other ways in light up, and somebody watches each one
  function net() {
    const N = [[420, 110], [560, 60], [700, 130], [850, 70], [980, 150], [500, 260], [660, 300], [820, 250], [960, 330], [380, 340], [1090, 250]], E = [[0, 1], [1, 2], [2, 3], [3, 4], [0, 5], [5, 6], [6, 7], [7, 4], [2, 7], [2, 5], [7, 8], [5, 9], [4, 10], [8, 10], [6, 9]], D = [1, 4, 6, 9, 10];
    return `<div class="abs net3"><svg viewBox="300 -25 880 425" fill="none" aria-hidden="true"><g class="wr">${E.map(([a, b]) => `<path d="M${N[a]}L${N[b]}"/>`).join('')}</g>${N.map(([x, y]) => `<circle class="nd" cx="${x}" cy="${y}" r="17"/>`).join('')}<g class="bad" data-until="1"><circle cx="700" cy="130" r="27"/><path d="M690 120l20 20M710 120l-20 20"/></g>
      ${D.map((d, i) => `<g data-c="2" class="dr" style="transition-delay:${i * 0.18}s"><rect x="${N[d][0] - 24}" y="${N[d][1] - 30}" width="48" height="60" rx="5"/><circle cx="${N[d][0] + 12}" cy="${N[d][1]}" r="3.500"/></g>`).join('')}${D.map((d, i) => `<g data-c="3" class="ey" style="transition-delay:${i * 0.12}s"><path d="M${N[d][0] - 34} ${N[d][1] - 48}q34-36 68 0q-34 36-68 0z"/><circle cx="${N[d][0]}" cy="${N[d][1] - 48}" r="9"/></g>`).join('')}</svg>
      <div>${[['The intruder is gone.', I.back], ['They left five other ways back in.', I.door], ['Somebody has to watch them day and night until every one is closed.', I.eye]].map(([t, d], i) => `<p data-c="${i + 1}">${ic(d, 52)}${t}</p>`).join('')}</div></div>`;
  }

  // two weeks of the calendar: Monday to Friday now, then half of each crew on every day and every night
  function cal() {
    const W = 'MTWTFSSMTWTFSS'.split(''), on = [1, 1, 0, 0, 1, 1, 1, 0, 0, 1, 1, 0, 0, 0], R = [['Days', ['quinn', 'ford', 'mills', 'marsh'], on, 'd'], ['Days', ['park', 'webb', 'hunt'], on.map((x) => 1 - x), 'd'], ['Nights', ['blake', 'diaz', 'nash', 'long'], on, 'n'], ['Nights', ['lind', 'snow', 'holt'], on.map((x) => 1 - x), 'n']];
    return `<div class="abs cal2"><div class="rw hd"><span></span><span></span>${W.map((w, i) => `<b class="${i % 7 > 4 ? 'we' : ''}">${w}</b>`).join('')}</div>${R.map(([t, who, o, c], r) => `<div class="rw"><span class="t">${t}</span><span class="fc">${who.map((k) => `<img src="${pic(k)}" alt="">`).join('')}</span>${W.map((_, i) => `<i class="${i % 7 < 5 ? 'was' : ''}"><u data-c="1" class="${o[i] ? c : ''}" style="transition-delay:${(i * 0.05 + r * 0.08).toFixed(2)}s">${o[i] ? (c === 'd' ? '0600' : '1800') : ''}</u></i>`).join('')}</div>`).join('')}</div><p class="abs now2" data-until="1">Now: Monday to Friday, with weekends off</p>
      <div class="abs cal4">${[['12 hours', '0600 to 1800, or 1800 to 0600'], ['Every other weekend', 'On for two or three days, then off'], ['60 days', `Starting ${day0()}`], ['Day 30', 'The crews trade days and nights']].map(([a, b], i) => `<div data-c="2" style="transition-delay:${i * 0.15}s"><b>${a}</b><span>${b}</span></div>`).join('')}</div>`;
  }

  // what the commander did first
  function already(el) {
    const c = T.CC[cc()]; el.innerHTML = head('Before you say a word', `What ${boss()} already did`) + `<div class="abs alr"><img class="in" src="${pic(cc())}" alt="" style="--d:.15"><div>${[[c.help, 'ok', 'This helps'], [c.hurt, 'no', 'This gets in the way']].map(([x, k, t], i) => `<section class="${k}" data-c="${i + 1}">${mark(!i)}<div><small>${t}</small><b>${x[0]}</b><p>${x[1]}</p></div></section>`).join('')}</div></div>`;
    return deck().S.clicky(el);
  }

  // emotional intelligence on Mercer and his flight: the mood spreads, he notices, settles, sees somebody else's, and does something about it
  function four(el) {
    const F = [['Self-awareness', 'Know your own mood.', I.mine], ['Self-management', 'Get a hold of it before you talk.', I.trust], ['Social awareness', 'Read other people\'s moods.', I.eye], ['Relationship management', 'Do something about what you saw.', I.nod]], who = ['quinn', 'marsh', 'webb', 'diaz', 'hunt', 'park'];
    const M = [['upset', 'upset'], ['upset', 'upset'], ['', 'upset'], ['', 'm'], ['happy', 'happy']], CAP = ['Capt Mercer had a bad morning, and now everyone\'s having one.', '“I\'m in a bad mood, and it\'s not their fault.”', 'He takes a minute before he walks in.', 'SSgt Marsh hasn\'t said a word all day.', '“Marsh, you got a minute?”'];
    el.innerHTML = head('Emotional intelligence', 'Four parts') + `<div class="abs ei4">${F.map((f) => `<p>${ic(f[2], 60)}<b>${f[0]}</b><span>${f[1]}</span></p>`).join('')}</div><div class="abs eis"><div class="ring">${who.map((k, i) => `<img data-k="${k}" style="--a:${i * 60 - 90}deg" src="${pic(k)}" alt="">`).join('')}<img class="mid" src="${pic('mercer')}" alt=""><i></i><i></i></div><p></p></div><p class="abs src5">Daniel Goleman</p>`;
    let n = 0; const P4 = [...el.querySelectorAll('.ei4 p')], s = el.querySelector('.eis'), cap = s.querySelector('p');
    const show = () => { P4.forEach((p, i) => { p.className = i < n ? 'on' : ''; if (i === n - 1) p.className = 'on cur'; }); s.className = 'abs eis k' + n; const [m, o] = M[n]; s.querySelector('.mid').src = pic('mercer', m || undefined);
      s.querySelectorAll('[data-k]').forEach((x) => { const k = x.dataset.k; x.classList.toggle('see', n === 3 && k === 'marsh'); x.src = pic(k, o === 'm' ? (k === 'marsh' ? 'upset' : undefined) : o); }); cap.textContent = CAP[n]; };
    show(); return { next() { if (n > 3) return false; n++; show(); return true; } };
  }

  // the same talk with SrA Lind, twice
  function twice(el) {
    const A = [['lind', 'It\'s probably nothing, but the new schedule has a hole in it.'], ['mercer', 'Ha, don\'t they all.'], ['lind', 'Never mind, sir.']], B = [['lind', 'It\'s probably nothing, but the new schedule has a hole in it.'], ['mercer', 'What did you see?'], ['lind', 'Nobody\'s on the floor from 1755 to 1810, when the crews trade.'], ['mercer', 'So for 15 minutes a night, nobody\'s watching. What would you do?'], ['lind', 'Overlap the crews by 15 minutes, sir.']];
    const col = (L, t, c, at) => `<section class="${c}"><h3>${t}</h3>${L.map(([w, s], i) => `<p class="${w}" ${i || at ? `data-c="${i + at}"` : ''}><img src="${pic(w)}" alt=""><span>${s}</span></p>`).join('')}</section>`;
    el.innerHTML = head('Listening', 'The same talk, twice') + `<div class="abs tw2">${col(A, `${ic(I.text, 44)} He's looking at his phone`, 'bad', 0)}<div data-c="3">${col(B, `${ic(I.ear, 44)} He puts it down`, 'good', 3)}</div></div>`;
    return deck().S.clicky(el);
  }

  // who already has an answer before MSgt Banks makes room for two
  function covers() { const c = T.covered(base()), f = L3.found(), o = []; if (c.includes('park')) o.push(`${nm('park')} has the exact dates, so he can plan around them.`); if (c.includes('holt')) o.push(`${nm('holt')} is fine, because it doesn't start until 1 March.`); if (c.includes('long')) o.push(`${nm('long')} ${f.includes('long') ? 'told you she wants nights' : 'spoke up in the small group and asked for nights'}, so ${nm('marsh')} can stay on days.`); return o.join('\n') || 'Nobody else has an answer yet.'; }

  // fifteen faces after each vote
  const REACT = {
    how: () => [[4, [['quinn', 'The whole flight\'s here. This must be big.'], ['diaz', 'At least we\'re all hearing it together.']]], [4, [['ford', 'What did you tell the night crew?'], ['nash', 'What did you tell the day crew?']]], [12, [['mills', 'I heard it starts Tuesday.'], ['hunt', 'I heard Thursday.'], ['nash', 'Why didn\'t he tell us himself?']]], [12, [['holt', 'Is this real?'], ['ford', 'Who do we ask about this?'], ['cruz', 'My phone won\'t stop.']]]],
    first: () => { const c = cc(), bad = { hayes: [['nash', 'But what\'s it for?'], ['mills', 'Is somebody going to tell us why?']], cole: [['hunt', 'So do I have to sign up?'], ['mills', 'I thought they wanted volunteers.']] }[c], good = { hayes: [['mills', 'That\'s the first time anybody\'s told us why.'], ['quinn', 'Okay, that makes sense.']], cole: [['hunt', 'So it isn\'t volunteers. Good to know.'], ['quinn', 'I can plan around that.']], price: [['hunt', 'So it\'s 60 days. I heard it was a year.'], ['quinn', 'Okay. That\'s what the boss said too.']] }[c], f = T.CC[c].fix;
      return [0, 1, 2].map((i) => (f == null || f === i ? [3, good] : [9, bad])).concat([[14, [['nash', 'Is he joking about this?'], ['ford', 'I\'ve got kids.'], ['long', '…']]]]); },
    snow: () => [[13, [['snow', 'So he doesn\'t agree with it either.'], ['cruz', 'The boss is going to hear about that.']]], [3, [['snow', 'Okay. I don\'t like it, but okay.'], ['ford', 'Thanks for being straight with us.']]], [11, [['snow', 'No, it wasn\'t, sir.'], ['mills', 'Everybody knows whose idea it was.']]], [5, [['snow', 'Okay. Tomorrow, then.'], ['nash', 'He\'d better come back with an answer.']]]] };
  const OPT = { how: T.HOW, first: T.FIRST, snow: T.SNOW };
  function react(el, q) {
    const t = teamT(q), i = t.any ? t.top : q === 'snow' ? 1 : 0, [up, bub] = REACT[q]()[i], talk = bub.map((b) => b[0]), hp = up < 6 ? 5 : 0, order = ALPHA.map((k, j) => [(j * 7 + 3) % 15, k]).sort((a, b) => a[0] - b[0]).map((x) => x[1]), loud = up > 8, m = {};
    order.forEach((k, j) => { m[k] = j < up ? 'upset' : j >= 15 - hp ? 'happy' : ''; }); talk.forEach((k) => { m[k] = loud ? 'upset' : q === 'snow' && k === 'snow' ? '' : 'happy'; });
    const fr = frankIn() && (i < 2 || q !== 'how') ? ['', { how: 'He came to watch.', first: up > 8 ? 'He\'s taking notes.' : 'He nodded once.', snow: ['He wrote that one down.', 'He almost smiled.', 'He shook his head.', 'He\'s going to check on that tomorrow.'][i] }[q]] : null;
    el.innerHTML = head({ how: 'How you told them', first: 'What you said first', snow: 'What you told SrA Snow'.replace('SrA Snow', nm('snow')) }[q], OPT[q][i][0]) + `<div class="abs rsub in" style="--d:.2">${q === 'how' ? '' : `“${OPT[q][i][1]}”`}</div>
      <div class="abs rc15">${ALPHA.map((k, j) => `<div style="--d:${(0.4 + (j % 5) * 0.08 + Math.floor(j / 5) * 0.12).toFixed(2)}s"><img src="${pic(k, m[k] || undefined)}" alt="">${talk.includes(k) ? `<q>“${bub.find((b) => b[0] === k)[1]}”</q>` : ''}</div>`).join('')}</div>
      <div class="abs rv4">${OPT[q].map((o, j) => `<p class="${j === i ? 'on' : ''}">${ic({ how: HIC, first: FIC, snow: SIC }[q][j], 38)}<span>${o[0]}</span><b>${t.c[j]}</b></p>`).join('')}${t.tie ? `<small><img src="${pic('cruz')}" alt="">It was a tie, so ${nm('cruz')} picked.</small>` : ''}${fr ? `<div class="frk in" style="--d:1.2"><img src="${pic('frank')}" alt=""><span><b>Colonel Frank, in the back</b>${fr[1]}</span></div>` : ''}</div>`;
    return {};
  }

  // 60 days later, person by person
  function sixty(el) {
    const [o, r] = save(), f = o.found;
    el.innerHTML = head('Sixty days later', 'How it went at home') + `<div class="abs six6">${r.people.map(([id, ok, line], i) => `<section data-c="${i + 1}" class="${ok ? 'ok' : 'no'}"><img src="${pic(id, ok ? 'happy' : 'upset')}" alt=""><div><b>${nm(id)}</b><small>${T.by(id).need}${f.includes(id) ? '' : '. You never found out.'}</small><p>${line}</p></div>${mark(ok)}</section>`).join('')}</div>`;
    return deck().S.clicky(el);
  }
  function turned(el) {
    const [, r] = save(), n = r.four.filter((x) => x[0]).length;
    el.innerHTML = head('Sixty days later', 'How it turned out') + `<div class="abs trn">${r.four.map((x, i) => `<section data-c="${i + 1}" class="${x[0] ? 'ok' : 'no'}">${omk(i, x[0], 84)}<div><b>${T.OUT[i]}</b><p>${x[1]}</p></div>${mark(x[0])}</section>`).join('')}</div><p class="abs up4" data-c="5" style="top:760px;padding:16px 28px"><b>${n} of 4.</b> The last way in was closed on day 58, so the schedule ended on time.</p>`;
    return deck().S.clicky(el);
  }

  // every choice as a row of buttons, with the four results beside them
  function change(el) {
    const me = all(); let o = JSON.parse(JSON.stringify(me));
    const same = () => JSON.stringify({ ...o, ex: o.ex.slice().sort() }) === JSON.stringify({ ...me, ex: me.ex.slice().sort() });
    const draw = () => { const r = T.run(o), cv = T.covered(o), row = (t, k, L, on) => `<div class="cr"><h3>${t}</h3><div>${L.map((x, i) => `<button type="button" data-k="${k}" data-v="${x[0]}" class="${on(x[0], i) ? 'on' : ''}${x[3] ? ' me' : ''}"${x[4] ? ' disabled' : ''}>${x[2] || ''}<span>${x[1]}</span></button>`).join('')}</div></div>`;
      el.innerHTML = head('What if', 'Change anything') + `<div class="abs chg" data-stay><div class="lf">${row('Commander', 'cc', Q.ccs.map((c) => [c, P[c].last, `<img src="${pic(c)}" alt="">`, c === me.cc]), (v) => v === o.cc)}${[['How', 'how', T.HOW, HIC], ['First', 'first', T.FIRST, FIC], [P.snow.last, 'snow', T.SNOW, SIC]].map(([t, k, L, C]) => row(t, k, L.map((x, i) => [i, x[0], ic(C[i], 28), i === me[k]]), (v) => v === o[k])).join('')}${row('Who gets help', 'ex', T.PEOPLE.map((p) => [p.id, P[p.id].last, `<img src="${pic(p.id)}" alt="">`, me.ex.includes(p.id), cv.includes(p.id)]), (v) => o.ex.includes(v) || cv.includes(v))}${row('You heard from', 'found', T.PEOPLE.map((p) => [p.id, P[p.id].last, `<img src="${pic(p.id)}" alt="">`, me.found.includes(p.id)]), (v) => o.found.includes(v))}</div>
        <div class="rt">${r.four.map((x, i) => `<section class="${x[0] ? 'ok' : 'no'}">${omk(i, x[0], 56)}<div><b>${T.OUT[i]}</b><p>${x[1]}</p></div></section>`).join('')}<button type="button" class="bk"${same() ? ' disabled' : ''}>Back to your picks</button></div></div>`;
      el.querySelectorAll('.chg [data-k]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); const { k, v } = b.dataset; if (k === 'cc') o.cc = v; else if (k === 'ex') { if (o.ex.includes(v)) return; o.ex = o.ex.concat(v).slice(-2); } else if (k === 'found') o.found = o.found.includes(v) ? o.found.filter((x) => x !== v) : o.found.concat(v); else o[k] = +v;
        const c = T.covered(o); o.ex = o.ex.filter((x) => !c.includes(x)); T.PEOPLE.forEach((p) => { if (o.ex.length < 2 && !c.includes(p.id) && !o.ex.includes(p.id)) o.ex.push(p.id); }); draw(); }; });
      el.querySelector('.bk').onclick = (e) => { e.stopPropagation(); o = JSON.parse(JSON.stringify(me)); draw(); }; };
    draw(); return {};
  }

  // the same votes under all three
  function three(el) {
    const o = all(), me = o.cc, N = Object.fromEntries(Q.ccs.map((k) => [k, T.run({ ...o, cc: k }).four])), dif = (k, j) => N[k][j][0] !== N[me][j][0], any = (j) => Q.ccs.some((k) => dif(k, j)), none = [0, 1, 2, 3].every((j) => !any(j));
    el.innerHTML = head('Back to the hire', 'Same words, different commander') + `<div class="abs h3" style="left:90px;top:200px;width:1420px">${[me, ...Q.ccs.filter((k) => k !== me)].map((k, i) => `<section ${i ? `data-c="${i}"` : 'class="me in" style="--d:.2"'}><header><img src="${pic(k)}" alt=""><div><h2>Lt Col ${P[k].last}</h2><small>${T.CC[k].hurt[0]}</small></div></header>${N[k].map((x, j) => `<div class="${x[0] ? 'ok' : 'no'}${dif(k, j) ? ' dif' : ''}">${omk(j, x[0])}<p><b>${T.OUT[j]}</b>${(i ? dif(k, j) : any(j)) ? x[1] : ''}</p></div>`).join('')}</section>`).join('')}</div><p class="abs h3n" data-c="2">${none ? 'With what you picked, all four come out the same under any of them.' : 'What changed is what people had already heard.'}</p>`;
    return deck().S.clicky(el);
  }

  // four ways to tell them by four first sentences, for each commander, at their best
  const cell = (c, h, f, found) => { let b = null; for (const s of [1, 3, 2, 0]) for (const ex of T.pairs({ cc: c, how: h, found })) { const o = { cc: c, how: h, first: f, snow: s, ex, found }, g = T.good(o); if (!b || g > b.g) b = { g, o }; } return b; };
  // every team with a flight of its own, and the class on top
  function flights(el) {
    const t = L3.teams(1), row = (name, o, me, i) => { const r = T.run(o).four, n = r.filter((x) => x[0]).length; return `<section class="${me ? 'me ' : ''}in" style="--d:${0.1 + i * 0.07}"><b>${name}</b>${[[HIC, T.HOW, o.how], [FIC, T.FIRST, o.first], [SIC, T.SNOW, o.snow]].map(([C, L, v]) => `<span>${ic(C[v], 38)}${L[v][0]}</span>`).join('')}<i>${o.ex.map((k) => `<img src="${pic(k)}" alt="${nm(k)}">`).join('')}</i><div data-c="1">${r.map((x, j) => omk(j, x[0], 46)).join('')}<em>${n}</em></div></section>`; };
    el.innerHTML = head('What if', 'Every team with its own flight') + `<div class="abs flt" style="--h:${Math.min(76, Math.floor(560 / (t.length + 1)) - 8)}px"><section class="hd"><b></b><span>How</span><span>First</span><span>${P.snow.last}</span><span>Helped</span><span>How it turned out</span></section>${row('The class', all(), 1, 0)}${t.map((_, i) => row('Team ' + (i + 1), teamO(i), 0, i + 1)).join('')}</div>`;
    return deck().S.clicky(el);
  }
  function noone(el) {
    const f = all().found, A = T.PEOPLE.map((p) => p.id), box = (found) => Q.ccs.flatMap((k) => [0, 1, 2, 3].flatMap((h) => [0, 1, 2, 3].map((x) => cell(k, h, x, found).g === 4))), L = [['If you hadn\'t listened to anyone', []], [`What you heard: ${f.length} of 6 people`, f], ['If you\'d heard all six', A]].map(([t, x]) => [t, box(x), x]);
    el.innerHTML = head('Every way it could go', 'How many can go right on all four?') + `<div class="abs no3">${L.map(([t, b, x], i) => `<section data-c="${i + 1}" class="${i === 1 ? 'me' : ''}"><div class="ppl">${A.map((k) => `<img src="${pic(k)}" class="${x.includes(k) ? '' : 'dim'}" alt="">`).join('')}</div><h3>${t}</h3><div class="g48">${b.map((g, j) => `<i class="${g ? 'ok' : ''}" style="--d:${(j % 16) * 0.03}s"></i>`).join('')}</div><b>${b.filter(Boolean).length}<small>of 48</small></b></section>`).join('')}</div><p class="abs huge ctr" data-c="4" style="left:90px;top:742px;width:1420px;font-size:54px">There is <b>no one right answer</b> to leadership.</p>`;
    return deck().S.clicky(el);
  }

  function thennow(el) {
    const a = tally('whatif', 4), b = teamT('how'), D = ((room().done['x-dc-how'] || {}).t || {}), W = (q, i) => (q === 'how' ? L3.teams(1).filter((_, t) => D[t] && D[t].v === i).flat() : room().list().filter((p) => p.ans[q] && p.ans[q].v === i));
    const col = (t, x, q, c) => `<section${c ? ` data-c="${c}"` : ''}><h3>${t}</h3>${T.HOW.map((h, i) => `<div class="${x.any && x.top === i ? 'on' : ''}">${ic(HIC[i], 54)}<p><b>${h[0]}</b><span class="fs">${W(q, i).map((p) => face(p, W(q, i).length > 14 ? 24 : 34)).join('')}</span></p><em>${x.c[i]}${q === 'how' ? `<small>team${x.c[i] === 1 ? '' : 's'}</small>` : ''}</em></div>`).join('')}</section>`;
    el.innerHTML = head('Then and now', 'How would you tell them?') + `<div class="abs tn2">${col('On your own', a, 'whatif')}${col('With your team', b, 'how', 1)}</div>`;
    return deck().S.clicky(el);
  }

  // Block 1 at the 250th: four things they decided
  function block(el) {
    const [o, r] = save(), st = storm(), pt = Q.patchNow();
    const C = [['The hire', `<img src="${pic(o.cc)}" alt="">`, `Lt Col ${P[o.cc].last}`, `<span>${Q.style[o.cc].is}</span>`], ['The patch', pt ? `<img class="pt" src="../squadron/art/patch-${pt}.svg" alt="">` : ic(I.trust, 200), pt ? Q.patches[pt].name : 'No patch yet', '<span>On every sleeve in the squadron</span>'],
      ['The storm', `<img src="${pic('blake')}" alt="">`, `${st.filter(Boolean).length} of 4 went well`, `<div>${st.map((x, i) => `<u class="om ${x ? 'ok' : 'no'}" style="--om:52px">${i < 3 ? ic(WIC[i]) : `<img src="${pic('frank')}" alt="">`}</u>`).join('')}</div>`], ['The announcement', `<img src="${pic('mercer')}" alt="">`, `${r.four.filter((x) => x[0]).length} of 4 went well`, `<div>${r.four.map((x, i) => omk(i, x[0], 52)).join('')}</div>`]];
    el.innerHTML = head('Block 1', 'What you did at the 250th') + `<div class="abs blk">${C.map(([t, im, b, x], i) => `<section data-c="${i + 1}"><h3>${t}</h3>${im}<b>${b}</b>${x}</section>`).join('')}</div>`;
    return deck().S.clicky(el);
  }
})();
