/* AFAS 3420 lesson 1, Wed 20 Jan 2027: A Leader of Character / Briefing Expectations (Captain Russell).
 * The class names what made their best leader good, sorts those words into the framework, then plays Col Frank,
 * the made-up group commander: three lieutenant colonels, one cyber squadron, and two votes: after a first look, and after the details and the class making its case. Making the case for a
 * pick leads into the advocacy briefing. Then the class is the commander they hired, and the first decision is the squadron's patch: six
 * ideas (squadron.js `patches`), a vote down to three, a pitch for each of those, and a final vote. Later lessons and the org chart wear the winner. The three officers are invented; their files are in officers.js, which also
 * draws the printed board packages in packages/.
 * Objectives and samples of behavior are word for word from the AY26-27 lesson plans.
 */
(function () {
  'use strict';
  const FW = [['Live honorably', 'var(--h)'], ['Lift others', 'var(--l)'], ['Elevate performance', 'var(--p)']];
  const OF = window.OFFICERS, OL = OF.list, MAJ = OL.map((o) => 'Lt Col ' + o.last), PIC = OL.map((o) => o.art), TONE = ['#ff9f6e', '#b79cf7', '#6fd3e8'];
  const Q = SQUADRON, PT = Object.keys(Q.patches), art6 = (k) => `../squadron/art/patch-${k}.svg`, nm = (k) => `${Q.people[k].rank} ${Q.people[k].last}`;
  const FAV = { hayes: ['wolf', 'cobra', 'spider', 'raven', 'owl', 'octopus'], cole: ['octopus', 'owl', 'raven', 'wolf', 'spider', 'cobra'], price: ['spider', 'raven', 'owl', 'cobra', 'wolf', 'octopus'] };
  const ic = (d) => `<svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  // what the board knows so far. The newest lines are marked, and the older ones stay on every later slide.
  const base = (o) => [o.strat ? o.strat.join(' ') : 'Not stratified', `PFRA ${o.pfra.total}, ${o.pfra.cat}`, `${o.deploy} deployment${o.deploy > 1 ? 's' : ''}${o.decs[0][0] === 'BSM' ? ', Bronze Star with Valor' : ''}`];
  const known = (o, all) => base(o).concat(all ? [o.sayShort, o.hidShort] : []); // the package, then also the details
  const facts = (n) => OL.map((o) => known(o, n > 1).map((f, i) => (n === 2 && i > 2 ? '*' : '') + f));
  const li = (a) => a.map((t) => `<li>${t}</li>`).join('');
  const board = (n) => ({ type: 'vote', explore: n > 1 ? 'package2' : 'package', below: true, corner: '../squadron/art/frank.svg', secs: 60, kicker: ['Vote 1: first look', 'Vote 2: the final pick'][n - 1], opts: MAJ, pics: PIC, facts: facts(n), notes: 'Ask someone from each group why before you move on.', spin: 'Who did you pick, and why?', task: 'Who did you pick?' });
  // one officer's record, over two slides: the numbers and decorations, then the career and schools
  const who = (o) => `<div class="who"><img src="${o.art}" alt=""><h2>Lt Col ${o.last}</h2><p>${o.job}</p></div>`;
  const record = (o) => `<div class="rec">${who(o)}<div class="nums">${[o.strat || ['None', 'Stratification'], [o.pfra.total, 'PFRA, ' + o.pfra.cat], [o.deploy, o.deploy > 1 ? 'Deployments' : 'Deployment'], [o.years, 'Years in uniform']].map(([n, t]) => `<div><b>${n}</b><span>${t}</span></div>`).join('')}</div>
    <div class="decs">${OF.rackHTML(o, 122)}<ul>${o.decs.map((d) => `<li>${OF.ribbons[d[0]].name}${d[3] ? `<b>${{ V: 'With the V, for valor', R: 'With the R, for remote combat effects' }[d[3]]}</b>` : ''}</li>`).join('')}</ul></div></div>`;
  const career = (o) => `<div class="rec">${who(o)}<div class="jobs">${o.career.map((c, i) => `<div style="--i:${i}"><b>${c[5]}</b><span>${c[3]}${c[6] ? ', ' + c[6] : ''}</span></div>`).join('')}</div>
    <div class="sch">${o.edu.slice(1).map((e) => `<p><b>Master's</b><span>${e[1]}</span></p>`).join('')}${o.pme.slice(1).map((e) => `<p><b>${e[0].includes('Command') ? 'ACSC' : 'Air War College'}</b><span>${e[1]}</span></p>`).join('')}<p><b>Cyber 200 and 300</b><span>AFIT, ${o.pce.map((c) => c[1].slice(-4)).join(' and ')}</span></p></div></div>`;
  const HOME = '<path d="M3 11l9-8 9 8M5 10v10h14V10"/><path d="M12 17s-3-2-3-3.700a1.600 1.600 0 0 1 3-.8 1.600 1.600 0 0 1 3 .8c0 1.700-3 3.700-3 3.700z"/>', NEXT = '<path d="M4 20l6-6 4 3 6-9M20 8v5M20 8h-5"/>', PLAN = '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4M9 15l2 2 4-4"/>';
  // everything the package leaves out, one slide per officer: the person, then a click for their people, then one for what nobody wrote down
  const person = (o) => `<div class="cand"><div><img src="${o.art}" alt=""><h2>Lt Col ${o.last}</h2><ul class="kn">${li(known(o))}</ul></div><div class="det">
    <section><h3>The person</h3><div class="per">${[[HOME, 'Family', o.family.replace('KC-135', 'KC\u2011135')], [NEXT, 'What\'s next', o.next], [PLAN, 'First 90 days', o.plan.replace(' in the first 90 days', '')]].map(([d, h, t]) => `<div>${ic(d)}<small>${h}</small><p>${t}</p></div>`).join('')}</div></section>
    <section data-c="1"><h3>What their people say</h3><div class="ppl">${o.say.map((t) => `<p>“${t}”</p>`).join('')}</div></section>
    <section data-c="2"><h3>What isn't in the package</h3><p class="hid">${o.hid}</p></section></div></div>`;

  // big pictures for the three ideas
  const art = (c, d) => `<svg viewBox="0 0 200 200" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const COMPASS = art('var(--h)', '<circle cx="100" cy="100" r="82" class="draw" pathLength="1"/><path d="M100 30v12M100 158v12M30 100h12M158 100h12" /><g class="needle"><path d="M100 46l16 54H84z" fill="var(--h)" /><path d="M100 154l16-54H84z" /></g><circle cx="100" cy="100" r="5" fill="#0a1428"/>');
  const LIFT = art('var(--l)', '<path d="M20 172h72v-34h72V104" class="draw" pathLength="1"/><circle cx="66" cy="66" r="15"/><path d="M66 82v44M66 126l-14 44M66 126l14 12M66 92l42-8"/><g class="lift"><circle cx="138" cy="24" r="14" fill="var(--l)"/><path d="M138 40v36M138 76l-10 28M138 76l14 28M138 50l-28 32M138 50l24 14"/></g>');
  const PEAK = art('var(--p)', '<path d="M12 176l52-74 26 32 50-86 48 128z" class="draw" pathLength="1"/><path d="M64 102l-10 26 14-6 10 12M140 48l-16 42 18-10 16 16" stroke-width="4"/><g class="lift"><path d="M140 48V14"/><path d="M140 14l30 9-30 10z" fill="var(--p)"/></g>');
  const idea = (pic, c, t, p, s) => `<div class="idea" style="--c:${c}">${pic}<div><b>${t}</b><p>${p}</p><small data-c="1">${s}</small></div></div>`;

  // one close-up of Holm Center Form 6: the whole page at the left with the part boxed (a and z are its top and bottom of 2000), those rows at the right
  const F6 = (pill, img, a, z, alt) => [pill, `<div class="f6zoom"><div class="pg"><img src="art/form6-front.webp" alt=""><i style="top:${a / 20}%;height:${(z - a) / 20}%"></i></div><img src="art/form6-${img}.webp" alt="Holm Center Form 6, ${alt}: what earns an Outstanding"></div>`];

  AFAS.lesson({
    id: 'leader-of-character',
    no: 1, // the lesson's number, on the title and join slides, the phones and its card on Lessons
    name: 'A Leader of Character',
    stakes: 'Who you choose for command impacts the rest of the semester.',
    explore: 13, // explore.js: what phones can look around in on the slides below
    accent: '#4ea8ff',
    art: 'art/title.webp',
    photos: ['f22', 'c17', 'hangar', 'f35', 'tanker', 'b2'], // the aircraft behind each part
    objectives: [
      { kind: 'Affective', text: 'Value the elements of the “Leader of Character” Framework.', sob: ['Participate in activities and discussions about living honorably, lifting others, and elevating performance.', 'Complete an activity summarizing Leader of Character concepts.'], is: 'Live honorably, Lift others, Elevate performance.' },
      { kind: 'Cognitive', text: 'Apply the briefing skills required to advocate for a position and deliver a convincing argument.', sob: ['Use an appropriate persuasive organizational pattern to organize advocacy briefings.', 'Demonstrate strategies for presenting persuasive briefings consistent with The Tongue and Quill.', 'Deliver an advocacy briefing that adheres to established grading criteria.'],
        ans: ['Problem and solution, pro and con, or reasoning and logic. Use the one that fits your topic.', 'Take a clear position, back it up with facts from credible sources, and finish with a strong summary.', '5 to 9 minutes, with 3 or more credible sources. You\'re graded on Content, Delivery and Organization.'] },
    ],
    parts: (S) => [
      { name: 'Start', slides: [S.join(), S.rules(), S.title(), S.objectives(0), S.objectives(1), S.overview()] },

      { name: 'Leaders in Your Life', line: 'What made them good, in one word', take: 'You already know what a leader of character looks like', slides: [
        S.ask('w-leader', { type: 'words', kicker: 'On your phones', prompt: 'Think of the best leader you\'ve ever worked for. Type **one word** that defines why they are a good leader.', max: 16, secs: 60, spin: 'Tell us about the leader you\'re thinking of.', task: 'Who was it?', notes: 'Spin for two or three stories. Click a word to take it off the wall.',
          bots: ['Honest', 'Patient', 'Humble', 'Fair', 'Calm', 'Driven', 'Prepared', 'Caring', 'Present', 'Demanding', 'Loyal', 'Funny', 'Consistent', 'Selfless', 'Sharp'] }),
        S.beats('framework', { kicker: 'The Leader of Character framework', title: '', notes: 'It comes from the Air Force Academy. A leader of character does all three.', beats: [
          ['Live honorably', idea(COMPASS, 'var(--h)', 'Live honorably', 'You practice the virtues of the Air Force Core Values (Integrity, Service, Excellence) and you do it consistently.', 'When nobody is looking, who do you want to be perceived as?')],
          ['Lift others', idea(LIFT, 'var(--l)', 'Lift others', 'You help people become their best possible selves.', 'You have to know them well enough to know what that is.')],
          ['Elevate performance', idea(PEAK, 'var(--p)', 'Elevate performance', 'You make the team better at a common and noble purpose.', 'People can tell when the only purpose is somebody\'s next promotion.')]] }),
        S.ask('fit', { type: 'vote', recall: ['w-leader', 'Your word'], kicker: 'On your phones', prompt: 'Which Leader of Character trait does **your word** fit best?', opts: FW.map((f) => f[0]), subs: ['Consistently practices the virtues in our Core Values', 'Helps people become their best possible selves', 'Makes the team better at a common and noble purpose'], lean: [3, 4, 2] }),
        { id: 'columns', notes: 'One click moves every word into its column. Ask why the shortest column is the shortest.', spin: 'Is your word in the right column?', task: 'Right column?', build: columns },
        S.ask('q-sort', { type: 'sort', prompt: 'Assign each **phrase** to one of the three Leader of Character Traits.', groups: FW.map((f) => f[0]), secs: 60, cards: [['Tells the boss about a mistake first', 0], ['Turns down credit that isn\'t theirs', 0], ['Finds an Airman the class they\'ve wanted', 1], ['Stays late to teach a new lieutenant', 1], ['Cuts a three-day process to one', 2], ['Drops a report nobody reads', 2]] }),
      ] },

      { name: 'Activity - The Command Board', line: 'Three officers, one cyber squadron, and you decide', take: 'A strong record can hide a gap in character', slides: [
        S.slide('squadron', { explore: 'squad', notes: 'Click once for each flight. Everyone here comes back in later lessons, so point out a few. Their full cards are on the org chart, under Lessons.', html: squadron() }),
        S.slide('charge', { notes: 'Colonel Frank is the boss every squadron commander in this story answers to, and the class plays Frank today. It doesn\'t really work this way. A central command board builds a list of officers who can command, and commanders hire from it. Nobody on a real board sees most of what you\'ll hear before the second vote.', html: `<img class="abs in" src="../squadron/art/frank.svg" alt="Col Frank" style="left:110px;top:180px;width:460px;height:460px;border-radius:36px;border:4px solid var(--gold);--d:.1"><img class="abs in" src="../squadron/art/patch-230.svg" alt="Patch of the 230th Cyberspace Operations Group" style="left:640px;top:60px;height:190px;--d:.2"><div class="abs" style="left:640px;top:272px;width:890px"><div class="k in" style="--d:.2">Commander, 230th Cyberspace Operations Group</div><p class="huge in" style="--d:.3;margin-top:22px">You're <b>Colonel Frank</b>.</p><p class="sub in" style="--d:.6;font-size:34px;white-space:nowrap">Activity: Pick the next commander of the 250th COS.</p><div class="unk"><img class="in" src="../squadron/art/patch-none.svg" alt="The 250th doesn't have a patch yet" style="--d:.7">${[0, 1, 2].map((i) => `<div class="in" role="img" aria-label="An officer you haven't met yet" style="--d:${0.8 + i * 0.15}"><svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="40" rx="17" ry="21"/><path d="M42 56h16v10c18 3 30 9 32 34H10c2-25 14-31 32-34z"/></svg><b>??</b></div>`).join('')}</div></div><p class="abs lab in" style="left:110px;top:780px;width:1400px;margin:0;font-size:22px;--d:1">The group, the squadron, the people and the problems are made up. The other units are real.</p>` }),
        S.slide('three', { kicker: 'The candidates', title: 'Three officers want the job', html: `<div class="abs trio" style="left:90px;top:230px;width:1420px">${OL.map((o, i) => `<div class="in" style="--d:${0.3 + i * 0.25}"><img src="${o.art}" alt=""><b>Lt Col ${o.last}</b><span>${o.job}</span></div>`).join('')}</div>` }),
        S.slide('path', { kicker: 'Before you open a folder', title: 'A typical cyber officer\'s career', notes: 'The same chart is the first sheet of every printed package, so they can hold it next to their officer. Most careers miss a step somewhere.', html: `<div class="abs path" style="left:90px;top:230px;width:1420px">${OF.path.map(([r, a, y, j, c], i) => `<div class="in" style="--d:${0.2 + i * 0.2}"><img src="../squadron/art/rank/${a}.png" alt=""><b>${r}</b><small>${y}</small><p>${j}</p><p class="sc">${c}</p></div>`).join('')}</div>` }),
        { id: 'folders', explore: 'package', notes: 'Split the room in three and hand out the printed packages, one officer per group, each with the career guide on top. The clock is set for 10 minutes. Change it with the buttons under it, then click it to start. Then spin for one person per group to brief their officer.', spin: 'Brief Colonel Frank on your officer. What stood out?', task: 'Brief your officer', build: folders },
        S.beats('r1', { explore: 'package', kicker: 'First look: the record', title: '', notes: 'One officer per click, and the group that read the folder talks through it. Price has no stratification because only the top 50% get one, so his evaluation reads THIS SECTION IS NOT USED.', beats: OL.map((o) => [o.last, record(o)]) }),
        S.beats('career', { explore: 'package', kicker: 'First look: the career', title: '', notes: 'One officer per click. Ask what each of them hasn\'t done yet.', beats: OL.map((o) => [o.last, career(o)]) }),
        S.ask('v1', Object.assign(board(1), { prompt: 'Going off the package, who gets the squadron?', lean: [6, 4, 1] })),
        S.beats('people', { kicker: 'The details', title: '', notes: 'One slide per officer: the person, then what their people say, then what isn\'t in the package. A real evaluation can\'t mention family or marital status, and nobody hiring can hold it for or against anyone.', beats: OL.map((o) => [o.last, person(o)]) }),
        { id: 'pitch', explore: 'package2', notes: 'Open floor. The clock is set for 5 minutes. Change it with the buttons under it, then click it to start, and let anyone jump in. If one officer isn\'t getting any support, ask for someone to speak up for him.', spin: 'Make the case for your pick.', task: 'Make the case', build: pitch },
        S.ask('v2', Object.assign(board(2), { prompt: 'You\'ve heard the arguments. Who gets the Command Job?', lean: [2, 3, 7] })),
        { id: 'shift', notes: 'Click for the final vote. Ask someone who changed their vote what did it.', spin: 'What changed your mind?', task: 'What changed your mind?', build: shift },
        S.slide('gaps', { kicker: 'The three officers', title: 'The Paper Package didn\'t tell the whole story.', notes: 'One officer per click.', html: `<div class="abs gaps" style="left:90px;top:210px;width:1420px">${OL.map((o) => o.bars).map((v, i) => `<div class="gap3" data-c="${i + 1}"><img src="${PIC[i]}" alt=""><h3>${MAJ[i]}</h3><div class="bars">${FW.map((f, k) => `<div class="${v[k] < 40 ? 'low' : ''}"><i style="--v:${v[k] * 0.72}%;--c:${f[1]}"></i><span>${['Lives<br>honorably', 'Lifts<br>others', 'Elevates<br>performance'][k]}</span></div>`).join('')}</div></div>`).join('')}</div><div class="abs loc">Leader of character</div>` }),
        S.slide('gap', { kicker: 'The three officers', title: 'The gap', notes: 'One officer per click. Then ask which gap they\'d trust themselves to coach as Colonel Frank, and how they\'d start.', spin: 'You\'re still Colonel Frank. How would you coach one of these?', task: 'How would you coach it?', html: `<div class="abs gapc" style="left:90px;top:220px;width:1420px">${[[1, 'Doesn\'t know his people'], [0, 'Signed something false'], [2, 'His team misses its goals']].map(([f, t], i) => `<div data-c="${i + 1}" style="--c:${FW[f][1]}"><img src="${PIC[i]}" alt=""><h3>${MAJ[i]}</h3><p>${t}</p><small>${FW[f][0]}</small></div>`).join('')}</div>` }),
      ] },

      { name: 'Activity - The Squadron Patch', line: 'Your first decision as the new commander', take: 'You can\'t pick everybody\'s idea, so tell people why', slides: [
        { id: 'newcc', notes: 'The class moves from Colonel Frank to the officer they hired. If the vote tied, Colonel Frank breaks it: tap one at the bottom.', build: newcc },
        S.slide('historian', { kicker: 'Your first decision', title: 'The squadron needs a patch', notes: 'Real squadrons do this too. The commander sends the design up, the wing historian checks it, and the Air Force Historical Research Agency approves it. The real rules also limit colors and rule out cartoons, so we\'re bending a couple.', html: `<div class="abs hist" style="left:90px;top:220px;width:1420px"><div class="in" style="--d:.2"><img src="../squadron/art/ellis.svg" alt=""><h2>Ms. Ruth Ellis</h2><p>Wing Historian</p></div><div><blockquote class="in" style="--d:.4">“I checked the records. The 250th Cyberspace Operations Squadron has never had an approved patch.”</blockquote><ul>${['Squadron patches are round', 'Three main things in the picture, at most', 'No letters or numbers in the picture', 'A motto of 30 characters or fewer', 'It stays with the squadron long after you leave'].map((t, i) => `<li data-c="${Math.floor(i / 5) + 1}" style="transition-delay:${i * 0.12}s">${t}</li>`).join('')}</ul></div></div>` }),
        { id: 'ideas', notes: 'One patch per click. The click after the sixth puts all six up together and opens them on everyone\'s phone. The clock is set for 2 minutes. Change it with the buttons under it, then click it to start.', spin: 'Which one fits the 250th best, and why?', task: 'Which one fits best?', build: ideas },
        S.ask('patch1', { type: 'rank', n: 3, keep: 3, tie: () => FAV[hired().id].map((k) => PT.indexOf(k)), tieBy: () => 'Lt Col ' + Q.people[hired().id].last, explore: 'patches', kicker: 'Patch vote 1: six down to three', prompt: 'Six members of the unit sent in an idea. Which three are your favorites?', info: 'Rank your top 3 in order. If your first choice goes out, your vote moves to your next one.', opts: PT.map((k) => Q.patches[k].name), pics: PT.map(art6), subs: PT.map((k) => '“' + Q.patches[k].en + '”'), lean: [5, 3, 5, 5, 3, 4], secs: 60, notes: 'This is instant runoff voting. After the first choices come up, each click knocks out last place: 6th, 5th, then 4th. Those votes move to each person\'s next choice. The three left get to make their pitch.', spin: 'What do you like about yours?', task: 'Why that one?' }),
        { id: 'finals', explore: 'patches', notes: 'One finalist per click. Read the pitch, then ask if anyone agrees with the person who isn\'t sold on it.', spin: 'Would you wear this one?', task: 'Would you wear it?', build: finals },
        S.ask('patch2', { type: 'rank', n: 3, keep: 1, tie: () => { const a = top3(); return FAV[hired().id].filter((k) => a.includes(k)).map((k) => a.indexOf(k)); }, tieBy: () => 'Lt Col ' + Q.people[hired().id].last, explore: 'patches', kicker: 'Patch vote 2: the final pick', prompt: 'Which one does the 250th wear?', info: 'Rank your top 3 in order. If your first choice goes out, your vote moves to your next one.', opts: ['1', '2', '3'], now: () => { const a = top3(); return { prompt: 'Which one does the 250th wear?', opts: a.map((k) => Q.patches[k].name), pics: a.map(art6), subs: a.map((k) => `“${Q.patches[k].en}”, from ${nm(Q.patches[k].by)}`), by: a.map((k) => '../squadron/art/' + Q.pic(Q.patches[k].by)) }; }, secs: 45, notes: 'Same runoff: one click knocks out 3rd place and moves those votes, the next one shows the winner. The commander breaks a tie.', spin: 'You have to tell the other two their idea didn\'t win. What do you say?', task: 'Tell the other two' }),
        { id: 'sewn', notes: 'Click for how the three of them took it. From here on, the whole squadron wears this patch, on the org chart and in later lessons on this computer.', spin: 'You have to tell the other two their idea didn\'t win. What do you say?', task: 'Tell the other two', build: sewn },
      ] },

      { name: 'Looking Ahead', line: 'Where we\'re headed, your advocacy briefing, and a class leader', take: 'Your briefing takes a side and runs 5 to 9 minutes', slides: [
        { id: 'road', notes: 'One block per click. The next click pulls up the course calendar from the syllabus.', build: road },
        S.slide('points', { kicker: 'This semester', title: 'Where your 100 points come from', html: `<div class="abs pts" style="left:90px;top:215px;width:1420px">${[['Participation', 10, ''], ['Discussion posts', 10, ''], ['Wargaming', 20, '1 and 3 Feb'], ['Practicum', 20, '22 and 24 Mar'], ['Advocacy briefing', 20, 'the date you pick today'], ['Final reflection', 20, 'due 10 May at 1200']].map(([n, p, w], i) => `<div class="in" style="--d:${0.2 + i * 0.15}"><b>${n}</b><span style="--w:${p * 5}%">${p}<small>${w}</small></span></div>`).join('')}</div>` }),
        // Holm Center Form 6, his blank copy: the whole form, then close-ups of the rows with the Outstanding column and the points, then the back
        S.beats('form6', { kicker: 'Your advocacy briefing', title: 'Holm Center Form 6', notes: 'This is the form I grade from. Each close-up shows the Outstanding column. The 100 points here become your 20 points in the course.', beats: [
          ['The form', `<div class="f6all"><ul><li>You pick the topic</li><li>5 to 9 minutes</li><li>3 or more credible sources</li></ul><img src="art/form6-front.webp" alt="Holm Center Form 6, Briefing Evaluation Sheet, front"><img src="art/form6-back.webp" alt="Holm Center Form 6, back: mandatory requirements, overall score and comments"></div>`],
          F6('Content', 'v1', 341, 681, 'Introduction, 4 points, and Body, 20 points'), F6('Content', 'v2', 681, 1041, 'References, 10 points, and Summary, 4 points'), F6('Delivery', 'v3', 1041, 1268, 'Verbal expression, 16 points'), F6('Delivery', 'v4', 1268, 1569, 'Movement, gestures and animation, 16 points, and Eye contact, 10 points'), F6('Organization', 'v5', 1569, 1931, 'Clarity, 12 points, and Slides, 8 points'),
          ['Mandatory', '<img class="f6req" src="art/form6-req.webp" alt="Mandatory requirements, minus 21 points for each Unsatisfactory: met objective, time, organization, prepared briefing and professional conduct">']] }),
        S.ask('dates', { type: 'signup', kicker: 'On your phones', prompt: 'Pick your Advocacy Briefing date. You will brief at the start of class.', secs: 0, opts: ['Mon 25 Jan', 'Wed 27 Jan', 'Mon 8 Feb', 'Wed 10 Feb', 'Mon 15 Feb', 'Wed 17 Feb', 'Mon 22 Feb', 'Wed 24 Feb', 'Mon 1 Mar', 'Wed 3 Mar', 'Mon 8 Mar', 'Mon 29 Mar', 'Mon 5 Apr', 'Wed 7 Apr', 'Mon 12 Apr', 'Wed 14 Apr', 'Mon 19 Apr', 'Wed 21 Apr', 'Wed 28 Apr', 'Wed 10 Mar', 'Wed 31 Mar (up to five)'].sort(byDate), caps: Array(20).fill(1).concat(5), notes: 'First come, first served. Take a picture of this slide for the calendar.', spin: 'What topic are you thinking about?', task: 'What\'s your topic?', sheet: { title: 'AFAS 3420 Advocacy Briefing Schedule', sub: 'Spring 2027 · Armory 141, start of class (1415)' } }),
        { id: 'leader', game: true, notes: 'One click starts each round. Everyone in the room plays, so click a face first to leave someone out: distance learners, AS 500s, guests, and anyone with a conflict who has to leave class early. After the pick, one more click shows the duties.', spin: 'What makes a good class leader?', build: (el) => ClassLeader(el) },
      ] },

      { name: 'Wrap-up', slides: [
        S.ask('q-time', { type: 'choice', prompt: 'You nail your briefing, but it runs **9 minutes and 20 seconds**. What happens?', opts: ['Nothing, 20 seconds is close enough', 'You lose a couple of points', 'You lose 21 points', 'You get cut off at nine'], ans: 2, why: 'Time is a mandatory requirement on Form 6: 5 to 9 minutes.' }),
        S.ask('q-team', { type: 'slider', prompt: 'What percentage of your entire grade comes from the **wargame and the practicum** together?', min: 0, max: 100, step: 5, unit: '%', start: 10, ans: 40, tol: 40, ticks: [0, 20, 40, 60, 80, 100], why: '20% each. You\'ll do both as part of a team.' }),
        S.ask('sticker', { type: 'words', long: true, kicker: 'On your phones', prompt: 'Finish it: **A leader of character…**', info: 'Keep it short enough to fit on a bumper sticker.', max: 60, secs: 90, spin: 'Read yours and tell us where it came from.', task: 'Read yours',
          bots: ['tells you the truth before you have to ask', 'knows your name and your kids\' names', 'gets the job done and brings everybody along', 'does the right thing at 0200', 'makes the people around them better', 'owns it when it goes wrong', 'signs only what\'s true'] }),
        { id: 'room', notes: 'All of it came from them. One piece per click.', spin: 'What would you add?', task: 'What would you add?', build: ours }, S.summary(), S.recap(0), S.recap(1),
        S.ask('least', { type: 'vote', kicker: 'On your phones', prompt: 'Of these three traits of a leader, which is the **least important**?', opts: FW.map((f) => f[0]), subs: ['You practice the Core Values, and you do it consistently.', 'You help people become their best possible selves.', 'You make the team better at a common and noble purpose.'], info: 'You\'ll explain your answer in Discussion Post #1.',
          notes: 'Hear from one or two people, then leave the rest for the discussion post.', spin: 'Which one did you pick, and why?', task: 'Which one, and why?' }),
        S.next({ lesson: 'Leadership', when: 'Monday 25 January', post: 1, due: ['**Discussion post #1:** Which trait is the least important, and why? Explain your reasoning. Due Sunday 24 January.', 'The first two **advocacy briefings** are Monday 25 and Wednesday 27 January.'] }),
      ] },
    ],
  });

  // the 250th on one slide: its patch, the people around the open commander's seat, then a flight per click
  function squadron() {
    const Q = SQUADRON, P = Q.people, ids = Object.keys(P), face = (k, t) => `<div class="fc"><img src="../squadron/art/${k}.svg" alt=""><b>${P[k].last}</b>${t ? `<span>${t}</span>` : ''}</div>`;
    const flight = (f, name, does, c) => { const a = ids.filter((k) => P[k].flight === f), secs = [...new Set(a.map((k) => P[k].sec).filter(Boolean))], row = (h, l) => `<div class="rw" style="flex:${l.length}"><small>${h}</small><div>${l.map((k) => face(k)).join('')}</div></div>`;
      return `<section class="${f}" data-c="${c}"><h3>${name}<em>${does}</em></h3>${row('Leaders', a.filter((k) => !P[k].sec))}${secs.map((s) => row(s, a.filter((k) => P[k].sec === s))).join('')}</section>`; };
    return `<div class="abs sq1 in" style="--d:.1"><img src="../squadron/art/patch-none.svg" alt="The 250th doesn't have a patch yet"><h1>250th Cyberspace Operations Squadron</h1><p>40 people who hunt for intruders on military networks, day and night.</p></div>
      <div class="abs sq2"><div class="cmdr in" style="--d:.4">${[['vega', 'First Sergeant'], ['stone', 'Senior Enlisted'], ['reyes', 'Operations'], ['shaw', 'Standards'], ['grady', 'Technology'], ['pike', 'Budget'], ['wells', 'Front office'], ['dunn', 'Front office']].map(([k, t]) => face(k, t)).reduce((h, x, i) => h + (i === 4 ? '<div class="fc open"><i>?</i><b>Commander</b><span>Open seat</span></div>' : '') + x, '')}</div>
      <div class="fl2">${flight('a', 'Alpha Flight', 'runs the missions', 1)}${flight('b', 'Bravo Flight', 'supports them', 2)}</div></div>`;
  }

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

  // a clock that starts and resets on a click; the buttons under it set the minutes before it starts, and it remembers them until the page is closed
  const MINS = {};
  function clock(el, id, mins) {
    let secs = (MINS[id] || mins) * 60;
    const b = el.querySelector('.minute'), n = b.querySelector('b'), a = b.querySelector('.arc'), s = b.querySelector('span'), say = (v) => Math.floor(v / 60) + ':' + String(v % 60).padStart(2, 0), row = el.querySelector('.mins'); let t = 0;
    const set = () => { n.textContent = say(secs); b.classList.toggle('long', secs >= 600); row.children[0].disabled = secs <= 60; row.children[1].disabled = secs >= 3600; }; set();
    [-60, 60].forEach((d, i) => { row.children[i].onclick = (e) => { e.stopPropagation(); e.currentTarget.blur(); secs += d; MINS[id] = secs / 60; set(); }; });
    const stop = () => { clearInterval(t); t = 0; row.classList.remove('off'); };
    b.onclick = (e) => { e.stopPropagation(); b.blur(); if (t) { stop(); n.textContent = say(secs); a.style.strokeDashoffset = 0; s.textContent = 'Start'; return; }
      const t0 = Date.now(); s.textContent = 'Reset'; row.classList.add('off'); t = setInterval(() => { const left = Math.max(0, secs - (Date.now() - t0) / 1000); n.textContent = say(Math.ceil(left)); a.style.strokeDashoffset = 100 - left / secs * 100; if (!left) clearInterval(t); }, 100); };
    return { leave: stop };
  }
  const CLOCK = '<button type="button" class="abs minute in" style="--d:.5"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle class="arc" cx="50" cy="50" r="46" pathLength="100"/></svg><b></b><span>Start</span></button><div class="abs mins in" style="--d:.6"><button type="button" aria-label="One minute less">− 1 min</button><button type="button" aria-label="One minute more">+ 1 min</button></div>';

  // the class's words, the ones said most first; the ones taken off the wall stay off
  function said(n) {
    const room = AFASDeck.room, off = room.done['x-w-leader'] || {}, m = new Map();
    room.list().forEach((p) => { const a = p.ans['w-leader']; if (!a || off[p.cid]) return; const t = a.v.trim(), k = t.toLowerCase(), e = m.get(k) || { t: t[0].toUpperCase() + t.slice(1), n: 0, by: [] }; e.n++; e.by.push(p); m.set(k, e); });
    return [...m.values()].sort((a, b) => b.n - a.n).slice(0, n);
  }
  // each word with the faces of everyone who said it
  const pills = (a) => a.map((e) => `<b><i>${e.by.map((p) => `<img class="pxf" src="${AFASChars.src(p.char)}" alt="${AFASDeck.esc(p.name)}">`).join('')}</i>${AFASDeck.esc(e.t)}</b>`).join('');
  // the most picked options of a vote (more than one on a tie): [options, votes, voters]
  function most(q, n) { const c = Array(n).fill(0); let all = 0; AFASDeck.room.list().forEach((p) => { if (p.ans[q]) { c[p.ans[q].v]++; all++; } }); const top = Math.max(...c); return [c.map((n, i) => n === top ? i : -1).filter((i) => i >= 0), top, all]; }

  function folders(el) {
    const top = said(6);
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">First look: the package</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Read your officer's folder</h1>
      <ul class="abs steps short" style="left:90px;top:200px;width:900px">${['Find one strength', 'Find one concern'].map((t, i) => `<li class="in" style="--d:${0.3 + i * 0.2}">${t}</li>`).join('')}</ul>
      ${top.length ? `<div class="abs want in" style="left:90px;top:640px;width:1420px;--d:.8"><small>You said good leaders are</small>${pills(top)}</div>` : ''}<div class="reading">${CLOCK}</div>`;
    return clock(el, 'folders', 10);
  }

  // everything the board has learned stays up while people argue
  function pitch(el) {
    el.classList.add('pitch');
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Open floor</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Discuss as a class who should be the next Commander.</h1>
      <ol class="abs how" style="left:90px;top:195px;width:1090px">${['Say who you want', 'Give reasons why', 'Defend your position!'].map((t, i) => `<li class="in" style="--d:${0.3 + i * 0.15}">${t}</li>`).join('')}</ol>
      <div class="abs know" style="left:90px;top:300px;width:1090px">${OL.map((o) => `<section class="in" style="--d:.7"><header><img src="${o.art}" alt=""><b>Lt Col ${o.last}</b></header><ul>${li(known(o, true))}</ul></section>`).join('')}</div>${CLOCK}`;
    return clock(el, 'pitch', 5);
  }

  // the first vote, then one click and each officer rides their line to the final pick
  function shift(el) {
    const room = window.AFASDeck.room, V = ['v1', 'v2'], C = V.map((q) => MAJ.map((_, i) => room.list().filter((p) => p.ans[q] && p.ans[q].v === i).length)), mx = Math.max(4, ...C.flat());
    const x = (r) => 250 + r * 660, y = (n) => 500 - n / mx * 440;
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Your votes</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">How the room moved</h1>
      <svg class="abs shift" style="left:90px;top:210px" width="1420" height="610" viewBox="0 0 1420 610"><g stroke="var(--line)" stroke-width="2">${V.map((_, r) => `<line x1="${x(r)}" x2="${x(r)}" y1="40" y2="510"/>`).join('')}</g>${['First look', 'Final pick'].map((t, r) => `<text x="${x(r)}" y="560" text-anchor="middle">${t}</text>`).join('')}<g id="sh"></g></svg>`;
    const g = el.querySelector('#sh'); let k = 0, raf = 0, end = null;
    // each officer's face sits beside their point, nudged apart when two are tied or close
    const at = (r) => { const L = MAJ.map((m, i) => ({ m, i, y: y(C[r][i]) })).sort((a, b) => a.y - b.y); L.forEach((l, i) => { if (i) l.y = Math.max(l.y, L[i - 1].y + 80); }); const over = L[2].y - 500; if (over > 0) L.forEach((l) => { l.y -= over; }); return L; };
    const pic = (i) => `<image href="${PIC[i]}" x="-36" y="-36" width="72" height="72" style="clip-path:circle(36px at 36px 36px)"/><circle r="36" fill="none" stroke="${TONE[i]}" stroke-width="4"/>`;
    const A = at(0), B = at(1), pos = (L, i) => L.find((l) => l.i === i).y;
    g.innerHTML = `<g class="was">${A.map((l) => `<g transform="translate(${x(0) - 66} ${l.y})">${pic(l.i)}<text class="nm" x="-52" y="11" text-anchor="end" style="fill:${TONE[l.i]}">${C[0][l.i]}</text></g>`).join('')}</g>`
      + MAJ.map((_, i) => `<circle cx="${x(0)}" cy="${y(C[0][i])}" r="11" fill="${TONE[i]}"/><line class="ln" stroke="${TONE[i]}"/><circle class="tip" r="11" fill="${TONE[i]}"/>`).join('')
      + MAJ.map((m, i) => `<g class="run">${pic(i)}<text class="nm" x="52" y="11" style="fill:${TONE[i]}">${m} <tspan></tspan></text></g>`).join('');
    const ln = g.querySelectorAll('.ln'), tip = g.querySelectorAll('.tip'), run = g.querySelectorAll('.run');
    // t runs 0 to 1: the line grows, and the face, name and vote count ride along at its end
    const draw = (t) => MAJ.forEach((_, i) => {
      const mid = (a, b) => a + (b - a) * t, X = mid(x(0), x(1)), Y = mid(y(C[0][i]), y(C[1][i]));
      Object.entries({ x1: x(0), y1: y(C[0][i]), x2: X, y2: Y }).forEach(([a, v]) => ln[i].setAttribute(a, v));
      tip[i].setAttribute('cx', X); tip[i].setAttribute('cy', Y); run[i].setAttribute('transform', `translate(${X + 66} ${mid(pos(A, i), pos(B, i))})`);
      run[i].querySelector('tspan').textContent = Math.round(mid(C[0][i], C[1][i]));
    });
    draw(0);
    const ride = () => {
      g.classList.add('moved'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) return draw(1);
      const t0 = performance.now(), MS = 6000; end = () => { cancelAnimationFrame(raf); end = null; draw(1); };
      const step = (now) => { const p = Math.min(1, Math.max(0, now - t0) / MS); if (!el.isConnected || p >= 1) return end && end(); draw(p * p * (3 - 2 * p)); raf = requestAnimationFrame(step); };
      raf = requestAnimationFrame(step);
    };
    return { next() { if (end) { end(); return true; } if (k >= 1) return false; k++; ride(); const [w] = most('v2', 3); if (w.length === 1 && C[1][w[0]]) AFASStory.set('cc', OL[w[0]].id); return true; } }; // later lessons open with whoever the class hired
  }

  // ---- the squadron's patch. hired: whoever won the last vote (or whoever Colonel Frank taps on a tie). FAV: how each commander breaks a tie
  function hired() { const [w, n] = most('v2', 3), k = AFASStory.get('cc'), a = w.map((i) => OL[i].id); return { id: n && !a.includes(k) ? a[0] : k || a[0], tie: !n || a.length > 1 }; }
  function top3() { return AFASDeck.S.runoff('patch1').order.slice(0, 3).map((i) => PT[i]); }
  function newcc(el) {
    const draw = (first) => { const h = hired(), p = Q.people[h.id], i = first ? ' in' : ''; if (!h.tie) AFASStory.set('cc', h.id);
      el.innerHTML = `<div class="abs${i}" style="left:90px;top:56px;--d:.05"><div class="k">First day in command</div></div><h1 class="abs${i}" style="left:90px;top:96px;font-size:58px;--d:.1">You're Lt Col ${p.last} now</h1><div class="abs newcc" style="left:90px;top:220px;width:1420px"><img class="${i}" src="../squadron/art/${h.id}.svg" alt="" style="--d:.2"><div><blockquote class="${i}" style="--d:.4">“${Q.style[h.id].line}”</blockquote><p class="${i}" style="--d:.6">You've got 40 people and two flights.</p></div></div>`
        + (h.tie ? `<div class="abs tieb"><span>It was a tie. Colonel Frank picks:</span>${Q.ccs.map((c) => `<button type="button" data-cc="${c}" class="${c === h.id ? 'on' : ''}">Lt Col ${Q.people[c].last}</button>`).join('')}</div>` : '');
      el.querySelectorAll('[data-cc]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); b.blur(); AFASStory.set('cc', b.dataset.cc); draw(); }; }); };
    draw(1); return {};
  }
  // the six ideas: each one big on its own click with the rest filling in beside it, then all six with a clock, and only then on phones
  function ideas(el) {
    let k = 0; const N = PT.length;
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Six members of the unit sent in an idea</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Which patch fits the 250th? Discuss as a Class</h1>
      <div class="ideas"><div class="one">${PT.map((key) => { const p = Q.patches[key]; return `<section class="abs"><img src="${art6(key)}" alt="${p.name} patch"><div><h2>${p.motto}</h2><p>${p.en}</p><p class="on1">${p.on}</p><div class="by"><img src="../squadron/art/${p.by}.svg" alt=""><span>${nm(p.by)}'s idea</span></div></div></section>`; }).join('')}<div class="abs slots">${PT.map((key) => `<div><i>?</i><img src="${art6(key)}" alt=""></div>`).join('')}</div></div>
      <div class="abs six">${PT.map((key) => { const p = Q.patches[key]; return `<div><img src="${art6(key)}" alt=""><b>${p.name}</b><span>${p.en}</span></div>`; }).join('')}</div><div class="talk">${CLOCK}</div></div>`;
    const box = el.querySelector('.ideas'), big = [...box.querySelectorAll('.one section')], sl = [...box.querySelectorAll('.slots div')], c = clock(el, 'ideas', 2);
    return { leave: c.leave, next() { if (k > N) return false; k++; big.forEach((x, i) => x.classList.toggle('on', i === k - 1)); sl.forEach((x, i) => { x.classList.toggle('got', i < k); x.classList.toggle('now', i === k - 1); }); if (k > N) { box.classList.add('all'); AFASDeck.S.phones('patches'); } return true; } };
  }
  function finals(el) {
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">The top three</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Hear them out</h1><div class="abs fin" style="left:90px;top:200px;width:1420px">${top3().map((k, i) => { const p = Q.patches[k], c = Q.others[p.con[0]] || Q.people[p.con[0]]; return `<section data-c="${i + 1}"><img class="pt" src="${art6(k)}" alt="${p.name} patch"><h3>${p.motto}</h3><small>${p.en}. ${p.on}</small><div class="who1"><img src="../squadron/art/${p.by}.svg" alt=""><p><b>${nm(p.by)}</b>“${p.pitch}”</p></div><div class="who1 con"><img src="../squadron/art/${p.con[0]}.svg" alt=""><p><b>${c.rank} ${c.last}</b>“${p.con[1]}”</p></div></section>`; }).join('')}</div>`;
    return AFASDeck.S.clicky(el);
  }
  // what the new commander says about the patch the class picked, always something they like about it
  const CCSAY = {
    hayes: { owl: 'We watch the network 24 hours a day. The owl says that without a briefing.', spider: 'One touch on the web and the spider knows. I want us that fast.', wolf: 'Wolves don\'t wait for trouble to find them. Neither will we.', octopus: 'Eight arms, eight jobs, one squadron. I like the math.', raven: 'Ravens don\'t miss anything. That\'s the standard I want here.', cobra: 'Quiet, fast and accurate. That\'s how I want us to work.' },
    cole: { owl: 'This one\'s for everybody who works nights. I can\'t wait to hand them out.', spider: 'Every thread on that web holds up the others. That\'s this squadron.', wolf: 'Wolves look out for their pack. That\'s the kind of unit I want.', octopus: 'Many hands, one mind. And my son is going to love that smile.', raven: 'Ravens remember faces. I want to know every one of yours.', cobra: 'You all look proud of this one. I\'ll wear it proudly too.' },
    price: { owl: 'An owl sees what\'s really there, even in the dark. That\'s what I\'ll ask of you.', spider: 'A spider feels a problem right away. I want us to catch ours that early.', wolf: 'Nobody hunts alone in a pack. If you need help, say so.', octopus: 'We all do a lot of different jobs. This patch gives everybody credit.', raven: 'We hear everything, good news and bad. That\'s a motto I can lead with.', cobra: 'We don\'t need to brag about our work. I like that motto a lot.' },
  };
  function sewn(el) {
    const a = top3(), R = AFASDeck.S.runoff('patch2'), n = R.votes, k = a[R.live[0]], p = Q.patches[k], h = hired().id, tie = n && R.outs[1].tied;
    if (n) AFASStory.set('patch', k);
    const say = (who, t, won) => `<div class="${won ? 'won' : ''}"><img src="../squadron/art/${who}.svg#${k}" alt=""><p><b>${nm(who)}</b>“${t}”</p></div>`;
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">The 250th Cyberspace Operations Squadron</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">${tie ? `It was a tie, so Lt Col ${Q.people[h].last} picked the ${p.name.toLowerCase()}` : `You picked the ${p.name.toLowerCase()}`}</h1>
      <div class="abs sewn" style="left:90px;top:200px;width:1420px"><div class="pat"><img class="big in" src="${art6(k)}" alt="${p.name} patch" style="--d:.3"><img class="ocp in" src="../squadron/art/patch-${k}-ocp.svg" alt="The same patch in uniform colors" style="--d:.7"><h2 class="in" style="--d:.5">${p.motto}</h2><p class="in" style="--d:.5">${p.en}</p></div>
      <div class="says"><div class="cc in" style="--d:.9"><img src="../squadron/art/${h}.svg#${k}" alt=""><p><b>${nm(h)}</b>“${CCSAY[h][k]}”</p></div><section data-c="1">${say(p.by, p.won, 1)}${a.filter((x) => x !== k).map((x) => say(Q.patches[x].by, Q.patches[x].lost)).join('')}</section></div></div>`;
    return Object.assign(AFASDeck.S.clicky(el), { enter() { AFASDeck.S.phones('won-' + k); } }); // phones: just the patch that won
  }

  // the end of the lesson, built from what this class said
  function ours(el) {
    const W = said(8), [fw, fn, fa] = most('fit', 3), [cc, cn, ca] = most('v2', 3), both = AFASDeck.room.list().filter((p) => p.ans.v1 && p.ans.v2), moved = both.filter((p) => p.ans.v1.v !== p.ans.v2.v).length;
    const PR = AFASDeck.S.runoff('patch2'), pa = PR.votes, pk = top3()[PR.live[0]], pn = PR.hold[2][PR.live[0]].length, none = '<b class="none">No votes in yet</b>', each = (a) => a.length > 1 ? ' each' : '';
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">This class</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">What you said today</h1><div class="abs ours" style="left:90px;top:210px;width:1420px">
      <section class="wide in" style="--d:.3"><small>Your best leaders were</small><div class="want">${pills(W) || none}</div></section>
      <section data-c="1"><small>Most of those words were about</small>${fa ? `${fw.map((i) => `<b style="color:${FW[i][1]}">${FW[i][0]}</b>`).join('')}<span>${fn} of ${fa} of you${each(fw)}</span>` : none}</section>
      <section data-c="2"><small>You gave the squadron to</small>${ca ? `<div class="pk">${cc.length > 1 ? '' : `<img src="${PIC[cc[0]]}" alt="">`}<div>${cc.map((i) => `<b>${MAJ[i]}</b>`).join('')}<span>${cn} of ${ca} votes${each(cc)}</span></div></div>` : none}</section>
      <section data-c="3"><small>The 250th wears</small>${pa ? `<div class="pk pt3"><img src="${art6(pk)}" alt=""><div><b>The ${Q.patches[pk].name.toLowerCase()}</b><span>${pn} of ${pa} votes in the last round</span></div></div>` : none}</section>
      <section data-c="4"><small>You changed your minds</small>${both.length ? `<b class="big1">${moved}</b><span>of ${both.length} of you ended on a different officer than you started with</span>` : none}</section></div>`;
    const ps = [...el.querySelectorAll('[data-c]')]; let k = 0; return { next() { if (k >= 4) return false; ps[k++].classList.add('on'); return true; } };
  }

  // the course calendar from the S27 syllabus, in the syllabus's own colors: week, dates, homework, Monday, Wednesday (a * and a letter colors the cell)
  const CAL = [['Block 1', 'Foundations', [[1, 'Jan 18 / 20', 'Review Syllabus', '*zNo Class: MLK Day', 'A Leader of Character / Briefing Expectations'], [2, 'Jan 25 / 27', 1, 'Leadership', 'Communication'], [3, 'Feb 1 / 3', 2, '*bWargaming Practice', '*bWargaming Execution']]],
    ['Block 2', 'Building the Team', [[4, 'Feb 8 / 10', 3, 'Morale', 'Critical Thinking'], [5, 'Feb 15 / 17', 4, 'Professional and Unprofessional Relationships', 'Mentoring']]],
    ['Block 3', 'Thinking and Deciding', [[6, 'Feb 22 / 24', 5, '*bClassroom Activity', 'Managing Competing Priorities'], [7, 'Mar 1 / 3', 6, 'Ethical Decision-Making', 'Conflict Management'], [8, 'Mar 8 / 10', 7, 'Innovation', '*bPracticum Walkthrough'], [9, 'Mar 15 / 17', 8, '*yNo Class: Spring Break', '*yNo Class: Spring Break'], [10, 'Mar 22 / 24', 9, '*bPracticum Day 1', '*bPracticum Day 2']]],
    ['Block 4', 'The Air Force Up Close', [[11, 'Mar 29 / 31', 10, '*tCareer Spotlight: Captain Russell', '*gAdvocacy Briefings (Remaining)'], [12, 'Apr 5 / 7', 'N/A', '*tCareer Spotlight: Major Matthews', 'The Total Force (Major Matthews)'], [13, 'Apr 12 / 14', 'N/A', '*tCareer Spotlight: TSgt Cabral', 'The Enlisted Force (TSgt Cabral)'], [14, 'Apr 19 / 21', 'N/A', '*tCareer Spotlight: Captain Orr', '*tCareer Spotlight: Lt Col Cacic']]],
    ['Block 5', 'Reflection', [[15, 'Apr 26 / 28', 'Wargaming Prep', '*bWargaming Rematch', 'Dealing with Change'], [16, 'May 3 / 5', 'Prepare Final Reflection', '*zMakeup Session (If Required)', '*zMakeup Session (If Required)'], [17, 'May 10-14']]]];
  const cal = () => { const td = (t) => (t[0] === '*' ? `<td class="${t[1]}">${t.slice(2)}</td>` : `<td>${t}</td>`);
    return `<table class="cal"><tr><th>Block</th><th>Week</th><th>Date</th><th>Homework Due</th><th>Monday</th><th>Wednesday</th></tr>${CAL.map((b) => b[2].map((w, i) => `<tr>${i ? '' : `<td rowspan="${b[2].length}" class="blk"><b>${b[0]}</b>${b[1]}</td>`}<td>${w[0]}</td><td>${w[1]}</td>${w.length > 2 ? (typeof w[2] === 'number' ? `<td class="o">Discussion Post #${w[2]}</td>` : td(w[2])) + td(w[3]) + td(w[4]) : '<td colspan="3" class="f">Final Reflection, due 1200 on Mon, May 10</td>'}</tr>`).join('')).join('')}</table>`; };

  function road(el) {
    const B = [['Weeks 1-3', 'Foundations', 'Character, leadership, communication, Storm Front'], ['Weeks 4-5', 'Building the team', 'Morale, relationships, mentoring'], ['Weeks 6-10', 'Thinking and deciding', 'Ethics, conflict, innovation, the midterm practicum'], ['Weeks 11-14', 'The Air Force up close', 'Cadre tell you what the job is really like'], ['Weeks 15-17', 'Reflection', 'A Storm Front rematch, change management, and a final reflection']];
    const P = [[140, 400], [410, 180], [710, 400], [1000, 180], [1290, 400]];
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">This semester</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Where we\'re headed</h1><div class="abs road"><svg width="1420" height="580" fill="none"><path d="M0 290H1420" stroke="var(--line)" stroke-width="10" stroke-linecap="round"/><path d="M0 290H1420" stroke="var(--gold)" stroke-width="10" stroke-linecap="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" style="transition:stroke-dashoffset .8s"/></svg>
      ${B.map((b, i) => `<div class="stop" data-c="${i + 1}" style="left:${P[i][0] - 135}px;${i % 2 ? 'bottom:320px' : 'top:320px'}"><em>${b[0]}</em><b>${b[1]}</b><span>${b[2]}</span></div>`).join('')}</div><div class="calp" aria-hidden="true">${cal()}</div>`;
    const line = el.querySelectorAll('.road path')[1], ps = [...el.querySelectorAll('[data-c]')]; let k = 0;
    return { next() { if (k === 5) { k++; const c = el.querySelector('.calp'); c.classList.add('on'); c.removeAttribute('aria-hidden'); return true; } if (k > 5) return false; k++; ps[k - 1].classList.add('on'); line.style.strokeDashoffset = 1 - (P[k - 1][0] + (k === 5 ? 130 : 0)) / 1420; return true; } };
  }
})();
