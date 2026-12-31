/* One busy afternoon at the 250th: who wants what, who approves it and which system holds the missing piece (Captain Russell, 31 Dec 2026: everyone is one
 * member of the squadron with their own goals, approvals and people to go through, and not all of it can get done). Read by office.js on the big screen
 * and office-phone.js on the phones. Nothing here may mention the new schedule: Alpha Flight hasn't been told yet at this point in the lesson.
 * ROLE: in the order they're handed out, so the approvers go first. sys: which systems they can open.
 * CAN: approvers. ask = what a request has to say. cap = how much they have to give, and unit.
 * GOAL: who wants it, why it matters, route (who approves it, in order), amt (what it uses up), big = the ones that matter most, due = time it's too late.
 *   say: [what the request has to say, the value, a pattern the computer checks, the system it's in]. With no system, the owner already knows it.
 */
(function (root) {
  'use strict';
  const SYS = {
    price: { name: 'Price List', cols: ['Item', 'Price'], rows: [['Coffee maker, 12 cup', '$120'], ['Coffee maker, single cup', '$85'], ['Headset, each', '$90'], ['Map software, 1 year', '$600'], ['Picture frames, set of 3', '$75'], ['Projector', '$450'], ['Projector bulb', '$60'], ['Squadron patches, box of 40', '$360'], ['Steel toe boots, 1 pair', '$140'], ['Workbook, each', '$15'], ['Barbecue lunch, feeds 40', '$320'], ['Family night food, feeds 40', '$200']] },
    cal: { name: 'Base Calendar', cols: ['When', 'What'], rows: [['Tue 0900', 'Storage room closed for cleaning'], ['Tue 1400', 'Storage room open for inventory'], ['Wed 0700', 'Truck picks up the old server racks'], ['Wed 0900', 'Testing room open until 1100'], ['Wed 1000', 'Help desk form test'], ['Wed 1100', 'Supply delivers 60 boxes'], ['Wed 1400', 'Intelligence report meeting'], ['Thu 1000', 'Award board, main conference room'], ['Fri 1300', 'Ceremony setup'], ['Fri 1500', 'Ceremony starts']] },
    train: { name: 'Class Schedule', cols: ['Class', 'Starts'], rows: [['Analyst class', '22 February'], ['Contract class', '18 February'], ['Contract class, advanced', '8 March'], ['Instructor class', '1 March'], ['Leadership class', '10 March'], ['Crew training, signed off', '31 of 40 people']] },
    work: { name: 'Work Orders', cols: ['Job', 'Tested by', 'Takes'], rows: [['Mission server patch', 'SrA Bell', '3 hours'], ['Mail server patch', 'Not tested', '2 hours'], ['Range clock fix', 'SSgt Frost', '1 hour'], ['New button in the crew tool', 'Capt Shaw', '2 hours'], ['Upstairs network switch', '1st Lt Kemp', '1 hour'], ['Servers patched so far', '', '5 of 6']] },
    pers: { name: 'Personnel Records', cols: ['Record', 'Details'], rows: [['A1C Reese, leave saved', '12 days'], ['A1C Hunt, leave saved', '4 days'], ['Capt Shaw, award package', 'Due Friday'], ['SrA Webb, award package', 'Due Thursday'], ['Annual training, overdue', '9 people'], ['Front desk cover, Thursday', 'A1C Reese'], ['Front desk cover, Friday', 'SrA Moss'], ['On leave today', '2 people']] },
    threat: { name: 'Threat Log', cols: ['First seen', 'What'], rows: [['Fri 0915', 'Scan of the public website'], ['Sat 1140', 'Lost badge turned in'], ['Sun 2200', 'Fake email that steals passwords'], ['Mon 0640', 'Printer offline, not an attack']] },
    crew: { name: 'Crew Schedule', cols: ['Who', 'Free'], rows: [['Day crew', 'Wed 0900 to 1100'], ['TSgt Ford\'s trainees', 'Thu 1300 to 1500'], ['New analysts', 'Fri 1000 to 1200'], ['Intelligence', 'Wed 1300 to 1500'], ['Mission Systems', 'Thu 0800 to 0900']] },
  };
  const ROLE = { pike: ['cal', 'pers'], reyes: ['crew'], banks: ['crew', 'pers'], cross: ['price'], cc: ['cal'], wells: ['train'], shah: ['crew'], rowe: ['cal'], boyd: ['cal'], kemp: ['work'], wolfe: ['price'], vega: ['train'], frost: ['threat'], quinn: ['work', 'threat'], mercer: ['work', 'crew'], hicks: ['threat'], stone: ['train'], shaw: ['price', 'train'], cruz: ['crew', 'pers'], ford: ['work'], bell: ['price'], grant: ['cal', 'train'], dunn: ['price'], moss: ['cal'] };
  const CAN = {
    pike: { what: 'Purchases', ask: 'what it is, what it costs and the day they need it', cap: 1000, unit: '$' },
    reyes: { what: 'Shutdowns', ask: 'what goes down, when and for how long', cap: 2, unit: 'shutdown' },
    banks: { what: 'People from Alpha Flight', ask: 'how many people, the day and the time', cap: 4, unit: 'person' },
    shah: { what: 'People from Bravo Flight', ask: 'how many people, the day and the time', cap: 4, unit: 'person' },
    cross: { what: 'Changes to a system', ask: 'what\'s changing and who tested it' },
    boyd: { what: 'Time on the training range', ask: 'who it\'s for, the day and the hours', cap: 2, unit: 'slot' },
    rowe: { what: 'Seats in a class', ask: 'who it\'s for, which class and when it starts', cap: 2, unit: 'seat' },
    wells: { what: 'Anything the commander signs', ask: 'who or what it\'s about, and the date or number that goes with it' },
    cc: { what: 'Signatures', ask: 'what you\'re signing and why it can\'t wait' },
  };
  const num = { 1: '1|one|a person|someone|somebody', 2: '2|two', 3: '3|three' }, n = (k) => `\\b(${num[k]})\\b`, D = { mon: 'mon', tue: 'tue|9 feb', wed: 'wed|10 feb', thu: 'thu|11 feb', fri: 'fri|12 feb' };
  const buy = (who, id, goal, why, amt, cost, rx, day, dl) => ({ id, who, goal, why, route: ['pike'], amt, say: [['What it is', goal.replace(/^Buy /, ''), rx], ['What it costs', cost, String(amt).replace(/^(\d+)$/, '\\b$1\\b') + '|' + (cost.match(/\d+/) || [''])[0], 'price'], ['The day you need it', dl, D[day]]] });
  const men = (who, id, to, k, goal, why, day, dl, time) => ({ id, who, goal, why, route: [to], amt: k, say: [['How many people', String(k), n(k)], ['The day', dl, D[day]], ['The time', time, time, 'cal']] });
  const off = (who, id, goal, why, what, rx, day, dl, by, hrs) => ({ id, who, goal, why, route: ['cross', 'reyes'], amt: 1, say: [['What goes down', what, rx], ['When', dl, D[day]], ['Who tested it', by, by.split(' ').pop(), 'work'], ['How long it takes', hrs, hrs[0] + '|' + ({ 1: 'one|an', 2: 'two', 3: 'three' })[hrs[0]], 'work']] });
  const range = (who, id, goal, why, grp, rx, day, dl, hrs) => ({ id, who, goal, why, route: ['boyd'], amt: 1, say: [['Who it\'s for', grp, rx], ['The day', dl, D[day]], ['The hours', hrs, hrs.slice(0, 4), 'crew']] });
  const seat = (who, id, goal, why, per, rx, cls, crx, day) => ({ id, who, goal, why, route: ['rowe'], amt: 1, say: [['Who it\'s for', per, rx], ['Which class', cls, crx], ['The day it starts', day, day.split(' ')[0], 'train']] });
  const sign = (who, id, goal, why, about, rx, lab, val, vrx) => ({ id, who, goal, why, route: ['wells', 'cc'], say: [['Who or what it\'s about', about, rx], [lab, val, vrx, 'pers']] });
  const big = (g, due) => Object.assign(g, { big: 1 }, due ? { due } : {});
  const GOAL = [
    big(men('kemp', 'racks', 'banks', 2, 'Get two people from Alpha Flight to move the old server racks', 'The old racks are overheating. If they stay, the mission servers could shut down.', 'wed', 'Wednesday', '0700')),
    big(off('frost', 'patch', 'Shut down the mission server so you can patch it', 'Intruders already know about the hole this patch closes.', 'The mission server', 'server', 'tue', 'Tuesday at 1800', 'SrA Bell', '3 hours')),
    big(range('quinn', 'prac', 'Get range time for the day crew', 'They have a real mission on Thursday, and they\'ve never practiced it.', 'The day crew', 'day crew', 'wed', 'Wednesday', '0900 to 1100')),
    big(sign('vega', 'reese', 'Get A1C Reese\'s emergency leave signed', 'His mother is in the hospital, and his flight is tonight.', 'A1C Reese, emergency leave', 'reese', 'Days of leave he has saved', '12 days', '12|twelve'), 1515),
    big({ id: 'warn', who: 'wolfe', goal: 'Get the commander to sign a warning to the other squadrons', why: 'Two people at another base already gave up their passwords.', route: ['cc'], say: [['What\'s happening', 'A fake email that steals passwords', 'email|password'], ['When it started', 'Sunday at 2200', '2200|sun', 'threat']] }, 1500),
    { id: 'frank', who: 'cc', at: 1420, big: 1, due: 1545, goal: 'Answer Colonel Frank\'s question', why: 'He wants three numbers, and he won\'t ask twice.', route: ['frank'], say: [['People signed off on crew training', '31', '\\b31\\b', 'train'], ['Servers patched so far', '5', '\\b(5|five)\\b', 'work'], ['People on leave today', '2', '\\b(2|two)\\b', 'pers']] },
    buy('banks', 'heads', 'Buy two headsets for the day crew', 'Two people are sharing one.', 180, '$90 each', 'headset', 'fri', 'Friday'),
    buy('shah', 'proj', 'Buy a projector', 'The old one turns everything green.', 450, '$450', 'projector', 'thu', 'Thursday'),
    buy('kemp', 'boots', 'Buy two pairs of steel toe boots', 'Whoever moves the racks can\'t start without them.', 280, '$140 a pair', 'boot', 'wed', 'Wednesday'),
    buy('quinn', 'coffee', 'Buy a 12 cup coffee maker', 'The one on the ops floor died this morning.', 120, '$120', 'coffee', 'tue', 'Tuesday'),
    buy('grant', 'books', 'Buy ten workbooks', 'Ten new analysts start class on Friday.', 150, '$15 each', 'workbook|books', 'fri', 'Friday'),
    buy('hicks', 'map', 'Buy the map software', 'You\'re still drawing on a printout.', 600, '$600', 'map|software', 'thu', 'Thursday'),
    buy('moss', 'bbq', 'Buy a barbecue lunch for the squadron', 'Morale. And you know a place.', 320, '$320', 'barbecue|bbq|lunch', 'fri', 'Friday'),
    buy('stone', 'frames', 'Buy a set of three picture frames', 'Three people get certificates on Friday.', 75, '$75', 'frame', 'fri', 'Friday'),
    buy('cc', 'patches', 'Buy a box of 40 squadron patches', 'You promised everyone one.', 360, '$360', 'patch', 'fri', 'Friday'),
    men('cross', 'form', 'banks', 1, 'Get one person from Alpha Flight to test the help desk form', 'Nobody outside your shop has tried it.', 'wed', 'Wednesday', '1000'),
    men('hicks', 'alert', 'banks', 1, 'Get one person from Alpha Flight at your report meeting', 'You need somebody who saw the alert to explain it.', 'wed', 'Wednesday', '1400'),
    men('shaw', 'tests', 'banks', 2, 'Get two people from Alpha Flight to take their yearly test', 'Both of them are due this month.', 'wed', 'Wednesday', '0900'),
    men('wells', 'chairs', 'shah', 3, 'Get three people from Bravo Flight to set up the ceremony', 'There are 80 chairs.', 'fri', 'Friday', '1300'),
    men('frost', 'count', 'shah', 2, 'Get two people from Bravo Flight to count equipment', 'The count is two weeks late.', 'tue', 'Tuesday', '1400'),
    men('cruz', 'board', 'shah', 2, 'Get two people from Bravo Flight for the award board', 'You can\'t hold it without them.', 'thu', 'Thursday', '1000'),
    men('dunn', 'boxes', 'shah', 1, 'Get one person from Bravo Flight to help carry boxes', 'It\'s 60 boxes, and right now it\'s only you.', 'wed', 'Wednesday', '1100'),
    off('boyd', 'clock', 'Take the training range down to fix its clock', 'It\'s nine minutes slow.', 'The training range', 'range', 'thu', 'Thursday at 1700', 'SSgt Frost', '1 hour'),
    off('bell', 'button', 'Take the crew tool down to add a new button', 'The crews have asked for it since October.', 'The crew tool', 'tool', 'thu', 'Thursday at 1800', 'Capt Shaw', '2 hours'),
    off('moss', 'switch', 'Take the upstairs network down to swap a switch', 'The old one drops everybody twice a day.', 'The upstairs network', 'network|switch|upstairs', 'wed', 'Wednesday at 1200', '1st Lt Kemp', '1 hour'),
    range('ford', 'train', 'Get range time for your trainees', 'Four of them are waiting to be signed off.', 'Your trainees', 'trainee', 'thu', 'Thursday', '1300 to 1500'),
    range('grant', 'newbies', 'Get range time for the new analysts', 'It\'s their first week.', 'The new analysts', 'analyst', 'fri', 'Friday', '1000 to 1200'),
    range('wolfe', 'intel', 'Get range time for your section', 'You brief this mission, and you\'ve never seen it run.', 'Intelligence', 'intel', 'wed', 'Wednesday', '1300 to 1500'),
    seat('pike', 'contract', 'Get yourself into the contract class', 'You can\'t sign the new contract without it.', 'You', 'me|i |i\'|my|pike', 'The contract class', 'contract', '18 February'),
    seat('mercer', 'hunt', 'Get A1C Hunt into the analyst class', 'He\'s been asking since December.', 'A1C Hunt', 'hunt', 'The analyst class', 'analyst', '22 February'),
    seat('ford', 'teach', 'Get yourself into the instructor class', 'You train everybody, and you\'ve never had the class.', 'You', 'me|i |i\'|my|ford', 'The instructor class', 'instructor', '1 March'),
    seat('cruz', 'lead', 'Get yourself into the leadership class', 'It only runs twice a year.', 'You', 'me|i |i\'|my|cruz', 'The leadership class', 'leader', '10 March'),
    sign('reyes', 'award', 'Get Capt Shaw\'s award package signed', 'It\'s the best one you\'ve written.', 'Capt Shaw, award package', 'shaw', 'When it\'s due', 'Friday', 'fri|12'),
    sign('stone', 'webb', 'Get SrA Webb\'s award package signed', 'She\'s earned it, and nobody has told her that.', 'SrA Webb, award package', 'webb', 'When it\'s due', 'Thursday', 'thu|11'),
    sign('rowe', 'late', 'Get the overdue training list signed', 'The wing has asked for it twice.', 'Annual training list', 'training|list', 'How many people are overdue', '9 people', '\\b9\\b|nine'),
    sign('dunn', 'leave', 'Get your own leave signed for Thursday', 'Your team made the playoffs.', 'You, leave on Thursday', 'thu|leave', 'Who\'s covering the front desk', 'A1C Reese', 'reese'),
  ];
  // what changes during the afternoon: tell = who sees it (nobody named = everyone)
  const EVENT = [{ at: 1400, down: 'price', until: 1415, text: 'The Price List is down until 1415.' }, { at: 1420, tell: 'cc', text: 'Colonel Frank wants three numbers from you by 1545. Look at your goals.' }, { at: 1500, tell: 'pike', add: 300, text: 'The group sent you $300 more.' }];
  const BOARD = ['cc', 'reyes', 'stone', 'vega', 'shaw', 'pike', 'mercer', 'banks', 'cruz', 'quinn', 'ford', 'wells', 'shah', 'rowe', 'grant', 'boyd', 'wolfe', 'hicks', 'kemp', 'cross', 'frost', 'moss', 'bell', 'dunn'];
  const GROUP = [['Leaders and front office', ['cc', 'reyes', 'stone', 'vega', 'shaw', 'pike', 'wells', 'dunn']], ['Alpha Flight', ['mercer', 'cruz', 'banks', 'quinn', 'ford']], ['Bravo Flight, training', ['shah', 'rowe', 'grant', 'boyd']], ['Bravo Flight, intelligence', ['wolfe', 'hicks']], ['Bravo Flight, mission systems', ['kemp', 'cross', 'frost', 'moss', 'bell']]];
  // 1330 to 1600 in minutes, and back
  const T0 = 810, T1 = 960, min = (hhmm) => Math.floor(hhmm / 100) * 60 + hhmm % 100, hh = (m) => String(Math.floor(m / 60)).padStart(2, '0') + String(Math.floor(m % 60)).padStart(2, '0');
  const left = (r, v) => { const c = CAN[r]; return !c || c.cap == null ? '' : c.unit === '$' ? '$' + v.toLocaleString() : `${v} ${c.unit === 'person' ? (v === 1 ? 'person' : 'people') : c.unit + (v === 1 ? '' : 's')}`; };
  const by = Object.fromEntries(GOAL.map((g) => [g.id, g]));
  const missing = (g, text) => g.say.filter((s) => !new RegExp(s[2], 'i').test(text));
  root.AFASOfficeData = { SYS, ROLE, CAN, GOAL, EVENT, BOARD, GROUP, T0, T1, min, hh, left, by, missing };
})(typeof window === 'undefined' ? globalThis : window);
