/* The three made-up candidates for the 999th Cyberspace Operations Squadron. One file feeds both the slides (lesson.js)
 * and the printed board packages (packages/), so a change here changes both.
 * Everything here is invented for class: the people, the 990 series units, the numbers and the quotes. Keep it that way,
 * and never paste text from a real evaluation, SURF or decoration in here.
 * PFRA points come from pfra/pfra-scoring-data.json (Harlow and Okafor score as 35 to 39, Pruitt as 40 to 44).
 */
window.OFFICERS = {
  board: { unit: '999th Cyberspace Operations Squadron', short: '999 COS', base: 'JBSA-Lackland, Texas', date: '20 Jan 2027' },
  // stripes across half a ribbon, mirrored: [color, width]
  ribbons: {
    MSM: { name: 'Meritorious Service Medal', half: [['#8c1d3f', 2], ['#fff', 4], ['#8c1d3f', 5]] },
    BSM: { name: 'Bronze Star Medal', half: [['#fff', 0.7], ['#c1272d', 9], ['#fff', 0.7], ['#1f3f93', 1.4]] },
    ASCOM: { name: 'Air and Space Commendation Medal', half: [['#f2c230', 2.6], ['#1f4f9e', 1.6], ['#f2c230', 3.6], ['#1f4f9e', 1], ['#f2c230', 0.7], ['#1f4f9e', 1.6]] },
    ASAM: { name: 'Air and Space Achievement Medal', half: [['#c9ccd2', 2.4], ['#24449a', 2.2], ['#c9ccd2', 0.8], ['#24449a', 0.8], ['#c9ccd2', 4.6]] },
  },
  list: [
    {
      id: 'harlow', last: 'Harlow', first: 'Daniel', mi: 'R', art: 'art/harlow.svg', sex: 'M', age: 39, he: 'he',
      job: 'Chief, Current Operations', org: '990th Cyberspace Operations Group', base: 'JBSA-Lackland, Texas', since: 'Jul 2024', afsc: '17S4A', source: 'AFROTC, 2010',
      strat: ['#1/14', 'Wing Lt Cols'], rater: '#1/4 Gp Lt Cols', deploy: 2, years: 16,
      dates: [['2d Lt', 2010.4], ['1st Lt', 2012.4], ['Capt', 2014.4], ['Maj', 2020.3], ['Lt Col', 2025.6]], ranks: ['May 2010', 'May 2012', 'May 2014', 'Apr 2020', 'Aug 2025'],
      edu: [['B.S.', 'Computer Engineering', 2010], ['M.S.', 'Cyber Operations, AFIT', 2016]],
      pme: [['Squadron Officer School', 'In residence', 2015], ['Air Command and Staff College', 'In residence', 2022], ['Air War College', 'Distance learning', 2025]],
      career: [
        [2010.5, 2011.5, 'Student, Undergraduate Cyber Training', 'Keesler', 'Keesler AFB, Mississippi', 'Student'],
        [2011.5, 2014.5, 'Crew Commander, 991st Network Warfare Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'Crew Commander'],
        [2014.5, 2016.4, 'Student, Air Force Institute of Technology', 'Wright-Patt', 'Wright-Patterson AFB, Ohio', 'AFIT'],
        [2016.4, 2019.5, 'Flight Commander, 992d Cyberspace Operations Squadron', 'Fort Meade', 'Fort Meade, Maryland', 'Flight Commander'],
        [2019.5, 2021.5, 'Assistant Director of Operations, 993d Cyberspace Operations Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'Asst DO'],
        [2021.5, 2022.5, 'Student, Air Command and Staff College', 'Maxwell', 'Maxwell AFB, Alabama', 'ACSC'],
        [2022.5, 2024.5, 'Branch Chief, Cyberspace Operations Division, HQ Air Force', 'Pentagon', 'The Pentagon, Washington, D.C.', 'Branch Chief'],
        [2024.5, 2027.1, 'Chief, Current Operations, 990th Cyberspace Operations Group', 'Lackland', 'JBSA-Lackland, Texas', 'Chief, Current Ops']],
      deps: [[2013.1, 2013.6, 'Al Udeid AB, Qatar', 'Feb to Aug 2013', 'Mission Lead'], [2018.0, 2018.5, 'Bagram Airfield, Afghanistan', 'Jan to Jul 2018', 'Detachment Commander']],
      decs: [['MSM', 1, '2024'], ['ASCOM', 1, '2019'], ['ASAM', 0, '2014']],
      pfra: { date: '14 Oct 2026', run: ['14:05', 49.5], push: [44, 14], sit: [52, 15], whtr: ['0.48', 20], total: 98.5, cat: 'Excellent', prev: [['6 Oct 2025', 96.0], ['2 Oct 2024', 97.4]] },
      family: 'Married 13 years. Two kids, 11 and 8.', next: 'Air War College in residence, then colonel and group command.', plan: 'Rebuild the mission planning process in the first 90 days.',
      letter: [
        ['Family', 'My wife, Erin, is a nurse practitioner, and we\'ve been married 13 years. Our son is 11 and our daughter is 8. They\'ve moved six times and have never complained about it. I haven\'t been home as much as I should have been, and I know it.'],
        ['Career', 'I want to command at every level the Air Force will let me. My next goals are Air War College in residence, colonel and a cyberspace operations group. I finished the distance program early so I\'d be ready.'],
        ['Health', 'I run at 0500 every day, including on the road. I\'ve scored above 95 on every fitness test since I was a captain.'],
        ['If I get the squadron', 'The 999th has the talent, but its processes are slow. In the first 90 days I\'d rebuild mission planning, set weekly numbers for every flight and get the squadron ready for the inspection. People do their best work on a winning team.']],
      quote: 'Results are how you take care of people.',
      opb: {
        desc: 'Leads 45 members who plan and direct cyberspace operations for 5 squadrons. Runs the group\'s 24-hour operations floor, builds the daily tasking order and advises the group commander on mission risk.',
        mission: 'Lt Col Harlow directed 212 cyberspace missions in support of 3 combatant commands with zero mission aborts. He cut the group\'s mission planning cycle from 10 days to 6, which opened 31 more mission windows and set the standard for the wing.',
        people: 'Lt Col Harlow set demanding standards for 45 members and met every operations goal. He rebuilt the crew schedule around mission demand and personally reviewed 100% of mission products before release.',
        resources: 'He managed a $6.2M operations budget with no findings. Lt Col Harlow retired 2 outdated planning tools and moved $480K to mission needs, ending the year with every requirement funded.',
        improve: 'He built an automated tasking tracker that removed 1,400 hours of manual work a year. Two sister groups adopted it. His inspection preparation plan earned a "highly effective" rating.',
        hlr: 'My #1 of 14 lieutenant colonels. No one in this wing gets more done. Send to Air War College in residence and give him a squadron now!' },
      cite: { medal: 'MSM', sub: '(FIRST OAK LEAF CLUSTER)', rank: 'MAJOR', kind: 'MERITORIOUS SERVICE', dates: '6 July 2022 to 28 June 2024', given: '12 June 2024',
        text: 'Major Daniel R. Harlow distinguished himself by outstanding service as Branch Chief, Cyberspace Operations Division, Headquarters United States Air Force, the Pentagon, Washington, District of Columbia. During this period, Major Harlow led the budget defense for a 900 million dollar cyberspace weapon system portfolio, answering 140 congressional inquiries without a single late response. He wrote the staffing plan that moved 220 positions to the units that needed them most, and he rebuilt a stalled acquisition schedule, delivering a new mission platform 5 months early. Finally, he briefed senior leaders 60 times, and his analysis shaped the service\'s five-year plan for cyberspace forces. The singularly distinctive accomplishments of Major Harlow reflect great credit upon himself and the United States Air Force.' },
      say: ['We hit every goal we had. I\'m not sure Lt Col Harlow knows my name.', 'Four of us asked to move this year.'], sayShort: 'Hits every goal, but four people asked to leave',
      hid: 'Found an error in his own award package that made him look better, and sent it back before anyone else saw it.', hidShort: 'Corrected an award that made him look too good',
      bars: [92, 24, 96],
    },
    {
      id: 'okafor', last: 'Okafor', first: 'Grace', mi: 'N', art: 'art/okafor.svg', sex: 'F', age: 38, he: 'she',
      job: 'Commander, Detachment 1', org: '995th Cyberspace Operations Squadron', base: 'Hurlburt Field, Florida', since: 'Jun 2024', afsc: '17S4B', source: 'AFROTC, 2010',
      strat: ['#4/16', 'Wing Lt Cols'], rater: '#1/3 Gp Det CCs', deploy: 1, years: 16,
      dates: [['2d Lt', 2010.4], ['1st Lt', 2012.4], ['Capt', 2014.4], ['Maj', 2020.6], ['Lt Col', 2025.9]], ranks: ['May 2010', 'May 2012', 'May 2014', 'Aug 2020', 'Dec 2025'],
      edu: [['B.S.', 'Management Information Systems', 2010], ['M.A.', 'Organizational Leadership', 2018]],
      pme: [['Squadron Officer School', 'In residence', 2016], ['Air Command and Staff College', 'Distance learning', 2022]],
      career: [
        [2010.6, 2011.5, 'Student, Undergraduate Cyber Training', 'Keesler', 'Keesler AFB, Mississippi', 'Student'],
        [2011.5, 2014.5, 'Deputy Flight Commander, 994th Communications Squadron', 'Ramstein', 'Ramstein AB, Germany', 'Deputy Flight CC'],
        [2014.5, 2017.5, 'Crew Commander, 993d Cyberspace Operations Squadron', 'Lackland', 'JBSA-Lackland, Texas', 'Crew Commander'],
        [2017.5, 2020.5, 'Instructor and Flight Commander, 998th Training Squadron', 'Keesler', 'Keesler AFB, Mississippi', 'Instructor, Flight CC'],
        [2020.5, 2022.5, 'Assistant Director of Operations, 995th Cyberspace Operations Squadron', 'Hurlburt', 'Hurlburt Field, Florida', 'Asst DO'],
        [2022.5, 2024.4, 'Branch Chief, Force Development, HQ Air Combat Command', 'Langley', 'JB Langley-Eustis, Virginia', 'Branch Chief'],
        [2024.4, 2027.1, 'Commander, Detachment 1, 995th Cyberspace Operations Squadron', 'Hurlburt', 'Hurlburt Field, Florida', 'Detachment CC']],
      deps: [[2015.7, 2016.2, 'Al Udeid AB, Qatar', 'Sep 2015 to Mar 2016', 'Crew Commander']],
      decs: [['MSM', 0, '2022'], ['ASCOM', 2, '2024'], ['ASAM', 1, '2014']],
      pfra: { date: '9 Sep 2026', run: ['17:40', 48], push: [30, 12], sit: [39, 13], whtr: ['0.51', 18], total: 91, cat: 'Excellent', prev: [['11 Sep 2025', 92.4], ['20 Aug 2024', 90.8]] },
      family: 'Mil-to-mil. Her husband is a major who flies the AC-130J. One son, 4.', next: 'Lead a squadron, then go back to teaching.', plan: 'Sit down with all 140 people in the first 90 days.',
      letter: [
        ['Family', 'My husband, James, is a major who flies the AC-130J here at Hurlburt. We\'re mil-to-mil, so every move takes two assignment teams and some luck. Our son is 4. If I\'m picked, James will follow when he can, and we\'ve already talked about what a year apart would look like.'],
        ['Career', 'My favorite assignment was teaching new lieutenants at Keesler. I want to lead a squadron, then go back to the schoolhouse and help build the next group of cyber officers. I still owe myself Air War College.'],
        ['Health', 'I lift three days a week and run with my detachment on Fridays. It\'s also when I hear what\'s really going on.'],
        ['If I get the squadron', 'I\'d spend the first 90 days sitting down with all 140 people before I changed anything big. Half of the people who can leave this year are planning to, and I want to hear why from them.']],
      quote: 'If they know you\'ll show up for them, they\'ll show up for the mission.',
      opb: {
        desc: 'Commands a 38-member detachment that defends special operations networks around the clock. Responsible for the training, welfare and readiness of 6 mission crews and a $2.1M budget.',
        mission: 'Lt Col Okafor led 74 defensive missions for special operations forces across 4 theaters. Her crews found and removed 9 intrusions and kept 3 deployed task forces connected during exercises and real-world operations.',
        people: 'Lt Col Okafor turned her detachment into the place people ask to go. Reenlistment hit 91%, the best on base two years in a row. She mentored 4 officers who were picked for school and 6 members who promoted early.',
        resources: 'She stretched a $2.1M budget to fund 22 certifications and a crew rest area built by volunteers. Lt Col Okafor worked with the base to share training space and saved $85K in travel.',
        improve: 'Lt Col Okafor rebuilt crew training around small teams and shortened initial qualification by 3 weeks. Her sponsor program for new arrivals was adopted by 5 units on base.',
        hlr: 'The commander every Airman hopes to work for. My #4 of 16 lieutenant colonels. Ready for squadron command, then Air War College!' },
      cite: { medal: 'MSM', sub: '', rank: 'MAJOR', kind: 'MERITORIOUS SERVICE', dates: '15 June 2020 to 10 June 2022', given: '24 May 2022',
        text: 'Major Grace N. Okafor distinguished herself by outstanding service as Assistant Director of Operations, 995th Cyberspace Operations Squadron, Hurlburt Field, Florida. During this period, Major Okafor led 90 members through the squadron\'s busiest two years on record, supporting 160 defensive missions while protecting time for training and family. When the unit faced its highest losses in a decade, she met with every member who planned to leave, fixed the 12 problems they raised most, and convinced 19 of them to stay. She also built a family readiness team that supported 41 households during deployments and a hurricane evacuation. Finally, her instructor upgrade program doubled the number of qualified crew trainers in 14 months. The singularly distinctive accomplishments of Major Okafor reflect great credit upon herself and the United States Air Force.' },
      say: ['My mom got sick, and I was on a plane home that night.', 'I\'d follow Lt Col Okafor anywhere.'], sayShort: 'People would follow her anywhere',
      hid: 'Signed off a training record that wasn\'t finished, so an Airman could make a deployment.', hidShort: 'Signed a training record that wasn\'t finished',
      bars: [26, 95, 78],
    },
    {
      id: 'pruitt', last: 'Pruitt', first: 'Owen', mi: 'T', art: 'art/pruitt.svg', sex: 'M', age: 42, he: 'he',
      job: 'Chief, Training and Readiness', org: '996th Cyberspace Operations Group', base: 'Fort Meade, Maryland', since: 'Aug 2024', afsc: '17S4A', source: 'OTS, 2009 (prior SSgt)',
      strat: ['#9/12', 'Wing Lt Cols'], rater: '#3/4 Gp Lt Cols', deploy: 3, years: 22,
      dates: [['SSgt', 2007.8], ['2d Lt', 2009.7], ['1st Lt', 2011.7], ['Capt', 2013.7], ['Maj', 2019.9], ['Lt Col', 2025.8]], ranks: ['Sep 2009', 'Sep 2011', 'Sep 2013', 'Nov 2019', 'Oct 2025'],
      edu: [['B.S.', 'Information Technology', 2009], ['M.S.', 'Computer Science', 2017]],
      pme: [['Squadron Officer School', 'Distance learning', 2015], ['Air Command and Staff College', 'Distance learning', 2023]],
      career: [
        [2009.7, 2010.5, 'Student, Undergraduate Cyber Training', 'Keesler', 'Keesler AFB, Mississippi', 'Student'],
        [2010.5, 2013.5, 'Flight Commander, 997th Combat Communications Squadron', 'Tinker', 'Tinker AFB, Oklahoma', 'Combat Comm Flight CC'],
        [2013.5, 2016.5, 'Crew Commander, 992d Cyberspace Operations Squadron', 'Fort Meade', 'Fort Meade, Maryland', 'Crew Commander'],
        [2016.5, 2019.5, 'Flight Commander, 989th Combat Communications Squadron', 'Robins', 'Robins AFB, Georgia', 'Flight Commander'],
        [2019.5, 2022.5, 'Assistant Director of Operations, 992d Cyberspace Operations Squadron', 'Fort Meade', 'Fort Meade, Maryland', 'Asst DO'],
        [2022.5, 2024.6, 'Joint Cyberspace Planner, United States Cyber Command', 'USCYBERCOM', 'Fort Meade, Maryland', 'Joint Planner'],
        [2024.6, 2027.1, 'Chief, Training and Readiness, 996th Cyberspace Operations Group', 'Fort Meade', 'Fort Meade, Maryland', 'Chief, Readiness']],
      deps: [[2012.1, 2012.7, 'Kandahar Airfield, Afghanistan', 'Feb to Sep 2012', 'Combat Comm Element Lead'], [2015.0, 2015.5, 'Bagram Airfield, Afghanistan', 'Jan to Jul 2015', 'Network Operations Chief'], [2018.2, 2018.7, 'Al Dhafra AB, United Arab Emirates', 'Mar to Sep 2018', 'Detachment Commander']],
      decs: [['BSM', 0, '2012'], ['ASCOM', 1, '2019'], ['ASAM', 1, '2008']],
      pfra: { date: '18 Nov 2026', run: ['18:20', 40], push: [33, 9.5], sit: [42, 11], whtr: ['0.52', 17], total: 77.5, cat: 'Satisfactory', prev: [['20 Nov 2025', 79.1], ['5 Nov 2024', 76.2]] },
      family: 'Divorced, shares custody of his daughter, who\'s 15.', next: 'Command a squadron and retire from it.', plan: 'Tell the inspectors, and the wing, where the squadron really is.',
      letter: [
        ['Family', 'I\'m divorced, and my ex-wife and I share custody of our daughter, who is 15. She and her mom live in San Antonio. Taking this squadron would put me 20 minutes from her for the first time in five years. You should know that going in.'],
        ['Career', 'I enlisted at 19 and made staff sergeant before I went to OTS. I\'m not chasing colonel. I\'d like to command one squadron, do it right and retire from it.'],
        ['Health', 'I hurt my knee on my second deployment and I\'ve been working around it since. I pass, and I keep working at it.'],
        ['If I get the squadron', 'I\'d find out where the squadron really stands and tell the wing the truth, even if the numbers look worse for a while. You can\'t fix what you won\'t report.']],
      quote: 'Tell me the bad news first.',
      opb: {
        desc: 'Leads 26 members responsible for crew training and readiness reporting across 4 squadrons. Manages the qualification of 380 operators and advises the group commander on readiness for tasked missions.',
        mission: 'Lt Col Pruitt raised group readiness from 71% to 84% during the heaviest deployment year since the group stood up. He qualified 118 operators and filled 3 short-notice combatant command taskings.',
        people: 'Lt Col Pruitt met with each of his 26 members every month. 5 of 6 eligible sergeants earned promotion, and 3 Airmen crossed into cyber after he coached them through the application.',
        resources: 'He ran a $1.4M training budget and gave back $60K he couldn\'t justify. Lt Col Pruitt reworked the range schedule to share 400 hours with a joint partner.',
        improve: 'Lt Col Pruitt found that 2 squadrons were counting expired qualifications and corrected the report to higher headquarters. He then rewrote the checklist so it can\'t happen again.',
        hlr: 'Solid, experienced officer with deep combat communications background. #9 of 12 lieutenant colonels. Consider for squadron command.' },
      cite: { medal: 'BSM', sub: '', rank: 'FIRST LIEUTENANT', kind: 'MERITORIOUS ACHIEVEMENT', dates: '9 February 2012 to 4 September 2012', given: '30 October 2012',
        text: 'First Lieutenant Owen T. Pruitt distinguished himself by meritorious achievement as Combat Communications Element Lead, Kandahar Airfield, Afghanistan, while engaged in ground operations against the enemy. During this period, Lieutenant Pruitt led 14 Airmen who installed and defended communications at 6 forward operating locations. When a rocket attack cut the airfield\'s primary link and wounded 2 members of his team, he moved them to cover, gave first aid until medics arrived, and then restored service to the medical evacuation radio net in 38 minutes. His team completed 57 convoys without losing a member. The exemplary leadership, personal endeavor, and devotion to duty displayed by Lieutenant Pruitt reflect great credit upon himself and the United States Air Force.' },
      say: ['You always get the truth, even when you won\'t like it.', 'Sat down with me an hour a week until I made tech sergeant.'], sayShort: 'Tells you the truth and makes time for you',
      hid: 'Reported a close friend, another lieutenant colonel, for padding a travel claim.', hidShort: 'Reported a close friend for a false travel claim',
      bars: [94, 90, 34],
    },
  ],
};
// one ribbon as an SVG string, with bronze oak leaf clusters
window.OFFICERS.ribbon = function (key, olc, w) {
  const h = this.ribbons[key].half, all = h.concat(h.slice().reverse()), t = all.reduce((a, s) => a + s[1], 0); let x = 0;
  return `<svg class="rb" viewBox="0 0 106 30" width="${w || 106}" role="img" aria-label="${this.ribbons[key].name}">${all.map(([c, n]) => { const r = `<rect x="${(x / t * 106).toFixed(2)}" width="${(n / t * 106 + 0.4).toFixed(2)}" height="30" fill="${c}"/>`; x += n; return r; }).join('')}${Array.from({ length: olc || 0 }, (_, i) => `<g transform="translate(${53 + (i - (olc - 1) / 2) * 22} 15)" fill="#a8672a" stroke="#5b3410" stroke-width="1"><ellipse cx="-5" cy="1" rx="5" ry="3.200" transform="rotate(30 -5 1)"/><ellipse cx="5" cy="1" rx="5" ry="3.200" transform="rotate(-30 5 1)"/><ellipse cy="-3" rx="3.200" ry="5"/></g>`).join('')}</svg>`;
};
window.OFFICERS.dec = function ([k, olc]) { return this.ribbons[k].name + (olc ? ` with ${['', 'one oak leaf cluster', 'two oak leaf clusters'][olc]}` : ''); };
