/* AFAS 3420 lesson 2, Mon 25 Jan 2027: Leadership (Captain Russell). A storm knocks out the power at the 250th at night, and the class
 * is 2d Lt Blake, the only officer in the building. Meta-leadership first (our own picture of it, since he'd rather not assign the video),
 * six scored questions, and the top score becomes the incident lead. Then the storm, one POP-DOC step at a time. What they ask, who
 * they call and what they tell Col Frank decide the next morning. The story branches: the 2300 decision opens one of three pages with its
 * own problem and choices, nine endings in all (paths.js).
 * The objective and samples of behavior are word for word from the AY26-27 lesson plan (Organizational Leadership Theory).
 */
(function () {
  'use strict';
  const Q = SQUADRON, P = Q.people, ART = '../squadron/art/', ST = AFASStory, PATHS = AFASPaths, pic = (k) => ART + Q.pic(k), nm = (k) => `${P[k].rank} ${P[k].last}`;
  const ic = (d, px) => `<svg viewBox="0 0 24 24" width="${px || 56}" height="${px || 56}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const head = (k, t) => `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">${k}</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">${t}</h1>`;
  const deck = () => window.AFASDeck, esc = (s) => deck().esc(s);
  const DIM = [['The Person', 'How you handle yourself'], ['The Situation', 'What\'s happening, and what needs to be done about it'], ['Connectivity', 'Who you lead: down, up, across and beyond']];
  const STEP = [['Perceive', 'Find out what\'s happening.'], ['Orient', 'Work out what it means and what you still don\'t know.'], ['Predict', 'Look for the pattern. What happens next?'], ['Decide', 'Pick a course of action.'], ['Operationalize', 'Turn the decision into tasks for people.'], ['Communicate', 'Tell everyone who needs to know, and keep telling them.']];
  const DIR = [['Down', 'your crew'], ['Up', 'your bosses'], ['Across', 'other units on base'], ['Beyond', 'people outside the unit you can\'t direct']];
  // the row of steps over every storm slide, with the time
  const strip = (i, t) => `<div class="pd"><b>${t}</b>${STEP.map((s, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}">${s[0]}</i>`).join('')}</div>`;

  // ---- the commander they hired in lesson 1, or whoever he taps on the first slide
  const cc = () => ST.get('cc') || 'hayes';
  const CC = PATHS.cc, ok2 = (ok, px) => ic(ok ? '<circle cx="12" cy="12" r="9.500"/><path d="M7.500 12.500l3 3 6-7"/>' : '<circle cx="12" cy="12" r="9.500"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>', px);

  // ---- Perceive: eight reports, one per phone
  const REPORT = [['My screens went dark at 2215, and so did the ones next to me.', 0, 'lind'], ['The generator light on the wall panel is green.', 0, 'long'], ['The thermometer in the server room says 72.', 0, 'snow'], ['I counted heads. All seven of us are here.', 0, 'diaz'],
    ['It\'s an attack. It has to be.', 1, 'nash'], ['I heard the whole base is out.', 1, 'holt'], ['The gate guard says it\'ll be back in ten minutes.', 1, 'dunn'], ['My buddy says that generator only lasts an hour.', 1, 'moss']];
  // ---- Orient: eight questions, and what each one gets you
  const ASKQ = [['How hot can the server room get?', 'The servers shut themselves off at 95 degrees.'], ['How long will the generator last?', 'Two days. It runs the computers, but not the air conditioning.'], ['What does tonight\'s mission need?', 'Four analysts and working servers for two hours. It starts at 2345.'], ['Is it just us, or the whole base?', 'The east side of the base. It\'s the storm, and nobody attacked us.'],
    ['Whose fault is it?', 'A tree\'s. It fell on a power line.'], ['Does Colonel Frank know yet?', 'Not from us.'], ['When was the generator last tested?', 'Three weeks ago. It\'s fine.'], ['Is the coffee maker on the generator?', 'It isn\'t. TSgt Diaz is taking it hard.']];
  // ---- Decide
  const DEC = PATHS.map((p) => p.t);
  const YES = ['“Midnight. I\'ll hold you to that.”', '“When?” He hangs up before you can answer.', '“2330.” He hangs up.', '“I called you.”'];   // Col Frank, right after each answer
  // ---- Operationalize: nine calls in four directions, and what each office says in the morning if nobody called
  const IC = { day: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 5a3.500 3.500 0 0 1 0 6.500M18 14a6 6 0 0 1 3.500 6"/>', post: '<path d="M4 21V9l8-5 8 5v12zM9 21v-6h6v6M12 4V1"/>', ce: '<path d="M14.500 6.500a4.500 4.500 0 0 0-6 5.500L3 17.500 6.500 21l5.500-5.500a4.500 4.500 0 0 0 5.500-6l-3 3-3-1-1-3z"/>', comm: '<path d="M12 20v-9M8 20h8M8.500 7.500a5 5 0 0 1 7 0M5.500 4.500a9 9 0 0 1 13 0"/><circle cx="12" cy="10" r="1"/>', sis: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M8 8l2.500 2L8 12M13 12h3"/>', pow: '<path d="M13 2L5 13h6l-1 9 9-12h-7z"/>', sup: '<path d="M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM9 12l2 2 4-4"/>' };
  const CALL = [{ k: 'day', t: 'The day crew, to come in early', s: 'Day crew', in: 0, no: 'We walked in at 0600 to half the screens dark, and nobody had told us.' },
    { k: 'reyes', t: 'Maj Reyes', s: 'Maj Reyes', p: 'reyes', in: 1, no: 'I found out from the command post. I should\'ve heard it from you.' }, { k: 'cc', t: 'Your commander', s: 'Commander', in: 1 }, { k: 'post', t: 'The wing command post', s: 'Command post', in: 1, no: 'The wing commander asked us what was going on at your building. We didn\'t know.' },
    { k: 'ce', t: 'Civil engineers', s: 'Civil engineers', in: 2, no: 'We had two portable coolers on the truck all night. Nobody asked for one.' }, { k: 'comm', t: 'Base communications squadron', s: 'Base comm', in: 2, no: 'We spent two hours checking your network line. It was fine the whole time.' }, { k: 'sis', t: 'A sister cyber squadron', s: 'Sister squadron', in: 2, no: 'We had a full crew here with nothing to do.' },
    { k: 'pow', t: 'The power company', s: 'Power company', in: 3, no: 'We already had a truck at that tree by 2300.' }, { k: 'sup', t: 'The unit counting on tonight\'s mission', s: 'Supported unit', in: 3, no: 'We heard there was a problem from somebody else.' }];
  const callName = (c) => (c.k === 'cc' ? nm(cc()) : c.s), callPic = (c) => (c.k === 'cc' || c.p ? `<img src="${pic(c.p || cc())}" alt="">` : `<span>${ic(IC[c.k], 44)}</span>`);
  // ---- Communicate: what Blake tells Col Frank
  const SAY = ['We lost power, sir. The crew is on it, and we should be back up by midnight.', 'We\'re on the generator, sir. I don\'t want to guess, so I\'ll call when I know more.', 'We\'re on the generator and the room is heating up, sir. Here\'s our plan. I\'ll call you at 2330.', 'Maj Reyes has the details, sir. Can I have him call you right back?'];
  const SAYS = ['Back up by midnight', 'I\'ll call when I know more', 'Here\'s our plan, and I\'ll call at 2330', 'Maj Reyes will call you'];

  // who they can call at 2215, before the lesson has taught them anything ('cc' is whoever they hired)
  const FIRST = ['cc', 'reyes', 'mercer', 'diaz', 'kemp', 'cross', 'vega', 'grady'], first = () => FIRST.map((k) => (k === 'cc' ? cc() : k));

  // ---- the room's own answers
  const room = () => deck().room;
  const votes = (q, n) => { const c = Array(n).fill(0); room().list().forEach((p) => { if (p.ans[q]) c[p.ans[q].v]++; }); return c; };
  const lead = () => room().list().sort((a, b) => (b.score || 0) - (a.score || 0))[0];
  const calls = () => (room().list().some((p) => p.ans.calls) ? deck().S.top('calls').map((i) => CALL[i].k) : ['reyes', 'cc', 'ce', 'sup', 'sis']);
  // a vote's result. The incident lead has one tie breaker for the night: x-lead holds { used: the vote they spent it on, [that vote]: their pick }
  const mem = () => { const d = room().done; return d['x-lead'] || (d['x-lead'] = {}); };
  const tally = (q, n) => { const c = votes(q, n), o = c.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]); return { c, top: o[0][1], close: o[0][0] - o[1][0] <= 2, tie: o[0][0] === o[1][0] }; };
  const final = (q, n) => { const m = mem(); return m[q] == null ? tally(q, n).top : m[q]; };

  AFAS.lesson({
    id: 'leadership',
    no: 2,
    name: 'Leadership',
    points: true,
    stakes: 'The top scoring student is in charge when things go wrong.',
    explore: 7,
    accent: '#7cc4ff',
    photos: ['f35', 'kc46', 'rq4', 'hangar', 'c17'],
    objectives: [{ kind: 'Cognitive', text: 'Understand the meta-leadership theory.', sob: ['Describe the three dimensions of the meta-leadership model.', 'Recall the steps in the POP-DOC model.'],
      ans: ['**The Person** is how you handle yourself. **The Situation** is what\'s happening and what to do about it. **Connectivity** is who you lead: down, up, across and beyond.', 'Perceive, Orient, Predict, Decide, Operationalize, Communicate.'] }],
    parts: (S) => [
      { name: 'Start', slides: [S.join(), S.rules(), S.title(), S.objectives(), S.overview()] },

      { name: 'The Night Shift', line: 'Your new commander, and who\'s on duty tonight', take: 'In a crisis, most of us think of one person to call', slides: [
        { id: 'recap', notes: 'The commander they hired in lesson 1. If the wrong commander or patch shows, tap the right one at the bottom.', build: recap },
        S.slide('night', { explore: 'crew', kicker: 'Monday night at the 250th', title: 'You\'re 2d Lt Blake', notes: 'Everyone plays Blake from here on. This is the whole night crew, and Blake is the only officer in the building.', html: `<div class="abs night" style="left:90px;top:210px;width:1420px"><div class="me in" style="--d:.2"><img src="${pic('blake')}" alt=""><div><p>You've been in the job for eight weeks.</p><p>You're the only officer in the building.</p></div></div><div class="crew7">${['diaz', 'nash', 'long', 'lind', 'snow', 'holt'].map((k, i) => `<div class="in" style="--d:${0.5 + i * 0.12}"><img src="${pic(k)}" alt=""><b>${nm(k)}</b><span>${P[k].trait}</span></div>`).join('')}</div></div>` }),
        S.ask('first', { type: 'vote', kicker: '2215', prompt: 'The lights go out, and half the screens go dark. **Who do you call first?**', info: 'The org chart is on your phone, under the names.', opts: FIRST, now: () => ({ opts: first().map(nm), pics: first().map(pic), jobs: first().map((k) => P[k].title) }), get explore() { return 'org-' + cc(); }, below: true, secs: 90, spin: 'Who are you calling, and why them?', task: 'Who first?', notes: 'No help from the lesson yet. We come back to these at the end. The org chart on their phones says more about each job. 1st Lt Kemp and TSgt Cross run the servers, Mr. Grady is the technical director, and TSgt Diaz is on shift with Blake.', lean: [3, 5, 3, 3, 4, 2, 1, 2] }),
      ] },

      { name: 'Meta-Leadership', line: 'Three dimensions, six steps, and a scored round', take: 'The Person, the Situation and Connectivity', slides: [
        { id: 'model', explore: 'model', notes: 'One piece per click, and each one plays by itself. Meta means a wide view: people, events and circumstances all at once. It came out of studying how leaders acted in real disasters.', spin: 'When did a leader\'s mood change how you felt?', build: model },
        S.slide('popdoc', { explore: 'model', kicker: 'The Situation', title: 'POP-DOC: six steps for a crisis', notes: 'One step per click. It keeps going around: once you\'ve told people, you go back to finding out what\'s happening.', html: `<div class="abs steps6" style="left:90px;top:215px;width:1420px">${STEP.map((s, i) => `<div data-c="${i + 1}"><i>${s[0][0]}</i><b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>` }),
        S.slide('ooda', { kicker: 'The Situation', title: 'Next to the OODA Loop', notes: 'Click for the differences. Both start with finding out and end with doing. POP-DOC adds Predict, and splits Act into two.', html: ooda() }),
        S.ask('q-order', { type: 'order', prompt: 'Put the six POP-DOC steps in order.', items: STEP.map((s) => s[0]), secs: 45, why: 'The first three are thinking. The last three are doing.' }),
        S.ask('q-ooda', { type: 'choice', prompt: 'Which POP-DOC step does the OODA Loop **not** have?', opts: ['Perceive', 'Orient', 'Predict', 'Decide'], ans: 2, why: 'You look for a pattern and get ahead of it.' }),
        S.ask('q-dir', { type: 'sort', corner: pic('blake'), prompt: 'For each action, which direction is 2d Lt Blake leading?', groups: DIR.map((d) => d[0]), key: [['Down', 'Your crew'], ['Up', 'Your bosses'], ['Across', 'Other units on base'], ['Beyond', 'People and organizations outside the base']], secs: 75, cards: [['Gives the crew a break rotation', 0], ['Tells the crew why the plan changed', 0], ['Warns the commander early', 1], ['Brings the boss two options', 1], ['Borrows a technician from base comm', 2], ['Asks civil engineers for a tent', 2], ['Works with the city\'s emergency manager', 3], ['Calls a contractor about a late part', 3]], why: 'Across is the rest of the base. Beyond is outside it.' }),
        S.ask('q-panic', { type: 'choice', prompt: 'A crew panics because their lieutenant panicked. Which dimension went wrong?', opts: DIM.map((d) => d[0]), ans: 0, why: 'Your crew is always watching you, and so is your boss.' }),
        S.ask('q-step', { type: 'choice', corner: pic('blake'), prompt: '2d Lt Blake knows the backup power is on, but not how long it lasts. She\'s asking around. Which step is she on?', opts: ['Perceive', 'Orient', 'Predict', 'Operationalize'], ans: 1, why: 'She knows what happened. Now she\'s closing the gaps in what she knows.' }),
        S.ask('q-up', { type: 'choice', corner: pic('frank'), prompt: 'Colonel Frank hears about an outage from another commander before his own squadron calls. Which direction did they forget?', opts: DIR.map((d) => d[0]), ans: 1, why: 'Inform up the chain of command, and do it early.' }),
        { id: 'lead', notes: 'Fifth place up to second comes in first. Click for the winner. They get one tie breaker tonight, for a close vote.', build: leadSlide },
      ] },

      { name: 'Activity - The Storm', line: 'The power is out, and you\'re in charge', take: 'Perceive, Orient, Predict, Decide, Operationalize, Communicate', slides: [
        S.ask('perceive', { type: 'sort', free: true, strip: strip(0, '2215'), prompt: 'Sort all eight reports. Did they **see it themselves**, or is it a **guess or a rumor**?', groups: ['Saw it themselves', 'A guess or a rumor'], secs: 120, cards: REPORT.map((r) => [r[0], r[1], pic(r[2]), nm(r[2])]), why: 'If the person saw it themselves, you know it. The rest could still be true, so check it.', notes: 'Everyone sorts all eight reports on their own phone, and they have two minutes. The percent beside each one is how many got it right.' }),
        S.ask('orient', { type: 'pick', n: 3, strip: strip(1, '2230'), prompt: 'You have time for three questions. Which ones do you ask **first**?', opts: ASKQ.map((a) => a[0]), pics: () => ASKQ.map((a) => (/Colonel Frank/.test(a[0]) ? pic('frank') : '')), lean: [3, 5, 4, 4, 1, 3, 2, 1], secs: 60, spin: 'What did you ask first, and why?', task: 'What first?', notes: 'They only get answers to the three the room picks.' }),
        { id: 'found', explore: 'model', notes: 'One answer per click. The questions they didn\'t ask stay blank, so ask what they still don\'t know.', spin: 'What do we still not know?', build: found },
        S.ask('predict', { type: 'slider', free: true, strip: strip(2, '2245'), prompt: 'The server room was **72°** at 2215, **76°** at 2230 and **80°** at 2245. How hot is it at **2345**, when the mission starts?', min: 70, max: 120, step: 1, unit: '°', start: 80, ans: 96, tol: 16, ticks: [70, 80, 90, 100, 110, 120], why: 'It goes up 4 degrees every 15 minutes, so it\'ll be 96 by then. **The servers shut themselves off at 95.**', spin: 'How did you get your number?', task: 'How did you get it?' }),
        { id: 'alone', explore: 'model', notes: 'The commander did this without asking Blake. Click for what helps, then for the problem it causes. One of the phone calls at 2310 fixes the problem, so ask what they\'d do about it, but let them find the call.', spin: 'What do you do about it?', task: 'Now what?', build: alone },
        S.ask('decide', { type: 'vote', strip: strip(3, '2300'), corner: pic('diaz'), prompt: 'TSgt Diaz wants an answer on tonight\'s mission. **What\'s the call?**', opts: DEC, info: () => 'The servers shut themselves off at 95 degrees. The mission starts at 2345 and needs four analysts. ' + CC[cc()].know, subs: ['Hope the power comes back before it gets too hot.', 'They\'d run your mission from their building.', 'Protect the servers. The mission doesn\'t happen tonight.'], lean: [4, 5, 3], secs: 45, spin: 'Make the case for your pick.', task: 'Make the case', notes: 'Hear from each side before the next slide.' }),
        { id: 'call1', notes: 'If the vote is within two, the incident lead can use their one tie breaker, on their phone or with the button here, and pick any option. To save it, just click on, and the class\'s pick stands. The next click shows what happens. Each pick opens a different page of the story.', build: (el) => verdict(el, 'decide', DEC, 3, '2300', 'The call', PATHS.map((p) => `<em>Page ${p.page}</em>${p.now}`), PATHS.map((p) => p.page)) },
        S.ask('calls', { type: 'pick', n: 5, strip: strip(4, '2310'), prompt: 'There\'s time for five phone calls. **Who do you call, and in what order?**', info: () => 'Your decision: ' + ['wait it out', 'hand the mission to another squadron', 'shut down safely'][final('decide', 3)] + '. ' + CC[cc()].know, opts: CALL.map((c) => c.t), pics: () => CALL.map((c) => (c.k === 'cc' || c.p ? pic(c.p || cc()) : '')), groups: DIR.map((d) => d[0]), in: CALL.map((c) => c.in), lean: [2, 5, 5, 3, 4, 2, 3, 3, 3], secs: 75, spin: 'Who did you leave out, and why?', task: 'Who got left out?', notes: 'Somebody has to be left out. It matters tomorrow.' }),
        S.slide('ring', { notes: 'Let it ring for a second. Then ask what the colonel wants to know.', spin: 'What does Colonel Frank want to know?', html: `<div class="abs in" style="left:90px;top:44px">${strip(5, '2318')}</div><img class="abs ringing" src="${pic('frank')}" alt="Col Frank" style="left:150px;top:210px;width:520px;height:520px"><div class="abs" style="left:780px;top:330px;width:730px"><p class="huge in" style="--d:.3;margin:0"><b>Colonel Frank</b><br>is calling you.</p><p class="sub in" style="--d:.6">He called you directly.</p></div>` }),
        S.ask('frank', { type: 'vote', corner: pic('frank'), strip: strip(5, '2318'), prompt: '', now: () => ({ prompt: `Colonel Frank says, “${CC[cc()].opens}” **What do you tell him?**`, opts: SAY }), info: () => 'Your decision: ' + ['wait it out', 'hand the mission to another squadron', 'shut down safely'][final('decide', 3)] + '.', opts: SAY, lean: [2, 4, 5, 2], secs: 45, spin: 'Say it like you\'re on the phone with him.', task: 'Say it to him' }),
        { id: 'call2', notes: 'Same rule for the lead, if they still have the tie breaker.', build: (el) => verdict(el, 'frank', SAYS, 5, '2318', 'What you told him', YES) },
        { id: 'twist', explore: 'model', notes: 'This page depends on what they decided at 2300 and who they called. Point out that POP-DOC starts over: something new happened.', spin: 'What would you do?', task: 'Now what?', build: twist },
        S.ask('fork', { type: 'vote', strip: strip(3, '2330'), prompt: '', opts: ['1', '2', '3'], now: () => ({ prompt: at().ask, opts: at().opts.map((o) => o.t), subs: at().opts.map((o) => o.sub) }), secs: 45, spin: 'Make the case for your pick.', task: 'Make the case', notes: 'Three choices that only show up on this path.' }),
        { id: 'call3', notes: 'Last chance to use the tie breaker, if it\'s close and they still have it.', build: (el) => verdict(el, 'fork', at().opts.map((o) => o.t), 3, '2330', 'The call', null, at().opts.map((o) => o.page)) },
        { id: 'ending', notes: 'One of nine. Let somebody read it out loud like a story.', spin: 'Read this page out loud.', task: 'Read the page', build: ending },
        { id: 'morning', notes: 'One result per click. All of it comes from what they picked tonight.', spin: 'What would you do differently?', build: morning },
        { id: 'heard', explore: 'model', notes: 'The five they called are lit up. Click for each office they left out. The last one remembers, and it comes back in a later lesson.', spin: 'Who should have made the list?', build: heard },
        { id: 'paths', explore: 'paths', notes: 'Tap a commander, a decision, an ending or one of the phone calls to change it and see how the night would have gone. The dashed line is the path they really took. On their phones they can play the whole night again and make different picks.', spin: 'What would you change?', task: 'Change one thing', build: paths },
      ] },

      { name: 'Wrap-up', slides: [
        S.ask('link', { type: 'link', kicker: 'On your phones', corner: pic('blake'), prompt: 'Name one thing from an earlier ROTC lesson that would\'ve helped Blake. **Which dimension does it fit?**', groups: DIM.map((d) => d[0]), max: 28, secs: 75, spin: 'How would it have helped her?', task: 'How would it help?', notes: 'Think of lessons like critical thinking, followership, stress management or team building. Click one to take it down.', bots: [['Fact vs. opinion', 1], ['Stress management', 0], ['Followership', 2], ['Team building', 2], ['Self-awareness', 0], ['Critical thinking', 1], ['Resiliency', 0], ['Problem solving', 1], ['Setting expectations', 2], ['Full-range leadership', 2]] }),
        { id: 'thennow', notes: 'Their first instinct, beside what they ended up doing.', spin: 'What changed for you?', build: thennow },
        { id: 'hire', notes: 'This ties the hire in Lesson 1 to tonight. One row per click, then the point: everyone works for a commander with a strength and a blind spot, and leading up means covering for it.', spin: 'What would you do differently for this commander?', build: hire },
        { id: 'hires', notes: 'Their own commander first, then one per click. The decisions and phone calls are exactly the ones they made, so everything that changes comes from the hire.', spin: 'Would you still hire the same commander?', task: 'Same hire?', build: hires },
        { id: 'every', notes: 'Every version of the night on one chart, with their own path in gold. Each click shows who they\'d need to call under one commander, theirs first. Under every commander, every ending can go well. The last click is the point of the lesson.', spin: 'Which path would you take?', task: 'Which path?', build: every },
        S.summary(), S.recap(),
        S.ask('hardest', { type: 'vote', kicker: 'On your phones', prompt: 'Which dimension will be the **hardest** for you as a new lieutenant?', opts: DIM.map((d) => d[0]), subs: DIM.map((d) => d[1]), info: 'We\'ll discuss your answers more on Wednesday.', secs: 30, spin: 'Which one did you pick, and why?', task: 'Which one, and why?', notes: 'Hear from one or two people, then leave the rest for Wednesday.' }),
        S.next({ lesson: 'Communication', when: 'Wednesday 27 January', think: ['Which dimension of meta-leadership will be the **hardest** for you as a new lieutenant, and why?', 'We\'ll discuss it more in class on Wednesday.'] }),
      ] },
    ],
  });

  // the commander from lesson 1, with a way to change it if this computer doesn't know
  function recap(el) {
    const draw = () => { const k = ST.get('cc'), p = k && P[k], s = k && Q.style[k];
      el.innerHTML = head('Last time at the 250th', k ? 'You hired a commander' : 'Who did you hire?') + (k ? `<div class="abs boss" style="left:90px;top:215px;width:1420px"><img class="in" src="${pic(k)}" alt="" style="--d:.15"><div><h2 class="in" style="--d:.25">Lt Col ${p.last}</h2><blockquote class="in" style="--d:.4">“${s.line}”</blockquote><p class="in" style="--d:.55">${s.is}</p></div></div>` : '')
        + (k ? `<div class="abs pts2" data-stay><span>${Q.patchNow() ? 'And picked the patch' : 'Which patch did you pick?'}</span>${Object.keys(Q.patches).map((c) => `<button type="button" data-pt="${c}" class="${c === Q.patchNow() ? 'on' : ''}" aria-label="${Q.patches[c].name}"><img src="${ART}patch-${c}.svg" alt=""></button>`).join('')}</div>` : '')
        + `<div class="abs ccs${k ? ' small' : ''}" data-stay>${Q.ccs.map((c) => `<button type="button" data-cc="${c}" class="${c === k ? 'on' : ''}"><img src="${pic(c)}" alt=""><span>Lt Col ${P[c].last}</span></button>`).join('')}</div>`;
      el.querySelectorAll('[data-cc]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); ST.set('cc', b.dataset.cc); draw(); }; });
      el.querySelectorAll('[data-pt]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); ST.set('patch', b.dataset.pt); draw(); }; }); };
    draw(); return {};
  }

  // ---- our own picture of meta-leadership: Blake in the middle, and every click adds a dimension
  function model(el) {
    const crew = ['diaz', 'nash', 'long', 'lind', 'snow', 'holt'], side = (cls, h, a) => `<div class="ar ${cls}"><h4>${h}</h4><div>${a.join('')}</div></div>`, f = (k) => `<img src="${pic(k)}" alt="">`, o = (k, t) => `<span>${ic(IC[k], 40)}<small>${t}</small></span>`;
    el.innerHTML = head('Meta-leadership', 'Leading more than the people who work for you') + `<div class="abs mm"><svg class="rain" viewBox="0 0 900 640" aria-hidden="true">${Array.from({ length: 46 }, (_, i) => `<path d="M${(i * 137) % 900} ${(i * 71) % 560}l-9 34" style="--r:${(i % 9) / 9}s"/>`).join('')}<path class="bolt" d="M690 0l-46 120h46l-34 108 104-146h-52l44-82z"/></svg>
      <svg class="lines" viewBox="0 0 900 640" fill="none" aria-hidden="true"><path pathLength="1" d="M450 420V462"/><path pathLength="1" d="M450 210V170"/><path pathLength="1" d="M345 316H262"/><path pathLength="1" d="M555 316H638"/></svg>
      <div class="ctr"><img src="${pic('blake')}" alt="2d Lt Blake"><i></i></div>${side('dn', 'Down', crew.map(f))}${side('up', 'Up', [f('reyes'), f(cc()), f('frank')])}${side('ac', 'Across', [o('ce', 'Civil engineers'), o('comm', 'Base comm'), o('sis', 'Sister squadron')])}${side('by', 'Beyond', [o('pow', 'Power company'), o('sup', 'Supported unit')])}</div>
      <div class="abs dims">${[['The Person', 'How you handle yourself. If you panic, your crew panics.', 'Stay calm, and they\'ll stay calm.'], ['The Situation', 'What\'s happening, and what needs to be done about it.', 'You have a tool for this one: POP-DOC.'], ['Connectivity', 'Who you lead: your crew, your bosses, other units, and people outside the base.', 'Most of them don\'t work for you.']].map((d, i) => `<section class="d${i + 1}"><h3>${d[0]}</h3><p>${d[1]}</p><small>${d[2]}</small></section>`).join('')}</div>`;
    // 1 the crew catches her panic, 2 she settles and so do they, 3 the storm, 4 the four directions
    const m = el.querySelector('.mm'), d = el.querySelector('.dims'); let k = 0;
    return { next() { if (k >= 4) return false; k++; m.className = 'abs mm' + [' panic', ' calm', ' calm storm', ' calm storm conn'][k - 1]; d.className = 'abs dims' + [' a', ' a a2', ' a a2 b', ' a a2 b c'][k - 1]; return true; } };
  }

  function ooda() {
    const A = [['Observe', 1], ['Orient', 1], ['', 0], ['Decide', 1], ['Act', 2]];
    return `<div class="abs cmp" style="left:90px;top:230px;width:1420px"><h3>OODA Loop</h3><div class="r">${A.map(([t, n]) => (n ? `<div style="grid-column:span ${n}">${t}</div>` : '<div class="gap"></div>')).join('')}</div><h3>POP-DOC</h3><div class="r pp">${STEP.map((s, i) => `<div class="s${i}">${s[0]}</div>`).join('')}</div>
      <div class="r nt"><p data-c="1" style="grid-column:2 / span 3"><b>Predict is new.</b> You look for a pattern and get ahead of it.</p><p data-c="2" style="grid-column:5 / span 2"><b>Act becomes two steps.</b> You give out tasks, then you tell people.</p></div></div>`;
  }

  // the top score takes charge
  function leadSlide(el) {
    const T = room().list().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5), w = T[0];
    el.innerHTML = head('Tonight\'s incident lead', 'The top score is in charge') + (w ? `<div class="abs run3">${T.map((p, i) => [p, i + 1]).slice(1).reverse().map(([p, n], i) => `<div class="in" style="--d:${0.3 + i * 0.7}"><i>${n}</i>${deck().S.face(p, 84)}<b>${esc(p.name)}</b><span>${(p.score || 0).toLocaleString()}</span></div>`).join('')}</div><div class="abs won who1 in" style="--d:.1"><i>1</i><b>?</b></div><div class="abs won" data-c="1"><i>1</i>${deck().S.face(w, 280)}<div><h2>${esc(w.name)}</h2><p>${(w.score || 0).toLocaleString()} points</p><ul><li>You get one tie breaker tonight.</li><li>When a vote is close, you can use it and pick any option, even one you didn\'t vote for.</li></ul></div></div>` : '<div class="abs lab" style="left:90px;top:240px;font-size:30px">Nobody has any points yet.</div>');
    return deck().S.clicky(el);
  }

  // only the questions they asked get an answer
  function found(el) {
    const any = room().list().some((p) => p.ans.orient), T = any ? deck().S.top('orient') : [0, 1, 2], rest = ASKQ.map((_, i) => i).filter((i) => !T.includes(i));
    el.innerHTML = `<div class="abs in" style="left:90px;top:44px">${strip(1, '2230')}</div><h1 class="abs in" style="left:90px;top:104px;font-size:58px;--d:.1">What you found out</h1><div class="abs fnd" style="left:90px;top:205px;width:1420px">${T.map((i, n) => `<div class="in" style="--d:${0.2 + n * 0.12}"><b>${ASKQ[i][0]}</b><p data-c="${n + 1}">${ASKQ[i][1]}</p></div>`).join('')}</div>
      <div class="abs nope in" style="left:90px;top:640px;width:1420px;--d:.7"><small>You didn't ask</small>${rest.map((i) => `<span>${ASKQ[i][0]}</span>`).join('')}</div>`;
    return deck().S.clicky(el);
  }

  function alone(el) {
    const k = cc(), c = CC[k];
    el.innerHTML = `<div class="abs in" style="left:90px;top:44px">${strip(2, '2252')}</div><img class="abs in" src="${pic(k)}" alt="" style="left:110px;top:200px;width:460px;height:460px;border-radius:36px;border:4px solid var(--gold);--d:.1"><div class="abs aln" style="left:650px;top:190px;width:860px"><h2 class="in who2" style="--d:.2">Lt Col ${P[k].last} calls</h2><p class="huge in" style="--d:.45">“${c.said}”</p><p class="ok" data-c="1">${ok2(1, 48)}<span>${c.good}</span></p><p class="no" data-c="2">${ok2(0, 48)}<span>${c.bad}</span></p></div>`;
    return deck().S.clicky(el);
  }

  // what the class voted. On a close vote the incident lead can spend their one tie breaker, on their phone or with the button
  // here, and then pick any option. A dead tie nobody breaks goes to the commander
  function verdict(el, q, opts, step, time, title, after, page) {
    const n = opts.length, m = mem(), L = lead(); let shown = false, inv = false, gone = false, first = true;
    const T = tally(q, n), mine = () => m.used === q, can = () => L && T.close && !shown && !gone && (!m.used || mine());
    let left = !T.tie || !L || !!(m.used && !mine());   // a dead tie has no pick to show until the lead passes on it
    const use = () => { if (!can() || mine()) return; inv = true; draw(); }, pick = (i) => { if (!can() || !(inv || mine()) || !(i >= 0 && i < n)) return; inv = false; m[q] = i; m.used = q; room().save(); draw(); };
    const back = () => { inv = false; if (mine()) { delete m[q]; delete m.used; room().save(); } draw(); };
    const say = () => (mine() ? '<b>Used the tie breaker.</b>' : inv ? '<b>Pick any option.</b>' : can() ? (T.tie ? 'It\'s a tie. Do you use your tie breaker?' : 'It\'s close. Do you use your tie breaker?') : T.tie ? `It\'s a tie, so Lt Col ${P[cc()].last} makes the call.` : T.close && m.used ? 'It\'s close, but you\'ve used your tie breaker.' : T.close ? 'You\'re saving your tie breaker.' : 'It wasn\'t close, so the class decides.');
    const draw = () => { const v = final(q, n), on = mine() || (left && !inv) ? v : -1, mx = Math.max(1, ...T.c), I = first ? ' in' : ''; first = false;
      el.innerHTML = `<div class="abs${I}" style="left:90px;top:44px">${strip(step, time)}</div><h1 class="abs${I}" style="left:90px;top:104px;font-size:58px;--d:.1">${title}</h1><div class="abs vd${inv ? ' open' : ''}" style="left:90px;top:215px;width:860px" data-stay>${opts.map((o, i) => `<button type="button" data-i="${i}" class="${i === on ? 'on' : ''}"${can() && (inv || mine()) ? '' : ' disabled'}><i style="width:${T.c[i] / mx * 100}%"></i><span>${esc(o)}${page && i === on ? `<small>Turn to page ${page[i]}</small>` : ''}</span><em>${T.c[i]}</em></button>`).join('')}</div>${after ? `<div class="abs then${shown ? ' on' : ''}">${after[v]}</div>` : ''}
        ${L ? `<div class="abs ld${inv || mine() ? ' lit' : ''}" style="left:1010px;top:215px;width:500px" data-stay>${deck().S.face(L, 200)}<h2>${esc(L.name)}</h2><p>${say()}</p>${can() ? (inv || mine() ? '<button type="button" class="put">Put it back</button>' : '<button type="button" class="use">Use the tie breaker</button>') : ''}</div>` : ''}`;
      const u = el.querySelector('.use'), k = el.querySelector('.put'); if (u) u.onclick = use; if (k) k.onclick = back; el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => pick(+b.dataset.i); });
      if (live) phones(); };
    // only the lead's phone gets anything; everyone else keeps watching the screen
    let live = false;
    const phones = () => { live = true; deck().S.game({ view: (cid) => (L && cid === L.cid && T.close && !(m.used && !mine()) ? { k: 'tb', st: mine() ? 'done' : !can() ? 'kept' : inv ? 'pick' : 'ask', opts, c: T.c, pick: mine() ? opts[m[q]] : '' } : null), msg: (cid, d) => { if (!L || cid !== L.cid || d.go !== 'tb') return; if (d.v == null) use(); else pick(+d.v); } }); };
    draw();
    return { enter: phones, next() {
      if (inv) return true;   // they have to pick, or put it back
      const was = left || mine(); left = true;
      if (after && !shown) { shown = true; draw(); const t = el.querySelector('.then'); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); return true; }
      if (!was) { gone = true; draw(); return true; }
      return false;
    } };
  }

  // ---- the branching story: which page they're on, and how it turns out with the calls they made
  const at = () => PATHS[final('decide', 3)];
  const had = () => PATHS.h(cc(), calls());
  const rain = `<svg class="wet" viewBox="0 0 520 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 97) % 540} ${(i * 61) % 540}l-9 34" style="--r:${(i % 9) / 9}s"/>`).join('')}</svg>`;
  function twist(el) {
    const p = at(), h = had();
    el.innerHTML = `<div class="abs in" style="left:90px;top:44px">${strip(0, '2326')}</div><div class="abs page in" style="--d:.1">${rain}${P[p.who] ? `<img src="${pic(p.who)}" alt="">` : `<span>${ic(IC[p.who], 250)}</span>`}<em>Page ${p.page + 3}</em></div><div class="abs" style="left:690px;top:215px;width:820px"><h2 class="in who2" style="--d:.2">${p.name}</h2><p class="huge in" style="--d:.45;margin:22px 0 0;font-size:58px">“${p.say(h)}”</p><p class="sub" data-c="1" style="margin-top:34px">${p.fact(h)}</p></div>`;
    return deck().S.clicky(el);
  }
  function ending(el) {
    const o = at().opts[final('fork', 3)], r = o.out(had());
    el.innerHTML = `<div class="abs in" style="left:90px;top:44px">${strip(4, '2335')}</div><div class="abs page in" style="--d:.1">${rain}<span>${ic(o.ic, 270)}</span><em>Page ${o.page}</em></div><div class="abs" style="left:690px;top:215px;width:820px"><h2 class="in who2" style="--d:.2">${o.t}</h2><p class="huge in" style="--d:.45;margin:22px 0 0;font-size:56px">${r.scene}</p></div>`;
    return {};
  }
  // all nine, and a what if: tap a commander, a decision, an ending or a phone call to change it. Their own path stays marked, and nothing here changes what they really did
  function paths(el) {
    const real = [final('decide', 3), final('fork', 3)], Y = (i, k) => 45 + (i * 3 + k) * 66 + i * 12, seen = new Set([real.join('-')]); let sel, C, who;
    // the calls that matter under this commander: not the one he already made, plus the one that fixes his problem
    const TOG = () => ['ce', 'sis', 'sup'].filter((k) => k !== CC[who].k).concat(CC[who].fix), rc = calls(), reset = () => { sel = real.slice(); who = cc(); C = new Set(rc); }, h = () => PATHS.h(who, [...C]); reset();
    const W = (id, x1, y1, x2, y2) => `<path data-w="${id}" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}"/>`, mark = (ok) => ok2(ok, 40);
    el.innerHTML = head('Nine endings', 'The path you took') + `<div class="abs wif in" data-stay style="--d:.2"><section><b>Your commander</b>${Q.ccs.map((k) => `<button type="button" data-w9="${k}"><img src="${pic(k)}" alt="">${P[k].last}</button>`).join('')}</section><section><b>Who you called</b><div class="tg"></div></section></div>
      <div class="abs map9" data-stay><svg viewBox="0 0 960 640" fill="none" aria-hidden="true">${PATHS.map((p, i) => W(i, 130, Y(1, 1), 190, Y(i, 1)) + p.opts.map((_, k) => W(i + '-' + k, 450, Y(i, 1), 510, Y(i, k))).join('')).join('')}</svg><img class="me" src="${pic('blake')}" alt="2d Lt Blake" style="top:${Y(1, 1) - 60}px">
      ${PATHS.map((p, i) => `<button type="button" class="n1" data-n="${i}" style="top:${Y(i, 1) - 42}px">${p.t}</button>${p.opts.map((o, k) => `<button type="button" class="e9" data-p="${i}-${k}" style="top:${Y(i, k) - 28}px"><span>${o.t}</span><i></i></button>`).join('')}`).join('')}</div><div class="abs out9" data-stay><div class="o9"></div><button type="button" data-back>Back to the path you took</button></div>`;
    const box = el.querySelector('.o9'), svg9 = el.querySelector('.map9 svg'), tg = el.querySelector('.tg'), cls = (e, on, was) => { e.classList.toggle('on', on); e.classList.toggle('was', was && !on); };
    const draw = () => { const hh = h(), id = sel.join('-'), rid = real.join('-'), o = PATHS[sel[0]].opts[sel[1]], r = o.out(hh), same = id === rid && who === cc() && TOG().every((k) => C.has(k) === rc.includes(k)); seen.add(id);
      tg.innerHTML = TOG().map((k) => { const c = CALL.find((x) => x.k === k), on = C.has(k); return `<button type="button" data-t="${k}" class="${on ? 'on' : ''}" aria-pressed="${on}">${k === 'cc' ? `<img src="${pic(who)}" alt="">Lt Col ${P[who].last}` : `<span>${ic(IC[k], 28)}</span>${c.s}`}</button>`; }).join('');
      el.querySelectorAll('[data-w9]').forEach((b) => { cls(b, b.dataset.w9 === who, b.dataset.w9 === cc()); b.setAttribute('aria-pressed', b.dataset.w9 === who); });
      box.innerHTML = `<small>${same ? 'Your ending' : 'What if'}</small><h2>${o.t}</h2><p>${r.scene}</p>${[['The mission', r.m], ['The servers', r.s]].map(([t, x]) => `<div class="${x[0] ? 'ok' : 'no'}">${mark(x[0])}<p><b>${t}</b>${x[1]}</p></div>`).join('')}`;
      el.querySelector('[data-back]').classList.toggle('hid', same);
      el.querySelectorAll('[data-n]').forEach((b) => cls(b, +b.dataset.n === sel[0], +b.dataset.n === real[0]));
      el.querySelectorAll('[data-w]').forEach((w) => { const v = w.dataset.w; cls(w, v === id || v === String(sel[0]), v === rid || v === String(real[0])); if (w.classList.contains('on')) svg9.append(w); });
      el.querySelectorAll('[data-p]').forEach((b) => { const v = b.dataset.p, [i, k] = v.split('-'), x = PATHS[i].opts[k].out(hh); cls(b, v === id, v === rid); b.querySelector('i').innerHTML = seen.has(v) ? [x.m, x.s].map((y) => `<u class="${y[0] ? 'ok' : 'no'}"></u>`).join('') : ''; }); };
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset; b.blur();
      if (s.p) sel = s.p.split('-').map(Number); else if (s.n) sel = [+s.n, +s.n === real[0] ? real[1] : 0]; else if (s.w9) who = s.w9; else if (s.t) C[C.has(s.t) ? 'delete' : 'add'](s.t); else reset();
      draw(); });
    draw(); return {};
  }

  // ---- the next morning: the ending they reached, then the crew and Col Frank
  function outcome() {
    const C = calls(), h = (k) => C.includes(k), n = PATHS.night(cc(), final('decide', 3), final('fork', 3), final('frank', 4), C), r = n.r, R = [[r.m[0], 'The mission', r.m[1]], [r.s[0], 'The servers', r.s[1]]], cole = cc() === 'cole';
    R.push(r.crew ? [r.crew[0], 'The crew', r.crew[1]] : [h('day') ? 1 : 0, 'The crew', cole ? (h('day') ? 'The day crew came in at 2330 to fill in for the people Lt Col Cole sent home.' : 'The three who stayed worked until 0900. TSgt Diaz fell asleep in the break room.') : h('day') ? 'The day crew came in at 0400, so your night crew got to go home.' : 'Your night crew stayed until 0900. TSgt Diaz fell asleep in the break room.']);
    R.push([n.frank[0], 'Colonel Frank', n.frank[1]]);
    return R;
  }
  function morning(el) {
    const R = outcome();
    ST.set('storm', { cc: cc(), fixed: calls().includes(CC[cc()].fix), decide: final('decide', 3), fork: final('fork', 3), frank: final('frank', 4), calls: calls(), left: leftOut().slice(-1)[0].k });
    el.innerHTML = head('Tuesday, 0700', 'How the night turned out') + `<div class="abs morn" style="left:90px;top:210px;width:1420px">${R.map((r, i) => `<div data-c="${i + 1}" class="${r[0] ? 'ok' : 'no'}">${ok2(r[0], 60)}<b>${r[1]}</b><p>${r[2]}</p></div>`).join('')}</div>`;
    return deck().S.clicky(el);
  }
  // the four they didn't call, the one fewest people picked last (never the power company: it was already working on it)
  function leftOut() { const C = calls(), n = (k) => room().list().filter((p) => p.ans.calls && p.ans.calls.v.some((i) => CALL[i].k === k)).length; return CALL.filter((c) => !C.includes(c.k)).sort((a, b) => (b.k === 'pow') - (a.k === 'pow') || n(b.k) - n(a.k)); }
  const late = (k) => { const d = final('decide', 3), f = final('fork', 3), b = cc();
    if (k === CC[b].k) return b === 'hayes' ? (d === 1 ? 'Lt Col Hayes had us standing by, but we didn\'t hear about your mission until 2326.' : d === 2 && f === 2 ? 'We were standing by, and you called us 15 minutes before the start.' : 'Lt Col Hayes had us standing by all night, and we never heard from you.') : b === 'cole' ? 'Lt Col Cole asked us for a cooler. Nobody told us how hot the room was.' : d === 2 ? 'Lt Col Price warned us. We had to call you to find out the plan.' : 'Lt Col Price warned us, and then nobody told us anything else.';
    return k === 'sis' && d === 1 ? 'You gave us your mission, and we found out at 2326.' : k === 'sis' && d === 2 && f === 2 ? 'You called us 15 minutes before the start.' : k === 'sup' && d === 2 ? 'We had to call you to find out.' : ''; };
  function heard(el) {
    const L = leftOut();
    el.innerHTML = head('Tuesday, 0700', 'Who you called, and who you didn\'t') + `<div class="abs hd4" style="left:90px;top:205px;width:1420px">${DIR.map((d, k) => `<section class="in" style="--d:${0.2 + k * 0.1}"><h3>${d[0]}</h3>${CALL.map((c, i) => (c.in === k ? `<div class="${L.includes(c) ? 'miss' : ''}">${callPic(c)}<b>${callName(c)}</b></div>` : '')).join('')}</section>`).join('')}</div>
      <div class="abs quo" style="left:90px;top:530px;width:1420px">${L.map((c, i) => `<p data-c="${i + 1}"><b>${callName(c)}</b>“${late(c.k) || c.no || CC[cc()].out}”</p>`).join('')}</div>`;
    return deck().S.clicky(el);
  }

  // the commander they hired, from lesson 1 to the morning after
  function hire(el) {
    const k = cc(), d = final('decide', 3), f = final('fork', 3), t = PATHS.toll(k, d, f, calls()), L = P[k].last;
    el.innerHTML = head('Back to the hire', `How Lt Col ${L} changed the night`) + `<div class="abs hire" style="left:90px;top:205px;width:1420px"><img class="in" src="${pic(k)}" alt="" style="--d:.15"><div>${[['What you knew', CC[k].was, ''], ['What helped', PATHS.gave(k, d, f), 1], [t[0] ? 'What you fixed' : 'What hurt', t[1], t[0]]].map(([a, b, ok], i) => `<section data-c="${i + 1}" class="${ok === '' ? '' : ok ? 'ok' : 'no'}">${ok === '' ? ic('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', 56) : ok2(ok, 56)}<b>${a}</b><p>${b}</p></section>`).join('')}</div></div><p class="abs up4" data-c="4"><b>Leading up:</b> know what your commander does well, and help with what he misses.</p>`;
    return deck().S.clicky(el);
  }
  // the same decisions and phone calls under all three, theirs first
  function hires(el) {
    const me = cc(), C = calls(), d = final('decide', 3), f = final('fork', 3), fr = final('frank', 4), N = Object.fromEntries(Q.ccs.map((k) => { const n = PATHS.night(k, d, f, fr, C); return [k, [['The mission', n.r.m], ['The servers', n.r.s], ['Colonel Frank', n.frank]]]; }));
    const same = Q.ccs.every((k) => N[k].every((x, i) => x[1][1] === N[me][i][1][1]));
    el.innerHTML = head('Back to the hire', 'The same night with a different commander') + `<div class="abs h3" style="left:90px;top:200px;width:1420px">${[me, ...Q.ccs.filter((k) => k !== me)].map((k, i) => `<section ${i ? `data-c="${i}"` : 'class="me in" style="--d:.2"'}><header><img src="${pic(k)}" alt=""><div><h2>Lt Col ${P[k].last}</h2><small>${i ? 'If you\'d hired him' : 'You hired him'}</small></div></header>${N[k].map(([t, x], j) => `<div class="${x[0] ? 'ok' : 'no'}${x[1] === N[me][j][1][1] ? '' : ' dif'}">${ok2(x[0], 40)}<p><b>${t}</b>${x[1]}</p></div>`).join('')}</section>`).join('')}</div><p class="abs h3n" data-c="2">${same ? 'Your phone calls made it come out the same for all three.' : 'Gold is what would\'ve been different.'}</p>`;
    return deck().S.clicky(el);
  }

  // the whole night as one chart (Captain Russell, 29 Dec 2026): three decisions, nine endings, and under each commander the calls that make it work
  function every(el) {
    const me = cc(), d = final('decide', 3), f = final('fork', 3), mine = calls(), X = (n) => 220 + n * 134, mid = (n) => X(n) + 63, name = (k) => (k === 'cc' ? nm('hayes') : CALL.find((c) => c.k === k).s), face = (k) => (k === 'cc' ? `<img src="${pic('hayes')}" alt="${name(k)}">` : `<span role="img" aria-label="${name(k)}">${ic(IC[k], 28)}</span>`);
    const lines = PATHS.map((p, i) => p.opts.map((_, k) => { const n = i * 3 + k; return [i === d && k === f, `<path class="${i === d && k === f ? 'on' : ''}" d="M${mid(i * 3 + 1)} 54V70H${mid(n)}V86"/>`]; })).flat().sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('');
    el.innerHTML = head('Three commanders, nine endings', 'Every way the night could\'ve gone') + `<div class="abs ev"><svg viewBox="0 0 1420 86" fill="none" aria-hidden="true">${lines}</svg>${PATHS.map((p, i) => `<b class="${i === d ? 'on' : ''}" style="left:${X(i * 3)}px">${p.t}</b>${p.opts.map((o, k) => `<h4 class="${i === d && k === f ? 'on' : ''}" style="left:${X(i * 3 + k)}px">${o.t}</h4>`).join('')}`).join('')}<p>Who to call so the mission and the servers make it</p>
      ${[me, ...Q.ccs.filter((k) => k !== me)].map((c, r) => `<header style="top:${184 + r * 92}px" class="${r ? '' : 'on'}"><img src="${pic(c)}" alt=""><strong>${P[c].last}</strong></header><section data-c="${r + 1}" style="top:${184 + r * 92}px">${PATHS.map((p, i) => p.opts.map((_, k) => { const N = PATHS.need(c, i, k, mine); return `<div class="${!r && i === d && k === f ? 'on' : ''}" style="--i:${i * 3 + k}">${N.length ? N.map(face).join('') : '<small>No calls needed</small>'}</div>`; }).join('')).join('')}</section>`).join('')}
      <footer data-c="1">${['cc', 'day', 'post', 'ce', 'sis', 'sup'].map((k) => `<span>${face(k)}${name(k)}</span>`).join('')}</footer></div>
      <div class="abs noone" data-c="4"><h2>There is no one right answer to leadership.</h2><p>All 27 versions of this night can go well. It depends on who you call.</p></div>`;
    return deck().S.clicky(el);
  }

  function thennow(el) {
    const v = votes('first', FIRST.length), W = first().map((k, i) => ({ k, n: v[i] })).filter((w) => w.n).sort((a, b) => b.n - a.n), used = new Set(calls().map((k) => CALL.find((c) => c.k === k).in));
    el.innerHTML = head('This class', 'Your first instinct, and what you did') + `<div class="abs tn" style="left:90px;top:210px;width:1420px"><section class="in" style="--d:.2"><h3>At 2215, you'd call</h3><div class="ws">${W.map((w) => `<span><img src="${pic(w.k)}" alt="">${nm(w.k)}<em>${w.n}</em></span>`).join('') || '<span>No answers yet</span>'}</div></section><section data-c="1"><h3>By 2330, you'd called</h3><ol>${calls().map((k) => { const c = CALL.find((x) => x.k === k); return `<li>${callPic(c)}<b>${callName(c)}</b><em>${DIR[c.in][0]}</em></li>`; }).join('')}</ol><p>${used.size === 4 ? 'You covered all four directions.' : 'You covered ' + ['', 'one direction', 'two directions', 'three directions'][used.size] + ' out of four.'}</p></section></div>`;
    return deck().S.clicky(el);
  }
})();
