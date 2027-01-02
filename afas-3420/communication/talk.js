/* Lesson 3's story in one place: Alpha Flight goes to 12-hour Panama Shifts, and the class is Capt Mercer. The deck and the phones both read it.
 * AFASTalk.run({cc, how, first, ex, found}) works out how the 60 days go: the same four outcomes for every version, in the same order.
 *   how, first: the index of the class's pick (HOW, FIRST); ex: the two people MSgt Banks makes room for; found: who the class got the
 *   real answer from by picking the right thing to say back. Each team's own picks run through it too. After a change, run node afas-3420/communication/odds.cjs: it should stay hard to get all four.
 */
(function (root) {
  'use strict';
  const START = { hayes: '15 February', cole: '1 March', price: '15 February' };
  // what the commander did before Mercer says a word: one thing that helps, one that gets in the way, and the first line that answers it
  const CC = {
    hayes: { so: 'Lt Col Hayes emailed them the dates, but he never said why.', help: ['He put the dates in writing', 'Everyone knows the first day and the last day, so they can plan around it.'], hurt: ['He never said why', 'The email had the hours and the dates. Nobody in Alpha Flight knows what it\'s for.'], fix: 1, why: 'Nobody had told them why, so they needed the reason first.', swap: 'park' },
    cole: { so: 'Lt Col Cole pushed the start back two weeks, but half of them think it\'s optional.', help: ['He pushed the start back two weeks', 'People have until 1 March to get ready.'], hurt: ['He asked for volunteers', 'Half of Alpha Flight thinks the new schedule is optional.'], fix: 0, why: 'Half the flight thought it was optional, so they needed the plain facts first.', swap: 'holt' },
    price: { so: 'Lt Col Price explained why, but there\'s a rumor that it\'s for a whole year.', help: ['He explained exactly why', 'The whole squadron knows what the intruder left behind.'], hurt: ['He told a few people in the hallway', 'Now there\'s a rumor that it\'s for a whole year.'], fix: null, why: 'A rumor was already moving, so everyone needed to hear the same thing at the same time.', swap: null } };
  // six members of Alpha Flight: what they say first, three things you could say back (say: [reply, what's wrong with it]; the good one has nothing wrong),
  // what's going on, and how their 60 days go with and without help
  const PEOPLE = [
    { id: 'webb', first: 'I\'ll make it work.', say: [['What would you have to work out?', ''], ['Thanks. I knew I could count on you.', 'Takes the easy answer'], ['You\'ll let me know if it\'s a problem, right?', 'Leaves it up to her']], real: 'My husband\'s in Korea until spring. My sitter leaves at 1800 and doesn\'t work weekends.', need: 'No sitter after 1800 or on weekends', yes: 'Worked 0500 to 1700 on weekdays and never missed a shift.', no: 'Her sitter quit in the second week. She missed four shifts.' },
    { id: 'diaz', first: 'Days, nights, whatever.', say: [['Good, I\'ll put you on nights, then.', 'Fixes it too fast'], ['So you\'re okay with nights?', 'Easy to just say yes'], ['If it were up to you, which one would you pick?', '']], real: 'I asked to move to days last summer. Nobody ever gave me an answer.', need: 'Asked for days last summer and never heard back', yes: 'Got his answer, and he\'s home for dinner with his kids.', no: 'Asked again and heard nothing. He\'s stopped asking.' },
    { id: 'park', first: 'How long is this going to last?', say: [['Sixty days. Is that going to be a problem?', 'Easy to just say no'], ['Sixty days. What\'s coming up for you?', ''], ['Sixty days. It\'ll go by fast.', 'Brushes it off']], real: 'I\'ve got class two nights a week. If I miss two weeks, I have to drop it.', need: 'Has class two nights a week', yes: 'Kept his class and passed it.', no: 'Had to drop his class, three weeks from the end.' },
    { id: 'holt', first: 'Yeah, that\'s fine.', say: [['Great. One less person to worry about.', 'Takes the easy answer'], ['What did you have planned for the next two months?', ''], ['Are you sure?', 'Easy to just say yes']], real: 'My grandmother turns 80 on 20 February. I told her I\'d be there.', need: 'His grandmother turns 80 on 20 February', yes: 'Went to the party and sent the whole crew a picture.', no: 'Called his grandmother from the parking lot on his break.' },
    { id: 'marsh', first: 'It\'s bad.', say: [['I know. It\'s bad for me too.', 'Makes it about you'], ['You should talk to MSgt Banks about it.', 'Hands him to somebody else'], ['What makes it bad for you?', '']], real: 'My wife\'s having surgery the same week I move to nights.', need: 'His wife has surgery the week he moves to nights', yes: 'Was at the hospital with his wife. She\'s doing fine.', no: 'Came to work the night of the surgery, then missed three shifts.' },
    { id: 'long', first: 'Okay.', say: [['You\'d go to days halfway through. How do you feel about that?', ''], ['Good. I\'ll see you on the first day.', 'Takes the easy answer'], ['Any questions?', 'Easy to just say no']], real: 'I\'d take nights for all 60 days. I like nights. Nobody asked me.', need: 'Wants nights for all 60 days', yes: 'Kept nights for all 60 days, so Marsh could stay on days.', no: 'Got moved to days. She would\'ve stayed on nights if somebody had asked.' }];
  const HOW = [['Everyone together, in person', 'Both crews in one room, one time'], ['One crew at a time', 'Day crew in the morning, night crew at 1800'], ['MSgt Banks tells them', 'You ask him to pass it along'], ['A group text', 'Everyone gets it at once, tonight']];
  const FIRST = [['The facts', 'I\'ll start with what\'s changing and when.'], ['The reason', 'The intruder left other ways back into the network. Somebody has to watch until every one of them is closed.'], ['Their families', 'I know some of you have a lot going on at home, so I want to start there.'], ['A joke', 'Okay, funny story.']];
  // what each phone on a team knows for a decision and the others don't: [who said it, what they said]. True for the commander they hired.
  const CARDS = {
    how: (c) => [['cruz', 'Both crews are in the building at 1800, and the training room holds 30.'], ['banks', 'If you want me to pass it on, I can catch three people before I go home.'], ['ford', 'Four of us never saw the last group text.'],
      c === 'price' ? ['nash', 'The night crew heard it\'s for a year. The day crew heard six months.'] : ['long', 'I\'m not saying anything in front of the whole flight. Ask me when it\'s just a few of us.']],
    first: (c) => [{ hayes: ['nash', 'We all got the hours and the dates. What\'s it for?'], cole: ['hunt', 'So where do I sign up? I heard they want volunteers.'], price: ['nash', 'Is it really for a year? That\'s what I heard.'] }[c], ['ford', 'I\'ve got kids. A few of us do. That\'s what we\'ll be thinking about.'],
      ['banks', 'Whatever you leave out, they\'ll make up on their own.'], ['cruz', 'Colonel Frank has never laughed at a joke in a meeting. I\'ve kept track.']],
    ex: () => [['cruz', 'Webb and Marsh are the two we can\'t cover for. If either one misses a shift, somebody stays late.'], ['nash', 'The night crew watches how you treat Diaz.'], ['banks', 'If somebody works nights the whole time, somebody else can stay on days.'], ['quinn', 'We can\'t fix it for all six. Who\'s in the most trouble if we don\'t?']] };
  const OUT = ['The message', 'Their trust', 'Life at home', 'The shifts'];
  const by = (id) => PEOPLE.find((p) => p.id === id);
  // who's taken care of before MSgt Banks makes room for anybody
  const covered = (o) => { const s = [], c = CC[o.cc].swap, f = o.found || []; if (c) s.push(c); if (f.includes('long') || o.how === 1) s.push('long', 'marsh'); return s; };
  function run(o) {
    const ex = o.ex || [], help = [...new Set([...covered(o), ...ex, ...(ex.includes('long') ? ['marsh'] : [])])], has = (id) => help.includes(id), c = CC[o.cc];
    const all = o.how < 2;   // he said it himself, face to face
    const msg = o.how === 2 ? 'MSgt Banks told three people, and they told everyone else. Three people showed up on the wrong day.'
      : o.first === 3 ? 'People remember the joke. Four of them asked what day it starts.'
      : o.cc === 'price' && o.how === 1 ? 'The rumor got to the night crew before you did. Some of them still think it\'s for a year.'
      : c.fix != null && o.first !== c.fix ? c.why : '';
    const trust = o.how === 2 ? 'They heard it from somebody else and wondered why you didn\'t tell them yourself.' : o.how === 3 ? 'Nobody could ask you anything, so they asked each other.'
      : o.first === 3 ? 'You opened with a joke about 60 days of nights. Nobody laughed.'
      : !(has('diaz') || o.first === 2) ? 'TSgt Diaz has been waiting on an answer since last summer, and the night crew noticed.' : '';
    const n = help.length, w = has('webb'), m = has('marsh');
    return { help, all, four: [
      [!msg, msg || 'Everyone knew when it started, how long it lasted and why.'],
      [!trust, trust || 'They didn\'t love the news, but they believed you.'],
      [n >= 4, n >= 4 ? `${['Four of the six', 'Five of the six', 'All six'][n - 4]} kept what mattered at home.` : `Only ${['none', 'one', 'two', 'three'][n]} of the six kept what mattered at home.`],
      [w && m, w && m ? 'Every shift was covered for all 60 days.' : !w && !m ? 'SrA Webb and SSgt Marsh missed seven shifts between them, and the crews covered.' : !w ? 'SrA Webb missed four shifts after her sitter quit.' : 'SSgt Marsh missed three shifts the week of the surgery.']],
      people: PEOPLE.map((p) => [p.id, has(p.id), p.id === 'park' && o.cc === 'hayes' ? 'Had the dates in writing, so he moved his class online.' : has(p.id) ? p.yes : p.no]) };
  }
  // the two people to make room for that help the most, given what they know
  const pairs = (o) => { const c = covered(o), l = PEOPLE.map((p) => p.id).filter((x) => !c.includes(x)), r = []; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) r.push([l[i], l[j]]); return r; };
  const good = (o) => run(o).four.filter((x) => x[0]).length;
  const best = (o) => pairs(o).map((ex) => [good({ ...o, ex }), ex]).sort((a, b) => b[0] - a[0])[0];
  root.AFASTalk = { START, CC, PEOPLE, HOW, FIRST, CARDS, OUT, by, covered, run, pairs, good, best };
})(typeof window === 'undefined' ? globalThis : window);
