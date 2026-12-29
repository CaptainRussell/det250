/* The storm's branching story (Captain Russell, 29 Dec 2026: different answers bring up different scenes, like a choose-your-own book).
 * The 2300 decision opens one of three pages; each has its own problem at 2326 and three ways out, so there are nine endings. How each
 * one turns out also depends on who they called: h = { ce, sis, sup } true when called, few = two analysts short of a full crew.
 * Read by the deck (lesson.js) and the phones (explore.js). out(h) gives { scene, m: [went well, the mission], s: [went well, the servers], crew }.
 */
window.AFASPaths = (function () {
  'use strict';
  const short = 'It didn\'t run. You didn\'t have enough analysts, and nobody called the day crew.', cooled = [1, 'They\'re fine. Civil engineers brought a portable cooler in at 2335.'], dead = 'They hit 95 degrees and shut themselves off. Two of them won\'t start.';
  const other = (h) => (h.ce ? cooled : [0, dead]), off = [1, 'They\'re fine. You turned them off at 84 degrees, and all of them came back at 0415.'];
  return [
    { t: 'Wait it out', page: 31, now: 'The mission stays on. The server room is up to 84 degrees.', who: 'lind', name: 'SrA Lind',
      say: () => 'I can prop the server room door open and set up fans. It\'s supposed to stay locked, though.',
      fact: (h) => 'The room is at 91 degrees. ' + (h.ce ? 'Civil engineers are ten minutes away with one cooler.' : 'Nobody called civil engineers, so there\'s no cooler coming.'), ask: 'The server room is at **91 degrees**, and the mission starts in 15 minutes. **What do you do?**',
      opts: [{ t: 'Prop the door open', page: 64, sub: 'Two people have to guard it the whole time.', ic: '<path d="M5 21V4h9v17M14 6l6 2v13h-6M3 21h18M11 12.500v1"/>',
        out: (h) => ({ scene: 'A1C Holt and SrA Snow stand guard. SrA Lind finds six fans and points all of them at the servers.', m: h.few ? [0, 'It didn\'t run. With two people guarding the door, you didn\'t have enough analysts.'] : [1, 'It ran on time, with two people guarding an open door all night.'], s: [1, h.ce ? 'They\'re fine. The room topped out at 92.' : 'The room topped out at 94. That\'s one degree from a shutdown.'] }) },
      { t: 'Keep the door locked', page: 71, sub: 'It\'s the rule, and the room keeps heating up.', ic: '<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14.500v2.500"/>',
        out: (h) => (h.ce ? { scene: 'Civil engineers roll the cooler in at 2335, and the door locks behind them.', m: h.few ? [0, short] : [1, 'It ran on time.'], s: [1, 'The room topped out at 93. That\'s two degrees from a shutdown.'] }
          : { scene: 'Everybody watches the thermometer. At 2341 the fans stop, and the room goes quiet.', m: [0, 'It didn\'t run. The room hit 95 four minutes before the start.'], s: [0, dead] }) },
      { t: 'Turn off half the servers', page: 76, sub: 'Less heat, and everything runs slower.', ic: '<rect x="4" y="3" width="16" height="7" rx="1.500"/><path d="M7.500 6.500h.01M11 6.500h6"/><rect x="4" y="14" width="16" height="7" rx="1.500" stroke-dasharray="2 2.500"/>',
        out: (h) => ({ scene: 'SSgt Long shuts off half of them, and the room stops heating up. The rest are running slow.', m: h.few ? [0, short] : [1, 'It ran, but it took four hours. It should have taken two.'], s: [1, 'They\'re fine. The room held at 92.'] }) }] },
    { t: 'Hand it to another squadron', page: 47, now: 'It\'s their mission now. Somebody still has to tell them.', who: 'sis', name: 'The captain at the other squadron',
      say: (h) => (h.sis ? 'We can take it, but nobody here has run this mission before.' : 'This is the first we\'ve heard about it, and nobody here has ever run this mission.'),
      fact: () => 'SSgt Nash and SSgt Long have both run it before.', ask: 'They\'ve never run your mission, and it starts in 15 minutes. **How do you help them?**',
      opts: [{ t: 'Send two people over there', page: 83, sub: 'It\'s a ten minute drive, and there are trees down.', ic: '<path d="M2 16V8h11l4 4h5v4M2 16h2M9 16h6M20 16h2"/><circle cx="6.500" cy="17" r="2.500"/><circle cx="17.500" cy="17" r="2.500"/>',
        out: (h) => ({ scene: 'SSgt Nash and SSgt Long take the van. There\'s a tree across the road, so they walk the last half mile in the storm.', m: [1, h.sis ? 'The other squadron ran it, and started ten minutes late.' : 'The other squadron ran it, and started half an hour late.'], s: other(h), crew: [0, 'SSgt Nash and SSgt Long were stuck at the other building until 0600.'] }) },
      { t: 'Talk them through it by phone', page: 88, sub: 'Everyone stays put, and it\'ll be slow.', ic: '<path d="M5 3h4l2 5-2.500 1.500a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2zM15 3a6 6 0 0 1 6 6M15 7a2 2 0 0 1 2 2"/>',
        out: (h) => ({ scene: h.sis ? 'SSgt Nash reads them the checklist over the phone, one line at a time. They\'ve been getting ready since you called.' : 'SSgt Nash reads them the checklist over the phone, one line at a time. At midnight they\'re still on the first page.', m: h.sis ? [1, 'The other squadron ran it, and finished an hour late.'] : [0, 'It didn\'t run. They needed more time to get ready.'], s: other(h) }) },
      { t: 'Start an hour late', page: 92, sub: 'The unit counting on you has to wait.', ic: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.500 2"/>',
        out: (h) => ({ scene: h.sup ? 'The unit counting on you already knew there was a problem. They say an hour is fine.' : 'Nobody had called the unit counting on you. By the time you reach them, they\'re packing up.', m: h.sup ? [1, 'The other squadron ran it at 0045.'] : [0, 'It didn\'t run. The unit it was for had already left.'], s: other(h) }) }] },
    { t: 'Shut down safely', page: 58, now: 'The servers go quiet, and the rest of the screens go dark.', who: 'sup', name: 'The unit counting on tonight\'s mission',
      say: (h) => (h.sup ? 'Thanks for calling early. We still have people out there tonight who need this.' : 'We start in 19 minutes, and nobody\'s told us anything. Are you ready?'),
      fact: () => 'Your servers are off. It takes 15 minutes to bring them back.', ask: 'The unit you support still needs the mission **tonight**. **What do you tell them?**',
      opts: [{ t: 'We\'ll run it tomorrow night', page: 97, sub: 'The servers stay off, and they go without tonight.', ic: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4M9.500 15.500h6M13 13l2.500 2.500L13 18"/>',
        out: (h) => ({ scene: h.sup ? 'They aren\'t happy about it, but they\'ve had time to come up with another plan.' : 'Nobody says anything for a while. Then they hang up.', m: h.sup ? [1, 'It moved to Tuesday night, and they changed their plan around it.'] : [0, 'It didn\'t run, and they had 19 minutes to come up with another plan.'], s: off }) },
      { t: 'We\'ll turn the servers back on', page: 103, sub: 'It needs two hours, with no air conditioning.', ic: '<path d="M12 3v9M6.500 6.500a8 8 0 1 0 11 0"/>',
        out: (h) => (h.ce ? { scene: 'TSgt Diaz brings the servers back up at 2341. The cooler keeps the room under 90.', m: h.few ? [0, short] : [1, 'It ran on time, and nobody went without.'], s: cooled }
          : { scene: 'TSgt Diaz brings the servers back up at 2341, and the room starts heating up again.', m: [0, h.few ? short : 'It ran for 37 minutes, and then the servers shut themselves off.'], s: [0, 'They hit 95 degrees at 0022. Two of them won\'t start.'] }) },
      { t: 'We\'ll find another squadron', page: 110, sub: 'You have 15 minutes to find one.', ic: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21M8 10.500h5M10.500 8v5"/>',
        out: (h) => ({ scene: h.sis ? 'The sister squadron already knew you were in trouble, and they had a full crew ready to go.' : 'You call the sister squadron. The phone rings and rings.', m: h.sis ? [1, 'The sister squadron ran it at 0015.'] : [0, 'It didn\'t run. Nobody answered at the other squadron until 0100.'], s: off }) }] },
  ];
})();
