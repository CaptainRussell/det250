/* Printed board packages for A Leader of Character: a one-page career guide, then six Letter
 * pages for each made-up candidate, drawn from ../officers.js.
 * ?who=hayes opens one officer, ?who=guide just the guide; no ?who shows all three. Every page says it's fictional, and none of them carries a
 * seal, an ID number or a signature. The layouts follow the real forms so cadets learn where to look. */
(function () {
  'use strict';
  const O = window.OFFICERS, want = new URLSearchParams(location.search).get('who'), $ = (s) => document.querySelector(s);
  const P = (o, n, cls, html) => `<section class="page ${cls}">${html}<footer><b>FICTIONAL. Made for AFAS 3420, not an official record.</b><span>${o.last} ${n} of 6</span></footer></section>`;
  const up = (s) => s.toUpperCase();

  const letter = (o) => P(o, 1, 'letter', `<header><img src="../${o.art}" alt=""><div><p>Candidate for command, ${O.board.short}</p><h1>Lt Col ${o.first} ${o.mi}. ${o.last}</h1><p>${o.job}<br>${o.org}, ${o.base}</p></div></header>
    ${o.letter.map(([h, t]) => `<h2>${h}</h2><p>${t}</p>`).join('')}<blockquote>“${o.quote}”</blockquote>`);

  // assignments sit above the line in steps, deployments right under it, ranks at the bottom
  function timeline(o) {
    const a = Math.floor(o.dates[0][1]), b = 2028, x = (y) => 14 + (y - a) / (b - a) * 692, yrs = Array.from({ length: b - a + 1 }, (_, i) => a + i), n = o.career.length;
    const step = 42, base = 40 + n * step;
    return P(o, 2, 'time', `<h1>Career Timeline: Lt Col ${o.last}</h1>
      <svg viewBox="0 0 720 ${base + 146}" class="tl">${yrs.map((y) => `<path d="M${x(y)} 10V${base + 110}" stroke="#d5e3ee"/><text x="${x(y)}" y="${base + 19}" class="yr">’${String(y).slice(2)}</text>`).join('')}
      ${o.career.map(([s, e, , , , t], i) => { const y = base - 18 - (n - 1 - i) * step - 22, w = x(e) - x(s), right = x(s) > 400; return `<path d="M${x(s)} ${y + 12}V${base}" stroke="#2f7fc1" stroke-dasharray="3 3"/><rect x="${x(s)}" y="${y}" width="${w}" height="13" rx="2" fill="#2f7fc1"/><text x="${right ? x(e) : x(s)}" y="${y - 5}" class="jb" ${right ? 'text-anchor="end"' : ''}>${t}, ${o.career[i][3]}${o.career[i][6] ? ' (' + o.career[i][6] + ')' : ''}</text>`; }).join('')}
      <path d="M8 ${base}H712" stroke="#444" stroke-width="3"/>${yrs.map((y) => `<circle cx="${x(y)}" cy="${base}" r="3.500" fill="#444"/>`).join('')}
      ${o.deps.map(([s, e, w]) => `<rect x="${x(s)}" y="${base + 30}" width="${x(e) - x(s)}" height="13" fill="#6f9a2e"/><text x="${(x(s) + x(e)) / 2}" y="${base + 57}" class="dp">${w.split(',')[0].replace(/ (AB|Airfield)$/, '')}</text>`).join('')}
      ${o.pce.map(([t, , y]) => `<path d="M${x(y)} ${base + 72}l7 7-7 7-7-7z" fill="#7a4fb5"/><text x="${x(y) + 11}" y="${base + 83}" class="pc">${t.replace('space', '')}</text>`).join('')}
      ${o.dates.map(([r, y]) => `<path d="M${x(y)} ${base}V${base + 112}" stroke="#333" stroke-dasharray="2 3"/><rect x="${x(y) - 21}" y="${base + 112}" width="42" height="22" rx="11" fill="#2b3440"/><text x="${x(y)}" y="${base + 127}" class="rk">${r}</text>`).join('')}</svg>
      <p class="key"><i style="background:#2f7fc1"></i>Assignment <i style="background:#6f9a2e"></i>Deployment <i style="background:#7a4fb5"></i>Cyber 200 and 300 <i style="background:#2b3440;border-radius:9px"></i>Promotion</p>
      <h2>What the terms mean</h2><dl>${[['Strat', 'Stratification, like #4/14. Only the top 50% get one.'], ['17S', 'Cyberspace Effects Operations officer. A 17SA is offensive and trains for another year after tech school. A 17SB is defensive and trains for 3 more months.'], ['Cyber 200 / 300', 'Career field courses at AFIT, first as a captain and again as a major or Lt Col.'], ['Air War College', 'The next school after ACSC, for lieutenant colonels and colonels.'], ['COS / COG', 'Cyberspace Operations Squadron and Cyberspace Operations Group.'], ['CC / DO', 'Commander, and Director of Operations, who\'s second in charge.'], ['CBCS', 'Combat Communications Squadron. They deploy and set up communications.'], ['NWS', 'Network Warfare Squadron, what cyberspace operations squadrons used to be called.'], ['ACSC', 'Air Command and Staff College, the school for majors.'], ['AFIT', 'Air Force Institute of Technology, the Air Force\'s graduate school.'], ['CYBERCOM', 'United States Cyber Command, where all the services work cyber together.']].filter(([k]) => o.career.some((c) => c[5].includes('CYBERCOM')) || k !== 'CYBERCOM').filter(([k]) => o.career.some((c) => c[5].includes('AFIT')) || k !== 'AFIT').filter(([k]) => o.career.some((c) => c[5].includes('CBCS')) || k !== 'CBCS').map(([k, t]) => `<dt>${k}</dt><dd>${t}</dd>`).join('')}</dl>`);
  }

  const sec = (t) => `<h3>*****${t}*****</h3>`;
  const surf = (o) => P(o, 3, 'surf', `<div class="row"><span>SINGLE UNIT RETRIEVAL FORMAT (SURF)</span><span>Mock-up. ID numbers, birth date and contact information left out.</span></div>
    <table class="kv"><tr><td>Name: LTC ${up(o.last)} ${up(o.first)} ${o.mi}</td><td>Duty Title: ${up(o.job)}</td></tr><tr><td>DAFSC: ${o.afsc}</td><td>Core Flag: 17S</td></tr><tr><td>DOR: ${up(o.ranks[4])}</td><td>Comm Src: ${up(o.source)}</td></tr><tr><td>Dependents: ${{ hayes: '03', cole: '01 (JOIN SPOUSE)', price: '01' }[o.id]}</td><td>Duty Status: 00-PRESENT FOR DUTY</td></tr></table>
    ${sec('SERVICE DATES')}<table><tr>${['2LT', '1LT', 'CPT', 'MAJ', 'LTC'].map((r) => `<th>${r}</th>`).join('')}</tr><tr>${o.ranks.map((r) => `<td>${up(r)}</td>`).join('')}</tr></table>
    ${sec('PME INFORMATION')}<table><tr><th>COURSE</th><th>METHOD</th><th>YR</th></tr>${o.pme.map(([c, m, y]) => `<tr><td>${up(c)}</td><td>${m === 'In residence' ? 'RESIDENCE' : 'NONRESIDENCE'}</td><td>${y}</td></tr>`).join('')}</table>
    ${sec('PROFESSIONAL CONTINUING EDUCATION')}<table><tr><th>COURSE</th><th>SCHOOL</th><th>GRADUATED</th></tr>${o.pce.map(([c, d]) => `<tr><td>${up(c)}</td><td>AFIT, WRIGHT-PATTERSON AFB, OHIO</td><td>${up(d)}</td></tr>`).join('')}</table>
    ${sec('ACADEMIC INFORMATION')}<table><tr><th>DEGREE</th><th>ACADEMIC SPECIALTY</th><th>YR</th></tr>${o.edu.map(([d, s, y]) => `<tr><td>${d[0] === 'B' ? 'BAC' : 'MAS'}</td><td>${up(s)}</td><td>${y}</td></tr>`).join('')}</table>
    ${sec('DEPLOYMENT HISTORY')}<table><tr><th>INCLUSIVE DATES</th><th>LOCATION</th><th>ROLE</th></tr>${o.deps.map(([, , l, d, r]) => `<tr><td>${up(d)}</td><td>${up(l)}</td><td>${up(r)}</td></tr>`).join('')}</table>
    ${sec('DECORATIONS')}<table><tr><th>DECORATION</th><th>NO</th><th>LAST AWARDED</th></tr>${o.decs.map((d) => `<tr><td>${up(O.ribbons[d[0]].name)}${d[3] ? ` W/${d[3]} DEVICE` : ''}</td><td>0${d[1] + 1}</td><td>${d[2]}</td></tr>`).join('')}</table>
    ${sec('DUTY HISTORY')}<table class="duty"><tr><th>DUTY TITLE AND ORGANIZATION</th><th>LOCATION</th><th>FROM</th></tr>${o.career.slice().reverse().map(([s, , t, , l]) => `<tr><td>${up(t)}</td><td>${up(l)}</td><td>${Math.floor(s)}</td></tr>`).join('')}</table>`);

  const cell = (l, v, w) => `<div style="grid-column:span ${w}"><small>${l}</small>${v}</div>`;
  const UNUSED = 'THIS SECTION IS NOT USED'; // not in the top 50%, so no stratification
  const opb = (o) => P(o, 4, 'opb', `<div class="bar"><b>Lt Col ${up(o.last)}, ${up(o.first)} ${o.mi}</b><span>OFFICER PERFORMANCE BRIEF (O-1 THRU O-6)</span></div>
    <div class="g">${cell('DUTY TITLE', o.job, 5)}${cell('DAFSC', o.afsc, 2)}${cell('REASON FOR EVALUATION', 'Annual', 2)}${cell('PERIOD', '1 Jun 25 THRU 31 May 26', 3)}${cell('ORGANIZATION AND COMMAND', o.org + ' (ACC)', 7)}${cell('LOCATION', o.base, 5)}${cell('DUTY DESCRIPTION', o.opb.desc, 12)}</div>
    <div class="bar"><b>RATER ASSESSMENT</b><span><small>STRATIFICATION</small>${o.rater || UNUSED}</span></div>
    ${[['EXECUTING THE MISSION', 'mission'], ['LEADING PEOPLE', 'people'], ['MANAGING RESOURCES', 'resources'], ['IMPROVING THE UNIT', 'improve']].map(([t, k]) => `<h4>${t}</h4><p>${o.opb[k]}</p>`).join('')}
    <div class="g">${cell('RATER NAME, GRADE, DUTY TITLE', o.by.join(', '), 8)}${cell('SIGNATURE', 'Not signed, mock-up', 4)}</div>
    <div class="bar"><b>HIGHER LEVEL REVIEWER ASSESSMENT</b><span><small>STRATIFICATION</small>${o.strat ? o.strat[0] + ' Wg Lt Cols' : UNUSED}</span></div><p>${o.opb.hlr}</p>
    <div class="g">${cell('REVIEWER NAME, GRADE, DUTY TITLE', O.hlr.join(', '), 8)}${cell('SIGNATURE', 'Not signed, mock-up', 4)}</div>`);

  const cite = (o) => P(o, 5, 'cite', `<div class="top">${((d) => O.ribbon(d[0], d[1], 210, d[3]))(o.decs.find((d) => d[0] === o.cite.medal))}</div><h1>DEPARTMENT OF THE AIR FORCE</h1><p>THIS IS TO CERTIFY THAT<br><b>THE ${up(O.ribbons[o.cite.medal].name)}</b>${o.cite.sub ? '<br>' + o.cite.sub : ''}</p><p>HAS BEEN AWARDED TO<br><b>${o.cite.rank} ${up(o.first)} ${o.mi}. ${up(o.last)}</b></p><p>FOR<br><b>${o.cite.kind}</b></p><p><b>${o.cite.dates}</b></p><p>ACCOMPLISHMENTS</p><p class="txt">${o.cite.text}</p><div class="by"><p>GIVEN UNDER MY HAND<br>${o.cite.given}</p><p><b>${o.cite.by[0]}</b><br>${o.cite.by.slice(1).join('<br>')}</p></div><div class="all"><h2>Ribbon rack</h2><div class="rk">${O.rackHTML(o, 82)}<ol>${O.all(o).map(([r, n, , v]) => { const w = [v && v + ' device', typeof n === 'string' ? n && `${n.length} star${n.length > 1 ? 's' : ''}` : n && `${n} cluster${n > 1 ? 's' : ''}`].filter(Boolean).join(', '); return `<li>${O.ribbons[r].name}${w ? ` <i>(${w})</i>` : ''}</li>`; }).join('')}</ol></div></div>`);

  const fit = (o) => { const f = o.pfra; return P(o, 6, 'fit', `<h1>Fitness Individual Tracker</h1><div class="box"><p><small>Report for</small>Lt Col ${o.first} ${o.mi}. ${o.last}</p><p><small>Organization</small>${o.org}</p><p><small>Age</small>${o.age}</p><p><small>Last assessment</small>${f.date}</p></div>
    <div class="score"><b>${f.total}</b><span>${f.cat}<small>Composite score. 75 passes, and 90 is Excellent.</small></span></div>
    <table><tr><th>Component</th><th>Event</th><th>Result</th><th>Points</th><th>Out of</th></tr>${[['Cardio', '2-mile run', f.run, 50], ['Strength', 'Hand-release push-ups', f.push, 15], ['Endurance', 'Sit-ups', f.sit, 15], ['Body composition', 'Waist-to-height ratio', f.whtr, 20]].map(([c, e, r, m]) => `<tr><td>${c}</td><td>${e}</td><td>${r[0]}</td><td><b>${r[1]}</b></td><td>${m}</td></tr>`).join('')}</table>
    <h2>Assessment history</h2><table><tr><th>Date</th><th>Composite</th><th>Category</th></tr>${[[f.date, f.total]].concat(f.prev).map(([d, s]) => `<tr><td>${d}</td><td>${(+s).toFixed(1)}</td><td>${s >= 90 ? 'Excellent' : 'Satisfactory'}</td></tr>`).join('')}</table><p class="note">Assessments before March 2026 used the older scoring, so compare the category and not the exact number.</p>`); };

  // one sheet for every group: the typical career, to read each package against
  const guide = () => `<section class="page guide"><h1>A typical cyber officer's career</h1><p>Hold this next to each package. Most careers miss a step or take one out of order, so when you see that, ask what they did instead.</p>
    <table><thead><tr><th>Rank</th><th>Jobs to look for</th><th>School and training</th></tr></thead>${O.path.map(([r, a, y, j, c]) => `<tr><td class="g"><img src="../../squadron/art/rank/${a}.png" alt=""><b>${r}</b><span>${y}</span></td><td>${j}</td><td>${c}</td></tr>`).join('')}</table>
    <h2>What to check</h2><ul><li>Have they led people at every rank, or mostly worked on a staff?</li><li>Have they been a Director of Operations? It's the usual last job before squadron command.</li><li>Did they finish the schools for their rank, and was it in person?</li><li>Have they deployed, or worked with the other services?</li></ul>
    <h2>Good to know</h2><ul><li>Promotion years are what the Department of War aims for, give or take one. Prior enlisted time doesn't count toward them.</li><li>Boards pick who gets the Director of Operations and squadron commander jobs.</li><li>Some captains spend an assignment outside cyber, like recruiting or teaching ROTC.</li></ul>
    <p class="src">Promotion timing: DoD Instruction 1320.13. Jobs and schools: the Air Force's cyber officer career brief, Alamo AFCEA conference, 2021.</p><footer><b>Made for AFAS 3420 from public sources, not an official career guide.</b><span>Career guide</span></footer></section>`;

  const show = O.list.filter((o) => !want || o.id === want);
  $('#pages').innerHTML = guide() + (want === 'guide' ? [] : show).map((o) => [letter, timeline, surf, opb, cite, fit].map((f) => f(o)).join('')).join('');
  $('#who').innerHTML = [['', 'All three']].concat(O.list.map((o) => [o.id, 'Lt Col ' + o.last]), [['guide', 'Career guide']]).map(([k, t]) => `<a href="./${k ? '?who=' + k : ''}"${(want || '') === k ? ' class="on"' : ''}>${t}</a>`).join('');
  $('#print').onclick = () => window.print();
  const scale = () => document.documentElement.style.setProperty('--fit', Math.min(1, (document.documentElement.clientWidth - 24) / 816));
  addEventListener('resize', scale); scale();
})();
