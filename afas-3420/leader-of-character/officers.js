/* The three made-up candidates for the 250th Cyberspace Operations Squadron. One file feeds both the slides (lesson.js)
 * and the printed board packages (packages/), so a change here changes both.
 * The 250th is made up (Captain Russell, 28 Dec 2026: the running story's squadron, so no real unit carries its problems). Every other
 * unit is real, checked against 16af.af.mil and dafhistory.af.mil so each one existed, under
 * that name and at that base, on those dates. Everything else is invented for class: the people (raters and reviewers too), the
 * numbers and the quotes. Keep it that way, and never paste text from a real evaluation, SURF or decoration in here.
 * All three work in the 67th Cyberspace Wing, so one wing commander ranked all of them out of the same 14.
 * pce is Cyberspace 200 and 300 at AFIT, placed by the FY27 course catalog: 200 as a captain with 6 to 8 years commissioned (13 class
 * days), 300 as a major or lieutenant colonel with 12 to 15 (8 class days).
 * Only the top 50% get a stratification (Captain Russell, 28 Dec 2026): anyone below it has strat and rater null, their OPB blocks read
 * THIS SECTION IS NOT USED, and nothing in their package gives a number.
 * Training follows the Cyberwarfare lesson: about 6 months at Keesler, then 3 months at Hurlburt Field for a 17SB (39 IOS) or
 * another year at Lackland for a 17SA (39 IOS Det 1). Price went through before UCT opened in 2010.
 * career: [from, to, duty title, short place, full place, short title, length of a school].
 * PFRA points come from pfra/pfra-scoring-data.json (Hayes and Cole score as 35 to 39, Price as 40 to 44).
 */
window.OFFICERS = {
  board: { unit: '250th Cyberspace Operations Squadron', short: '250 COS', base: 'JBSA-Lackland, Texas', date: '20 Jan 2027' },
  // made-up names, the same people wherever they come up
  hlr: ['ANDREA M. WHITLOCK', 'Col, USAF', 'Commander, 67th Cyberspace Wing'],
  // stripes across half a ribbon, mirrored: [color, width]
  ribbons: {
    MSM: { name: 'Meritorious Service Medal', half: [['#8c1d3f', 2], ['#fff', 4], ['#8c1d3f', 5]] },
    BSM: { name: 'Bronze Star Medal', half: [['#fff', 0.7], ['#c1272d', 9], ['#fff', 0.7], ['#1f3f93', 1.4]] },
    ASCOM: { name: 'Air and Space Commendation Medal', half: [['#f2c230', 2.6], ['#1f4f9e', 1.6], ['#f2c230', 3.6], ['#1f4f9e', 1], ['#f2c230', 0.7], ['#1f4f9e', 1.6]] },
    ASAM: { name: 'Air and Space Achievement Medal', half: [['#c9ccd2', 2.4], ['#24449a', 2.2], ['#c9ccd2', 0.8], ['#24449a', 0.8], ['#c9ccd2', 4.6]] },
  },
  list: [
    {
      id: 'hayes', last: 'Hayes', first: 'Daniel', mi: 'R', art: '../squadron/art/hayes-board.svg', sex: 'M', age: 39, he: 'he',
      job: 'Chief, Current Operations', org: '567th Cyberspace Operations Group', base: 'JBSA-Lackland, Texas', since: 'Jul 2024', afsc: '17S4A', source: 'AFROTC, 2010',
      strat: ['#1/14', 'Wing Lt Cols'], rater: '#1/4 Gp Lt Cols', deploy: 2, years: 16,
      dates: [['2d Lt', 2010.4], ['1st Lt', 2012.4], ['Capt', 2014.4], ['Maj', 2020.3], ['Lt Col', 2025.6]], ranks: ['May 2010', 'May 2012', 'May 2014', 'Apr 2020', 'Aug 2025'],
      edu: [['B.S.', 'Computer Engineering', 2010], ['M.S.', 'Cyber Operations, AFIT', 2016]],
      pme: [['Squadron Officer School', 'In residence', 2015], ['Air Command and Staff College', 'In residence', 2022], ['Air War College', 'Distance learning', 2025]],
      pce: [['Cyberspace 200', 'Feb 2017', 2017.1], ['Cyberspace 300', 'Feb 2023', 2023.1]],
      career: [
        [2010.5, 2011.0, 'Student, Undergraduate Cyber Training, 333d Training Squadron', 'Keesler', 'Keesler AFB, Mississippi', 'Tech school', '6 months'],
        [2011.0, 2012.0, 'Student, Offensive Cyber Operations, 39th Information Operations Squadron, Detachment 1', 'Lackland', 'JBSA-Lackland, Texas', 'Offensive training', '1 year'],
        [2012.0, 2014.6, 'Offensive Cyberspace Operator, 91st Network Warfare Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'Operator, 91 NWS'],
        [2014.6, 2016.3, 'Student, Air Force Institute of Technology', 'Wright-Patt', 'Wright-Patterson AFB, Ohio', 'AFIT', '19 months'],
        [2016.3, 2019.5, 'Flight Commander, 315th Cyberspace Operations Squadron', 'Fort Meade', 'Fort Meade, Maryland', 'Flight CC, 315 COS'],
        [2019.5, 2021.5, 'Director of Operations, 836th Cyberspace Operations Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'DO, 836 COS'],
        [2021.5, 2022.5, 'Student, Air Command and Staff College', 'Maxwell', 'Maxwell AFB, Alabama', 'ACSC', '10 months'],
        [2022.5, 2024.5, 'Branch Chief, Cyberspace Operations Division, HQ Air Force', 'Pentagon', 'The Pentagon, Washington, D.C.', 'Branch Chief, HAF'],
        [2024.5, 2027.1, 'Chief, Current Operations, 567th Cyberspace Operations Group', 'Lackland', 'JBSA-Lackland, Texas', 'Chief, Ops, 567 COG']],
      deps: [[2013.1, 2013.6, 'Al Udeid AB, Qatar', 'Feb to Aug 2013', 'Mission Lead'], [2018.0, 2018.5, 'Bagram Airfield, Afghanistan', 'Jan to Jul 2018', 'Detachment Commander']],
      decs: [['MSM', 1, '2024'], ['ASCOM', 1, '2019'], ['ASAM', 0, '2014']],
      pfra: { date: '14 Oct 2026', run: ['14:05', 49.5], push: [44, 14], sit: [52, 15], whtr: ['0.48', 20], total: 98.5, cat: 'Excellent', prev: [['6 Oct 2025', 96.0], ['2 Oct 2024', 97.4]] },
      family: 'Married 13 years. Two kids, 11 and 8.', next: 'Air War College in residence, then colonel and group command.', plan: 'Rebuild the mission planning process in the first 90 days.',
      letter: [
        ['Family', 'My wife, Erin, is a nurse practitioner, and we\'ve been married 13 years. Our son is 11 and our daughter is 8. They\'ve moved six times and have never complained about it. I haven\'t been home as much as I should have been, and I know it.'],
        ['Career', 'I want to command at every level the Air Force will let me. My next goals are Air War College in residence, colonel and a cyberspace operations group. I finished the distance program early so I\'d be ready.'],
        ['Health', 'I run at 0500 every day, including on the road. I\'ve scored above 95 on every fitness test since I was a captain.'],
        ['If I get the squadron', 'The 250th has the talent, but its processes are slow. In the first 90 days I\'d rebuild mission planning, set weekly numbers for every flight and get the squadron ready for the inspection. People do their best work on a winning team.']],
      quote: 'Results are how you take care of people.',
      by: ['MARCUS D. ELLERY', 'Col, USAF', 'Commander, 567th Cyberspace Operations Group'],
      opb: {
        desc: 'Leads 45 members who plan and direct cyberspace operations for 4 squadrons. Runs the group\'s 24-hour operations floor, builds the daily tasking order and advises the group commander on mission risk.',
        mission: 'Lt Col Hayes directed 212 cyberspace missions in support of 3 combatant commands with zero mission aborts. He cut the group\'s mission planning cycle from 10 days to 6, which opened 31 more mission windows and set the standard for the wing.',
        people: 'Lt Col Hayes set demanding standards for 45 members and met every operations goal. He rebuilt the crew schedule around mission demand and personally reviewed 100% of mission products before release.',
        resources: 'He managed a $6.2M operations budget with no findings. Lt Col Hayes retired 2 outdated planning tools and moved $480K to mission needs, ending the year with every requirement funded.',
        improve: 'He built an automated tasking tracker that removed 1,400 hours of manual work a year. Two sister groups adopted it. His inspection preparation plan earned a "highly effective" rating.',
        hlr: 'My #1 of 14 lieutenant colonels. No one in this wing gets more done. Send to Air War College in residence and give him a squadron now!' },
      cite: { medal: 'MSM', sub: '(FIRST OAK LEAF CLUSTER)', rank: 'MAJOR', kind: 'MERITORIOUS SERVICE', dates: '6 July 2022 to 28 June 2024', given: '12 June 2024', by: ['GREGORY P. HALVERSEN', 'Major General, USAF', 'Director, Cyberspace Operations'],
        text: 'Major Daniel R. Hayes distinguished himself by outstanding service as Branch Chief, Cyberspace Operations Division, Headquarters United States Air Force, the Pentagon, Washington, District of Columbia. During this period, Major Hayes led the budget defense for a 900 million dollar cyberspace weapon system portfolio, answering 140 congressional inquiries without a single late response. He wrote the staffing plan that moved 220 positions to the units that needed them most, and he rebuilt a stalled acquisition schedule, delivering a new mission platform 5 months early. Finally, he briefed senior leaders 60 times, and his analysis shaped the service\'s five-year plan for cyberspace forces. The singularly distinctive accomplishments of Major Hayes reflect great credit upon himself and the United States Air Force.' },
      say: ['We hit every goal we had. I\'m not sure Lt Col Hayes knows my name.', 'Four of us asked to move this year.'], sayShort: 'Hits every goal, but four people asked to leave',
      hid: 'Found an error in his own award package that made him look better, and sent it back before anyone else saw it.', hidShort: 'Corrected an award that made him look too good',
      bars: [92, 24, 96],
    },
    {
      id: 'cole', last: 'Cole', first: 'Garrett', mi: 'N', art: '../squadron/art/cole-board.svg', sex: 'M', age: 38, he: 'he',
      job: 'Director of Operations', org: '835th Cyberspace Operations Squadron', base: 'Scott AFB, Illinois', since: 'Jun 2024', afsc: '17S4B', source: 'AFROTC, 2010',
      strat: ['#4/14', 'Wing Lt Cols'], rater: '#2/4 Gp Lt Cols', deploy: 1, years: 16,
      dates: [['2d Lt', 2010.4], ['1st Lt', 2012.4], ['Capt', 2014.4], ['Maj', 2020.6], ['Lt Col', 2025.9]], ranks: ['May 2010', 'May 2012', 'May 2014', 'Aug 2020', 'Dec 2025'],
      edu: [['B.S.', 'Management Information Systems', 2010], ['M.A.', 'Organizational Leadership', 2018]],
      pme: [['Squadron Officer School', 'In residence', 2016], ['Air Command and Staff College', 'Distance learning', 2022]],
      pce: [['Cyberspace 200', 'Oct 2017', 2017.8], ['Cyberspace 300', 'Jun 2023', 2023.4]],
      career: [
        [2010.5, 2011.0, 'Student, Undergraduate Cyber Training, 333d Training Squadron', 'Keesler', 'Keesler AFB, Mississippi', 'Tech school', '6 months'],
        [2011.0, 2011.25, 'Student, Defensive Cyber Operations Host Analyst, 39th Information Operations Squadron', 'Hurlburt', 'Hurlburt Field, Florida', 'Defensive training', '3 months'],
        [2011.25, 2014.5, 'Host Analyst, 33d Network Warfare Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'Analyst, 33 NWS'],
        [2014.5, 2017.5, 'Flight Commander, 86th Communications Squadron', 'Ramstein', 'Ramstein AB, Germany', 'Flight CC, 86 CS'],
        [2017.5, 2020.5, 'Instructor and Flight Commander, 333d Training Squadron', 'Keesler', 'Keesler AFB, Mississippi', 'Instructor, 333 TRS'],
        [2020.5, 2022.5, 'Assistant Director of Operations, 837th Cyberspace Operations Squadron', 'Scott', 'Scott AFB, Illinois', 'Asst DO, 837 COS'],
        [2022.5, 2024.4, 'Branch Chief, Force Development, HQ Air Combat Command', 'Langley', 'JB Langley-Eustis, Virginia', 'Branch Chief, ACC'],
        [2024.4, 2027.1, 'Director of Operations, 835th Cyberspace Operations Squadron', 'Scott', 'Scott AFB, Illinois', 'DO, 835 COS']],
      deps: [[2015.7, 2016.2, 'Al Udeid AB, Qatar', 'Sep 2015 to Mar 2016', 'Network Defense Lead']],
      decs: [['MSM', 0, '2022'], ['ASCOM', 2, '2024'], ['ASAM', 1, '2014']],
      pfra: { date: '9 Sep 2026', run: ['14:52', 48], push: [40, 12], sit: [48, 13], whtr: ['0.51', 18], total: 91, cat: 'Excellent', prev: [['11 Sep 2025', 92.4], ['20 Aug 2024', 90.8]] },
      family: 'Mil-to-mil. His wife is a major who flies the KC-135. One son, 4.', next: 'Lead a squadron, then go back to teaching.', plan: 'Sit down with all 40 people in the first 90 days.',
      letter: [
        ['Family', 'My wife, Julia, is a major who flies the KC-135 here at Scott. We\'re mil-to-mil, so every move takes two assignment teams and some luck. Our son is 4. If I\'m picked, Julia will follow when he can, and we\'ve already talked about what a year apart would look like.'],
        ['Career', 'My favorite assignment was teaching new lieutenants at Keesler. I want to lead a squadron, then go back to the schoolhouse and help build the next group of cyber officers. I still owe myself Air War College.'],
        ['Health', 'I lift three days a week and run with the squadron on Fridays. It\'s also when I hear what\'s really going on.'],
        ['If I get the squadron', 'I\'d spend the first 90 days sitting down with all 40 people before I changed anything big. Half of the people who can leave this year are planning to, and I want to hear why from them.']],
      quote: 'If they know you\'ll show up for them, they\'ll show up for the mission.',
      by: ['MARCUS D. ELLERY', 'Col, USAF', 'Commander, 567th Cyberspace Operations Group'],
      opb: {
        desc: 'Second in charge of a 120-member squadron. Directs daily operations for 3 cyber protection teams that hunt for intruders on military networks, and answers for their training, readiness and a $2.1M budget.',
        mission: 'Lt Col Cole led 24 defensive missions for 4 combatant commands. His teams found and removed 9 intrusions and kept 3 deployed task forces connected during exercises and real-world operations.',
        people: 'Lt Col Cole turned the squadron into the place people ask to go. Reenlistment hit 91%, the best on base two years in a row. He mentored 4 officers who were picked for school and 6 members who promoted early.',
        resources: 'He stretched a $2.1M budget to fund 22 certifications and a break room built by volunteers. Lt Col Cole worked with the base to share training space and saved $85K in travel.',
        improve: 'Lt Col Cole rebuilt analyst training around small teams and shortened initial qualification by 3 weeks. His sponsor program for new arrivals was adopted by 5 units on base.',
        hlr: 'The commander every Airman hopes to work for. My #4 of 14 lieutenant colonels. Ready for squadron command, then Air War College!' },
      cite: { medal: 'MSM', sub: '', rank: 'MAJOR', kind: 'MERITORIOUS SERVICE', dates: '15 June 2020 to 10 June 2022', given: '24 May 2022', by: ['DIANE K. ROURKE', 'Colonel, USAF', 'Commander, 67th Cyberspace Wing'],
        text: 'Major Garrett N. Cole distinguished himself by outstanding service as Assistant Director of Operations, 837th Cyberspace Operations Squadron, 567th Cyberspace Operations Group, 67th Cyberspace Wing, Scott Air Force Base, Illinois. During this period, Major Cole led 90 members through the squadron\'s busiest two years on record, supporting 42 defensive missions while protecting time for training and family. When more Airmen than usual decided to leave, he met with every one of them, fixed the 12 problems they raised most, and convinced 19 of them to stay. He also built a family readiness team that supported 41 households during deployments and the pandemic. Finally, his instructor upgrade program doubled the number of qualified analyst trainers in 14 months. The singularly distinctive accomplishments of Major Cole reflect great credit upon himself and the United States Air Force.' },
      say: ['My mom got sick, and I was on a plane home that night.', 'I\'d follow Lt Col Cole anywhere.'], sayShort: 'People would follow him anywhere',
      hid: 'Signed off a training record that wasn\'t finished, so an Airman could make a deployment.', hidShort: 'Signed a training record that wasn\'t finished',
      bars: [26, 95, 78],
    },
    {
      id: 'price', last: 'Price', first: 'Owen', mi: 'T', art: '../squadron/art/price-board.svg', sex: 'M', age: 42, he: 'he',
      job: 'Chief, Training and Readiness', org: '867th Cyberspace Operations Group', base: 'Fort Meade, Maryland', since: 'Aug 2024', afsc: '17S4B', source: 'OTS, 2009 (prior SSgt)',
      strat: null, rater: null, deploy: 3, years: 22,
      dates: [['SSgt', 2007.8], ['2d Lt', 2009.7], ['1st Lt', 2011.7], ['Capt', 2013.7], ['Maj', 2019.9], ['Lt Col', 2025.8]], ranks: ['Sep 2009', 'Sep 2011', 'Sep 2013', 'Nov 2019', 'Oct 2025'],
      edu: [['B.S.', 'Information Technology', 2009], ['M.S.', 'Computer Science', 2017]],
      pme: [['Squadron Officer School', 'Distance learning', 2015], ['Air Command and Staff College', 'Distance learning', 2023]],
      pce: [['Cyberspace 200', 'Mar 2017', 2017.2], ['Cyberspace 300', 'Feb 2022', 2022.1]],
      career: [
        [2009.8, 2010.3, 'Student, Basic Communications Officer Training, 333d Training Squadron', 'Keesler', 'Keesler AFB, Mississippi', 'Tech school', '6 months'],
        [2010.3, 2013.4, 'Flight Commander, 34th Combat Communications Squadron', 'Tinker', 'Tinker AFB, Oklahoma', 'Flight CC, 34 CBCS'],
        [2013.4, 2013.65, 'Student, Defensive Cyber Operations Host Analyst, 39th Information Operations Squadron', 'Hurlburt', 'Hurlburt Field, Florida', 'Defensive training', '3 months'],
        [2013.65, 2016.5, 'Crew Commander, 33d Network Warfare Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'Crew CC, 33 NWS'],
        [2016.5, 2019.5, 'Flight Commander, 837th Cyberspace Operations Squadron', 'Scott', 'Scott AFB, Illinois', 'Flight CC, 837 COS'],
        [2019.5, 2022.5, 'Assistant Director of Operations, 341st Cyberspace Operations Squadron', 'Fort Meade', 'Fort Meade, Maryland', 'Asst DO, 341 COS'],
        [2022.5, 2024.6, 'Joint Cyberspace Planner, United States Cyber Command', 'Fort Meade', 'Fort Meade, Maryland', 'Planner, CYBERCOM'],
        [2024.6, 2027.1, 'Chief, Training and Readiness, 867th Cyberspace Operations Group', 'Fort Meade', 'Fort Meade, Maryland', 'Readiness, 867 COG']],
      deps: [[2012.1, 2012.7, 'Kandahar Airfield, Afghanistan', 'Feb to Sep 2012', 'Combat Comm Element Lead'], [2015.0, 2015.5, 'Bagram Airfield, Afghanistan', 'Jan to Jul 2015', 'Network Operations Chief'], [2018.2, 2018.7, 'Al Dhafra AB, United Arab Emirates', 'Mar to Sep 2018', 'Detachment Commander']],
      decs: [['BSM', 0, '2012'], ['ASCOM', 1, '2019'], ['ASAM', 1, '2008']],
      pfra: { date: '18 Nov 2026', run: ['18:20', 40], push: [33, 9.5], sit: [42, 11], whtr: ['0.52', 17], total: 77.5, cat: 'Satisfactory', prev: [['20 Nov 2025', 79.1], ['5 Nov 2024', 76.2]] },
      family: 'Divorced, shares custody of his daughter, who\'s 15.', next: 'Command a squadron and retire from it.', plan: 'Tell the inspectors, and the wing, where the squadron really is.',
      letter: [
        ['Family', 'I\'m divorced, and my ex-wife and I share custody of our daughter, who is 15. She and her mom live in San Antonio. Taking this squadron would put me 20 minutes from her for the first time since 2016. You should know that going in.'],
        ['Career', 'I enlisted at 19 and made staff sergeant before I went to OTS. I\'m not chasing colonel. I\'d like to command one squadron, do it right and retire from it.'],
        ['Health', 'I hurt my knee on my second deployment and I\'ve been working around it since. I pass, and I keep working at it.'],
        ['If I get the squadron', 'I\'d find out where the squadron really stands and tell the wing the truth, even if the numbers look worse for a while. You can\'t fix what you won\'t report.']],
      quote: 'Tell me the bad news first.',
      by: ['THOMAS J. BRANDVOLD', 'Col, USAF', 'Commander, 867th Cyberspace Operations Group'],
      opb: {
        desc: 'Leads 26 members responsible for crew training and readiness reporting across 4 squadrons. Manages the qualification of 380 operators and advises the group commander on readiness for tasked missions.',
        mission: 'Lt Col Price raised group readiness from 71% to 84% during the heaviest deployment year since the group stood up. He qualified 118 operators and filled 3 short-notice combatant command taskings.',
        people: 'Lt Col Price met with each of his 26 members every month. 5 of 6 eligible sergeants earned promotion, and 3 Airmen crossed into cyber after he coached them through the application.',
        resources: 'He ran a $1.4M training budget and gave back $60K he couldn\'t justify. Lt Col Price reworked the range schedule to share 400 hours with a joint partner.',
        improve: 'Lt Col Price found that 2 squadrons were counting expired qualifications and corrected the report to higher headquarters. He then rewrote the checklist so it can\'t happen again.',
        hlr: 'Solid, experienced officer with a deep combat communications background. Consider for squadron command.' },
      cite: { medal: 'BSM', sub: '', rank: 'FIRST LIEUTENANT', kind: 'MERITORIOUS ACHIEVEMENT', dates: '9 February 2012 to 4 September 2012', given: '30 October 2012', by: ['WALTER H. STRAND', 'Brigadier General, USAF', 'Commander, 451st Air Expeditionary Wing'],
        text: 'First Lieutenant Owen T. Price distinguished himself by meritorious achievement as Combat Communications Element Lead, Kandahar Airfield, Afghanistan, while engaged in ground operations against the enemy. During this period, Lieutenant Price led 14 Airmen who installed and defended communications at 6 forward operating locations. When a rocket attack cut the airfield\'s primary link and wounded 2 members of his team, he moved them to cover, gave first aid until medics arrived, and then restored service to the medical evacuation radio net in 38 minutes. His team completed 57 convoys without losing a member. The exemplary leadership, personal endeavor, and devotion to duty displayed by Lieutenant Price reflect great credit upon himself and the United States Air Force.' },
      say: ['You always get the truth, even when you won\'t like it.', 'Sat down with me an hour a week until I made tech sergeant.'], sayShort: 'Tells you the truth and makes time for you',
      hid: 'Reported a close friend, another lieutenant colonel, for padding a travel claim.', hidShort: 'Reported a close friend for a false travel claim',
      bars: [94, 90, 34],
    },
  ],
};
// one ribbon as an SVG string. The bronze oak leaf is the Ribbon Rack Builder's own (ribbon-rack/index.html, LEAF and leaf), so the
// two match; change it there first.
(function () {
  const LEAF = (() => { const a = -22 * Math.PI / 180, pts = [];
    for (let i = 0; i <= 72; i++) { const t = i / 72 * Math.PI * 2, lobe = 1 + 0.15 * Math.pow(Math.abs(Math.cos(t * 4.5)), 0.6); let x = 9.6 * Math.cos(t) * lobe, y = 6.6 * Math.sin(t) * lobe; if (Math.cos(t) < 0) { x *= 0.95; y *= 0.8; } pts.push((x * Math.cos(a) - y * Math.sin(a)).toFixed(2) + ' ' + (x * Math.sin(a) + y * Math.cos(a)).toFixed(2)); }
    return 'M' + pts.join('L') + 'Z'; })();
  const leaf = (x, g) => `<g transform="translate(${x} 15.4)"><path d="${LEAF}" transform="translate(.6 .9)" fill-opacity=".35"/><path d="M-8.6 3.8L-12.6 6.6" stroke="#3f1d0b" stroke-width="1.5" stroke-linecap="round"/><g fill="url(#${g})" stroke="#3f1d0b" stroke-width=".6"><circle cx="-12.4" cy="2.3" r="1.75"/><circle cx="-9.4" cy="7.6" r="1.75"/><path d="${LEAF}" stroke-linejoin="round"/></g>
    <g fill="none" stroke="#3f1d0b" stroke-linecap="round"><path d="M-8.4 3.6C-3 1.4 3 -1.4 8.6 -4.1" stroke-width=".7"/><path d="M-4.5 2L-5.6 -1.6M-.6 .3L-1.2 -3.6M3.3 -1.5L3.3 -5M-3 1.3L-1 5M1 -.5L3.4 3.4M5 -2.4L7.2 .6" stroke-width=".45" opacity=".85"/><path d="M-7 -1.2C-3 -4.4 2 -6.6 6.4 -6.8" stroke="#e0a274" stroke-width=".7" opacity=".7"/></g></g>`;
  let uid = 0;
  window.OFFICERS.ribbon = function (key, olc, w) {
    const h = this.ribbons[key].half, all = h.concat(h.slice().reverse()), t = all.reduce((a, s) => a + s[1], 0), g = 'olc' + uid++; let x = 0;
    return `<svg class="rb" viewBox="0 0 110 30" width="${w || 106}" role="img" aria-label="${this.ribbons[key].name}"><defs><linearGradient id="${g}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#e6a77a"/><stop offset=".45" stop-color="#a9653c"/><stop offset="1" stop-color="#5a2c15"/></linearGradient></defs>${all.map(([c, n]) => { const r = `<rect x="${(x / t * 110).toFixed(2)}" width="${(n / t * 110 + 0.4).toFixed(2)}" height="30" fill="${c}"/>`; x += n; return r; }).join('')}${Array.from({ length: olc || 0 }, (_, i) => leaf(55 - (25 + 13 * (olc - 1)) / 2 + 13.6 + i * 13, g)).join('')}</svg>`;
  };
})();
window.OFFICERS.dec = function ([k, olc]) { return this.ribbons[k].name + (olc ? ` with ${['', 'one oak leaf cluster', 'two oak leaf clusters'][olc]}` : ''); };
