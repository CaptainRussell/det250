// Det 250 SPMT OPORD template (Captain Russell, 9 Dec 2026), cleaned up from the Fall 2026 Week 15 OPORD.
// Writes the Word file; then make the PDF the Documents viewer shows:
//   node tools/opord-template.js documents/templates/det250-opord-template.docx
//   cd documents/templates && soffice --headless --convert-to pdf det250-opord-template.docx
//   python3 tools/doc-card-art.py tpl-opord
// Uses the docx npm package. Run from the repo root.
const fs = require('fs');
const d = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, VerticalAlign, ImageRun, Header, Footer, PageNumber, BorderStyle, PageBreak,
  TableLayoutType } = d;

const OUT = process.argv[2];
const FONT = 'Times New Roman';
const SZ = 19; // 9.5 pt, like the Week 15 OPORD's tables
const W = 10800; // Letter, 0.5 in margins
const GRAY = 'D9D9D9', LIGHT = 'F2F2F2';
const B = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const BORDERS = { top: B, bottom: B, left: B, right: B };

function runs(text, o = {}) {
  // **bold** spans inside text
  return String(text).split(/(\*\*[^*]+\*\*)/).filter(Boolean).map(s => s.startsWith('**')
    ? new TextRun({ text: s.slice(2, -2), bold: true, font: FONT, size: o.size || SZ, italics: o.italics })
    : new TextRun({ text: s, bold: !!o.bold, font: FONT, size: o.size || SZ, italics: o.italics, color: o.color }));
}
function p(text, o = {}) {
  return new Paragraph({ children: runs(text, o), alignment: o.align || AlignmentType.LEFT,
    spacing: { before: o.before || 0, after: o.after || 0 }, keepNext: o.keepNext, keepLines: true,
    bullet: o.bullet ? { level: 0 } : undefined, numbering: o.num ? { reference: 'bul', level: 0 } : undefined });
}
function cell(content, w, o = {}) {
  const kids = (Array.isArray(content) ? content : [content]).map(c => typeof c === 'string' ? p(c, o) : c);
  return new TableCell({ children: kids, width: { size: w, type: WidthType.DXA }, columnSpan: o.span,
    rowSpan: o.rowSpan, verticalAlign: o.v || VerticalAlign.CENTER, borders: BORDERS,
    shading: o.shade ? { type: ShadingType.CLEAR, color: 'auto', fill: o.shade } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 } });
}
function table(cols, rows) {
  return new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cols, layout: TableLayoutType.FIXED, rows });
}
function row(cells, o = {}) { return new TableRow({ children: cells, cantSplit: true, tableHeader: o.header }); }
const gap = (n = 120) => new Paragraph({ children: [], spacing: { before: 0, after: n } });
const C = AlignmentType.CENTER;
const sec = (t) => cell(t, 1700, { bold: true, shade: GRAY, v: VerticalAlign.TOP });

// ---------- header and footer ----------
const seal = fs.readFileSync('tools/art-src/afrotc-shield.png');
const patch = fs.readFileSync('shared/det250-patch.png');
const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const header = new Header({ children: [
  new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: [1500, 7800, 1500], layout: TableLayoutType.FIXED,
    borders: { top: NB, bottom: { style: BorderStyle.SINGLE, size: 12, color: '000000' }, left: NB, right: NB, insideHorizontal: NB, insideVertical: NB },
    rows: [row([
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: NB, bottom: NB, left: NB, right: NB },
        children: [new Paragraph({ alignment: C, children: [new ImageRun({ type: 'png', data: seal, transformation: { width: 66, height: 67 } })] })] }),
      new TableCell({ width: { size: 7800, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: NB, bottom: NB, left: NB, right: NB },
        children: [
          p('IOWA STATE UNIVERSITY', { bold: true, align: C, size: 20 }),
          p('Air Force ROTC Detachment 250', { bold: true, align: C, size: 24 }),
          p('Standard Practical Military Training Operations Order (SPMT OPORD)', { bold: true, align: C, size: 22 }),
          p('Week [XX]: [DD Mon] to [DD Mon YYYY]     |     Published [DD Mon YYYY]', { align: C, size: 20 }),
        ] }),
      new TableCell({ width: { size: 1500, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER, borders: { top: NB, bottom: NB, left: NB, right: NB },
        children: [new Paragraph({ alignment: C, children: [new ImageRun({ type: 'png', data: patch, transformation: { width: 64, height: 66 } })] })] }),
    ])] }),
  gap(60),
] });
const footer = new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
  new TextRun({ text: 'Det 250 SPMT OPORD, Week [XX]     Page ', font: FONT, size: 16 }),
  new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 16 }),
  new TextRun({ text: ' of ', font: FONT, size: 16 }),
  new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FONT, size: 16 }),
] })] });

// ---------- front matter ----------
const how = table([W], [row([cell([
  p('How to use this template', { bold: true, after: 40 }),
  p('Replace every [bracketed] item and delete this box. Copy the Event block once for each mandatory SPMT event this week. One OPORD may cover the whole week; it is signed by cadet leadership and approved by the OFC before the first event listed (AFROTCI 36-2011 Vol 3, para 10.2.14).', { after: 40 }),
  p('Objectives use the AFROTCI 36-2011 Vol 1 (26 Oct 2026) numbering, for example 4.2, not the old WF 1.2. For each one, name the performance measure you will use: a Vol 1 Performance Measure Example (by number) or one Det 250 wrote to meet the Commander\'s Intent.', { after: 40 }),
  p('Risk codes follow DAFI 90-802 and AF Form 4437: Severity I (Catastrophic) to IV (Negligible), Probability A (Frequent) to E (Unlikely). The matrix is on the last page.'),
], W, { shade: 'FFF2CC' })])]);

const glanceCols = [1500, 3300, 1500, 1500, 1000, 2000];
const glanceRow = (a) => row(a.map((t, i) => cell(t, glanceCols[i], { align: i >= 2 && i <= 4 ? C : AlignmentType.LEFT })));
const glance = table(glanceCols, [
  row([cell('Week at a glance', W, { span: 6, bold: true, shade: GRAY })]),
  row(['Day', 'Event', 'Date', 'Time', 'Hours', 'Type'].map((t, i) => cell(t, glanceCols[i], { bold: true, shade: LIGHT, align: i >= 2 && i <= 4 ? C : AlignmentType.LEFT })), { header: true }),
  glanceRow(['[Monday]', '[PT]', '[DD Mon]', '[0605-0725]', '[1.3]', '[Mandatory SPMT]']),
  glanceRow(['[Tuesday]', '[LLAB: title]', '[DD Mon]', '[0605-0800]', '[1.9]', '[Mandatory SPMT]']),
  glanceRow(['[Wednesday]', '[PT]', '[DD Mon]', '[0605-0725]', '[1.3]', '[Mandatory SPMT]']),
  glanceRow(['[Thursday]', '[BC LLAB / BCL LLAB: title]', '[DD Mon]', '[0605-0800]', '[1.9]', '[Mandatory SPMT]']),
  row([cell('**Mandatory SPMT this week: [X.X] hours.** The limit is 6 hours a week, Monday through Sunday. Over 6 needs Det/CC approval in part 5, and never over 8 (AFROTCI 36-2011 Vol 3, para 10.3.1.1.1).', W, { span: 6 })]),
]);

const situation = table([1700, 9100], [
  row([sec('Situation'), cell([
    p('All events in this OPORD are Standard Practical Military Training (SPMT). IAW AFROTCI 36-2011 Vol 3, para 10.3, PMT is AFROTC-sponsored training that is uniquely military and meets the requirements of Title 10 U.S.C. 2109. Events marked Mandatory SPMT require attendance, and a cadre member must be physically present for the entire event (para 10.3.1.1).'),
  ], 9100)]),
  row([sec('Guidance'), cell([
    p('All cadets have access to the following:', { after: 20 }),
    p('AFROTCI 36-2011 Vol 3, Cadet Operations', { num: true }),
    p('AFROTCI 36-2011 Vol 1, Cadet\'s Guide to Leadership Laboratory (LLAB) Curriculum, AY 2026-2027 (26 Oct 2026)', { num: true }),
    p('DAFI 90-802, Risk Management, and AF Form 4437, Deliberate Risk Assessment Worksheet', { num: true }),
  ], 9100)]),
]);

// ---------- one event ----------
function event(n, o) {
  const k = [];
  k.push(new Paragraph({ children: [new PageBreak()] }));
  // 1. Mission
  const mc = [1700, 3200, 1800, 4100];
  k.push(table(mc, [
    row([cell(`Event ${n}`, 1700, { bold: true, shade: GRAY }), cell(o.title, 9100, { span: 3, bold: true, shade: GRAY })]),
    row([cell('1. Mission', 1700, { bold: true, shade: LIGHT, rowSpan: 2 }), cell('**a. Type:** ' + o.type, 3200), cell('**b. Date/Time:**', 1800), cell(o.when, 4100)]),
    row([cell('**c. UOD:** ' + o.uod, 3200), cell('**d. Main Location:**', 1800), cell(o.where, 4100)]),
  ]));
  k.push(gap(80));
  // 2. Execution
  const ec = [1700, 1200, 3400, 1700, 1300, 1500];
  const er = [row([cell('2. Execution', 1700, { bold: true, shade: LIGHT, rowSpan: o.rows.length + 1, v: VerticalAlign.TOP }),
    ...['a. Cadets', 'b. Activity', 'c. Location', 'd. Time', 'e. OPR'].map((t, i) => cell(t, ec[i + 1], { bold: true, shade: LIGHT, align: C }))])];
  o.rows.forEach(r => er.push(row(r.map((t, i) => cell(t, ec[i + 1], { align: i === 1 ? AlignmentType.LEFT : C })))));
  k.push(table(ec, er));
  k.push(gap(80));
  // 3. Admin: a. Objectives
  const oc = [1700, 900, 1100, 900, 4300, 1900];
  const orows = [
    row([cell('3. Admin', 1700, { bold: true, shade: LIGHT, rowSpan: 5 + o.objs.length, v: VerticalAlign.TOP }), cell('a. Objectives', 9100, { span: 5, bold: true, shade: LIGHT })]),
    row(['TO', 'Cadets', 'Level', 'Performance measure used', 'Evaluator'].map((t, i) => cell(t, oc[i + 1], { bold: true, align: i === 3 ? AlignmentType.LEFT : C }))),
    ...o.objs.map(r => row(r.map((t, i) => cell(t, oc[i + 1], { align: i === 3 ? AlignmentType.LEFT : C })))),
    row([cell('**Purpose:** ' + o.purpose, 9100, { span: 5 })]),
  ];
  // b. Weather
  const wc = [1700, 1500, 1100, 900, 900, 900, 900, 2900];
  k.push(table(oc, orows.concat([
    row([cell('**b. Weather.** Conducted: [Indoors / Outdoors].  Forecast ([AccuWeather], checked [DD Mon]): [conditions], high [ ]°, low [ ]°, precip [ ]%, winds [dir] [ ] mph.', 9100, { span: 5 })]),
    row([cell('**Weather impact plan:** If weather impacts or cancels the event, as decided by Wing Staff or cadre, the WG/CC ensures every cadet is told the plan or the cancellation as soon as possible.', 9100, { span: 5 })]),
  ])));
  k.push(gap(80));
  // c. Risk Management
  const rc = [2000, 600, 600, 900, 2300, 900, 2100, 700, 700];
  const rr = [
    row([cell('c. Risk Management (DAFI 90-802, 5-step deliberate process). An event still Medium or higher after controls needs Det/CC approval before it runs.', W, { span: 9, bold: true, shade: LIGHT })]),
    row([cell('Step 1: Identify hazards', 2000, { bold: true, align: C }), cell('Step 2: Assess', 2100, { span: 3, bold: true, align: C }), cell('Step 3: Controls', 3200, { span: 2, bold: true, align: C }), cell('Step 4: Implement', 2100, { bold: true, align: C }), cell('Step 5: Supervise', 1400, { span: 2, bold: true, align: C })], { header: true }),
    row(['Hazard / cause', 'Sev', 'Prob', 'Risk', 'Control measure', 'Risk after', 'How it is put in place', 'A5/DT', 'OFC'].map((t, i) => cell(t, rc[i], { bold: true, shade: LIGHT, align: C, size: 17 })), { header: true }),
    ...o.hazards.map(h => row([h[0], '[ ]', '[ ]', '[ ]', h[1], '[ ]', h[2], '', ''].map((t, i) => cell(t, rc[i], { align: (i === 0 || i === 4 || i === 6) ? AlignmentType.LEFT : C, size: 17 })))),
    row([cell('[Add a row for every other hazard of this event]', 2000, { size: 17 }), ...['[ ]', '[ ]', '[ ]', '', '[ ]', '', '', ''].map((t, i) => cell(t, rc[i + 1], { align: C, size: 17 }))]),
    row([cell('Overall risk before controls: [ ]', 4100, { span: 4, bold: true }), cell('Overall risk after controls: [ ]', 3200, { span: 2, bold: true }), cell('Det/CC initials if Medium or higher after controls:', 2100, { bold: true, size: 17 }), cell('', 1400, { span: 2 })]),
  ];
  k.push(table(rc, rr));
  return k;
}

const PT_ROWS = [
  ['ALL', 'Check-in', '[Lied Rec]', '[0605-0610]', 'FLT/CCs'],
  ['ALL', 'Warm-ups', '[Lied Rec]', '[0610-0620]', 'A53/PFO'],
  ['ALL', 'Workout brief', '[Lied Rec]', '[0620-0625]', 'A53/PFO'],
  ['ALL', 'Workout', '[Lied Rec]', '[0625-0710]', 'A53/PFO'],
  ['ALL', 'Stretching and announcements', '[Lied Rec]', '[0710-0720]', 'A53/PFO'],
  ['ALL', 'Flight dismissal', '[Lied Rec]', '[0720-0725]', 'FLT/CCs'],
];
const PT_HAZ = [
  ['Dehydration', 'Cadets bring water; water is available on site', 'Cadets told in the OPORD; PFO checks at check-in'],
  ['Muscle and joint strain from exercises', 'Proper warm-up, form cues and short rest periods', 'PFO builds rest periods into the PT plan'],
  ['Slips, trips and falls', 'Clear the area; call out hazards; clean up spills', 'POCIC and all cadets announce hazards seen'],
  ['Travel to and from the event in bad weather', 'Ride shares for cadets who need one', 'FLT/CCs set up ride shares'],
  ['Cardiac emergency', 'AED at [location]; cadre on site; call 911', 'Instructors know the AED location before the event'],
  ['Severe weather (tornado, blizzard)', 'Cancel or move the event', 'Teams message, then a phone call from each FLT/CC; WG/CC tells cadre'],
  ['Cold or freezing weather', 'Cold weather gear; move inside', 'Cadets told to bring gear; location changes sent on Teams'],
];
const LLAB_ROWS = [
  ['ALL', 'Check-in', '[Location]', '[0605-0615]', 'FLT/CCs'],
  ['ALL', 'Opening ceremonies', '[Location]', '[0615-0618]', 'FLT/CCs'],
  ['ALL', 'LLAB brief', '[Location]', '[0618-0621]', 'POCIC'],
  ['[BC/BCL/ICL/SCL]', '[Training block]', '[Location]', '[Time]', '[OPR]'],
  ['ALL', 'Debrief in flights', '[Location]', '[Time]', 'Primary trainers'],
  ['ALL', 'Wing debrief and announcements', '[Location]', '[Time-0800]', 'POCIC'],
];
const LLAB_HAZ = [
  ['Slips, trips and falls (drill, moving between rooms)', 'Trainers brief the hazard; clear walkways', 'Evaluators and POC outside the activity call out hazards'],
  ['Travel to and from the event in bad weather', 'Ride shares for cadets who need one', 'FLT/CCs set up ride shares'],
  ['Cardiac emergency', 'AED at [location]; cadre on site; call 911', 'Instructors know the AED location before the event'],
  ['Severe weather (tornado, blizzard)', 'Cancel or move the event', 'Teams message, then a phone call from each FLT/CC; WG/CC tells cadre'],
];
const OBJ = [['[4.2]', '[ALL]', '[P2]', '[Example 2, instruct a flight-sized element through a structured PT session, or a Det 250 measure]', '[C/Rank Name]'], ['[ ]', '[ ]', '[ ]', '[ ]', '[ ]']];

// ---------- approval ----------
function approval() {
  const ac = [2600, 1700, 1700, 1500, 3300];
  const sig = (who, note) => [
    row([cell(who, 2600, { bold: true, rowSpan: 2, v: VerticalAlign.TOP }), cell('[ ] APPROVE', 1700), cell('[ ] DISAPPROVE', 1700), cell('DATE:', 1500), cell('', 3300)]),
    row([cell([p(note, { size: 17, italics: true }), gap(320)], 8200, { span: 4 })]),
  ];
  return [
    new Paragraph({ children: [new PageBreak()] }),
    table(ac, [
      row([cell('4. Approval (before the first event in this OPORD, AFROTCI 36-2011 Vol 3, para 10.2.14)', W, { span: 5, bold: true, shade: GRAY })]),
      ...sig('a. A5/DT (prepared by)', 'Signature, printed name, cadet grade'),
      ...sig('b. WG/CC (cadet leadership)', 'Signature, printed name, cadet grade'),
      ...sig('c. OFC', 'Signature, printed name, grade'),
    ]),
    gap(160),
    table([2600, 8200], [
      row([cell('5. Det/CC approval for more than 6 hours of mandatory SPMT (only if needed)', W, { span: 2, bold: true, shade: GRAY })]),
      row([cell('a. Cadets affected', 2600, { bold: true }), cell('[BC / BCL / ICL / SCL / ALL]', 8200)]),
      row([cell('b. Hours this week', 2600, { bold: true }), cell('[X.X] hours, [X.X] over the 6 hour limit (8 hours at most)', 8200)]),
      row([cell('c. Justification', 2600, { bold: true }), cell('[Why the extra time is needed]', 8200)]),
      row([cell('d. Det/CC', 2600, { bold: true, v: VerticalAlign.TOP }), cell([p('[ ] APPROVE      [ ] DISAPPROVE      DATE: __________'), gap(320), p('[FIRST M. LAST], Lt Col, USAF'), p('Commander, AFROTC Detachment 250')], 8200)]),
    ]),
  ];
}

// ---------- risk matrix ----------
function matrix() {
  const mc = [2900, 1580, 1580, 1580, 1580, 1580];
  const lvl = { EH: ['Extremely High', 'C00000', 'FFFFFF'], H: ['High', 'FF0000', 'FFFFFF'], M: ['Medium', 'F4B183', '000000'], L: ['Low', '70AD47', 'FFFFFF'] };
  const grid = [
    ['I  Catastrophic', 'Death, loss of limb, loss of eyes', ['EH', 'EH', 'H', 'H', 'M']],
    ['II  Critical', 'Non-commissioning or unable to fly: loss of consciousness, significant ligament tears or joint damage', ['EH', 'H', 'H', 'M', 'L']],
    ['III  Moderate', 'Injury that places a cadet on MRS: broken bone, serious sprain, stitches', ['H', 'M', 'M', 'L', 'L']],
    ['IV  Negligible', 'No impact to MRS: bumps, bruises, minor sprains', ['M', 'L', 'L', 'L', 'L']],
  ];
  const probs = [['A  Frequent', 'Continuously experienced'], ['B  Likely', 'Will occur often'], ['C  Occasional', 'Will occur several times'], ['D  Seldom', 'Unlikely, but could occur'], ['E  Unlikely', 'Possible, but improbable']];
  return [
    gap(200),
    table(mc, [
      row([cell('Risk Assessment Matrix (DAFI 90-802; the same codes as AF Form 4437)', W, { span: 6, bold: true, shade: GRAY })]),
      row([cell('Severity  \\  Probability', 2900, { bold: true, shade: LIGHT }), ...probs.map((pr, i) => cell([p(pr[0], { bold: true, align: C }), p(pr[1], { size: 15, align: C })], mc[i + 1], { shade: LIGHT }))]),
      ...grid.map(g => row([cell([p(g[0], { bold: true }), p(g[1], { size: 15 })], 2900, { shade: LIGHT }),
        ...g[2].map((x, i) => new TableCell({ width: { size: mc[i + 1], type: WidthType.DXA }, borders: BORDERS, verticalAlign: VerticalAlign.CENTER,
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: lvl[x][1] },
          children: [new Paragraph({ alignment: C, children: [new TextRun({ text: lvl[x][0], bold: true, font: FONT, size: SZ, color: lvl[x][2] })] })] }))])),
      row([cell('Write a risk as its codes and level, for example III-C Medium. Severity I is the worst and IV the least; probability A is the most likely and E the least.', W, { span: 6, size: 17 })]),
    ]),
  ];
}

const doc = new Document({
  creator: 'AFROTC Detachment 250', title: 'Det 250 SPMT OPORD Template', description: 'Standard Practical Military Training Operations Order template',
  styles: { default: { document: { run: { font: FONT, size: SZ } } } },
  numbering: { config: [{ reference: 'bul', levels: [{ level: 0, format: d.LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 360, hanging: 240 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 600, bottom: 600, left: 720, right: 720, header: 360, footer: 360 } } },
    headers: { default: header }, footers: { default: footer },
    children: [
      how, gap(), glance, gap(), situation,
      ...event(1, { title: 'Week [XX], [Monday] PT: [workout name]', type: 'Mandatory SPMT', when: '[DD Mon YYYY], [0605-0725]', uod: 'PTG', where: '[Lied Rec]', rows: PT_ROWS, objs: OBJ,
        purpose: '[What this event trains and why. For example: build every cadet\'s fitness through calisthenic and aerobic work so they are ready to score well on the PFA; cadets leading warm-ups or the workout are evaluated on TO 4.2.]', hazards: PT_HAZ }),
      ...event(2, { title: 'Week [XX], [Tuesday] LLAB: [title]', type: 'Mandatory SPMT', when: '[DD Mon YYYY], [0605-0800]', uod: '[Warrior / OCPs / Blues]', where: '[Building and room]', rows: LLAB_ROWS,
        objs: [['[1.3]', '[BC]', '[P1]', '[Example # or Det 250 measure]', '[C/Rank Name]'], ['[ ]', '[ ]', '[ ]', '[ ]', '[ ]']],
        purpose: '[What this LLAB trains and why.]', hazards: LLAB_HAZ }),
      ...approval(),
      ...matrix(),
    ],
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('wrote', OUT); });
