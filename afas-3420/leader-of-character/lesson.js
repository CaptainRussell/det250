/* AFAS 3420 lesson 1, Wed 20 Jan 2027: A Leader of Character / Briefing Expectations (Captain Russell).
 * The class names what made their best leader good, sorts those words into the framework, then sits a made-up selection
 * board: three majors, one squadron, and a little more known about them each round. Making the case for a pick leads into
 * the advocacy briefing. The three majors and everything about them are invented for class.
 * Objectives and samples of behavior are word for word from the AY26-27 lesson plans.
 */
(function () {
  'use strict';
  const FW = [['Live honorably', 'var(--h)'], ['Lift others', 'var(--l)'], ['Elevate performance', 'var(--p)']];
  const MAJ = ['Maj Harlow', 'Maj Okafor', 'Maj Pruitt'], PIC = ['art/harlow.svg', 'art/okafor.svg', 'art/pruitt.svg'], TONE = ['#ff9f6e', '#b79cf7', '#6fd3e8'];
  const cand = (i, list, cls) => `<div class="cand ${cls || ''}"><div><img src="${PIC[i]}" alt=""><h2>${MAJ[i]}</h2></div><ul>${list.map((t, k) => `<li${k ? ` data-c="${k}"` : ''}>${t}</li>`).join('')}</ul></div>`;
  const board = (n) => ({ type: 'vote', kicker: `Round ${n}`, opts: MAJ, pics: PIC, part: 100, notes: 'Ask someone from each group why before you move on.', spin: 'Who did you pick, and why?', task: 'Who did you pick?' });

  // big pictures for the three ideas
  const art = (c, d) => `<svg viewBox="0 0 200 200" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const COMPASS = art('var(--h)', '<circle cx="100" cy="100" r="82" class="draw" pathLength="1"/><path d="M100 30v12M100 158v12M30 100h12M158 100h12" /><g class="needle"><path d="M100 46l16 54H84z" fill="var(--h)" /><path d="M100 154l16-54H84z" /></g><circle cx="100" cy="100" r="5" fill="#0a1428"/>');
  const LIFT = art('var(--l)', '<path d="M20 172h72v-34h72V104" class="draw" pathLength="1"/><circle cx="66" cy="66" r="15"/><path d="M66 82v44M66 126l-14 44M66 126l14 12M66 92l42-8"/><g class="lift"><circle cx="138" cy="24" r="14" fill="var(--l)"/><path d="M138 40v36M138 76l-10 28M138 76l14 28M138 50l-28 32M138 50l24 14"/></g>');
  const PEAK = art('var(--p)', '<path d="M12 176l52-74 26 32 50-86 48 128z" class="draw" pathLength="1"/><path d="M64 102l-10 26 14-6 10 12M140 48l-16 42 18-10 16 16" stroke-width="4"/><g class="lift"><path d="M140 48V14"/><path d="M140 14l30 9-30 10z" fill="var(--p)"/></g>');
  const idea = (pic, c, t, p, s) => `<div class="idea" style="--c:${c}">${pic}<div><b>${t}</b><p>${p}</p><small data-c="1">${s}</small></div></div>`;

  const ic = (d) => `<svg viewBox="0 0 24 24" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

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
        S.ask('w-leader', { type: 'words', kicker: 'On your phones', prompt: 'Think of the best leader you\'ve ever worked for. What\'s **one word** for them?', max: 16, secs: 60, part: 100, spin: 'Tell us about the leader you\'re thinking of.', task: 'Who was it?', notes: 'Spin for two or three stories. Click a word to take it off the wall.',
          bots: ['Honest', 'Patient', 'Humble', 'Fair', 'Calm', 'Driven', 'Prepared', 'Caring', 'Present', 'Demanding', 'Loyal', 'Funny', 'Consistent', 'Selfless', 'Sharp'] }),
        S.beats('framework', { kicker: 'The Leader of Character framework', title: '', notes: 'It comes from the Air Force Academy. A leader of character does all three.', beats: [
          ['Live honorably', idea(COMPASS, 'var(--h)', 'Live honorably', 'You practice the virtues in our Core Values, and you do it consistently.', 'That includes the days when nobody would ever find out.')],
          ['Lift others', idea(LIFT, 'var(--l)', 'Lift others', 'You help people become their best possible selves.', 'You have to know them well enough to know what that is.')],
          ['Elevate performance', idea(PEAK, 'var(--p)', 'Elevate performance', 'You make the team better at a common and noble purpose.', 'People can tell when the only purpose is somebody\'s next promotion.')]] }),
        S.ask('fit', { type: 'vote', kicker: 'On your phones', prompt: 'Which one does **your word** fit best?', opts: FW.map((f) => f[0]), subs: ['Consistently practices the virtues in our Core Values', 'Helps people become their best possible selves', 'Makes the team better at a common and noble purpose'], part: 100, lean: [3, 4, 2] }),
        { id: 'columns', notes: 'One click moves every word into its column. Ask why the shortest column is the shortest.', spin: 'Is your word in the right column?', task: 'Right column?', build: columns },
        S.ask('q-sort', { type: 'sort', prompt: 'What is each one **mostly** about?', groups: ['Honor', 'Lift', 'Perform'], secs: 60, cards: [['Tells the boss about a mistake first', 0], ['Turns down credit that isn\'t theirs', 0], ['Finds an Airman the class they\'ve wanted', 1], ['Stays late to teach a new lieutenant', 1], ['Cuts a three-day process to one', 2], ['Drops a report nobody reads', 2]], why: 'You can argue some of these, and that\'s **fine**. Most good calls touch more than one.' }),
      ] },

      { name: 'The board', line: 'Three majors, one squadron, and you decide', take: 'A strong record can hide a gap in character', slides: [
        S.slide('charge', { kicker: 'You\'re on the board', notes: 'These three are made up. Real boards work differently, but the question is the same one.', html: `<div class="abs" style="left:90px;top:130px;width:1420px"><p class="huge in" style="--d:.2;margin-top:20px">Pick the next <b>squadron commander</b>.</p><p class="sub in" style="--d:.4">There are 140 people in this squadron. You get three rounds, and you learn a little more about each major every time.</p></div>
          <div class="abs" style="left:90px;top:520px;width:1420px;display:grid;grid-template-columns:repeat(3,1fr);gap:30px">${MAJ.map((m, i) => `<div class="in" style="--d:${0.7 + i * 0.2};display:flex;align-items:center;gap:24px"><img src="${PIC[i]}" alt="" style="width:190px;height:190px;border-radius:24px;border:3px solid var(--gold)"><b style="font:700 40px var(--serif)">${m}</b></div>`).join('')}</div>` }),
        S.beats('r1', { kicker: 'Round 1: the record', title: '', beats: [['Harlow', cand(0, ['Ranked first in their last three jobs', 'Cut a 10-day aircraft inspection to 6', 'Two deployments, one as the detachment lead'])], ['Okafor', cand(1, ['Top third in every job they\'ve had', 'Best retention on base two years in a row', 'Wing instructor of the year'])], ['Pruitt', cand(2, ['Middle of the pack in their last three jobs', 'Flight missed its readiness goal twice this year', 'No awards since they were a captain'])]] }),
        S.ask('v1', Object.assign(board(1), { prompt: 'Going off the record, who gets the squadron?', lean: [6, 4, 1] })),
        S.beats('r2', { kicker: 'Round 2: what their people say', title: '', beats: [['Harlow', cand(0, ['“We hit every goal we had. I\'m not sure Maj Harlow knows my name.”', '“Four of us asked to move this year.”'], 'say')], ['Okafor', cand(1, ['“My mom got sick, and I was on a plane home that night.”', '“I\'d follow Maj Okafor anywhere.”'], 'say')], ['Pruitt', cand(2, ['“You always get the truth, even when you won\'t like it.”', '“Sat down with me an hour a week until I made tech sergeant.”'], 'say')]] }),
        S.ask('v2', Object.assign(board(2), { prompt: 'Now who gets it?', lean: [2, 7, 3] })),
        S.beats('r3', { kicker: 'Round 3: what isn\'t in the record', title: '', beats: [['Harlow', cand(0, ['Found an error in their own award package and sent it back before anyone else saw it.'], 'hid')], ['Okafor', cand(1, ['Signed off a training record that wasn\'t finished, so an Airman could make a deployment.'], 'hid')], ['Pruitt', cand(2, ['Reported a close friend, another major, for padding a travel claim.'], 'hid')]] }),
        S.ask('v3', Object.assign(board(3), { prompt: 'Knowing all of that, who gets it?', lean: [3, 3, 5] })),
        { id: 'pitch', notes: 'Spin for one person per major if you can. Click the clock to start each minute.', spin: 'Make the case for your pick. You have one minute.', task: 'Make the case', build: pitch },
        S.ask('v4', Object.assign(board(4), { kicker: 'Final vote', prompt: 'You\'ve heard the arguments. Last vote.', lean: [2, 3, 7] })),
        { id: 'shift', notes: 'One round per click. Ask someone who changed their vote what did it.', spin: 'What changed your mind?', task: 'What changed your mind?', build: shift },
        S.slide('gaps', { kicker: 'The three majors', title: 'Everybody was missing something', notes: 'One major per click.', html: `<div class="abs gaps" style="left:90px;top:210px;width:1420px">${[[92, 24, 96], [26, 95, 78], [94, 90, 34]].map((v, i) => `<div class="gap3" data-c="${i + 1}"><img src="${PIC[i]}" alt=""><h3>${MAJ[i]}</h3><div class="bars">${FW.map((f, k) => `<div class="${v[k] < 40 ? 'low' : ''}"><i style="--v:${v[k] * 0.72}%;--c:${f[1]}"></i>${['Honor', 'Lift', 'Perform'][k]}</div>`).join('')}</div></div>`).join('')}</div>` }),
        S.ask('coach', { type: 'vote', kicker: 'On your phones', prompt: 'You\'re the group commander. Which gap would you **trust yourself to coach**?', opts: ['Harlow doesn\'t know their people', 'Okafor signed something false', 'Pruitt misses the numbers'], pics: PIC, part: 100, lean: [6, 1, 5], spin: 'Which one, and how would you start?', task: 'How would you coach it?', notes: 'Ask why hardly anyone picks one of them, if that\'s how it lands.' }),
      ] },

      { name: 'This semester', sweep: 'This semester', line: 'Where we\'re headed, and your advocacy briefing', take: 'Your briefing takes a side and runs 5 to 9 minutes', slides: [
        { id: 'road', notes: 'One block per click.', build: road },
        S.slide('points', { kicker: 'This semester', title: 'Where your 100 points come from', html: `<div class="abs pts" style="left:90px;top:215px;width:1420px">${[['Participation', 10, ''], ['Discussion posts', 10, ''], ['Wargaming', 20, '1 and 3 Feb'], ['Practicum', 20, '22 and 24 Mar'], ['Advocacy briefing', 20, 'the date you pick today'], ['Final reflection', 20, 'due 10 May at 1200']].map(([n, p, w], i) => `<div class="in" style="--d:${0.2 + i * 0.15}"><b>${n}</b><span style="--w:${p * 5}%">${p}<small>${w}</small></span></div>`).join('')}</div>` }),
        S.beats('advocacy', { kicker: 'Your advocacy briefing', title: '', beats: [
          ['The job', '<p class="huge">Get us to <b>agree</b> with you.</p><p class="sub">You just did this. You picked a major, gave your reasons and tried to move votes. For your briefing, you pick the topic, and it has to have two sides.</p>'],
          ['Time', '<p class="huge" style="margin-top:20px">5 to 9 minutes</p><div class="gauge"><i class="no" style="left:0;width:41.667%"></i><i class="ok"></i><i class="no" style="left:75%;right:0"></i><b>You pass</b></div><div class="gl"><span style="left:41.667%">5:00</span><span style="left:75%">9:00</span></div><p class="sub" data-c="1">Under 5 or over 9 is an automatic unsatisfactory, so time yourself out loud at home.</p>'],
          ['Style', '<p class="huge">Outline it and practice it.</p><p class="sub">The Tongue and Quill calls this a prepared briefing. You know your points cold, and the words come out a little different every time you say them.</p>'],
          ['Pattern', '<div class="flow"><div><h3>Problem and solution</h3><ol><li><b>Problem</b>What\'s wrong, and why it matters</li><li><b>Options</b>A few ways to fix it</li><li><b>Your fix</b>The one you want, and why</li></ol></div><div data-c="1"><h3>Pro-Con Plus One</h3><ol><li><b>Pros</b>Reasons for it</li><li><b>Cons</b>The fair case against it</li><li><b>Plus one</b>One more strong reason for it</li></ol></div></div>'],
          ['Your grade', `<p class="huge" style="margin-top:10px;font-size:64px">Mostly how well you brief it</p><ul class="form6">${[['<path d="M4 5h16v11H9l-5 4z"/><path d="M9 10.500h.01M12 10.500h.01M15 10.500h.01"/>', 'Few verbal pauses'], ['<circle cx="12" cy="7" r="4"/><path d="M5 21v-2a7 7 0 0 1 14 0v2"/>', 'Confidence'], ['<rect x="3" y="4" width="18" height="12" rx="1.500"/><path d="M12 16v5M8 21h8"/>', 'Slides that help you'], ['<circle cx="12" cy="13" r="8"/><path d="M12 9v4l3 2M10 2h4"/>', 'Inside the time limit']].map(([d, t]) => `<li>${ic(d)}${t}</li>`).join('')}</ul><p class="sub">The grade sheet is Holm Center Form 6. Read it before you build your slides.</p>`]] }),
        S.ask('q-inform', { type: 'sort', prompt: 'Which topics take a side?', groups: ['Just informs', 'Takes a side'], secs: 45, cards: [['How promotion boards work', 0], ['What a combatant command does', 0], ['The history of the Space Force', 0], ['Every cadet should fly before commissioning', 1], ['The Air Force needs more warrant officers', 1], ['Phones must stay out of LLAB', 1]], why: 'Look for **should**, **must** or **needs**. If nobody could disagree with it, it\'s an informative briefing.' }),
        S.ask('dates', { type: 'signup', kicker: 'On your phones', prompt: 'Pick your briefing date', secs: 0, opts: ['Mon 25 Jan', 'Wed 27 Jan', 'Mon 8 Feb', 'Wed 10 Feb', 'Mon 15 Feb', 'Wed 17 Feb', 'Mon 22 Feb', 'Wed 24 Feb', 'Mon 1 Mar', 'Wed 3 Mar', 'Mon 8 Mar', 'Mon 29 Mar', 'Mon 5 Apr', 'Wed 7 Apr', 'Mon 12 Apr', 'Wed 14 Apr', 'Mon 19 Apr', 'Wed 21 Apr', 'Wed 28 Apr', 'Wed 10 Mar', 'Wed 31 Mar (up to five)'].sort(byDate), caps: Array(20).fill(1).concat(5), notes: 'First come, first served. Take a picture of this slide for the calendar.', spin: 'What topic are you thinking about?', task: 'What\'s your topic?' }),
      ] },

      { name: 'Wrap-up', slides: [
        S.ask('q-purpose', { type: 'choice', prompt: 'In the framework, you elevate performance **toward what**?', opts: ['Higher numbers than the unit next door', 'A common and noble purpose', 'Whatever the boss asks for', 'Your next assignment'], ans: 1, why: 'Harlow had the numbers and still lost people.' }),
        S.ask('q-time', { type: 'choice', prompt: 'You nail your briefing, but it runs **9 minutes and 20 seconds**. What happens?', opts: ['Nothing, 20 seconds is close enough', 'You lose a couple of points', 'It\'s an automatic unsatisfactory', 'You get cut off at nine'], ans: 2, why: 'It\'s 5 to 9 minutes with no grace period.' }),
        S.ask('q-pattern', { type: 'choice', prompt: 'You give three reasons for, two against, then **one last reason for**. Which pattern is that?', opts: ['Problem and solution', 'Chronological', 'Pro-Con Plus One', 'BLUF'], ans: 2, why: 'You were fair to the other side, and yours is the last thing we heard.' }),
        S.ask('q-team', { type: 'slider', prompt: 'How many of your 100 points come from the **wargame and the practicum** together?', min: 0, max: 100, step: 5, unit: '', start: 10, ans: 40, tol: 40, ticks: [0, 20, 40, 60, 80, 100], why: '20 each. You\'ll do both as part of a team.' }),
        S.ask('sticker', { type: 'words', long: true, kicker: 'On your phones', prompt: 'Finish it: **A leader of character…**', info: 'Keep it short enough to fit on a bumper sticker.', max: 60, secs: 90, part: 200, spin: 'Read yours and tell us where it came from.', task: 'Read yours',
          bots: ['tells you the truth before you have to ask', 'knows your name and your kids\' names', 'gets the job done and brings everybody along', 'does the right thing at 0200', 'makes the people around them better', 'owns it when it goes wrong', 'signs only what\'s true'] }),
        S.final(), S.summary(),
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

  function pitch(el) {
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Change some minds</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">Make the case for your pick</h1>
      <ul class="abs steps" style="left:90px;top:240px;width:860px">${['Say who you want right away', 'Give your two best reasons', 'Take on the worst thing we know about them'].map((t, i) => `<li class="in" style="--d:${0.3 + i * 0.2}">${t}</li>`).join('')}</ul>
      <button type="button" class="abs minute in" style="--d:.5"><svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/><circle class="arc" cx="50" cy="50" r="46" pathLength="100"/></svg><b>60</b><span>Start</span></button>`;
    const b = el.querySelector('.minute'), n = b.querySelector('b'), a = b.querySelector('.arc'), s = b.querySelector('span'); let t = 0;
    const stop = () => { clearInterval(t); t = 0; };
    b.onclick = (e) => { e.stopPropagation(); b.blur(); if (t) { stop(); n.textContent = 60; a.style.strokeDashoffset = 0; s.textContent = 'Start'; return; }
      const t0 = Date.now(); s.textContent = 'Reset'; t = setInterval(() => { const left = Math.max(0, 60 - (Date.now() - t0) / 1000); n.textContent = Math.ceil(left); a.style.strokeDashoffset = 100 - left / 0.6; if (!left) clearInterval(t); }, 100); };
    return { leave: stop };
  }

  // three lines, one round per click
  function shift(el) {
    const room = window.AFASDeck.room, V = ['v1', 'v2', 'v3', 'v4'], C = V.map((q) => MAJ.map((_, i) => room.list().filter((p) => p.ans[q] && p.ans[q].v === i).length)), mx = Math.max(4, ...C.flat());
    const x = (r) => 130 + r * 330, y = (n) => 500 - n / mx * 440;
    el.innerHTML = `<div class="abs in" style="left:90px;top:56px;--d:.05"><div class="k">Your votes</div></div><h1 class="abs in" style="left:90px;top:96px;font-size:58px;--d:.1">How the room moved</h1>
      <svg class="abs shift" style="left:90px;top:210px" width="1420" height="610" viewBox="0 0 1420 610"><g stroke="var(--line)" stroke-width="2">${V.map((_, r) => `<line x1="${x(r)}" x2="${x(r)}" y1="40" y2="510"/>`).join('')}</g>${['The record', 'Their people', 'Off the record', 'After the pitches'].map((t, r) => `<text x="${x(r)}" y="560" text-anchor="middle">${t}</text>`).join('')}<g id="sh"></g></svg>`;
    const g = el.querySelector('#sh'); let k = 0;
    const show = () => {
      let h = ''; MAJ.forEach((_, i) => { if (k) h += `<path pathLength="1" stroke="${TONE[i]}" d="M${x(k - 1)} ${y(C[k - 1][i])}L${x(k)} ${y(C[k][i])}"/>`; h += `<circle cx="${x(k)}" cy="${y(C[k][i])}" r="11" fill="${TONE[i]}"/>`; });
      g.insertAdjacentHTML('beforeend', h); const old = g.querySelector('.names'); if (old) old.remove();
      // names sit beside the newest point, nudged apart when two majors are tied or close
      const L = MAJ.map((m, i) => ({ m, i, y: y(C[k][i]) + 10 })).sort((a, b) => a.y - b.y); L.forEach((l, i) => { if (i) l.y = Math.max(l.y, L[i - 1].y + 38); });
      const over = L[2].y - 530; if (over > 0) L.forEach((l) => { l.y -= over; });
      g.insertAdjacentHTML('beforeend', `<g class="names">${L.map((l) => `<text class="nm" x="${x(k) + 24}" y="${l.y}" style="fill:${TONE[l.i]}">${l.m} ${C[k][l.i]}</text>`).join('')}</g>`);
    };
    show(); return { next() { if (k >= 3) return false; k++; show(); return true; } };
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
