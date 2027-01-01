/* One Busy Afternoon at the 250th: who needs what, who can look it up, and who can say yes (Captain Russell, 31 Dec 2026; rebuilt 1 Jan 2027 so nobody
 * can finish a goal alone: every request has blanks, only other people can see the numbers that go in them, and a wrong one comes back).
 * office.js runs it on the big screen, office-phone.js draws the phones, and ../join/phone.js loads this file there.
 *
 *   SYS    the seven places to look things up: {name, get, rows: [[key, what, what it's called in a message, [[which one, shown, what it's called], ...]]]}
 *          A row's id is its key and its number (ps1 = the 1,100 watt power supply). Two rows that look alike are there on purpose: a question that leaves out
 *          which one gets the wrong number, or a question back. Every number is made up.
 *   ROLE   the 24 people cadets play, and the one place each can look things up. The six in CAN say yes or no instead.
 *   CAN    who says yes, what they have to give out, and how much of it (cap)
 *   GOAL   {id, who, goal, why, y: how the computer says why, to, big, due, at, need: [[blank, row id, before, after, the question to ask], ...]}
 *          why: only the person who has the goal sees it. big: the one that matters most to that approver, one each.
 *          Pike and Banks give out the number in the first blank (dollars, people). The others give out one a request.
 *   EVENT  what changes during the afternoon. row/to: a number changes, and only the people who can look it up are told. more: some of the people who say yes get more to give out.
 * Nobody here knows about the 12-hour shifts yet, so nothing in this file may mention them.
 */
(function (root) {
  'use strict';
  const T0 = 13 * 60 + 30, T1 = 16 * 60, min = (s) => +s.slice(0, 2) * 60 + +s.slice(2), hh = (m) => { m = Math.floor(m + 1e-6); return String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0'); };

  const SYS = {
    price: { name: 'Price List', get: 'what things cost', rows: [
      ['ps', 'Power supply', /power suppl/i, [['750 watt', '$265', /750/], ['1,100 watt', '$310', /1,?100/]]],
      ['map', 'Map software', /map/i, [['1 year', '$240', /(1|one|a)[ -]?year/i], ['3 years', '$610', /(3|three)[ -]?year/i]]],
      ['hs', 'Pair of headsets', /headset/i, [['Standard', '$60', /standard|regular|normal/i], ['Noise canceling', '$190', /nois|cancel/i]]],
      ['hd', 'Pair of hard drives', /drive/i, [['4 terabytes', '$180', /\b(4|four)/i], ['8 terabytes', '$330', /\b(8|eight)/i]]],
      ['gd', '30 student guides', /guide/i, [['Black and white', '$45', /black|white|b&w/i], ['Color', '$120', /colou?r/i]]],
      ['fr', '10 award frames', /frame/i, [['Plastic', '$55', /plastic/i], ['Wood', '$130', /wood/i]]],
      ['cb', 'Box of network cables', /cable/i, [['10 foot', '$75', /\b(10|ten)/i], ['25 foot', '$140', /\b(25|twenty)/i]]]] },
    crew: { name: 'Crew Schedule', get: 'when crews and servers are busy or free', rows: [
      ['s2', 'Server 2', /server ?(2|two)/i, [['Next mission', '11 Feb', /mission/i], ['Free tomorrow from', '1400', /free|open|down/i]]],
      ['s4', 'Server 4', /server ?(4|four)/i, [['Next mission', '10 Feb', /mission/i], ['Free tomorrow from', '1100', /free|open|down/i]]],
      ['ts', 'Tool server', /tool/i, [['Next mission', '12 Feb', /mission/i], ['Free tomorrow from', '0600', /free|open|down/i]]],
      ['is', 'Intel server', /intel/i, [['Next mission', '16 Feb', /mission/i], ['Free tomorrow from', '1500', /free|open|down/i]]],
      ['pn', 'Practice network', /practice|range/i, [['Next class uses it', '17 Feb', /class/i], ['Free tomorrow from', '1300', /free|open|down/i]]],
      ['nc', 'Night Crew', /night/i, [['Free tomorrow from', '0800', /free|off|open|available|practice/i], ['Briefing tonight', '1730', /brief/i]]],
      ['dc', 'Day Crew', /day crew/i, [['Free tomorrow from', '1630', /free|off|open|available|practice/i], ['Briefing tomorrow', '0630', /brief/i]]],
      ['na', 'New analysts', /new|analyst/i, [['Free tomorrow from', '1000', /free|off|open|available|practice/i], ['First test', '25 Feb', /test/i]]],
      ['re', 'A1C Reese', /reese/i, [['Next shift starts today', '1800', /shift|work|today|start/i], ['Next day off', '13 Feb', /day off/i]]]] },
    cal: { name: 'Base Calendar', get: 'what\'s happening on base, and when', rows: [
      ['tb', 'Threat briefing', /threat|briefing/i, [['For the group', '12 Feb', /group/i], ['For the squadron', '18 Feb', /squadron/i]]],
      ['po', 'Power outage', /outage|power/i, [['Building 12', '13 Feb', /12/], ['Building 15', '19 Feb', /15/]]],
      ['ac', 'Award ceremony', /ceremony/i, [['For the squadron', '19 Feb', /squadron|our/i], ['For the group', '26 Feb', /group/i]]],
      ['ab', 'Award board', /board/i, [['Airmen', '17 Feb', /airm[ae]n|webb|sra/i], ['NCOs', '24 Feb', /nco/i]]],
      ['rp', 'Reports due at the group', /report/i, [['Training', '15 Feb', /train/i], ['Money', '22 Feb', /money|budget/i]]],
      ['tr', 'Delivery truck tomorrow', /truck|deliver/i, [['Front door', '0930', /front/i], ['Loading dock', '1430', /dock|load/i]]],
      ['bs', 'Base storage tomorrow', /storage/i, [['Opens', '0800', /open/i], ['Closes', '1500', /clos/i]]],
      ['mv', 'Moving van tomorrow', /van|mov/i, [['Front office', '1000', /front|office/i], ['Bravo Flight', '1300', /bravo/i]]],
      ['ec', 'Equipment count tomorrow', /equipment|count/i, [['Floor 1', '0900', /floor ?(1|one)|first floor/i], ['Floor 2', '1030', /floor ?(2|two)|second floor/i]]],
      ['vi', 'Wing visitors tomorrow', /visit/i, [['Arrive', '1330', /arriv|here|come|start/i], ['Leave', '1600', /leav|end/i]]],
      ['sh', 'Airport shuttle today', /shuttle|airport/i, [['Next one', '1515', /next|first/i], ['Last one', '1715', /last/i]]]] },
    work: { name: 'Work Orders', get: 'how long a job takes, and how many people', rows: [
      ['sp', 'Security patch', /patch/i, [['Server 4', '2 hours', /server ?(4|four)/i], ['Server 5', '3 hours', /server ?(5|five)/i]]],
      ['tf', 'Tool server', /tool/i, [['Fix the search tool', '3 hours', /search/i], ['Fix the report tool', '5 hours', /report/i]]],
      ['pu', 'Practice network', /practice|range/i, [['Update', '4 hours', /updat/i], ['Rebuild', '9 hours', /rebuil/i]]],
      ['im', 'Intel server', /intel/i, [['Add memory', '1 hour', /memory/i], ['Move it', '6 hours', /move/i]]],
      ['ns', 'New servers', /new server|unload|install/i, [['Unload', '3 people', /unload/i], ['Install', '2 people', /install/i]]],
      ['bx', 'Boxes of records', /box|record/i, [['Move', '2 people', /mov/i], ['Shred', '1 person', /shred/i]]],
      ['dk', 'Bravo Flight\'s desks', /bravo|desk/i, [['Move', '3 people', /mov/i], ['Put together', '4 people', /put|build|together/i]]],
      ['ct', 'Equipment count', /equipment|count/i, [['Floor 1', '1 person', /floor ?(1|one)|first floor/i], ['Floor 2', '2 people', /floor ?(2|two)|second floor/i]]],
      ['bh', 'Broken headsets', /headset/i, [['Day Crew', '5', /day/i], ['Night Crew', '3', /night/i]]],
      ['wd', 'Desks to rewire', /wire|desk/i, [['Crew room', '12', /crew/i], ['Intel office', '6', /intel/i]]],
      ['cc', 'Computers to clean', /clean|email|virus|computer/i, [['Fake email', '4', /email/i], ['Old virus', '2', /virus/i]]]] },
    train: { name: 'Training Records', get: 'classes, practice hours and who\'s trained', rows: [
      ['nw', 'Network class starts', /network/i, [['Lackland', '15 Feb', /lackland/i], ['Hurlburt Field', '22 Feb', /hurlburt/i]]],
      ['ta', 'Threat analysis class starts', /threat/i, [['Online', '10 Feb', /online/i], ['In person', '16 Feb', /person/i]]],
      ['sv', 'Server class starts', /server/i, [['Beginner', '18 Feb', /begin/i], ['Advanced', '25 Feb', /advanc/i]]],
      ['ha', 'Host analysis class starts', /host/i, [['Beginner', '17 Feb', /begin/i], ['Advanced', '24 Feb', /advanc/i]]],
      ['an', 'New analyst course', /analyst|course/i, [['Starts', '17 Feb', /start|begin/i], ['Ends', '27 Feb', /end|finish|over/i]]],
      ['ph', 'Practice hours left', /hours|practice/i, [['Night Crew', '4 hours', /night/i], ['Day Crew', '1 hour', /day/i], ['New analysts', '3 hours', /analyst/i]]],
      ['pm', 'Practice mission takes', /mission|attacker|visitor/i, [['Newest attacker', '2 hours', /attack/i], ['Visitors', '1 hour', /visit/i]]],
      ['ck', 'New mission checklist', /checklist/i, [['People trained on it', '9', /trained|done|finished|know/i], ['Still need it', '8', /still|need|left/i]]],
      ['ys', 'Yearly security training', /security|yearly|overdue/i, [['People finished', '34', /finish|done|complet/i], ['People overdue', '6', /overdue|late|still|need/i]]]] },
    pers: { name: 'Personnel Records', get: 'leave, and how long people have been here', rows: [
      ['hu', 'A1C Hunt', /hunt/i, [['Dental exam due', '9 Feb', /dent/i], ['Leave ends', '14 Feb', /leave|back/i]]],
      ['ml', 'Months left at the squadron', /left|long|months/i, [['SSgt Frost', '16', /frost/i], ['SrA Lane', '14', /lane/i], ['SrA Snow', '22', /snow/i]]],
      ['mh', 'Months at the squadron so far', /far|been|long|months/i, [['SrA Webb', '19', /webb/i], ['SrA Park', '26', /park/i]]],
      ['pa', 'People assigned', /assigned|enlisted|officer|how many/i, [['Enlisted', '27', /enlist/i], ['Officers', '10', /officer/i]]],
      ['ol', 'People on leave', /on leave|leave/i, [['Today', '3', /today|now|right/i], ['Next week', '5', /next/i]]]] },
    threat: { name: 'Threat Log', get: 'attackers and fake emails', rows: [
      ['rn', 'Report number', /report|number|attacker/i, [['Newest attacker', '214', /newest|new|attack/i], ['Stolen passwords', '209', /password|stolen|checklist/i]]],
      ['fe', 'Fake emails', /email/i, [['This week', '31', /this|now|week/i], ['Last week', '12', /last/i]]]] },
  };
  const ROLE = { pike: '', reyes: '', banks: '', shah: '', boyd: '', cc: '',
    bell: 'price', dunn: 'price', mercer: 'crew', cruz: 'crew', quinn: 'crew', moss: 'cal', grant: 'cal', cross: 'cal', frost: 'work', kemp: 'work', ford: 'work', rowe: 'train', stone: 'train', shaw: 'train', wells: 'pers', vega: 'pers', wolfe: 'threat', hicks: 'threat' };

  const CAN = {
    pike: { what: 'Purchases', short: 'money', cap: 1000, have: (n) => '$' + n.toLocaleString('en-US'), job: 'You have $1,000 for the whole squadron. You\'ll be asked for about $1,500.' },
    reyes: { what: 'Shutdowns', short: 'shutdowns', cap: 2, have: (n) => `${n} shutdown${n === 1 ? '' : 's'}`, job: 'You can allow 2 shutdowns this week. You\'ll be asked for 4.' },
    banks: { what: 'People from Alpha Flight', short: 'people', cap: 5, have: (n) => `${n} ${n === 1 ? 'person' : 'people'}`, job: 'You can lend out 5 people tomorrow. You\'ll be asked for 10.' },
    shah: { what: 'Class seats', short: 'seats', cap: 2, have: (n) => `${n} seat${n === 1 ? '' : 's'}`, job: 'You have 2 class seats to give out. You\'ll be asked for 4.' },
    boyd: { what: 'Practice range time', short: 'range times', cap: 2, have: (n) => `${n} range time${n === 1 ? '' : 's'}`, job: 'The range has room for 2 groups tomorrow. You\'ll be asked for 4.' },
    cc: { what: 'The commander\'s signature', short: 'signatures', cap: 3, have: (n) => `${n} signature${n === 1 ? '' : 's'}`, job: 'You have time to sign 3 things before 1600. You\'ll be asked for 5.' },
  };

  const $ = (q, row) => ['What it costs', row, '$', '', q], F = (l, row, q) => [l, row, '', 'Feb', q], H = (row, q) => ['How long it takes', row, '', 'hours', q], PP = (row, q) => ['People it takes', row, '', 'people', q], N = (l, row, q, a) => [l, row, '', a || '', q];
  const GOAL = [
    { id: 'power', who: 'frost', to: 'pike', big: 1, goal: 'Buy an 1,100 watt power supply for Server 2', why: 'Server 2 is running on its last one. If it quits, the next mission stops.', y: 'Server 2 is on its last power supply. If it quits, we can\'t run the mission.', need: [$('How much is an 1,100 watt power supply?', 'ps1'), F('Next mission on Server 2', 's20', 'When\'s the next mission on Server 2?')] },
    { id: 'maps', who: 'hicks', to: 'pike', goal: 'Buy map software for 1 year', why: 'The free one quit working. Your analysts are drawing maps by hand.', y: 'The free one quit, so our analysts are drawing maps by hand.', need: [$('How much is map software for 1 year?', 'map0'), F('Next threat briefing for the group', 'tb0', 'When\'s the next threat briefing for the group?')] },
    { id: 'heads', who: 'shaw', to: 'pike', goal: 'Buy a pair of noise canceling headsets', why: 'The last crew test got stopped because nobody could hear.', y: 'We had to stop a crew test because they couldn\'t hear each other.', need: [$('How much is a pair of noise canceling headsets?', 'hs1'), N('Broken headsets on Day Crew', 'bh0', 'How many headsets are broken on Day Crew?')] },
    { id: 'drives', who: 'kemp', to: 'pike', goal: 'Buy a pair of 8 terabyte hard drives', why: 'The backup server is almost full, and you want a good backup before the power goes out in Building 12.', y: 'The backup server is almost full, and we need one more backup before the power outage.', need: [$('How much is a pair of 8 terabyte hard drives?', 'hd1'), F('Power outage in Building 12', 'po0', 'When does the power go out in Building 12?')] },
    { id: 'guides', who: 'grant', to: 'pike', goal: 'Print 30 student guides in color', why: 'The maps in them are hard to read in black and white.', y: 'The maps in them are hard to read in black and white.', need: [$('How much are 30 student guides in color?', 'gd1'), F('New analyst course starts', 'an0', 'When does the new analyst course start?')] },
    { id: 'frames', who: 'stone', to: 'pike', goal: 'Buy 10 wood award frames', why: 'They\'d look better than plastic at the ceremony.', y: 'They\'d look better than plastic at the ceremony.', need: [$('How much are 10 wood award frames?', 'fr1'), F('Award ceremony for the squadron', 'ac0', 'When\'s the squadron\'s award ceremony?')] },
    { id: 'cable', who: 'moss', to: 'pike', goal: 'Buy a box of 25 foot network cables', why: 'The short ones are taped across the floor, and people trip on them.', y: 'The short ones are taped across the floor and people keep tripping.', need: [$('How much is a box of 25 foot network cables?', 'cb1'), N('Desks to rewire in the crew room', 'wd0', 'How many desks need new wires in the crew room?')] },

    { id: 'patch', who: 'cross', to: 'reyes', big: 1, goal: 'Shut down Server 4 for a security patch', why: 'It has the same hole that let attackers into another base last week.', y: 'It has the same hole that let attackers into another base last week.', need: [H('sp0', 'How long does the security patch on Server 4 take?'), N('Server 4 is free tomorrow from', 's41', 'When is Server 4 free tomorrow?')] },
    { id: 'search', who: 'bell', to: 'reyes', goal: 'Shut down the tool server to fix the search tool', why: 'A search takes ten minutes now. It used to take one.', y: 'A search takes ten minutes now. It used to take one.', need: [H('tf0', 'How long will it take to fix the search tool on the tool server?'), N('Tool server is free tomorrow from', 'ts1', 'When is the tool server free tomorrow?')] },
    { id: 'pnet', who: 'boyd', to: 'reyes', goal: 'Shut down the practice network to update it', why: 'The old version crashes about once a week.', y: 'The old version crashes about once a week.', need: [H('pu0', 'How long does the practice network update take?'), N('Practice network is free tomorrow from', 'pn1', 'When is the practice network free tomorrow?')] },
    { id: 'mem', who: 'wolfe', to: 'reyes', goal: 'Shut down the intel server to add memory', why: 'Reports open slowly, and your analysts are tired of waiting.', y: 'Reports open slowly and our analysts are tired of waiting.', need: [H('im0', 'How long does it take to add memory to the intel server?'), N('Intel server is free tomorrow from', 'is1', 'When is the intel server free tomorrow?')] },

    { id: 'truck', who: 'dunn', to: 'banks', big: 1, goal: 'Get people to unload the new servers at the loading dock', why: 'The truck only waits an hour. If nobody\'s there, the servers go back and you wait until May.', y: 'The truck only waits an hour. If nobody\'s there, the servers go back until May.', need: [PP('ns0', 'How many people does it take to unload the new servers?'), N('Truck gets to the loading dock tomorrow at', 'tr1', 'What time does the truck get to the loading dock tomorrow?')] },
    { id: 'boxes', who: 'wells', to: 'banks', goal: 'Get people to move the boxes of records to base storage', why: 'They\'re taking up half the front office.', y: 'They\'re taking up half the front office.', need: [PP('bx0', 'How many people does it take to move the boxes of records?'), N('Base storage closes tomorrow at', 'bs1', 'What time does base storage close tomorrow?')] },
    { id: 'desks', who: 'shah', to: 'banks', goal: 'Get people to move Bravo Flight\'s desks', why: 'Six people are sharing three desks.', y: 'Six people are sharing three desks.', need: [PP('dk0', 'How many people does it take to move Bravo Flight\'s desks?'), N('Bravo Flight\'s moving van comes tomorrow at', 'mv1', 'What time does Bravo Flight\'s moving van come tomorrow?')] },
    { id: 'count', who: 'pike', to: 'banks', goal: 'Get people to count the equipment on Floor 2', why: 'You could do it alone, but it would take you all week.', y: 'I could do it alone, but it would take all week.', need: [PP('ct1', 'How many people does the equipment count on Floor 2 take?'), N('Floor 2 count starts tomorrow at', 'ec1', 'What time does the equipment count on Floor 2 start tomorrow?')] },

    { id: 'hunt', who: 'ford', to: 'shah', big: 1, goal: 'Get A1C Hunt into the network class at Hurlburt Field', why: 'Hunt can\'t work a mission alone without it, and the next one isn\'t until fall.', y: 'Hunt can\'t work a mission alone without it, and the next one isn\'t until fall.', need: [F('Class at Hurlburt Field starts', 'nw1', 'When does the network class at Hurlburt Field start?'), F('Hunt\'s leave ends', 'hu1', 'When does A1C Hunt\'s leave end?')] },
    { id: 'frostc', who: 'kemp', to: 'shah', goal: 'Get SSgt Frost into the advanced server class', why: 'Frost has asked twice, and has earned it.', y: 'Frost has asked twice, and has earned it.', need: [F('Advanced server class starts', 'sv1', 'When does the advanced server class start?'), N('Months Frost has left at the squadron', 'ml0', 'How many months does SSgt Frost have left here?')] },
    { id: 'lane', who: 'hicks', to: 'shah', goal: 'Get SrA Lane into the threat analysis class, in person', why: 'Lane already does good work. This would make it faster.', y: 'Lane already does good work. This would make it faster.', need: [F('In-person class starts', 'ta1', 'When does the in-person threat analysis class start?'), N('Months Lane has left at the squadron', 'ml1', 'How many months does SrA Lane have left here?')] },
    { id: 'snow', who: 'mercer', to: 'shah', goal: 'Get SrA Snow into the advanced host analysis class', why: 'Snow finished first in the beginner class.', y: 'Snow finished first in the beginner class.', need: [F('Advanced host analysis class starts', 'ha1', 'When does the advanced host analysis class start?'), N('Months Snow has left at the squadron', 'ml2', 'How many months does SrA Snow have left here?')] },

    { id: 'night', who: 'banks', to: 'boyd', big: 1, goal: 'Get range time for Night Crew', why: 'They get tested this week and have never practiced together. If they fail, they can\'t run missions.', y: 'They get tested this week and have never practiced together. If they fail, they can\'t run missions.', need: [['Practice hours they have left', 'ph0', '', 'hours', 'How many practice hours does Night Crew have left?'], N('Night Crew is free tomorrow from', 'nc0', 'When is Night Crew free tomorrow?')] },
    { id: 'newa', who: 'grant', to: 'boyd', goal: 'Get range time for the new analysts', why: 'It would be their first time on the range, and they\'re excited.', y: 'It would be their first time on the range, and they\'re excited.', need: [['Practice hours they have left', 'ph2', '', 'hours', 'How many practice hours do the new analysts have left?'], N('New analysts are free tomorrow from', 'na0', 'When are the new analysts free tomorrow?')] },
    { id: 'newest', who: 'mercer', to: 'boyd', goal: 'Get range time to practice against the newest attacker', why: 'Your crews have only read about this one.', y: 'Our crews have only read about this one.', need: [['How long it takes', 'pm0', '', 'hours', 'How long does the newest attacker practice mission take?'], N('Report number on the newest attacker', 'rn0', 'What\'s the report number on the newest attacker?')] },
    { id: 'visit', who: 'reyes', to: 'boyd', goal: 'Get range time to show visitors a practice mission', why: 'They\'re coming from the wing, and it beats another slideshow.', y: 'They\'re coming from the wing, and it beats another slideshow.', need: [['How long it takes', 'pm1', '', 'hour', 'How long does the practice mission for visitors take?'], N('Visitors arrive tomorrow at', 'vi0', 'What time do the visitors from the wing arrive tomorrow?')] },

    { id: 'reese', who: 'vega', to: 'cc', big: 1, due: '1530', goal: 'Get A1C Reese\'s emergency leave signed', why: 'Reese\'s mom is in the hospital, and Reese needs to fly home tonight.', y: 'Reese\'s mom is in the hospital, and Reese has to fly home tonight.', need: [N('Reese\'s next shift starts today at', 're0', 'What time does A1C Reese\'s next shift start today?'), N('Last shuttle to the airport leaves at', 'sh1', 'What time does the last shuttle to the airport leave today?')] },
    { id: 'trep', who: 'rowe', to: 'cc', goal: 'Get the training report signed', why: 'The group asks for it every month.', y: 'The group asks for it every month.', need: [N('Enlisted members assigned', 'pa0', 'How many enlisted members are assigned to the squadron?'), F('Training report is due at the group', 'rp0', 'When is the training report due at the group?')] },
    { id: 'webb', who: 'cruz', to: 'cc', goal: 'Get SrA Webb\'s award package signed', why: 'Webb trained three new people this year, and nobody told her to.', y: 'Webb trained three new people this year, and nobody told her to.', need: [N('Months Webb has been at the squadron', 'mh0', 'How many months has SrA Webb been at the squadron so far?'), F('Award board for Airmen', 'ab0', 'When does the award board for Airmen meet?')] },
    { id: 'fake', who: 'wolfe', to: 'cc', goal: 'Get a warning about the fake email signed', why: 'It looks like it came from your own help desk, and people are still opening it.', y: 'It looks like it came from our own help desk, and people are still opening it.', need: [N('Computers to clean after the fake email', 'cc0', 'How many computers need to be cleaned because of the fake email?'), N('Day Crew\'s briefing tomorrow', 'dc1', 'What time is Day Crew\'s briefing tomorrow?')] },
    { id: 'check', who: 'quinn', to: 'cc', goal: 'Get the new mission checklist signed', why: 'Crews are using two different checklists right now.', y: 'Crews are using two different checklists right now.', need: [N('People trained on it', 'ck0', 'How many people are trained on the new mission checklist?'), N('Report number on stolen passwords', 'rn1', 'What\'s the report number on stolen passwords?')] },

    { id: 'frank', who: 'cc', to: 'frank', at: '1420', due: '1545', goal: 'Answer Colonel Frank by 1545', why: 'He wants three numbers, and he wants them to be right.', y: 'Here you go, sir.', need: [N('People on leave today', 'ol0', 'How many people are on leave today?'), N('Fake emails this week', 'fe0', 'How many fake emails have we had this week?'), N('People overdue on yearly security training', 'ys1', 'How many people are overdue on yearly security training?')] },
  ];

  const EVENT = [
    { at: '1420', tell: 'cc', from: 'frank', text: 'I need three numbers by 1545: people on leave today, fake emails this week, and people overdue on security training.', big: 'Colonel Frank wants three numbers from the commander by 1545.' },
    { at: '1435', row: 's41', to: '1300', sys: 'crew', text: 'Server 4 is free tomorrow from 1300 now. It was 1100.', big: 'Something just changed on the Crew Schedule.' },
    { at: '1455', row: 'ps1', to: '$345', sys: 'price', text: 'An 1,100 watt power supply costs $345 now. It was $310.', big: 'Something just changed on the Price List.' },
    { at: '1505', more: [['pike', 300, 'The group gave you $300 more for purchases.'], ['reyes', 1, 'A mission got canceled. You can allow 1 more shutdown.'], ['banks', 2, 'Two dental appointments got canceled. You can lend out 2 more people.']], big: 'Ms. Pike, Maj Reyes and MSgt Banks just got more to give out. If they told you no, try again.' },
  ];

  // the big screen: the six who say yes, then everyone else by what they can look up
  const BOARD = ['pike', 'reyes', 'banks', 'shah', 'boyd', 'cc', 'bell', 'dunn', 'mercer', 'cruz', 'quinn', 'wells', 'moss', 'grant', 'cross', 'frost', 'kemp', 'ford', 'rowe', 'stone', 'shaw', 'vega', 'wolfe', 'hicks'];
  const GROUP = [['People who say yes', BOARD.slice(0, 6)], ...Object.keys(SYS).map((s) => [SYS[s].name, Object.keys(ROLE).filter((r) => ROLE[r] === s)])];

  const ROW = {}; Object.keys(SYS).forEach((s) => SYS[s].rows.forEach(([k, what, re, L]) => L.forEach((x, i) => { ROW[k + i] = { id: k + i, k, sys: s, what, re, which: x[0], v: x[1], ore: x[2] }; })));
  const by = {}; GOAL.forEach((g) => { by[g.id] = g; });
  const num = (s) => { const m = String(s == null ? '' : s).replace(/,/g, '').match(/\d+/); return m ? +m[0] : null; };
  const val = (id, t) => { const e = EVENT.find((x) => x.row === id); return e && t >= min(e.at) ? e.to : ROW[id].v; };   // what that line says at minute t
  const right = (g, i, t) => num(val(g.need[i][1], t)), amt = (g, v) => (g.to === 'pike' || g.to === 'banks' ? num(v[0]) || 0 : 1);
  const show = (g, i, v) => { const n = g.need[i]; return /^\$/.test(n[2]) ? '$' + v : v + (n[3] ? ' ' + n[3] : ''); };
  const who = (s) => Object.keys(ROLE).filter((r) => ROLE[r] === s);
  // what a message is asking for, in one place to look: the line it names, or the lines it could mean
  const find = (text, s, k) => { const R = Object.values(ROW).filter((x) => x.sys === s), hit = [...new Set(R.filter((x) => x.re.test(text)).map((x) => x.k))], K = hit.length ? hit : k ? [k] : [];
    const a = R.filter((x) => K.includes(x.k) && x.ore.test(text)); if (a.length) { const best = a.filter((x) => a.length === 1 || x.k === a[0].k); return { one: best.length === 1 ? best[0] : null, of: best }; } return { one: null, of: K.length ? R.filter((x) => x.k === K[0]) : [] }; };
  const say = (r, t) => `${r.what}, ${/^[A-Z][a-z]/.test(r.which) && !/^(SrA|SSgt|Night|Day|Building|Server|Bravo|Floor|Lackland|Hurlburt|NCO)/.test(r.which) ? r.which.charAt(0).toLowerCase() + r.which.slice(1) : r.which}: ${val(r.id, t)}`;

  root.AFASOfficeData = { SYS, ROLE, CAN, GOAL, EVENT, BOARD, GROUP, ROW, T0, T1, min, hh, by, num, val, right, amt, show, who, find, say };
})(typeof window !== 'undefined' ? window : globalThis);
