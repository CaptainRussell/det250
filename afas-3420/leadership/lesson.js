/* AFAS 3420 lesson 2, Mon 25 Jan 2027: Leadership (Captain Russell). A storm knocks out the power at the 250th at night, and the class
 * is 2d Lt Blake, the only officer in the building. Meta-leadership first (our own picture of it, since he'd rather not assign the video),
 * six scored questions, and the top score becomes the incident lead. Then the storm, one POP-DOC step at a time. What they ask, who
 * they call and what they tell Col Frank decide the next morning. The story branches: the 2300 decision opens one of three paths with its
 * own problem and choices, nine endings in all (paths.js).
 * The objective and samples of behavior are word for word from the AY26-27 lesson plan (Organizational Leadership Theory).
 */
(function () {
  'use strict';
  const Q = SQUADRON, P = Q.people, ART = '../squadron/art/', ST = AFASStory, PATHS = AFASPaths, pic = (k) => ART + Q.pic(k), scared = (k) => pic(k).replace('.svg', '-panic.svg'), nm = (k) => `${P[k].rank} ${P[k].last}`;
  const ic = (d, px) => `<svg viewBox="0 0 24 24" width="${px || 56}" height="${px || 56}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const head = (k, t) => `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">${k}</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">${t}</h1>`;
  const deck = () => window.AFASDeck, esc = (s) => deck().esc(s);
  const DIM = [['The Person', 'How you handle yourself'], ['The Situation', 'What\'s happening, and what needs to be done about it'], ['Connectivity', 'Who you lead: down, up, across and beyond']];
  const STEP = [['Perceive', 'Find out what\'s happening.'], ['Orient', 'Work out what it means and what you still don\'t know.'], ['Predict', 'Look for the pattern. What happens next?'], ['Decide', 'Pick a course of action.'], ['Operationalize', 'Turn the decision into tasks for people.'], ['Communicate', 'Tell everyone who needs to know, and keep telling them.']];
  const GLASS = '<path d="M6 3h12M6 21h12M7 3c0 5 10 6 10 9s-10 4-10 9M17 3c0 5-10 6-10 9s10 4 10 9"/>', TEMP = '<path d="M14.500 14V5a2.500 2.500 0 0 0-5 0v9a4.500 4.500 0 1 0 5 0zM12 9v8"/><circle cx="12" cy="17.500" r="1"/>', PHONE = '<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2zM15 3a6 6 0 0 1 6 6M15 7a2 2 0 0 1 2 2"/>', GEN = '<rect x="2" y="7" width="20" height="12" rx="2"/><path d="M5 19v2M19 19v2M6 4h5v3M12.500 9.500L9.500 13.500h4l-2 3.500M17 11h2M17 14h2"/>';
  const DIC = ['<circle cx="12" cy="8" r="4.500"/><path d="M4 21a8 8 0 0 1 16 0"/>', '<path d="M7 15a4.500 4.500 0 0 1 .5-9 6 6 0 0 1 11.500 2 3.500 3.500 0 0 1-1 7M13 11l-3 5h4l-2.500 5"/>', '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="3.500" r="1.800"/><circle cx="12" cy="20.500" r="1.800"/><circle cx="3.500" cy="12" r="1.800"/><circle cx="20.500" cy="12" r="1.800"/><path d="M12 5.300V9M12 15v3.700M5.300 12H9M15 12h3.700"/>'];
  // a line icon as a picture, for options and corners
  const pim = (d) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 -6 36 36" fill="none" stroke="#f1be48" stroke-width="1.900" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`);
  const SIC = ['<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', '<circle cx="12" cy="12" r="9.500"/><path d="M15.500 8.500l-2 5-5 2 2-5z"/>', '<path d="M3 20h18M4 16l5-6 4 3 7-9M15 4h5v5"/>', '<path d="M12 21V11M12 11L5 5M12 11l7-6M5 9V5h4M15 5h4v4"/>', '<path d="M4 6l1.500 1.500L8 5M4 12.500L5.500 14 8 11.500M4 19l1.500 1.500L8 18M12 6.500h9M12 13h9M12 19.500h9"/>', '<path d="M3 10v4h4l9 5V5L7 10zM19.500 9a4 4 0 0 1 0 6M7 14l1.500 6h3L10 15.500"/>'];
  const DIR = [['Down', 'your crew'], ['Up', 'your bosses'], ['Across', 'other units on base'], ['Beyond', 'people outside the unit you can\'t direct']];
  // the row of steps over every storm slide, with the time
  const strip = (i, t) => `<div class="pd"><b>${t}</b>${STEP.map((s, k) => `<i class="${k === i ? 'on' : k < i ? 'done' : ''}">${s[0]}</i>`).join('')}</div>`;

  // ---- the commander they hired in lesson 1, or whoever he taps on the first slide
  const cc = () => ST.get('cc') || 'hayes';
  const CC = PATHS.cc, ok2 = (ok, px) => ic(ok ? '<circle cx="12" cy="12" r="9.500"/><path d="M7.500 12.500l3 3 6-7"/>' : '<circle cx="12" cy="12" r="9.500"/><path d="M8.500 8.500l7 7M15.500 8.500l-7 7"/>', px);

  // ---- Perceive: eight reports, one per phone
  const REPORT = [['My screens went dark at 2215, and so did the ones next to me.', 0, 'lind'], ['The generator light on the wall panel is green.', 0, 'long'], ['The thermometer in the server room says 72.', 0, 'snow'], ['I counted heads. All seven of us are here.', 0, 'diaz'],
    ['It\'s an attack. It has to be.', 1, 'nash'], ['I heard the whole base is out.', 1, 'holt'], ['The gate guard says it\'ll be back in ten minutes.', 1, 'dunn'], ['My buddy says that generator only lasts an hour.', 1, 'moss']];
  const seen = () => REPORT.map((r) => [r[0], r[1], pic(r[2]), nm(r[2])]);   // their portraits as they are now: the patch can change on the first slide
  // ---- Orient: eight questions, and what each one gets you
  const ASKQ = [['How hot can the server room get?', 'The servers shut themselves off at 95 degrees.'], ['How long will the generator last?', 'Two days. It runs the computers, but not the air conditioning.'], ['What does tonight\'s mission need?', 'Four analysts and working servers for two hours.'], ['Is it just us, or the whole base?', 'The east side of the base. It\'s the storm, and nobody attacked us.'],
    ['Whose fault is it?', 'A tree\'s. It fell on a power line.'], ['Does Colonel Frank know yet?', 'Not from us.'], ['When was the generator last tested?', 'Three weeks ago. It\'s fine.'], ['Is the coffee maker on the generator?', 'It isn\'t. TSgt Diaz is taking it hard.']];
  // ---- Decide
  const DEC = PATHS.map((p) => p.t);
  const YES = ['“Midnight. I\'ll hold you to that.”', '“When?” He hangs up before you can answer.', '“2330.” He hangs up.', '“I called you.”'];   // Col Frank, right after each answer
  // ---- Operationalize: nine calls in four directions, and what each office says in the morning if nobody called
  const IC = { day: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20a6.500 6.500 0 0 1 13 0M16 5a3.500 3.500 0 0 1 0 6.500M18 14a6 6 0 0 1 3.500 6"/>', post: '<path d="M4 21V9l8-5 8 5v12zM9 21v-6h6v6M12 4V1"/>', ce: '<path d="M14.500 6.500a4.500 4.500 0 0 0-6 5.500L3 17.500 6.500 21l5.500-5.500a4.500 4.500 0 0 0 5.500-6l-3 3-3-1-1-3z"/>', comm: '<path d="M12 20v-9M8 20h8M8.500 7.500a5 5 0 0 1 7 0M5.500 4.500a9 9 0 0 1 13 0"/><circle cx="12" cy="10" r="1"/>', sis: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M8 8l2.500 2L8 12M13 12h3"/>', pow: '<path d="M13 2L5 13h6l-1 9 9-12h-7z"/>', sup: '<path d="M12 3l8 3v6c0 5-3.500 7.500-8 9-4.500-1.500-8-4-8-9V6zM9 12l2 2 4-4"/>' };
  // the same nine at 2215 and at 2310, so the two answers can be compared (Captain Russell, 30 Dec 2026). s = name, j = who they are, p = whose face
  const CALL = [{ k: 'day', s: 'Day crew', j: '1st Lt Quinn\'s crew, asleep now', p: 'quinn', in: 0, no: 'We walked in at 0600, and nobody had told us.' },
    { k: 'reyes', s: 'Maj Reyes', j: 'Director of Operations', p: 'reyes', in: 1, no: 'I should\'ve heard it from you.' }, { k: 'cc', s: 'Commander', j: 'Your commander', in: 1 }, { k: 'post', s: 'Command post', j: 'Updates the wing commander', in: 1, no: 'The wing commander asked us about your building. We didn\'t know.' },
    { k: 'ce', s: 'Civil engineers', j: 'Power and cooling on base', in: 2, no: 'We had two coolers on the truck all night.' }, { k: 'comm', s: 'Base comm', j: 'Runs the base network', in: 2, no: 'We spent two hours checking your network line. It was fine.' }, { k: 'sis', s: 'Sister squadron', j: 'Another cyber squadron', in: 2, no: 'We had a full crew here with nothing to do.' },
    { k: 'pow', s: 'Power company', j: 'Fixes the lines outside the gate', in: 3, no: 'We already had a truck at that tree by 2300.' }, { k: 'sup', s: 'Supported unit', j: 'Counting on tonight\'s mission', in: 3, no: 'We heard about it from somebody else.' }];
  const callName = (c) => (c.k === 'cc' ? nm(cc()) : c.s), callPic = (c) => (c.k === 'cc' || c.p ? `<img src="${pic(c.p || cc())}" alt="">` : `<span>${ic(IC[c.k], 44)}</span>`);
  const callImg = (c) => (c.k === 'cc' || c.p ? pic(c.p || cc()) : pim(IC[c.k]));
  const AIC = [TEMP, GLASS, '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4M8.500 10l1 1 2-2M8.500 15.500l1 1 2-2M14 10.500h2M14 16h2"/>', '<path d="M2 21h20M4 21V9h6v12M10 21V4h7v17M17 21v-9h4v9M6.500 12.500h1M6.500 16h1M13 8h1M13 12h1M13 16h1"/>', '<circle cx="9" cy="9" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17.500 5a2.300 2.300 0 1 1 2.300 3v2M19.800 13h.01"/>', '', '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9 15.500l2 2 4-4"/>', '<path d="M4 9h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM17 11h1.500a2.500 2.500 0 0 1 0 5H17M8 2.500v3M12.500 2.500v3"/>'];   // one for every question they can ask: a picture on just one gives it an edge (Captain Russell, 30 Dec 2026)
  const DCI = [GLASS, '<path d="M3 8h14M13 4l4 4-4 4M21 16H7M11 12l-4 4 4 4"/>', '<path d="M12 3v9M6.500 6.500a8 8 0 1 0 11 0"/>'];
  // what fills a question while it's read out loud
  const big = (k) => `<img src="${pic(k)}" alt="">`, tag = (d, t) => `<div class="htag">${ic(d, 190)}<b>${t}</b></div>`;
  const callQ = () => ({ opts: CALL.map(callName), jobs: CALL.map((c) => c.j) }), callPics = () => CALL.map(callImg), NC = PATHS.CALLS;
  // the four outcomes as one mark each: green and filled in when it went well, red and hollow when it didn't
  const OIC = ['<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="3.500"/>', '<rect x="4" y="4" width="16" height="7" rx="1.500"/><rect x="4" y="13" width="16" height="7" rx="1.500"/><path d="M7.500 7.500h.01M7.500 16.500h.01"/>', IC.day];
  const omk = (i, ok) => `<u class="om ${ok == null ? '' : ok ? 'ok' : 'no'}" role="img" aria-label="${PATHS.OUT[i]}${ok == null ? '' : ok ? ': went well' : ': didn\'t go well'}">${i < 3 ? ic(OIC[i], 24) : `<img src="${pic('frank')}" alt="">`}</u>`;
  // ---- Communicate: what Blake tells Col Frank
  const SAY = ['We lost power, sir. The crew is on it, and we should be back up by midnight.', 'We\'re on the generator, sir. I don\'t want to guess, so I\'ll call when I know more.', 'We\'re on the generator and the room is heating up, sir. Here\'s our plan. I\'ll call you at 2330.', 'Maj Reyes has the details, sir. Can I have him call you right back?'];
  const SAYS = ['Back up by midnight', 'I\'ll call when I know more', 'Here\'s our plan, and I\'ll call at 2330', 'Maj Reyes will call you'];

  // ---- the room's own answers
  const room = () => deck().room;
  const votes = (q, n) => { const c = Array(n).fill(0); room().list().forEach((p) => { if (p.ans[q]) c[p.ans[q].v]++; }); return c; };
  const lead = () => room().list().sort((a, b) => (b.score || 0) - (a.score || 0))[0];
  const calls = () => (room().list().some((p) => p.ans.calls) ? deck().S.top('calls').map((i) => CALL[i].k) : ['cc', 'ce']);
  // a vote's result. The incident lead has one override for the night, on any vote: x-lead holds { used: the vote they spent it on, [that vote]: their pick }
  const mem = () => { const d = room().done; return d['x-lead'] || (d['x-lead'] = {}); };
  const tally = (q, n) => { const c = votes(q, n), o = c.map((x, i) => [x, i]).sort((a, b) => b[0] - a[0]); return { c, top: o[0][1], tie: o[0][0] === o[1][0] }; };
  const final = (q, n) => { const m = mem(); return m[q] == null ? tally(q, n).top : m[q]; };

  AFAS.lesson({
    id: 'leadership',
    no: 2,
    name: 'Leadership',
    points: true,
    stakes: 'The top scoring student is in charge when things go wrong.',
    explore: 10,
    accent: '#7cc4ff',
    photos: ['f35', 'kc46', 'rq4', 'hangar', 'c17'],
    objectives: [{ kind: 'Cognitive', text: 'Understand the meta-leadership theory.', sob: ['Describe the three dimensions of the meta-leadership model.', 'Recall the steps in the POP-DOC model.'],
      ans: ['**The Person** is how you handle yourself. **The Situation** is what\'s happening and what to do about it. **Connectivity** is who you lead: down, up, across and beyond.', 'Perceive, Orient, Predict, Decide, Operationalize, Communicate.'] }],
    parts: (S) => [
      { name: 'Start', slides: [S.join(), S.rules(), S.title(), S.objectives(), S.overview()] },

      { name: 'The Night Shift', line: 'Your new commander, and who\'s on duty tonight', take: 'In a crisis, most of us think of one person to call', slides: [
        { id: 'recap', notes: 'The commander they hired in lesson 1. If the wrong commander or patch shows, tap the right one at the bottom.', build: recap },
        S.slide('night', { explore: 'crew', kicker: 'Monday night at the 250th', title: 'You\'re 2d Lt Blake', notes: 'Everyone plays Blake from here on. This is the whole night crew, and Blake is the only officer in the building.', html: () => `<div class="abs night" style="left:90px;top:210px;width:1420px"><div class="me in" style="--d:.2"><img src="${pic('blake')}" alt=""><div><p>You've been in the job for eight weeks.</p><p>You're the only officer in the building.</p></div></div><div class="crew7">${['diaz', 'nash', 'long', 'lind', 'snow', 'holt'].map((k, i) => `<div class="in" style="--d:${0.5 + i * 0.12}"><img src="${pic(k)}" alt=""><b>${nm(k)}</b><span>${P[k].trait}</span></div>`).join('')}</div></div>` }),
        S.slide('gone', { explore: 'crew', kicker: 'Monday, 1800', title: 'Everyone else goes home', notes: 'The people Blake would normally ask are all at home. Click for what that means for her.', html: () => `<div class="abs gone5">${[[cc(), 'Your commander'], ['reyes', 'Director of Operations'], ['mercer', 'Your flight commander'], ['banks', 'Your flight chief'], ['quinn', 'Leads the day crew']].map(([k, t], i) => `<div class="in" style="--d:${0.2 + i * 0.12}"><img src="${pic(k)}" alt=""><b>${nm(k)}</b><span>${t}</span></div>`).join('')}</div><div class="abs duty" data-c="1"><img src="${pic('blake')}" alt=""><p>The day crew is back at 0600. <b>Until then, it's your crew.</b></p></div>` }),
        S.slide('mission', { kicker: 'Tonight at 2345', title: 'Find the intruder and get them out', notes: 'One piece per click: who needs the network, what\'s wrong with it, what the night crew does about it, and what happens if they can\'t. The squadron hunts for intruders on military networks, and tonight is one of those hunts.', html: () => mission() }),
        { id: 'before', notes: 'Read it like a story. First click: the crew gets ready. Second click: the storm reaches the base. Third click: the lights flicker. Fourth click: they go out. Give it a second, then go to the question.', build: before },
        S.ask('first', { hero: () => floor(4), type: 'pick', n: NC, kicker: 'What would you do?', prompt: 'The lights just went out. If this were you, **which two people would you call first?**', info: 'This one is only a what if. In the story, Blake hasn\'t called anyone yet.', opts: CALL.map((c) => c.s), now: callQ, pics: callPics, get explore() { return 'org-' + cc(); }, below: true, secs: 90, spin: 'Who would you call, and why them?', task: 'Who would you call?', notes: 'This is only their first instinct, and nobody in the story has been called. No help from the lesson yet. The real calls come at 2310 from the same list, and the wrap-up puts both answers side by side. The org chart on their phones says more about each person in the squadron.', lean: [2, 5, 5, 3, 4, 3, 1, 3, 1] }),
      ] },

      { name: 'Meta-Leadership', line: 'Three dimensions, six steps, and a scored round', take: 'The Person, the Situation and Connectivity', slides: [
        { id: 'model', explore: 'model', notes: 'One piece per click, and each one plays by itself. Meta means a wide view: people, events and circumstances all at once. It came out of studying how leaders acted in real disasters. The Situation has its own tool, POP-DOC, and that\'s the next slide.', spin: 'When did a leader\'s mood change how you felt?', build: model },
        S.slide('popdoc', { explore: 'model', kicker: 'The Situation', title: 'POP-DOC: six steps for a crisis', notes: 'One step per click. It keeps going around: once you\'ve told people, you go back to finding out what\'s happening.', html: `<div class="abs steps6" style="left:90px;top:215px;width:1420px">${STEP.map((s, i) => `<div data-c="${i + 1}"><i>${s[0][0]}</i>${ic(SIC[i], 76)}<b>${s[0]}</b><span>${s[1]}</span></div>`).join('')}</div>` }),
        S.slide('ooda', { kicker: 'The Situation', title: 'Next to the OODA Loop', notes: 'Click for the differences. Both start with finding out and end with doing. POP-DOC adds Predict, and splits Act into two.', html: ooda() }),
        S.ask('q-order', { corner: () => pic('blake'), hero: () => `<div class="six">${[4, 1, 5, 0, 3, 2].map((i) => ic(SIC[i], 120)).join('')}</div>`, type: 'order', prompt: 'Put the six POP-DOC steps in order.', items: STEP.map((s) => s[0]), secs: 45, why: 'The first three are thinking. The last three are doing.' }),
        S.ask('q-ooda', { corner: '../engine/photos/f22.webp', hero: '<img class="wide" src="../engine/photos/f22.webp" alt="">', type: 'choice', prompt: 'Which POP-DOC step does the OODA Loop **not** have?', opts: ['Perceive', 'Orient', 'Predict', 'Decide'], ans: 2, why: 'You look for a pattern and get ahead of it.' }),
        S.ask('q-dir', { hero: () => `<div class="abs mm calm conn mini">${tree()}</div>`, type: 'sort', corner: () => pic('blake'), prompt: 'For each action, which direction is 2d Lt Blake leading?', groups: DIR.map((d) => d[0]), key: [['Down', 'Your crew'], ['Up', 'Your bosses'], ['Across', 'Other units on base'], ['Beyond', 'People and organizations outside the base']], secs: 75, cards: [['Gives the crew a break rotation', 0], ['Tells the crew why the plan changed', 0], ['Warns the commander early', 1], ['Brings the boss two options', 1], ['Borrows a technician from base comm', 2], ['Asks civil engineers for a tent', 2], ['Works with the city\'s emergency manager', 3], ['Calls a contractor about a late part', 3]], why: 'Across is the rest of the base. Beyond is outside it.' }),
        S.ask('q-panic', { corner: () => scared('blake'), hero: panic, type: 'choice', prompt: 'A crew panics because their lieutenant panicked. Which dimension went wrong?', opts: DIM.map((d) => d[0]), ans: 0, why: 'Your crew is always watching you, and so is your boss.' }),
        S.ask('q-step', { hero: () => big('blake') + tag(GEN, 'How long will it last?'), type: 'choice', corner: () => pic('blake'), prompt: '2d Lt Blake knows the backup power is on, but not how long it lasts. She\'s asking around. Which step is she on?', opts: ['Perceive', 'Orient', 'Predict', 'Operationalize'], ans: 1, why: 'She knows what happened. Now she\'s closing the gaps in what she knows.' }),
        S.ask('q-up', { hero: () => big('frank') + tag(PHONE, 'Somebody else called him first.'), type: 'choice', corner: () => pic('frank'), prompt: 'Colonel Frank hears about an outage from another commander before his own squadron calls. Which direction did they forget?', opts: DIR.map((d) => d[0]), ans: 1, why: 'Inform up the chain of command, and do it early.' }),
        { id: 'lead', notes: 'Fifth place up to second comes in first. Click for the winner. They get to override one vote tonight, whichever one they want.', build: leadSlide },
      ] },

      { name: 'Activity - The Storm', line: 'The power is out, and you\'re in charge', take: 'Perceive, Orient, Predict, Decide, Operationalize, Communicate', slides: [
        S.ask('perceive', { hero: () => `<div class="rep8">${REPORT.map((r) => `<img src="${pic(r[2])}" alt="">`).join('')}</div>`, type: 'sort', free: true, strip: strip(0, '2215'), prompt: 'Sort all eight reports. Did they **see it themselves**, or is it a **guess or a rumor**?', groups: ['Saw it themselves', 'A guess or a rumor'], secs: 120, cards: seen(), now: () => ({ cards: seen() }), why: 'If the person saw it themselves, you know it. The rest could still be true, so check it.', notes: 'Everyone sorts all eight reports on their own phone, and they have two minutes. The percent beside each one is how many got it right.' }),
        S.ask('orient', { corner: () => pic('diaz'), hero: () => big('diaz') + tag(GLASS, 'Three questions'), type: 'pick', n: 3, strip: strip(1, '2230'), prompt: 'You have time for three questions. Which ones do you ask **first**?', opts: ASKQ.map((a) => a[0]), pics: () => AIC.map((d) => (d ? pim(d) : pic('frank'))), lean: [3, 5, 4, 4, 1, 3, 2, 1], secs: 60, spin: 'What did you ask first, and why?', task: 'What first?', notes: 'They only get answers to the three the room picks.' }),
        { id: 'found', explore: 'model', notes: 'One answer per click. The questions they didn\'t ask stay blank, so ask what they still don\'t know.', spin: 'What do we still not know?', build: found },
        S.ask('predict', { corner: () => pic('snow'), hero: () => big('snow') + `<div class="tmp">${[['2215', 72], ['2230', 76], ['2245', 80], ['2345', '?']].map(([t, n]) => `<div><small>${t}</small><i style="height:${n === '?' ? 0 : (n - 60) * 9}px"></i><b>${n}${n === '?' ? '' : '°'}</b></div>`).join('')}</div>`, type: 'slider', free: true, strip: strip(2, '2245'), prompt: 'The server room was **72°** at 2215, **76°** at 2230 and **80°** at 2245. How hot is it at **2345**, when the mission starts?', min: 70, max: 120, step: 1, unit: '°', start: 80, ans: 96, tol: 16, ticks: [70, 80, 90, 100, 110, 120], why: 'It goes up 4 degrees every 15 minutes, so it\'ll be 96 by then. **The servers shut themselves off at 95.**', spin: 'How did you get your number?', task: 'How did you get it?' }),
        { id: 'alone', explore: 'model', notes: 'The commander did this without asking Blake. Click for what helps, then for the problem it causes. One of the phone calls at 2310 fixes the problem, so ask what they\'d do about it, but let them find the call.', spin: 'What do you do about it?', task: 'Now what?', build: alone },
        S.ask('decide', { hero: () => big('diaz') + tag(TEMP, '84 degrees'), pics: DCI.map(pim), type: 'vote', strip: strip(3, '2300'), corner: () => pic('diaz'), prompt: 'TSgt Diaz wants an answer on tonight\'s mission. **What\'s the call?**', opts: DEC, info: () => 'The servers shut off at 95 degrees.\nThe mission is at 2345 and needs four analysts.\n' + CC[cc()].know, subs: ['Hope the power comes back before it gets too hot.', 'They\'d run your mission from their building.', 'Protect the servers. The mission doesn\'t happen tonight.'], lean: [4, 5, 3], secs: 45, spin: 'Make the case for your pick.', task: 'Make the case', notes: 'Hear from each side before the next slide.' }),
        { id: 'call1', notes: 'The incident lead can override one vote tonight, no matter how it came out. They do it on their phone or with the button here, and they can pick any option. To save it, just click on, and the class\'s pick stands. The next click shows what happens. Each pick sends the night down a different path.', build: (el) => verdict(el, 'decide', DEC, 3, '2300', 'The call', PATHS.map((p) => p.now), true) },
        S.ask('calls', { corner: () => pic('blake'), hero: () => big('blake') + tag(PHONE, 'Two calls'), type: 'pick', n: NC, strip: strip(4, '2310'), prompt: 'Now it counts. Blake hasn\'t called anyone yet, and she only has time for two calls. **Who do you call?**', info: () => 'Your decision: ' + ['wait it out', 'hand the mission to another squadron', 'shut down safely'][final('decide', 3)] + '.\n' + CC[cc()].know, opts: CALL.map((c) => c.s), now: callQ, pics: callPics, groups: DIR.map((d) => d[0]), in: CALL.map((c) => c.in), lean: [2, 5, 5, 3, 4, 2, 3, 3, 3], secs: 75, spin: 'Who did you leave out, and why?', task: 'Who got left out?', notes: 'Same list as the what if question at the start. Two calls can\'t cover everything, so they have to decide what matters most: the mission, the servers, the crew or Colonel Frank.' }),
        S.slide('ring', { notes: 'Let it ring for a second. Then ask what the colonel wants to know.', spin: 'What does Colonel Frank want to know?', html: () => `<div class="abs in" style="left:90px;top:44px">${strip(5, '2318')}</div><img class="abs ringing" src="${pic('frank')}" alt="Col Frank" style="left:150px;top:210px;width:520px;height:520px"><div class="abs" style="left:780px;top:330px;width:730px"><p class="huge in" style="--d:.3;margin:0"><b>Colonel Frank</b><br>is calling you.</p><p class="sub in" style="--d:.6">He called you directly.</p></div>` }),
        S.ask('frank', { hero: () => big('frank'), type: 'vote', corner: () => pic('frank'), strip: strip(5, '2318'), prompt: '', now: () => ({ prompt: `Colonel Frank says, “${CC[cc()].opens}” **What do you tell him?**`, opts: SAY }), info: () => 'Your decision: ' + ['wait it out', 'hand the mission to another squadron', 'shut down safely'][final('decide', 3)] + '.', opts: SAY, lean: [2, 4, 5, 2], secs: 45, spin: 'Say it like you\'re on the phone with him.', task: 'Say it to him' }),
        { id: 'call2', notes: 'Same rule for the lead, if they still have their override.', build: (el) => verdict(el, 'frank', SAYS, 5, '2318', 'What you told him', YES) },
        { id: 'twist', explore: 'model', notes: 'This slide depends on what they decided at 2300 and who they called. Point out that POP-DOC starts over: something new happened.', spin: 'What would you do?', task: 'Now what?', build: twist },
        S.ask('fork', { corner: () => who(), hero: () => `<img src="${who()}" alt="">` + tag(TEMP, final('decide', 3) === 0 ? '92 degrees' : '15 minutes').replace(ic(TEMP, 190), ic(final('decide', 3) === 0 ? TEMP : GLASS, 190)), type: 'vote', strip: strip(3, '2330'), prompt: '', opts: ['1', '2', '3'], now: () => ({ prompt: at().ask, opts: at().opts.map((o) => o.t), subs: at().opts.map((o) => o.sub), pics: at().opts.map((o) => pim(o.ic)) }), secs: 45, spin: 'Make the case for your pick.', task: 'Make the case', notes: 'Three choices that only show up on this path.' }),
        { id: 'call3', notes: 'Last chance to use the override, if they still have it.', build: (el) => verdict(el, 'fork', at().opts.map((o) => o.t), 3, '2330', 'The call', null, true) },
        { id: 'ending', notes: 'One of nine. Let somebody read it out loud like a story.', spin: 'Read this out loud.', task: 'Read it out loud', build: ending },
        { id: 'morning', notes: 'One result per click. All of it comes from what they picked tonight.', spin: 'What would you do differently?', build: morning },
        { id: 'heard', explore: 'model', notes: 'The two they called are lit up. Click for up to three they left out: the ones that would\'ve helped the most, then the one the fewest people picked. That last one remembers, and it comes back in a later lesson.', spin: 'Who should have made the list?', build: heard },
        { id: 'paths', explore: 'paths', notes: 'Tap a commander, a decision, an ending or a phone call to change it and see how the night would have gone. They still only get two calls, so a new one takes the place of the older one. The dashed line is the path they really took. On their phones they can play the whole night again and make different picks.', spin: 'What would you change?', task: 'Change one thing', build: paths },
      ] },

      { name: 'Wrap-up', slides: [
        { id: 'thennow', notes: 'Their first instinct, beside what they ended up doing.', spin: 'What changed for you?', build: thennow },
        { id: 'hire', notes: 'This ties the hire in Lesson 1 to tonight. One row per click, then the point: everyone works for a commander with a strength and a blind spot, and leading up means covering for it.', spin: 'What would you do differently for this commander?', build: hire },
        { id: 'hires', notes: 'Their own commander first, then one per click. Words only show where the commander made a difference. The decisions and phone calls are exactly the ones they made, so everything that changes comes from the hire.', spin: 'Would you still hire the same commander?', task: 'Same hire?', build: hires },
        { id: 'every', notes: 'Every version of the night on one chart, with their own path in gold. Each square is the best that path can do with two calls. Each click adds a commander, theirs first. Tap any square to see which two calls it takes. The next slide counts them up.', spin: 'Which path would you take?', task: 'Which path?', build: every },
        { id: 'noone', notes: 'The point of the lesson. The same 27 nights, with the ones that can go right on all four in green. No ending works under all three commanders, and most of them make you give something up.', spin: 'Which of the four matters most to you?', task: 'What matters most?', build: noone },
        S.summary(), S.recap(),
        S.ask('hardest', { corner: () => pic('blake'), pics: DIC.map(pim), hero: () => DIM.map((d, i) => tag(DIC[i], d[0])).join(''), type: 'vote', kicker: 'On your phones', prompt: 'Which dimension will be the **hardest** for you as a new lieutenant?', opts: DIM.map((d) => d[0]), subs: DIM.map((d) => d[1]), info: 'We\'ll discuss your answers more on Wednesday.', secs: 30, spin: 'Which one did you pick, and why?', task: 'Which one, and why?', notes: 'Hear from one or two people, then leave the rest for Wednesday.' }),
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
      el.querySelectorAll('[data-cc]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); ST.set('cc', b.dataset.cc); draw(); room().push(); }; });
      el.querySelectorAll('[data-pt]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); ST.set('patch', b.dataset.pt); draw(); room().push(); }; }); };
    draw(); return {};
  }

  // tonight's mission, one piece per click: the unit that needs the network, the intruder on it, and the crew that gets them out
  function mission() {
    const N = [[620, 70], [710, 150], [600, 190], [800, 70], [820, 200], [705, 40], [700, 235]], L = [[0, 1], [0, 2], [0, 5], [5, 3], [1, 3], [1, 2], [1, 4], [3, 4], [2, 6], [6, 4], [1, 6]];
    return `<div class="abs msn"><svg viewBox="0 0 1420 270" fill="none" aria-hidden="true"><g class="net">${L.map(([a, b]) => `<path d="M${N[a]}L${N[b]}"/>`).join('')}${N.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="15"/>`).join('')}</g>
      <g data-c="1"><path class="ln" d="M380 150H575"/><g class="unit"><path d="M130 215L235 75l105 140zM235 75v140M205 215l30-62 30 62"/><circle cx="85" cy="150" r="15"/><path d="M58 215v-14a27 27 0 0 1 54 0v14"/></g></g>
      <g data-c="2"><circle class="ping" cx="710" cy="150" r="22"/><circle class="bad" cx="710" cy="150" r="24"/></g>
      <g data-c="3"><path class="ln go" d="M1040 150H845"/><circle class="aim" cx="710" cy="150" r="46"/><path class="aim" d="M710 90v28M710 182v28M650 150h28M742 150h28"/></g></svg>
      <img data-c="3" src="${pic('blake')}" alt="">${[['The unit you support', 'They have people out tonight, and this network is how they talk to each other.'], ['The problem', 'Somebody broke into it. An intruder can read everything they send.'], ['Your crew', 'At 2345, you find the intruder and get them off the network.']].map(([h, p], i) => `<section data-c="${i + 1}"><h3>${h}</h3><p>${p}</p></section>`).join('')}</div><p class="abs up4" data-c="4" style="top:720px"><b>If it doesn't run,</b> the intruder is still there tomorrow.</p>`;
  }

  // the last hour before the outage: the crew gets ready, the storm comes in, the lights flicker, and they go out
  function floor(n) {
    const crew = ['diaz', 'nash', 'long', 'lind', 'snow', 'holt'];
    return `<div class="abs flr k${n}"><div class="win">${rain}<svg class="blt" viewBox="0 0 100 200" aria-hidden="true"><path d="M62 0L20 104h26l-14 96 52-122H56z"/></svg></div><div class="scr">${crew.map((k, i) => `<div class="${i % 2 ? 'dead' : ''}"><svg viewBox="0 0 120 74" fill="none" aria-hidden="true">${i % 3 === 0 ? '<path d="M10 52l18-20 16 12 22-28 18 24 26-14"/>' : i % 3 === 1 ? '<path d="M12 16h60M12 30h84M12 44h46M12 58h70"/>' : '<path d="M14 62V40M34 62V24M54 62V48M74 62V16M94 62V34"/>'}</svg></div>`).join('')}</div><div class="ppl">${crew.map((k) => `<img src="${pic(k)}" alt="">`).join('')}</div><i class="dk"></i></div>`;
  }
  function before(el) {
    const T = [['2100', 'Your crew starts getting ready for the mission.'], ['2200', 'A storm reaches the base. You can hear the wind from inside.'], ['2213', 'The lights flicker twice, and everyone looks up.'], ['2215', 'The lights go out.']];
    el.innerHTML = head('Monday night at the 250th', 'Before the mission') + `${floor(0)}
      <div class="abs tl4">${T.map(([t, s], i) => `<p class="${i === 3 ? 'big' : ''}"><b>${t}</b><span>${s}</span></p>`).join('')}</div>`;
    let k = 0; const f = el.querySelector('.flr'), P = [...el.querySelectorAll('.tl4 p')], show = () => { f.className = 'abs flr k' + k; P.forEach((p, i) => p.classList.toggle('on', i < k)); }; show();
    return { next() { if (k >= 4) return false; k++; show(); return true; } };
  }

  // Blake in the middle and the four directions around her
  function tree() {
    const crew = ['diaz', 'nash', 'long', 'lind', 'snow', 'holt'], side = (cls, h, a) => `<div class="ar ${cls}"><h4>${h}</h4><div>${a.join('')}</div></div>`, f = (k) => `<img src="${pic(k)}" alt="">`, o = (k, t) => `<span>${ic(IC[k], 40)}<small>${t}</small></span>`;
    return `<svg class="lines" viewBox="0 0 900 640" fill="none" aria-hidden="true"><path pathLength="1" d="M450 420V462"/><path pathLength="1" d="M450 210V170"/><path pathLength="1" d="M345 316H262"/><path pathLength="1" d="M555 316H638"/></svg>
      <div class="ctr"><img src="${pic('blake')}" alt="2d Lt Blake"><i></i></div>${side('dn', 'Down', crew.map(f))}${side('up', 'Up', [f('reyes'), f(cc()), f('frank')])}${side('ac', 'Across', [o('ce', 'Civil engineers'), o('comm', 'Base comm'), o('sis', 'Sister squadron')])}${side('by', 'Beyond', [o('pow', 'Power company'), o('sup', 'Supported unit')])}`;
  }
  // the crew catches her panic, like the first click on that slide
  function panic() { return `<div class="pnc"><div class="p1"><img src="${scared('blake')}" alt="2d Lt Blake, panicking"><i></i></div><div class="p6">${['diaz', 'nash', 'long', 'lind', 'snow', 'holt'].map((k, i) => `<img src="${scared(k)}" alt="" style="--n:${i}">`).join('')}</div></div>`; }

  // ---- our own picture of meta-leadership: Blake in the middle, and every click adds a dimension
  function model(el) {
    el.innerHTML = head('Meta-leadership', 'Leading more than the people who work for you') + `<div class="abs mm"><svg class="rain" viewBox="0 0 900 640" aria-hidden="true">${Array.from({ length: 46 }, (_, i) => `<path d="M${(i * 137) % 900} ${(i * 71) % 560}l-9 34" style="--r:${(i % 9) / 9}s"/>`).join('')}<path class="bolt" d="M690 0l-46 120h46l-34 108 104-146h-52l44-82z"/></svg>
      ${tree()}</div>
      <div class="abs dims">${[['The Person', 'How you handle yourself.', 'If you panic, your crew panics. If you\'re calm, they\'re calm.'], ['The Situation', 'What\'s happening, and what to do about it.', ''], ['Connectivity', 'Who you lead: down, up, across and beyond.', 'Most of them don\'t work for you.']].map((d, i) => `<section class="d${i + 1}"><h3>${d[0]}</h3><p>${d[1]}</p>${d[2] ? `<small>${d[2]}</small>` : ''}</section>`).join('')}</div>`;
    // 1 the crew catches her panic, 2 she settles and so do they, 3 the storm, 4 the four directions
    const m = el.querySelector('.mm'), d = el.querySelector('.dims'), FC = [...el.querySelectorAll('.ctr img, .dn img')], was = FC.map((x) => x.src), bad = ['blake', 'diaz', 'nash', 'long', 'lind', 'snow', 'holt'].map((x) => new URL(scared(x), location.href).href); let k = 0;
    bad.forEach((u) => { new Image().src = u; });
    const faces = (L) => FC.forEach((x, i) => { clearTimeout(x.t); x.t = setTimeout(() => { x.src = L[i]; }, i ? (L === bad ? 700 : 500) : 0); });   // hers first, then the crew's
    return { next() { if (k >= 4) return false; k++; if (k < 3) faces(k === 1 ? bad : was); m.className = 'abs mm' + [' panic', ' calm', ' calm storm', ' calm storm conn'][k - 1]; d.className = 'abs dims' + [' a', ' a a2', ' a a2 b', ' a a2 b c'][k - 1]; return true; } };
  }

  function ooda() {
    const A = [['Observe', 1], ['Orient', 1], ['', 0], ['Decide', 1], ['Act', 2]];
    return `<div class="abs cmp" style="left:90px;top:230px;width:1420px"><h3>OODA Loop</h3><div class="r">${A.map(([t, n]) => (n ? `<div style="grid-column:span ${n}">${t}</div>` : '<div class="gap"></div>')).join('')}</div><h3>POP-DOC</h3><div class="r pp">${STEP.map((s, i) => `<div class="s${i}">${s[0]}</div>`).join('')}</div>
      <div class="r nt"><p data-c="1" style="grid-column:2 / span 3"><b>Predict is new.</b> You look for a pattern and get ahead of it.</p><p data-c="2" style="grid-column:5 / span 2"><b>Act becomes two steps.</b> You give out tasks, then you tell people.</p></div></div>`;
  }

  // the top score takes charge
  function leadSlide(el) {
    const T = room().list().sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 5), w = T[0];
    el.innerHTML = head('Tonight\'s incident lead', 'The top score is in charge') + (w ? `<div class="abs run3">${T.map((p, i) => [p, i + 1]).slice(1).reverse().map(([p, n], i) => `<div class="in" style="--d:${0.3 + i * 0.7}"><i>${n}</i>${deck().S.face(p, 84)}<b>${esc(p.name)}</b><span>${(p.score || 0).toLocaleString()}</span></div>`).join('')}</div><div class="abs won who1 in" style="--d:.1"><i>1</i><b>?</b></div><div class="abs won" data-c="1"><i>1</i>${deck().S.face(w, 280)}<div><h2>${esc(w.name)}</h2><p>${(w.score || 0).toLocaleString()} points</p><ul><li>You can override one vote tonight.</li><li>Use it on any vote you want, and pick any option.</li></ul></div></div>` : '<div class="abs lab" style="left:90px;top:240px;font-size:30px">Nobody has any points yet.</div>');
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

  // what the class voted. The incident lead can spend their one override on any vote, on their phone or with the button
  // here, and then pick any option. A dead tie nobody breaks goes to the commander
  function verdict(el, q, opts, step, time, title, after, path) {
    const n = opts.length, m = mem(), L = lead(); let shown = false, inv = false, gone = false, first = true;
    const T = tally(q, n), mine = () => m.used === q, can = () => L && !shown && !gone && (!m.used || mine());
    let left = !T.tie || !L || !!(m.used && !mine());   // a dead tie has no pick to show until the lead passes on it
    const use = () => { if (!can() || mine()) return; inv = true; draw(); }, pick = (i) => { if (!can() || !(inv || mine()) || !(i >= 0 && i < n)) return; inv = false; m[q] = i; m.used = q; room().save(); draw(); };
    const back = () => { inv = false; if (mine()) { delete m[q]; delete m.used; room().save(); } draw(); };
    const say = () => (mine() ? '<b>Used the override.</b>' : inv ? '<b>Pick any option.</b>' : can() ? (T.tie ? 'It\'s a tie. Do you use your override?' : 'Do you use your override?') : T.tie ? `It\'s a tie, so Lt Col ${P[cc()].last} makes the call.` : m.used ? 'You\'ve used your override, so the class decides.' : q === 'fork' ? 'You didn\'t use your override.' : 'You\'re saving your override.');
    const draw = () => { const v = final(q, n), on = mine() || (left && !inv) ? v : -1, mx = Math.max(1, ...T.c), I = first ? ' in' : ''; first = false;
      el.innerHTML = `<div class="abs${I}" style="left:90px;top:44px">${strip(step, time)}</div><h1 class="abs${I}" style="left:90px;top:104px;font-size:58px;--d:.1">${title}</h1><div class="abs vd${inv ? ' open' : ''}" style="left:90px;top:215px;width:860px" data-stay>${opts.map((o, i) => `<button type="button" data-i="${i}" class="${i === on ? 'on' : ''}"${can() && (inv || mine()) ? '' : ' disabled'}><i style="width:${T.c[i] / mx * 100}%"></i><span>${esc(o)}${path && i === on ? '<small>The night takes this path</small>' : ''}</span><em>${T.c[i]}</em></button>`).join('')}</div>${after ? `<div class="abs then${shown ? ' on' : ''}">${after[v]}</div>` : ''}
        ${L ? `<div class="abs ld${inv || mine() ? ' lit' : ''}" style="left:1010px;top:215px;width:500px" data-stay>${deck().S.face(L, 200)}<h2>${esc(L.name)}</h2><p>${say()}</p>${can() ? (inv || mine() ? '<button type="button" class="put">Put it back</button>' : '<button type="button" class="use">Use the override</button>') : ''}</div>` : ''}`;
      const u = el.querySelector('.use'), k = el.querySelector('.put'); if (u) u.onclick = use; if (k) k.onclick = back; el.querySelectorAll('[data-i]').forEach((b) => { b.onclick = () => pick(+b.dataset.i); });
      if (live) phones(); };
    // only the lead's phone gets anything; everyone else keeps watching the screen
    let live = false;
    const phones = () => { live = true; deck().S.game({ view: (cid) => (L && cid === L.cid && !(m.used && !mine()) ? { k: 'tb', st: mine() ? 'done' : !can() ? 'kept' : inv ? 'pick' : 'ask', opts, c: T.c, pick: mine() ? opts[m[q]] : '' } : null), msg: (cid, d) => { if (!L || cid !== L.cid || d.go !== 'tb') return; if (d.v == null) use(); else pick(+d.v); } }); };
    draw();
    return { enter: phones, next() {
      if (inv) return true;   // they have to pick, or put it back
      const was = left || mine(); left = true;
      if (after && !shown) { shown = true; draw(); const t = el.querySelector('.then'); t.classList.remove('on'); void t.offsetWidth; t.classList.add('on'); return true; }
      if (!was) { gone = true; draw(); return true; }
      return false;
    } };
  }

  // ---- the branching story: which path they're on, and how it turns out with the calls they made
  const at = () => PATHS[final('decide', 3)];
  const who = () => (P[at().who] ? pic(at().who) : pim(IC[at().who]));   // whose problem it is on this path
  const had = () => PATHS.h(cc(), calls());
  const rain = `<svg class="wet" viewBox="0 0 520 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${Array.from({ length: 34 }, (_, i) => `<path d="M${(i * 97) % 540} ${(i * 61) % 540}l-9 34" style="--r:${(i % 9) / 9}s"/>`).join('')}</svg>`;
  function twist(el) {
    const p = at(), h = had();
    el.innerHTML = `<div class="abs in" style="left:90px;top:44px">${strip(0, '2326')}</div><div class="abs page in" style="--d:.1">${rain}${P[p.who] ? `<img src="${pic(p.who)}" alt="">` : `<span>${ic(IC[p.who], 250)}</span>`}<em>Path ${PATHS.indexOf(p) + 1} of 3</em></div><div class="abs" style="left:690px;top:215px;width:820px"><h2 class="in who2" style="--d:.2">${p.name}</h2><p class="huge in" style="--d:.45;margin:22px 0 0;font-size:58px">“${p.say(h)}”</p><p class="sub" data-c="1" style="margin-top:34px">${p.fact(h)}</p></div>`;
    return deck().S.clicky(el);
  }
  function ending(el) {
    const o = at().opts[final('fork', 3)], r = o.out(had());
    el.innerHTML = `<div class="abs in" style="left:90px;top:44px">${strip(4, '2335')}</div><div class="abs page in" style="--d:.1">${rain}<span>${ic(o.ic, 270)}</span><em>Ending ${PATHS.indexOf(at()) * 3 + at().opts.indexOf(o) + 1} of 9</em></div><div class="abs" style="left:690px;top:215px;width:820px"><h2 class="in who2" style="--d:.2">${o.t}</h2><p class="huge in" style="--d:.45;margin:22px 0 0;font-size:56px">${r.scene}</p></div>`;
    return {};
  }
  // all nine, and a what if: tap a commander, a decision, an ending or a phone call to change it. Their own path stays marked, and nothing here changes what they really did
  function paths(el) {
    const real = [final('decide', 3), final('fork', 3)], fr = final('frank', 4), Y = (i, k) => 34 + (i * 3 + k) * 61 + i * 12, seen = new Set([real.join('-')]); let sel, C, who;
    const rc = calls(), reset = () => { sel = real.slice(); who = cc(); C = rc.slice(); }; reset();
    const W = (id, x1, y1, x2, y2) => `<path data-w="${id}" d="M${x1} ${y1}C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y2} ${x2} ${y2}"/>`;
    el.innerHTML = head('Nine endings', 'The path you took') + `<div class="abs wif in" data-stay style="--d:.2"><b>Your commander</b>${Q.ccs.map((k) => `<button type="button" data-w9="${k}"><img src="${pic(k)}" alt="">${P[k].last}</button>`).join('')}</div><div class="abs wif tg in" data-stay style="--d:.25"></div>
      <div class="abs map9" data-stay><svg viewBox="0 0 960 600" fill="none" aria-hidden="true">${PATHS.map((p, i) => W(i, 130, Y(1, 1), 180, Y(i, 1)) + p.opts.map((_, k) => W(i + '-' + k, 420, Y(i, 1), 470, Y(i, k))).join('')).join('')}</svg><img class="me" src="${pic('blake')}" alt="2d Lt Blake" style="top:${Y(1, 1) - 60}px">
      ${PATHS.map((p, i) => `<button type="button" class="n1" data-n="${i}" style="top:${Y(i, 1) - 42}px">${p.t}</button>${p.opts.map((o, k) => `<button type="button" class="e9" data-p="${i}-${k}" style="top:${Y(i, k) - 27}px"><span>${o.t}</span><i></i></button>`).join('')}`).join('')}</div><div class="abs out9" data-stay><div class="o9"></div><button type="button" data-back>Back to the path you took</button></div>`;
    const box = el.querySelector('.o9'), svg9 = el.querySelector('.map9 svg'), tg = el.querySelector('.tg'), cls = (e, on, was) => { e.classList.toggle('on', on); e.classList.toggle('was', was && !on); };
    const draw = () => { const id = sel.join('-'), rid = real.join('-'), o = PATHS[sel[0]].opts[sel[1]], same = id === rid && who === cc() && C.every((k) => rc.includes(k)); seen.add(id);
      tg.innerHTML = '<b>Your two calls</b>' + CALL.map((c) => { const on = C.includes(c.k), f = c.k === 'cc' ? who : c.p; return `<button type="button" data-t="${c.k}" class="${on ? 'on' : rc.includes(c.k) ? 'was' : ''}" aria-pressed="${on}">${f ? `<img src="${pic(f)}" alt="">` : `<span>${ic(IC[c.k], 28)}</span>`}<em>${c.k === 'cc' ? nm(who) : c.s}</em></button>`; }).join('');
      el.querySelectorAll('[data-w9]').forEach((b) => { cls(b, b.dataset.w9 === who, b.dataset.w9 === cc()); b.setAttribute('aria-pressed', b.dataset.w9 === who); });
      box.innerHTML = `<small>${same ? 'Your ending' : 'What if'}</small><h2>${o.t}</h2>${PATHS.four(who, sel[0], sel[1], fr, C).map((x, i) => `<div class="${x[0] ? 'ok' : 'no'}">${omk(i, x[0])}<p><b>${PATHS.OUT[i]}</b>${x[1]}</p></div>`).join('')}`;
      el.querySelector('[data-back]').classList.toggle('hid', same);
      el.querySelectorAll('[data-n]').forEach((b) => cls(b, +b.dataset.n === sel[0], +b.dataset.n === real[0]));
      el.querySelectorAll('[data-w]').forEach((w) => { const v = w.dataset.w; cls(w, v === id || v === String(sel[0]), v === rid || v === String(real[0])); if (w.classList.contains('on')) svg9.append(w); });
      el.querySelectorAll('[data-p]').forEach((b) => { const v = b.dataset.p, [i, k] = v.split('-').map(Number); cls(b, v === id, v === rid); b.querySelector('i').innerHTML = seen.has(v) ? PATHS.four(who, i, k, fr, C).map((x, n) => omk(n, x[0])).join('') : ''; }); };
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const s = b.dataset; b.blur();
      if (s.p) sel = s.p.split('-').map(Number); else if (s.n) sel = [+s.n, +s.n === real[0] ? real[1] : 0]; else if (s.w9) who = s.w9; else if (s.t) { if (!C.includes(s.t)) C = C.slice(1 - NC).concat(s.t); } else reset();
      draw(); });
    draw(); return {};
  }

  // ---- the next morning: the ending they reached, then the crew and Col Frank
  const outcome = () => PATHS.four(cc(), final('decide', 3), final('fork', 3), final('frank', 4), calls());
  function morning(el) {
    const R = outcome();
    ST.set('storm', { cc: cc(), fixed: calls().includes(CC[cc()].fix), decide: final('decide', 3), fork: final('fork', 3), frank: final('frank', 4), calls: calls(), left: leftOut().slice(-1)[0].k });
    el.innerHTML = head('Tuesday, 0700', 'How the night turned out') + `<div class="abs morn" style="left:90px;top:210px;width:1420px">${R.map((r, i) => `<div data-c="${i + 1}" class="${r[0] ? 'ok' : 'no'}">${ok2(r[0], 60)}<b>${PATHS.OUT[i]}</b><p>${r[1]}</p></div>`).join('')}</div>`;
    return deck().S.clicky(el);
  }
  // the seven they didn't call, the one fewest people picked last (never the power company: it was already working on it)
  function leftOut() { const C = calls(), n = (k) => room().list().filter((p) => p.ans.calls && p.ans.calls.v.some((i) => CALL[i].k === k)).length; return CALL.filter((c) => !C.includes(c.k)).sort((a, b) => (b.k === 'pow') - (a.k === 'pow') || n(b.k) - n(a.k)); }
  const late = (k) => { const d = final('decide', 3), f = final('fork', 3), b = cc();
    if (k === CC[b].k) return b === 'hayes' ? (d === 1 ? 'Lt Col Hayes had us standing by, but we didn\'t hear about your mission until 2326.' : d === 2 && f === 2 ? 'We were standing by, and you called us 15 minutes before the start.' : 'Lt Col Hayes had us standing by all night, and we never heard from you.') : b === 'cole' ? 'Lt Col Cole asked us for a cooler. Nobody told us how hot the room was.' : d === 2 ? 'Lt Col Price warned us. We had to call you to find out the plan.' : 'Lt Col Price warned us, and then nobody told us anything else.';
    return k === 'sis' && d === 1 ? 'You gave us your mission, and we found out at 2326.' : k === 'sis' && d === 2 && f === 2 ? 'You called us 15 minutes before the start.' : k === 'sup' && d === 2 ? 'We had to call you to find out.' : ''; };
  function heard(el) {
    // seven is too many to hear from: the two whose call would've helped the most tonight, then the one the fewest people picked
    const L = leftOut(), C = calls(), last = L[L.length - 1], ok = (X) => PATHS.four(cc(), final('decide', 3), final('fork', 3), final('frank', 4), X).filter((x) => x[0]).length;
    const say = L.slice(0, -1).map((c) => [ok(C.concat(c.k)) - ok(C) + (late(c.k) || c.k === CC[cc()].fix ? 0.5 : 0), c]).sort((a, b) => b[0] - a[0]).slice(0, 2).map((x) => x[1]).concat(last);
    el.innerHTML = head('Tuesday, 0700', 'Who you called, and who you didn\'t') + `<div class="abs hd4" style="left:90px;top:205px;width:1420px">${DIR.map((d, k) => `<section class="in" style="--d:${0.2 + k * 0.1}"><h3>${d[0]}</h3>${CALL.map((c, i) => (c.in === k ? `<div class="${L.includes(c) ? 'miss' : ''}">${callPic(c)}<b>${callName(c)}</b></div>` : '')).join('')}</section>`).join('')}</div>
      <div class="abs quo" style="left:90px;top:540px;width:1420px">${say.map((c, i) => `<p data-c="${i + 1}"><b>${callName(c)}</b>“${late(c.k) || c.no || CC[cc()].out}”</p>`).join('')}</div>`;
    return deck().S.clicky(el);
  }

  // the commander they hired, from lesson 1 to the morning after
  function hire(el) {
    const k = cc(), d = final('decide', 3), f = final('fork', 3), t = PATHS.toll(k, d, f, calls()), L = P[k].last;
    el.innerHTML = head('Back to the hire', `How Lt Col ${L} changed the night`) + `<div class="abs hire" style="left:90px;top:205px;width:1420px"><img class="in" src="${pic(k)}" alt="" style="--d:.15"><div>${[['What you knew', CC[k].was, ''], ['What helped', PATHS.gave(k, d, f), 1], [t[0] ? 'What you fixed' : 'What hurt', t[1], t[0]]].map(([a, b, ok], i) => `<section data-c="${i + 1}" class="${ok === '' ? '' : ok ? 'ok' : 'no'}">${ok === '' ? ic('<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', 56) : ok2(ok, 56)}<b>${a}</b><p>${b}</p></section>`).join('')}</div></div><p class="abs up4" data-c="4"><b>Leading up:</b> know what your commander does well, and help with what he misses.</p>`;
    return deck().S.clicky(el);
  }
  // the same decisions and phone calls under all three, theirs first. The other two only say what would've been different
  function hires(el) {
    const me = cc(), C = calls(), d = final('decide', 3), f = final('fork', 3), fr = final('frank', 4), N = Object.fromEntries(Q.ccs.map((k) => [k, PATHS.four(k, d, f, fr, C)])), dif = (k, j) => N[k][j][0] !== N[me][j][0], any = (j) => Q.ccs.some((k) => dif(k, j));
    const none = Q.ccs.every((k) => N[k].every((_, j) => !dif(k, j)));
    el.innerHTML = head('Back to the hire', 'The same night with a different commander') + `<div class="abs h3" style="left:90px;top:200px;width:1420px">${[me, ...Q.ccs.filter((k) => k !== me)].map((k, i) => `<section ${i ? `data-c="${i}"` : 'class="me in" style="--d:.2"'}><header><img src="${pic(k)}" alt=""><div><h2>Lt Col ${P[k].last}</h2><small>${i ? 'If you\'d hired him' : 'You hired him'}</small></div></header>${N[k].map((x, j) => `<div class="${x[0] ? 'ok' : 'no'}${dif(k, j) ? ' dif' : ''}">${omk(j, x[0])}<p><b>${PATHS.OUT[j]}</b>${(i ? dif(k, j) : any(j)) ? x[1] : ''}</p></div>`).join('')}</section>`).join('')}</div><p class="abs h3n" data-c="2">${none ? 'All four come out the same for all three.' : 'Gold is what would\'ve been different.'}</p>`;
    return deck().S.clicky(el);
  }

  // the whole night as one chart (Captain Russell, 29 Dec 2026): three decisions, nine endings, and the best each one can do with two calls under
  // each commander, all four outcomes in every square (30 Dec). Tap a square for its two calls
  const bests = (mine) => { const B = {}; Q.ccs.forEach((c) => PATHS.forEach((p, i) => p.opts.forEach((_, k) => { B[[c, i, k]] = PATHS.best(c, i, k, mine); }))); return B; };
  const all4 = (b) => b.four.every((x) => x[0]);
  function every(el) {
    const me = cc(), d = final('decide', 3), f = final('fork', 3), mine = calls(), X = (n) => 220 + n * 134, mid = (n) => X(n) + 63, all = [me, ...Q.ccs.filter((k) => k !== me)];
    const B = bests(mine);
    const lines = PATHS.map((p, i) => p.opts.map((_, k) => { const n = i * 3 + k; return [i === d && k === f, `<path class="${i === d && k === f ? 'on' : ''}" d="M${mid(i * 3 + 1)} 54V70H${mid(n)}V86"/>`]; })).flat().sort((a, b) => a[0] - b[0]).map((x) => x[1]).join('');
    el.innerHTML = head('Three commanders, nine endings', 'Every way the night could\'ve gone') + `<div class="abs evk in" style="--d:.2">${PATHS.OUT.map((t, i) => `<span>${omk(i)}${t}</span>`).join('')}</div>
      <div class="abs ev"><svg viewBox="0 0 1420 86" fill="none" aria-hidden="true">${lines}</svg>${PATHS.map((p, i) => `<b class="${i === d ? 'on' : ''}" style="left:${X(i * 3)}px">${p.t}</b>${p.opts.map((o, k) => `<h4 class="${i === d && k === f ? 'on' : ''}" style="left:${X(i * 3 + k)}px">${o.t}</h4>`).join('')}`).join('')}<p>The best you can do with two calls</p>
      ${all.map((c, r) => `<header style="top:${176 + r * 134}px" class="${r ? '' : 'on'}"><img src="${pic(c)}" alt=""><strong>${P[c].last}</strong></header><section data-c="${r + 1}" style="top:${176 + r * 134}px">${PATHS.map((p, i) => p.opts.map((_, k) => { const b = B[[c, i, k]]; return `<button type="button" data-stay data-b="${c},${i},${k}" class="${all4(b) ? 'all4' : ''}${!r && i === d && k === f ? ' on' : ''}" style="--i:${i * 3 + k}">${b.four.map((x, j) => omk(j, x[0])).join('')}</button>`; }).join('')).join('')}</section>`).join('')}</div>
      <div class="abs evb" data-c="1"></div>`;
    const bar = el.querySelector('.evb'), show = (key) => { const [c, i, k] = key.split(','), b = B[key]; el.querySelectorAll('[data-b]').forEach((x) => x.classList.toggle('sel', x.dataset.b === key));
      bar.innerHTML = `<b>Lt Col ${P[c].last}: ${PATHS[i].opts[k].t}</b><small>Best two calls</small>${b.C.map((q) => { const o = CALL.find((x) => x.k === q); return q === 'cc' ? `<span><img src="${pic(c)}" alt="">${nm(c)}</span>` : `<span>${callPic(o)}${o.s}</span>`; }).join('')}${b.C.length < 2 ? '<em>Nothing else would help</em>' : ''}`; };
    el.querySelectorAll('[data-b]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); b.blur(); show(b.dataset.b); }; }); show([me, d, f].join());
    return deck().S.clicky(el);
  }

  // the same 27, counted up, and what it means
  function noone(el) {
    const B = bests(calls()), V = [cc(), ...Q.ccs.filter((k) => k !== cc())].flatMap((c) => PATHS.flatMap((p, i) => p.opts.map((_, k) => all4(B[[c, i, k]])))), n = V.filter(Boolean).length;
    el.innerHTML = head('With two phone calls', 'There is no one right answer to leadership') + `<div class="abs sq27 in" style="--d:.35">${V.map((x) => `<i class="${x ? 'ok' : ''}"></i>`).join('')}</div><div class="abs n27"><p data-c="1"><b class="ok">${n}</b><span>of the 27 nights can go right on all four.</span></p><p data-c="2"><b>${27 - n}</b><span>make you choose what matters most.</span></p></div>`;
    return deck().S.clicky(el);
  }

  // the same nine offices both times, so the two counts sit side by side
  function thennow(el) {
    const cnt = (q) => CALL.map((_, i) => room().list().filter((p) => p.ans[q] && p.ans[q].v.includes(i)).length), A = cnt('first'), B = cnt('calls'), mx = Math.max(1, ...A, ...B), C = calls(), top = A.map((n, i) => [n, i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, NC).filter((x) => x[0]).map((x) => x[1]);
    const used = new Set(C.map((k) => CALL.find((x) => x.k === k).in)), bar = (n, on) => `<div class="${on ? 'on' : ''}"><i style="width:${n / mx * 100}%"></i><em>${n}</em></div>`, col = (cls, h, f) => `<section class="${cls}"><h3>${h}</h3>${CALL.map(f).join('')}</section>`;
    el.innerHTML = head('This class', 'Your first instinct, and what you did') + `<div class="abs tn">${col('in who', '&nbsp;', (c) => `<p>${callPic(c)}<b>${callName(c)}</b></p>`)}${col('in', 'What if: you\'d call', (_, i) => bar(A[i], top.includes(i)))}<div data-c="1">${col('', 'In the story: you called', (c, i) => bar(B[i], C.includes(c.k)))}</div></div><p class="abs tnp" data-c="2">${used.size === 4 ? 'You covered all four directions.' : 'Your two calls covered ' + ['', 'one direction', 'two directions', 'three directions'][used.size] + ' out of four.'}</p>`;
    return deck().S.clicky(el);
  }
})();
