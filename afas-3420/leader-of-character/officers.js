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
 * decs are the decorations a SURF lists: [ribbon, oak leaf clusters, last awarded, V or R device]. rack is the rest of the ribbon rack, in
 * the order AFPC lists them, each one earned by something in the career or deps above: [ribbon, clusters], or stars as '*'.
 * V is valor (the Bronze Star may carry it). R is hands-on remote effects since Jan 2016 (the commendation medal may, the Bronze Star may not).
 * PFRA points come from pfra/pfra-scoring-data.json (Hayes and Cole score as 35 to 39, Price as 40 to 44).
 */
window.OFFICERS = {
  board: { unit: '250th Cyberspace Operations Squadron', short: '250 COS', base: 'JBSA-Lackland, Texas', date: '20 Jan 2027' },
  // made-up names, the same people wherever they come up
  hlr: ['ANDREA M. WHITLOCK', 'Col, USAF', 'Commander, 67th Cyberspace Wing'],
  // stripes across half a ribbon, mirrored: [color, width]. Read from official ribbon art Captain Russell sent (28 Dec 2026), and from
  // Wikimedia Commons for the two GWOT medals, the National Defense Service Medal and the Afghanistan Campaign Medal. gold: worn in a gold frame.
  // what a typical cyberspace operations officer's career looks like. Public sources only: DoDI 1320.13 for promotion timing, and the
  // Air Force's cyber officer career brief at the 2021 Alamo AFCEA conference. The 17X TMF has its own chart, but it's CUI, so nothing here comes from it.
  path: [ // rank, insignia file, years of service, jobs, schools
    ['2d Lt', '2d-lt', 'Second Lieutenant<br>Years 0 to 2', 'Student, then crew member', 'Cyber training, 9 to 18 months'],
    ['1st Lt', '1st-lt', 'First Lieutenant<br>Years 2 to 4', 'Crew member, then crew commander', 'Mission training at the first unit'],
    ['Captain', 'capt', 'Years 4 to 10', 'Flight commander, instructor', 'Squadron Officer School, Cyber 200'],
    ['Major', 'maj', 'Years 10 to 16', 'Director of Operations, staff job', 'Air Command and Staff College, Cyber 300'],
    ['Lt Col', 'lt-col', 'Lieutenant Colonel<br>Years 16 to 22', 'Squadron commander, staff job', 'Air War College'],
    ['Colonel', 'col', 'Year 22 on', 'Group commander, senior staff', 'Joint and senior courses']],
  ribbons: {
    MSM: { name: 'Meritorious Service Medal', half: [['#8c1d3f', 2], ['#fff', 4], ['#8c1d3f', 5]] },
    BSM: { name: 'Bronze Star Medal', half: [['#fff', 0.7], ['#c1272d', 9], ['#fff', 0.7], ['#1f3f93', 1.4]] },
    ASCOM: { name: 'Air and Space Commendation Medal', half: [['#2d349c', 11.5], ['#efd84a', 69.5], ['#2d349c', 6], ['#efd84a', 12.5], ['#2d349c', 24]] },
    ASAM: { name: 'Air and Space Achievement Medal', half: [['#222d9a', 8.5], ['#eceeef', 5], ['#222d9a', 6.5], ['#eceeef', 4.5], ['#222d9a', 5.5], ['#eceeef', 5], ['#222d9a', 11], ['#eceeef', 43], ['#222d9a', 15], ['#eceeef', 5.5], ['#222d9a', 10.5], ['#eceeef', 2.8]] },
    JSCM: { name: 'Joint Service Commendation Medal', half: [['#7ba3cf', 40], ['#fff', 25], ['#3f7a48', 15.5], ['#fff', 25.5], ['#3f7a48', 17]] },
    JMUA: { name: 'Joint Meritorious Unit Award', gold: true, half: [['#94aece', 19], ['#e2b13a', 22], ['#94aece', 35], ['#fff', 22], ['#ab2f35', 11.5]] },
    MUA: { name: 'Meritorious Unit Award', half: [['#a93825', 15.5], ['#fff', 5.5], ['#a93825', 23], ['#fff', 40], ['#1f1977', 39]] },
    OUA: { name: 'Air and Space Outstanding Unit Award', half: [['#a93825', 20.5], ['#fff', 11], ['#1f1977', 69.5], ['#fff', 11], ['#a93825', 10]] },
    OEA: { name: 'Air and Space Organizational Excellence Award', half: [['#1f1977', 20.5], ['#fff', 11.5], ['#a93825', 69.5], ['#fff', 11], ['#1f1977', 10]] },
    GCM: { name: 'Air Force Good Conduct Medal', half: [['#b3bdc7', 30.5], ['#a93825', 12], ['#fff', 12.5], ['#1f1977', 12], ['#b3bdc7', 56.5]] },
    NDSM: { name: 'National Defense Service Medal', half: [['#ba0c2f', 348], ['#fff', 25], ['#012169', 25], ['#fff', 24], ['#ba0c2f', 24], ['#ffcd00', 100]] },
    ACM: { name: 'Afghanistan Campaign Medal', half: [['#64a70b', 62], ['#ba0c2f', 150], ['#111', 100], ['#fff', 172], ['#ba0c2f', 24], ['#fff', 24], ['#012169', 12]] },
    GWOTE: { name: 'Global War on Terrorism Expeditionary Medal', half: [['#7bafd4', 125], ['#012169', 75], ['#fff', 49], ['#012169', 74], ['#7bafd4', 50], ['#ffcd00', 49], ['#7bafd4', 49], ['#ba0c2f', 72]] },
    GWOTS: { name: 'Global War on Terrorism Service Medal', half: [['#012169', 125], ['#ffcd00', 100], ['#ba0c2f', 99], ['#012169', 50], ['#fff', 49], ['#012169', 122]] },
    MOV: { name: 'Military Outstanding Volunteer Service Medal', half: [['#8fb0d4', 17.5], ['#efca48', 22.5], ['#8fb0d4', 35], ['#477a30', 11], ['#efca48', 30], ['#477a30', 6]] },
    RCE: { name: 'Remote Combat Effects Campaign Medal', half: [['#1f2540', 55.5], ['#fff', 12.5], ['#4f82b2', 55.5]] },
    SHORT: { name: 'Overseas Ribbon, Short Tour', dash: true, half: [['#a5b5c9', 33], ['#eef0f1', 12], ['#a5b5c9', 11], ['#eef0f1', 11.5], ['#a5b5c9', 11], ['#eef0f1', 11], ['#2c30b0', 34]] },
    LONG: { name: 'Overseas Ribbon, Long Tour', half: [['#a5b5c9', 33], ['#eef0f1', 12], ['#a5b5c9', 11], ['#eef0f1', 11.5], ['#a5b5c9', 11], ['#eef0f1', 11], ['#2c30b0', 34.5]] },
    AFES: { name: 'Expeditionary Service Ribbon, gold border', gold: true, half: [['#6489b8', 5.5], ['#ab4430', 9.5], ['#efd24e', 23], ['#403fd0', 54], ['#e6e6e6', 12], ['#75a8fb', 18.5]] },
    LONGEV: { name: 'Longevity Service Award', half: [['#22227f', 17], ['#7697d6', 24.5], ['#22227f', 18.5], ['#7697d6', 25], ['#22227f', 38]] },
    PME: { name: 'NCO PME Graduate Ribbon', half: [['#ac2a2a', 31.5], ['#fff', 13], ['#ac2a2a', 48], ['#363194', 18.5], ['#ac2a2a', 12]] },
    SAE: { name: 'Small Arms Expert Marksmanship Ribbon', half: [['#b4b4b4', 44.5], ['#e2c440', 12.5], ['#33562a', 66.5]] },
    TRAIN: { name: 'Air and Space Training Ribbon', half: [['#1f1f74', 14], ['#f0d44f', 25.5], ['#1f1f74', 64.5], ['#ab3825', 19]] },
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
      decs: [['MSM', 1, '2024'], ['ASCOM', 1, '2019', 'R'], ['ASAM', 0, '2014']],
      rack: [['MUA', 1], ['OUA', 3], ['OEA'], ['NDSM'], ['ACM', '*'], ['GWOTE'], ['GWOTS'], ['RCE', '*'], ['AFES', 1], ['LONGEV', 3], ['SAE'], ['TRAIN']],
      pfra: { date: '14 Oct 2026', run: ['14:05', 49.5], push: [44, 14], sit: [52, 15], whtr: ['0.48', 20], total: 98.5, cat: 'Excellent', prev: [['6 Oct 2025', 96.0], ['2 Oct 2024', 97.4]] },
      family: 'Married 13 years. Two kids, 11 and 8.', next: 'Air War College in residence, then hope to make Colonel.', plan: 'Rebuild the mission planning process in the first 90 days.',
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
      say: ['We hit every goal we had. I\'m not sure Lt Col Hayes knows my name.', 'Four of us asked to move this year. Results are high but morale is low.'], sayShort: 'Hits every goal, but four people asked to leave',
      hid: 'Found an error in his own award package that made him look better, and corrected it on the spot.', hidShort: 'Corrected an award that made him look too good',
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
      rack: [['MUA'], ['OUA', 4], ['OEA'], ['NDSM'], ['GWOTE'], ['GWOTS'], ['MOV'], ['LONG'], ['AFES'], ['LONGEV', 3], ['TRAIN']],
      pfra: { date: '9 Sep 2026', run: ['14:52', 48], push: [40, 12], sit: [48, 13], whtr: ['0.51', 18], total: 91, cat: 'Excellent', prev: [['11 Sep 2025', 92.4], ['20 Aug 2024', 90.8]] },
      family: 'Mil-to-mil. His wife is a major who flies the KC-135. One son, 4.', next: 'Lead a squadron, then go back to teaching.', plan: 'Sit down with all 40 members of the unit in the first 90 days.',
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
      decs: [['BSM', 0, '2012', 'V'], ['JSCM', 0, '2024'], ['ASCOM', 1, '2019'], ['ASAM', 1, '2008']],
      rack: [['JMUA'], ['MUA'], ['OUA', 3], ['GCM'], ['NDSM'], ['ACM', '**'], ['GWOTE'], ['GWOTS'], ['RCE'], ['SHORT'], ['AFES', 2], ['LONGEV', 4], ['PME'], ['SAE'], ['TRAIN', 1]],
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
      cite: { medal: 'BSM', sub: 'WITH VALOR', rank: 'FIRST LIEUTENANT', kind: 'HEROISM', dates: '14 June 2012', given: '30 October 2012', by: ['WALTER H. STRAND', 'Brigadier General, USAF', 'Commander, 451st Air Expeditionary Wing'],
        text: 'First Lieutenant Owen T. Price distinguished himself by heroism as Combat Communications Element Lead, Kandahar Airfield, Afghanistan, while engaged in ground operations against the enemy on 14 June 2012. On that date, a rocket attack struck his team\'s position, wounded 2 of his Airmen and cut the airfield\'s primary communications link. With rockets still landing around him, Lieutenant Price left his bunker twice, carried both Airmen to cover and gave first aid until medics arrived. He then went back into the open and restored the medical evacuation radio net in 38 minutes, which brought in the helicopter that saved one of them. By his heroic actions and unselfish dedication to duty in the service of his country, Lieutenant Price reflected great credit upon himself and the United States Air Force.' },
      say: ['You always get the truth, even when you won\'t like it.', 'Sat down with me an hour a week until I made tech sergeant.'], sayShort: 'Tells you the truth and makes time for you',
      hid: 'His team missed 3 of its 5 goals last year. He reported every miss himself, but he hasn\'t fixed what\'s causing them.', hidShort: 'His team missed 3 of its 5 goals last year',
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
  const leaf = (x, g) => `<g transform="translate(${x} 15.4) scale(.88)"><path d="${LEAF}" transform="translate(.6 .9)" fill-opacity=".35"/><path d="M-8.6 3.8L-12.6 6.6" stroke="#3f1d0b" stroke-width="1.5" stroke-linecap="round"/><g fill="url(#${g})" stroke="#3f1d0b" stroke-width=".6"><circle cx="-12.4" cy="2.3" r="1.75"/><circle cx="-9.4" cy="7.6" r="1.75"/><path d="${LEAF}" stroke-linejoin="round"/></g>
    <g fill="none" stroke="#3f1d0b" stroke-linecap="round"><path d="M-8.4 3.6C-3 1.4 3 -1.4 8.6 -4.1" stroke-width=".7"/><path d="M-4.5 2L-5.6 -1.6M-.6 .3L-1.2 -3.6M3.3 -1.5L3.3 -5M-3 1.3L-1 5M1 -.5L3.4 3.4M5 -2.4L7.2 .6" stroke-width=".45" opacity=".85"/><path d="M-7 -1.2C-3 -4.4 2 -6.6 6.4 -6.8" stroke="#e0a274" stroke-width=".7" opacity=".7"/></g></g>`;
  // the V and R devices are bronze block letters (from the pictures Captain Russell sent), and a service star is a small bronze star
  const BLOCK = { V: 'M0 0H8.4V4.2H7L10 13.5 13 4.2H11.6V0H20V4.2H18.3L12.7 20H7.3L1.7 4.2H0z', R: 'M1 0H14.5L18.5 4V8.8L15.8 11.6 17.4 15.8H19V20H12.4L9.7 12.8H8V15.8H9.7V20H1V15.8H2.7V4.2H1zM8 4.2V8.8H12.2L13.2 7.9V5.1L12.2 4.2z' };
  const letter = (x, t, g) => `<g transform="translate(${x - 10} 5)"><path d="${BLOCK[t]}" transform="translate(.7 .9)" fill-opacity=".4"/><path d="${BLOCK[t]}" fill="url(#${g})" fill-rule="evenodd" stroke="#3f1d0b" stroke-width="1" stroke-linejoin="round"/></g>`;
  const star = (x, g) => `<path d="${'M' + Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 3.4 : 8.4; return (x + r * Math.cos(a)).toFixed(2) + ' ' + (15.4 + r * Math.sin(a)).toFixed(2); }).join('L') + 'Z'}" fill="url(#${g})" stroke="#3f1d0b" stroke-width=".7" stroke-linejoin="round"/>`;
  const NUM = ['', 'one', 'two', 'three', 'four'];
  let uid = 0;
  // devs: a number of oak leaf clusters, or '*' for each service star. dev: 'V' or 'R', worn to the wearer's right of the clusters.
  window.OFFICERS.ribbon = function (key, devs, w, dev) {
    const R = this.ribbons[key], H = R.half, all = [...H.slice(0, -1), [H[H.length - 1][0], H[H.length - 1][1] * 2], ...H.slice(0, -1).reverse()], t = all.reduce((a, s) => a + s[1], 0), g = 'olc' + uid++, stars = typeof devs === 'string' ? devs.length : 0, olc = stars ? 0 : devs || 0; let x = 0;
    const m = R.gold ? 5 : 0; // room for the frame
    const gap = olc > 3 ? 23 : olc > 2 ? 25 : 27, n = olc + (dev ? 1 : 0), x0 = 55 - (n - 1) * gap / 2;
    const on = stars ? Array.from({ length: stars }, (_, i) => star(55 + (i - (stars - 1) / 2) * 20, g)) : [...(dev ? [letter(x0, dev, g)] : []), ...Array.from({ length: olc }, (_, i) => leaf(x0 + (i + (dev ? 1 : 0)) * gap + 2, g))];
    return `<svg class="rb" data-r="${key}|${devs || ''}|${dev || ''}" viewBox="0 0 110 30" width="${w || 106}" role="img" aria-label="${this.dec([key, devs, '', dev])}"><defs><linearGradient id="${g}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="#e6a77a"/><stop offset=".45" stop-color="#a9653c"/><stop offset="1" stop-color="#5a2c15"/></linearGradient></defs>${all.map(([c, n]) => { const r = `<rect x="${(m + x / t * (110 - 2 * m)).toFixed(2)}" width="${(n / t * (110 - 2 * m) + 0.3).toFixed(2)}" height="30" fill="${c}"/>`; x += n; return r; }).join('')}${R.dash ? [45.4, 53.4, 61.4].map((a) => [2, 9.5, 17, 24.5].map((b) => `<rect x="${a}" y="${b}" width="3.2" height="4" fill="#fff"/>`).join('')).join('') : ''}${R.gold ? '<path d="M0 0H110V30H0zM5 4V26H105V4z" fill="#c9a23a" fill-rule="evenodd"/><path d="M2.5 2H107.5V28H2.5z" fill="none" stroke="#f0d680" stroke-width="1.4" stroke-dasharray="2.5 1.5"/><path d="M5 4H105V26H5z" fill="none" stroke="#7a5a12" stroke-width=".7"/>' : ''}${on.join('')}</svg>`;
  };
  window.OFFICERS.dec = function ([k, devs, , dev]) {
    const w = []; if (dev) w.push({ V: 'the V device', R: 'the R device' }[dev]);
    if (typeof devs === 'string' && devs) w.push(`${NUM[devs.length]} service star${devs.length > 1 ? 's' : ''}`); else if (devs) w.push(`${NUM[devs]} oak leaf cluster${devs > 1 ? 's' : ''}`);
    return this.ribbons[k].name + (w.length ? ' with ' + w.join(' and ') : '');
  };
  // the whole rack, four across like the blues, any short row on top and centered
  window.OFFICERS.all = (o) => o.decs.concat(o.rack.map(([k, d]) => [k, d]));
  window.OFFICERS.rackHTML = function (o, w) {
    const a = this.all(o), top = a.length % 4, rows = top ? [a.slice(0, top)] : []; for (let i = top; i < a.length; i += 4) rows.push(a.slice(i, i + 4));
    return `<div class="rack" role="group" aria-label="Lt Col ${o.last}'s ribbon rack, ${a.length} ribbons">${rows.map((r) => `<div>${r.map((d) => this.ribbon(d[0], d[1], w, d[3])).join('')}</div>`).join('')}</div>`;
  };

  // point at a ribbon (or tap it) and a small card says which one it is, what's on it and what it's for
  const WHY = {
    MSM: 'For outstanding service in a job, usually given to majors and above.', BSM: 'For heroism or outstanding service in a combat zone.', ASCOM: 'For great work over a whole assignment, or one very big act.', ASAM: 'For great work on a shorter job or a single project.', JSCM: 'For great work in a job that serves all the services together.',
    JMUA: 'The whole joint unit earned it.', MUA: 'The whole unit earned it for its work in combat operations.', OUA: 'The whole unit earned it by standing out from others like it.', OEA: 'The same idea as the Outstanding Unit Award, for staffs and headquarters.',
    GCM: 'For every three years of good conduct as an enlisted Airman.', NDSM: 'For serving while the country was at war or in a national emergency.', ACM: 'For serving in Afghanistan. Each star is a phase of the campaign.', GWOTE: 'For deploying overseas against terrorism.', GWOTS: 'For supporting the war on terrorism, from home or overseas.',
    MOV: 'For a lot of volunteer work in the community over the years.', RCE: 'For taking part in combat from far away, like through cyberspace.', SHORT: 'For finishing a short tour overseas, usually about a year.', LONG: 'For finishing a full-length tour overseas.', AFES: 'For a deployment. The gold border means it was in combat operations.',
    LONGEV: 'For every four years in uniform.', PME: 'For finishing a leadership school for enlisted Airmen.', SAE: 'For shooting expert with a rifle or pistol.', TRAIN: 'For finishing initial training. Prior enlisted officers earn it twice.' };
  let tip = null; const hide = () => { if (tip) tip.style.opacity = 0; };
  const show = (e) => {
    const r = e.target.closest && e.target.closest('.rb[data-r]'); if (!r) return hide();
    const [k, d, v] = r.dataset.r.split('|'), star = d[0] === '*', full = window.OFFICERS.dec([k, star ? d : +d, '', v]), [name, on] = full.split(/ with (?=the |one |two |three |four )/), n = star ? 0 : +d;
    if (!tip) { tip = document.createElement('div'); tip.className = 'rbtip'; tip.setAttribute('aria-hidden', 'true'); tip.style.cssText = 'position:fixed;z-index:9999;left:0;top:0;pointer-events:none;box-sizing:border-box;width:340px;max-width:calc(100vw - 16px);padding:12px 16px;border-radius:12px;background:#0a1428;color:#f4f1e8;border:2px solid #f1be48;box-shadow:0 10px 30px rgba(0,0,0,.5);text-align:left;font:600 17px/1.35 system-ui,Arial,sans-serif;transition:opacity .12s;opacity:0'; const st = document.createElement('style'); st.textContent = '@media print{.rbtip{display:none}}.rb[data-r]:hover{outline:2px solid #f1be48;outline-offset:1px;position:relative;z-index:1}'; document.head.appendChild(st); document.body.appendChild(tip); }
    tip.innerHTML = `<b style="display:block;font-size:19px">${name}</b>${on ? `<span style="display:block;color:#f1be48">With ${on}${n ? `, so earned ${['', 'twice', '3 times', '4 times', '5 times'][n]}` : ''}</span>` : ''}<span style="display:block;margin-top:4px">${WHY[k]}</span>`;
    const b = r.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, W = document.documentElement.clientWidth;
    tip.style.left = Math.max(8, Math.min(W - w - 8, b.left + b.width / 2 - w / 2)) + 'px'; tip.style.top = (b.top - h - 10 < 8 ? b.bottom + 10 : b.top - h - 10) + 'px'; tip.style.opacity = 1;
  };
  document.addEventListener('pointerover', show); document.addEventListener('scroll', hide, true); document.addEventListener('keydown', hide); document.documentElement.addEventListener('pointerleave', hide);
})();
