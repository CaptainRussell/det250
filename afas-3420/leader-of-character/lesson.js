/* AFAS 3420 lesson 1, Wed 20 Jan 2027: A Leader of Character / Briefing Expectations (Captain Russell).
 * The class names what made their best leader good, sorts those words into the framework, then plays Col Frank,
 * the made-up group commander: three lieutenant colonels, one cyber squadron, and a little more known about them each round. Making the case for a
 * pick leads into the advocacy briefing. The three officers are invented; their files are in officers.js, which also
 * draws the printed board packages in packages/.
 * Objectives and samples of behavior are word for word from the AY26-27 lesson plans.
 */
(function () {
  'use strict';
  const FW = [['Live honorably', 'var(--h)'], ['Lift others', 'var(--l)'], ['Elevate performance', 'var(--p)']];
  const OF = window.OFFICERS, OL = OF.list, MAJ = OL.map((o) => 'Lt Col ' + o.last), PIC = OL.map((o) => o.art), TONE = ['#ff9f6e', '#b79cf7', '#6fd3e8'];
  const ic = (d) => `<svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  // what the board knows so far, by round. The newest line is marked, and the older ones stay on every later slide.
  const base = (o) => [`${o.strat[0]} ${o.strat[1]}`, `PFRA ${o.pfra.total}, ${o.pfra.cat}`, `${o.deploy} deployment${o.deploy > 1 ? 's' : ''}${o.decs[0][0] === 'BSM' ? ', Bronze Star' : ''}`, o.job];
  const known = (o, r) => base(o).concat(r > 1 ? [o.sayShort] : [], r > 2 ? [o.hidShort] : []);
  const facts = (r) => OL.map((o) => known(o, r).map((f, i, a) => (r > 1 && r < 4 && i === a.length - 1 ? '*' : '') + f));
  const li = (a) => a.map((t) => `<li>${t}</li>`).join('');
  const cand = (i, list, cls, r) => `<div class="cand ${cls || ''}"><div><img src="${PIC[i]}" alt=""><h2>${MAJ[i]}</h2><ul class="kn">${li(known(OL[i], r))}</ul></div><ul class="say1">${list.map((t, k) => `<li${k ? ` data-c="${k}"` : ''}>${t}</li>`).join('')}</ul></div>`;
  const board = (n) => ({ type: 'vote', kicker: `Round ${n}`, opts: MAJ, pics: PIC, facts: facts(n), notes: 'Ask someone from each group why before you move on.', spin: 'Who did you pick, and why?', task: 'Who did you pick?' });
  // one officer's record on one slide
  const record = (o) => `<div class="rec"><div class="who"><img src="${o.art}" alt=""><h2>Lt Col ${o.last}</h2><p>${o.job}</p></div>
    <div class="nums">${[[o.strat[0], o.strat[1]], [o.pfra.total, 'PFRA, ' + o.pfra.cat], [o.deploy, o.deploy > 1 ? 'Deployments' : 'Deployment'], [o.years, 'Years in uniform']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    <div class="path"><i></i>${o.career.map((c) => `<div><b>${c[5]}</b><span>${c[3]}${c[6] ? '<br>' + c[6] : ''}</span></div>`).join('')}</div>
    <div class="low"><div>${o.decs.map((d) => `<p>${OF.ribbon(d[0], d[1], 106)}<span>${OF.ribbons[d[0]].name}</span></p>`).join('')}</div><div>${o.edu.slice(1).map((e) => `<p><b>Master's</b><span>${e[1]}</span></p>`).join('')}${o.pme.slice(1).map((e) => `<p><b>${e[0].includes('Command') ? 'ACSC' : 'Air War College'}</b><span>${e[1]}</span></p>`).join('')}</div></div></div>`;
  const HOME = '<path d="M3 11l9-8 9 8M5 10v10h14V10"/><path d="M12 17s-3-2-3-3.700a1.600 1.600 0 0 1 3-.8 1.600 1.600 0 0 1 3 .8c0 1.700-3 3.700-3 3.700z"/>', NEXT = '<path d="M4 20l6-6 4 3 6-9M20 8v5M20 8h-5"/>', PLAN = '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>';
  const person = (o) => `<div class="cand per"><div><img src="${o.art}" alt=""><h2>Lt Col ${o.last}</h2></div><ul class="say1">${[[HOME, 'Family', o.family], [NEXT, 'What\'s next', o.next], [PLAN, 'First 90 days', o.plan.replace(' in the first 90 days', '')]].map(([d, h, t]) => `<li>${ic(d)}<div><small>${h}</small>${t}</div></li>`).join('')}</ul></div>`;

  // big pictures for the three ideas
  const art = (c, d) => `<svg viewBox="0 0 200 200" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const COMPASS = art('var(--h)', '<circle cx="100" cy="100" r="82" class="draw" pathLength="1"/><path d="M100 30v12M100 158v12M30 100h12M158 100h12" /><g class="needle"><path d="M100 46l16 54H84z" fill="var(--h)" /><path d="M100 154l16-54H84z" /></g><circle cx="100" cy="100" r="5" fill="#0a1428"/>');
  const LIFT = art('var(--l)', '<path d="M20 172h72v-34h72V104" class="draw" pathLength="1"/><circle cx="66" cy="66" r="15"/><path d="M66 82v44M66 126l-14 44M66 126l14 12M66 92l42-8"/><g class="lift"><circle cx="138" cy="24" r="14" fill="var(--l)"/><path d="M138 40v36M138 76l-10 28M138 76l14 28M138 50l-28 32M138 50l24 14"/></g>');
  const PEAK = art('var(--p)', '<path d="M12 176l52-74 26 32 50-86 48 128z" class="draw" pathLength="1"/><path d="M64 102l-10 26 14-6 10 12M140 48l-16 42 18-10 16 16" stroke-width="4"/><g class="lift"><path d="M140 48V14"/><path d="M140 14l30 9-30 10z" fill="var(--p)"/></g>');
  const idea = (pic, c, t, p, s) => `<div class="idea" style="--c:${c}">${pic}<div><b>${t}</b><p>${p}</p><small data-c="1">${s}</small></div></div>`;

  AFAS.lesson({
    id: 'leader-of-character',
    name: 'A Leader of Character',
    accent: '#4ea8ff',
    art: '<img src="art/icon.svg" alt="">',
    objectives: [
      { kind: 'Affective', text: 'Value the elements of the “Leader of Character” Framework.', sob: ['Participate in activities and discussions about living honorably, lifting others, and elevating performance.', 'Complete an activity summarizing Leader of Character concepts.'] },
      { kind: 'Cognitive', text: 'Apply the briefing skills required to advocate for a position and deliver a convincing argument.', sob: ['Use an appropriate persuasive organizational pattern to organize advocacy briefings.', 'Demonstrate strategies for presenting persuasive briefings consistent with The Tongue and Quill.', 'Deliver an advocacy briefing that adheres to established grading criteria.'] },
    ],
    parts: (S) => [
      { name: 'Start', slides: [S.join(), S.rules(), S.title(), S.objectives(), S.overview()] },

      { name: 'Your best leader', line: 'What made them good, in one word', take: 'You already know what a leader of character looks like', slides: [
        S.ask('w-leader', { type: 'words', kicker: 'On your phones', prompt: 'Think of the best leader you\'ve ever worked for. What\'s **one word** for them?', max: 16, secs: 60, spin: 'Tell us about the leader you\'re thinking of.', task: 'Who was it?', notes: 'Spin for two or three stories. Click a word to take it off the wall.',
          bots: ['Honest', 'Patient', 'Humble', 'Fair', 'Calm', 'Driven', 'Prepared', 'Caring', 'Present', 'Demanding', 'Loyal', 'Funny', 'Consistent', 'Selfless', 'Sharp'] }),
        S.beats('framework', { kicker: 'The Leader of Character framework', title: '', notes: 'It comes from the Air Force Academy. A leader of character does all three.', beats: [
          ['Live honorably', idea(COMPASS, 'var(--h)', 'Live honorably', 'You practice the virtues in our Core Values, and you do it consistently.', 'That includes the days when nobody would ever find out.')],
          ['Lift others', idea(LIFT, 'var(--l)', 'Lift others', 'You help people become their best possible selves.', 'You have to know them well enough to know what that is.')],
          ['Elevate performance', idea(PEAK, 'var(--p)', 'Elevate performance', 'You make the team better at a common and noble purpose.', 'People can tell when the only purpose is somebody\'s next promotion.')]] }),
        S.ask('fit', { type: 'vote', kicker: 'On your phones', prompt: 'Which one does **your word** fit best?', opts: FW.map((f) => f[0]), subs: ['Consistently practices the virtues in our Core Values', 'Helps people become their best possible selves', 'Makes the team better at a common and noble purpose'], lean: [3, 4, 2] }),
        { id: 'columns', notes: 'One click moves every word into its column. Ask why the shortest column is the shortest.', spin: 'Is your word in the right column?', task: 'Right column?', build: columns },
        S.ask('q-sort', { type: 'sort', prompt: 'What is each one **mostly** about?', groups: ['Honor', 'Lift', 'Perform'], secs: 60, cards: [['Tells the boss about a mistake first', 0], ['Turns down credit that isn\'t theirs', 0], ['Finds an Airman the class they\'ve wanted', 1], ['Stays late to teach a new lieutenant', 1], ['Cuts a three-day process to one', 2], ['Drops a report nobody reads', 2]], why: 'You can argue some of these, and that\'s **fine**. Most good calls touch more than one.' }),
      ] },

      { name: 'The hire', line: 'Three officers, one cyber squadron, and you decide', take: 'A strong record can hide a gap in character', slides: [
        S.slide('charge', { kicker: 'You\'re Colonel Frank, commander of the 230th Cyberspace Operations Group', notes: 'Colonel Frank is the boss every squadron commander in this story answers to, and the class plays Frank today. The group, the squadron, the people, the numbers and the problems are made up. The other units and the bases are real. It doesn\'t really work this way. A central command board builds a list of officers who can command, and commanders hire from it. Nobody on a real board sees most of what you\'ll hear in rounds 2 and 3.', html: `<img class="abs in" src="../squadron/art/frank.svg" alt="Col Frank" style="left:1330px;top:92px;width:180px;height:180px;border-radius:24px;border:3px solid var(--gold);--d:.1"><div class="abs" style="left:90px;top:100px;width:1190px"><p class="huge in" style="--d:.2;margin-top:10px;font-size:62px">Pick the next commander of the <b>${OF.board.unit}</b>.</p></div>
          <div class="abs need" style="left:90px;top:330px;width:1420px">${[['40', 'people, on shift day and night'], ['2 years', 'until the next big inspection'], ['Half', 'of those who can leave this year plan to']].map(([n, t], i) => `<div class="in" style="--d:${0.4 + i * 0.15}"><b>${n}</b><span>${t}</span></div>`).join('')}</div>
          <div class="abs" style="left:90px;top:590px;width:1420px;display:grid;grid-template-columns:repeat(3,1fr);gap:26px">${OL.map((o, i) => `<div class="in" style="--d:${0.9 + i * 0.2};display:flex;align-items:center;gap:22px"><img src="${o.art}" alt="" style="width:170px;height:170px;border-radius:24px;border:3px solid var(--gold)"><div><b style="font:700 38px var(--serif)">Lt Col ${o.last}</b><p class="lab" style="margin:6px 0 0">${o.job}</p></div></div>`).join('')}</div><p class="abs lab in" style="left:90px;top:796px;width:1420px;margin:0;font-size:22px;--d:1.500">The group, the squadron, the people and the problems are made up. The other units are real.</p>` }),
        { id: 'folders', notes: 'Split the room in three and hand out the printed packages, one officer per group. Click the clock to start four minutes. Then spin for one person per group to brief their officer.', spin: 'Brief Colonel Frank on your officer. What stood out?', task: 'Brief your officer', build: folders },
        S.beats('r1', { kicker: 'Round 1: the record', title: '', notes: 'One officer per click, and the group that read the folder talks through it.', beats: OL.map((o) => [o.last, record(o)]) }),
        S.beats('people', { kicker: 'Round 1: the person', title: '', notes: 'Good spot to point out that a real evaluation can\'t mention family or marital status, and nobody hiring can hold it for or against anyone. Ask whether it changed how they see each officer.', beats: OL.map((o) => [o.last, person(o)]) }),
        S.ask('v1', Object.assign(board(1), { prompt: 'Going off the package, who gets the squadron?', lean: [6, 4, 1] })),
        S.beats('r2', { kicker: 'Round 2: what their people say', title: '', beats: OL.map((o, i) => [o.last, cand(i, o.say.map((t) => `“${t}”`), 'say', 1)]) }),
        S.ask('v2', Object.assign(board(2), { prompt: 'Now who gets it?', lean: [2, 7, 3] })),
        S.beats('r3', { kicker: 'Round 3: what isn\'t in the package', title: '', beats: OL.map((o, i) => [o.last, cand(i, [o.hid], 'hid', 2)]) }),
        S.ask('v3', Object.assign(board(3), { prompt: 'Knowing all of that, who gets it?', lean: [3, 3, 5] })),
        { id: 'pitch', notes: 'Spin for one person per officer if you can. Click the clock to start each minute.', spin: 'Make the case for your pick. You have one minute.', task: 'Make the case', build: pitch },
        S.ask('v4', Object.assign(board(4), { kicker: 'Final vote', prompt: 'You\'ve heard the arguments. Last vote.', lean: [2, 3, 7] })),
        { id: 'shift', notes: 'One round per click. Ask someone who changed their vote what did it.', spin: 'What changed your mind?', task: 'What changed your mind?', build: shift },
        S.slide('gaps', { kicker: 'The three officers', title: 'Everybody was missing something', notes: 'One officer per click.', html: `<div class="abs gaps" style="left:90px;top:210px;width:1420px">${OL.map((o) => o.bars).map((v, i) => `<div class="gap3" data-c="${i + 1}"><img src="${PIC[i]}" alt=""><h3>${MAJ[i]}</h3><div class="bars">${FW.map((f, k) => `<div class="${v[k] < 40 ? 'low' : ''}"><i style="--v:${v[k] * 0.72}%;--c:${f[1]}"></i>${['Honor', 'Lift', 'Perform'][k]}</div>`).join('')}</div></div>`).join('')}</div>` }),
        S.ask('coach', { type: 'vote', kicker: 'On your phones', prompt: 'You\'re still Colonel Frank, and you\'ll be their boss. Which gap would you **trust yourself to coach**?', opts: ['Hayes doesn\'t know his people', 'Cole signed something false', 'Price\'s team misses its goals'], pics: PIC, lean: [6, 1, 5], spin: 'Which one, and how would you start?', task: 'How would you coach it?', notes: 'Ask why hardly anyone picks one of them, if that\'s how it lands.' }),
      ] },

      { name: 'This semester', sweep: 'This semester', line: 'Where we\'re headed, and your advocacy briefing', take: 'Your briefing takes a side and runs 5 to 9 minutes', slides: [
        { id: 'road', notes: 'One block per click.', build: road },
        S.slide('points', { kicker: 'This semester', title: 'Where your 100 points come from', html: `<div class="abs pts" style="left:90px;top:215px;width:1420px">${[['Participation', 10, ''], ['Discussion posts', 10, ''], ['Wargaming', 20, '1 and 3 Feb'], ['Practicum', 20, '22 and 24 Mar'], ['Advocacy briefing', 20, 'the date you pick today'], ['Final reflection', 20, 'due 10 May at 1200']].map(([n, p, w], i) => `<div class="in" style="--d:${0.2 + i * 0.15}"><b>${n}</b><span style="--w:${p * 5}%">${p}<small>${w}</small></span></div>`).join('')}</div>` }),
        S.beats('advocacy', { kicker: 'Your advocacy briefing', title: '', beats: [
          ['The job', '<p class="huge">Get us to <b>agree</b> with you.</p><p class="sub">You just did this. You picked a commander, gave your reasons and tried to move votes. For your briefing, you pick the topic, and it has to have two sides.</p>'],
          ['Time', '<p class="huge" style="margin-top:20px">5 to 9 minutes</p><div class="gauge"><i class="no" style="left:0;width:41.667%"></i><i class="ok"></i><i class="no" style="left:75%;right:0"></i><b>You pass</b></div><div class="gl"><span style="left:41.667%">5:00</span><span style="left:75%">9:00</span></div><p class="sub" data-c="1">Under 5 or over 9 is an automatic unsatisfactory, so time yourself out loud at home.</p>'],
          ['Style', '<p class="huge">Outline it and practice it.</p><p class="sub">The Tongue and Quill calls this a prepared briefing. You know your points cold, and the words come out a little different every time you say them.</p>'],
          ['Pattern', '<div class="flow"><div><h3>Problem and solution</h3><ol><li><b>Problem</b>What\'s wrong, and why it matters</li><li><b>Options</b>A few ways to fix it</li><li><b>Your fix</b>The one you want, and why</li></ol></div><div data-c="1"><h3>Pro-Con Plus One</h3><ol><li><b>Pros</b>Reasons for it</li><li><b>Cons</b>The fair case against it</li><li><b>Plus one</b>One more strong reason for it</li></ol></div></div>'],
          ['Your grade', `<p class="huge" style="margin-top:10px;font-size:64px">Mostly how well you brief it</p><ul class="form6">${[['<path d="M4 5h16v11H9l-5 4z"/><path d="M9 10.500h.01M12 10.500h.01M15 10.500h.01"/>', 'Few verbal pauses'], ['<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>', 'Confidence'], ['<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M12 16v5M8 21h8"/>', 'Slides that help you'], ['<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>', 'Inside the time limit']].map(([d, t]) => `<li>${ic(d)}${t}</li>`).join('')}</ul><p class="sub">The grade sheet is Holm Center Form 6. Read it before you build your slides.</p>`]] }),
        S.ask('q-inform', { type: 'sort', prompt: 'Which topics take a side?', groups: ['Just informs', 'Takes a side'], secs: 45, cards: [['How promotion boards work', 0], ['What a combatant command does', 0], ['The history of the Space Force', 0], ['Every cadet should fly before commissioning', 1], ['The Air Force needs more warrant officers', 1], ['Phones must stay out of LLAB', 1]], why: 'Look for **should**, **must** or **needs**. If nobody could disagree with it, it\'s an informative briefing.' }),
        S.ask('dates', { type: 'signup', kicker: 'On your phones', prompt: 'Pick your briefing date', secs: 0, opts: ['Mon 25 Jan', 'Wed 27 Jan', 'Mon 8 Feb', 'Wed 10 Feb', 'Mon 15 Feb', 'Wed 17 Feb', 'Mon 22 Feb', 'Wed 24 Feb', 'Mon 1 Mar', 'Wed 3 Mar', 'Mon 8 Mar', 'Mon 29 Mar', 'Mon 5 Apr', 'Wed 7 Apr', 'Mon 12 Apr', 'Wed 14 Apr', 'Mon 19 Apr', 'Wed 21 Apr', 'Wed 28 Apr', 'Wed 10 Mar', 'Wed 31 Mar (up to five)'].sort(byDate), caps: Array(20).fill(1).concat(5), notes: 'First come, first served. Take a picture of this slide for the calendar.', spin: 'What topic are you thinking about?', task: 'What\'s your topic?' }),
      ] },

      { name: 'Wrap-up', slides: [
        S.ask('q-purpose', { type: 'choice', prompt: 'In the framework, you elevate performance **toward what**?', opts: ['Higher numbers than the unit next door', 'A common and noble purpose', 'Whatever the boss asks for', 'Your next assignment'], ans: 1, why: 'Hayes had the numbers and still lost people.' }),
        S.ask('q-time', { type: 'choice', prompt: 'You nail your briefing, but it runs **9 minutes and 20 seconds**. What happens?', opts: ['Nothing, 20 seconds is close enough', 'You lose a couple of points', 'It\'s an automatic unsatisfactory', 'You get cut off at nine'], ans: 2, why: 'It\'s 5 to 9 minutes with no grace period.' }),
        S.ask('q-pattern', { type: 'choice', prompt: 'You give three reasons for, two against, then **one last reason for**. Which pattern is that?', opts: ['Problem and solution', 'Chronological', 'Pro-Con Plus One', 'BLUF'], ans: 2, why: 'You were fair to the other side, and yours is the last thing we heard.' }),
        S.ask('q-team', { type: 'slider', prompt: 'How many of your 100 points come from the **wargame and the practicum** together?', min: 0, max: 100, step: 5, unit: '', start: 10, ans: 40, tol: 40, ticks: [0, 20, 40, 60, 80, 100], why: '20 each. You\'ll do both as part of a team.' }),
        S.ask('sticker', { type: 'words', long: true, kicker: 'On your phones', prompt: 'Finish it: **A leader of character…**', info: 'Keep it short enough to fit on a bumper sticker.', max: 60, secs: 90, spin: 'Read yours and tell us where it came from.', task: 'Read yours',
          bots: ['tells you the truth before you have to ask', 'knows your name and your kids\' names', 'gets the job done and brings everybody along', 'does the right thing at 0200', 'makes the people around them better', 'owns it when it goes wrong', 'signs only what\'s true'] }),
        { id: 'room', notes: 'All of it came from them. One piece per click.', spin: 'What would you add?', task: 'What would you add?', build: ours }, S.summary(),
        S.slide('next', { kicker: 'Before you go', notes: 'Then take questions.', html: '<div class="abs big"><p class="huge in" style="--d:.1;margin:0">Next time: <b>Leadership</b></p><p class="sub in" style="--d:.3">Monday 25 January. Discussion post #1 is due that week, and the first two advocacy briefings are that Monday and Wednesday.</p></div>' }),
      ] },
    ],
  });

  function byDate(a, b) { const M = { Jan: 1, Feb: 2, Mar: 3, Apr: 4 }, k = (s) => { const p = s.split(' '); return (/five/.test(s) ? 9 : M[p[2]]) * 100 + +p[1]; }; return k(a) - k(b); }

  // the words from the wall start where they were and move into the column each person picked
  function columns(el) {
    const S = window.AFASDeck || {}, room = S.room, W = room ? room.list().filter((p) => p.ans['w-leader'] && !(room.done['x-w-leader'] || {})[p.cid]) : [];
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Your words</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Where your best leaders stood out</h1><div class="abs cols">${FW.map((f, i) => `<section style="left:${i * 480}px;--c:${f[1]}"><h3>${f[0]}</h3></section>`).join('')}</div>`;
    const box = el.querySelector('.cols'), n = [0, 0, 0];
    const chips = W.map((p, i) => { const c = document.createElement('div'), v = p.ans.fit ? p.ans.fit.v : null; c.className = 'chip'; c.innerHTML = `<img class="pxf" src="${AFASChars.src(p.char)}" alt=""><span></span>`; c.lastChild.textContent = p.ans['w-leader'].v;
      c.style.left = (i % 6) * 236 + 'px'; c.style.top = 40 + Math.floor(i / 6) * 74 + 'px'; box.appendChild(c); const k = v == null ? 0 : n[v]++; return { c, v, k }; });
    let done = false;
    return { next() { if (done) return false; done = true; box.classList.add('go'); chips.forEach(({ c, v, k }, i) => { c.style.transitionDelay = i * 0.03 + 's'; if (v == null) { c.style.opacity = 0; return; } const three = n[v] > 20; c.style.left = v * 480 + 14 + (k % 2) * 220 + 'px'; c.style.top = 74 + Math.floor(k / 2) * (three ? 44 : 53) + 'px'; c.style.borderColor = FW[v][1]; }); return true; } };
  }

  // a clock that starts and resets on a click
  function clock(el, secs) {
    const b = el.querySelector('.minute'), n = b.querySelector('b'), a = b.querySelector('.arc'), s = b.querySelector('span'), say = (v) => (secs > 60 ? Math.floor(v / 60) + ':' + String(v % 60).padStart(2, 0) : v); let t = 0;
    n.textContent = say(secs); const stop = () => { clearInterval(t); t = 0; };
    b.onclick = (e) => { e.stopPropagation(); b.blur(); if (t) { stop(); n.textContent = say(secs); a.style.strokeDashoffset = 0; s.textContent = 'Start'; return; }
      const t0 = Date.now(); s.textContent = 'Reset'; t = setInterval(() => { const left = Math.max(0, secs - (Date.now() - t0) / 1000); n.textContent = say(Math.ceil(left)); a.style.strokeDashoffset = 100 - left / secs * 100; if (!left) clearInterval(t); }, 100); };
    return { leave: stop };
  }
  const CLOCK = '<button type="button" class="abs minute in" style="--d:.5"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle class="arc" cx="50" cy="50" r="46" pathLength="100"/></svg><b></b><span>Start</span></button>';

  // the class's words, the ones said most first; the ones taken off the wall stay off
  function words(n) {
    const room = AFASDeck.room, off = room.done['x-w-leader'] || {}, m = new Map();
    room.list().forEach((p) => { const a = p.ans['w-leader']; if (!a || off[p.cid]) return; const t = a.v.trim(), k = t.toLowerCase(), e = m.get(k) || { t: t[0].toUpperCase() + t.slice(1), n: 0 }; e.n++; m.set(k, e); });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, n).map((e) => e.t);
  }
  // the most picked options of a vote (more than one on a tie): [options, votes, voters]
  function most(q, n) { const c = Array(n).fill(0); let all = 0; AFASDeck.room.list().forEach((p) => { if (p.ans[q]) { c[p.ans[q].v]++; all++; } }); const top = Math.max(...c); return [c.map((n, i) => n === top ? i : -1).filter((i) => i >= 0), top, all]; }

  function folders(el) {
    const top = words(6);
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Round 1: the package</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Read your officer's folder</h1>
      <ul class="abs steps short" style="left:90px;top:200px;width:900px">${['Find one strength', 'Find one concern', 'Find one thing the package doesn\'t tell you'].map((t, i) => `<li class="in" style="--d:${0.3 + i * 0.2}">${t}</li>`).join('')}</ul>
      <div class="abs inside in" style="left:90px;top:680px;width:1420px;--d:1">${['Priorities', 'Career timeline', 'SURF', 'Performance brief', 'Citation', 'Fitness'].map((t) => `<span>${ic('<path d="M6 2h8l4 4v16H6z"/><path d="M14 2v4h4M9 11h6M9 15h6"/>')}${t}</span>`).join('')}</div>${top.length ? `<div class="abs want in" style="left:90px;top:586px;width:1420px;--d:.8"><small>You said good leaders are</small>${top.map((t) => `<b>${AFASDeck.esc(t)}</b>`).join('')}</div>` : ''}<div class="reading">${CLOCK}</div>`;
    return clock(el, 240);
  }

  // everything the board has learned stays up while people argue
  function pitch(el) {
    el.classList.add('pitch');
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Change some minds</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Make the case for your pick</h1>
      <ol class="abs how" style="left:90px;top:195px;width:1090px">${['Say who you want', 'Give two reasons', 'Take on the worst part'].map((t, i) => `<li class="in" style="--d:${0.3 + i * 0.15}">${t}</li>`).join('')}</ol>
      <div class="abs know" style="left:90px;top:300px;width:1090px">${OL.map((o) => `<section class="in" style="--d:.7"><header><img src="${o.art}" alt=""><b>Lt Col ${o.last}</b></header><ul>${li(known(o, 3))}</ul></section>`).join('')}</div>${CLOCK}`;
    return clock(el, 60);
  }

  // three lines, one round per click
  function shift(el) {
    const room = window.AFASDeck.room, V = ['v1', 'v2', 'v3', 'v4'], C = V.map((q) => MAJ.map((_, i) => room.list().filter((p) => p.ans[q] && p.ans[q].v === i).length)), mx = Math.max(4, ...C.flat());
    const x = (r) => 130 + r * 330, y = (n) => 500 - n / mx * 440;
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Your votes</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">How the room moved</h1>
      <svg class="abs shift" style="left:90px;top:210px" width="1420" height="610" viewBox="0 0 1420 610"><g stroke="var(--line)" stroke-width="2">${V.map((_, r) => `<line x1="${x(r)}" x2="${x(r)}" y1="40" y2="510"/>`).join('')}</g>${['The package', 'Their people', 'Not in the package', 'After the pitches'].map((t, r) => `<text x="${x(r)}" y="560" text-anchor="middle">${t}</text>`).join('')}<g id="sh"></g></svg>`;
    const g = el.querySelector('#sh'); let k = 0;
    const show = () => {
      let h = ''; MAJ.forEach((_, i) => { if (k) h += `<path pathLength="1" stroke="${TONE[i]}" d="M${x(k - 1)} ${y(C[k - 1][i])}L${x(k)} ${y(C[k][i])}"/>`; h += `<circle cx="${x(k)}" cy="${y(C[k][i])}" r="11" fill="${TONE[i]}"/>`; });
      g.insertAdjacentHTML('beforeend', h); const old = g.querySelector('.names'); if (old) old.remove();
      // names sit beside the newest point, nudged apart when two officers are tied or close
      const L = MAJ.map((m, i) => ({ m, i, y: y(C[k][i]) + 10 })).sort((a, b) => a.y - b.y); L.forEach((l, i) => { if (i) l.y = Math.max(l.y, L[i - 1].y + 38); });
      const over = L[2].y - 530; if (over > 0) L.forEach((l) => { l.y -= over; });
      g.insertAdjacentHTML('beforeend', `<g class="names">${L.map((l) => `<text class="nm" x="${x(k) + 24}" y="${l.y}" style="fill:${TONE[l.i]}">${l.m} ${C[k][l.i]}</text>`).join('')}</g>`);
    };
    show(); return { next() { if (k >= 3) return false; k++; show(); return true; } };
  }

  // the end of the lesson, built from what this class said
  function ours(el) {
    const W = words(8), [fw, fn, fa] = most('fit', 3), [cc, cn, ca] = most('v4', 3), [co, on, oa] = most('coach', 3), L = AFASDeck.room.list(), moved = L.filter((p) => p.ans.v1 && p.ans.v4 && p.ans.v1.v !== p.ans.v4.v).length;
    const GAP = ['Hayes doesn\'t know his people', 'Cole signed something false', 'Price\'s team misses its goals'], none = '<b class="none">No votes in yet</b>', each = (a) => a.length > 1 ? ' each' : '';
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">This class</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">What you said today</h1><div class="abs ours" style="left:90px;top:210px;width:1420px">
      <section class="wide in" style="--d:.3"><small>Your best leaders were</small><p class="wds">${W.map((w) => `<b>${AFASDeck.esc(w)}</b>`).join('') || none}</p></section>
      <section data-c="1"><small>Most of those words were about</small>${fa ? `${fw.map((i) => `<b style="color:${FW[i][1]}">${FW[i][0]}</b>`).join('')}<span>${fn} of ${fa} of you${each(fw)}</span>` : none}</section>
      <section data-c="2"><small>You gave the squadron to</small>${ca ? `<div class="pk">${cc.length > 1 ? '' : `<img src="${PIC[cc[0]]}" alt="">`}<div>${cc.map((i) => `<b>${MAJ[i]}</b>`).join('')}<span>${cn} of ${ca} votes${each(cc)}${moved ? `, and ${moved} of you changed your pick along the way` : ''}</span></div></div>` : none}</section>
      <section data-c="3"><small>The gap you'd trust yourself to coach</small>${oa ? `${co.map((i) => `<b>${GAP[i]}</b>`).join('')}<span>${on} of ${oa} of you${each(co)}</span>` : none}</section></div>`;
    const ps = [...el.querySelectorAll('[data-c]')]; let k = 0; return { next() { if (k >= 3) return false; ps[k++].classList.add('on'); return true; } };
  }

  function road(el) {
    const B = [['Weeks 1-2', 'Foundations', 'Character, leadership, communication'], ['Weeks 3-6', 'Building the team', 'Storm Front, morale, mentoring'], ['Weeks 7-10', 'Thinking and deciding', 'Ethics, conflict, innovation, the practicum'], ['Weeks 11-14', 'The Air Force up close', 'Cadre tell you what the job is really like'], ['Weeks 15-17', 'Reflection', 'A Storm Front rematch, change, your final video']];
    const P = [[140, 400], [410, 180], [710, 400], [1000, 180], [1290, 400]];
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">This semester</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Where we\'re headed</h1><div class="abs road"><svg width="1420" height="580" fill="none"><path d="M0 290H1420" stroke="var(--line)" stroke-width="10" stroke-linecap="round"/><path d="M0 290H1420" stroke="var(--gold)" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="transition:stroke-dashoffset .8s"/></svg>
      ${B.map((b, i) => `<div class="stop" data-c="${i + 1}" style="left:${P[i][0] - 135}px;${i % 2 ? 'bottom:320px' : 'top:320px'}"><em>${b[0]}</em><b>${b[1]}</b><span>${b[2]}</span></div>`).join('')}</div>`;
    const line = el.querySelectorAll('.road path')[1], ps = [...el.querySelectorAll('[data-c]')]; let k = 0;
    return { next() { if (k >= 5) return false; k++; ps[k - 1].classList.add('on'); line.style.strokeDashoffset = 1 - (P[k - 1][0] + (k === 5 ? 130 : 0)) / 1420; return true; } };
  }
})();
