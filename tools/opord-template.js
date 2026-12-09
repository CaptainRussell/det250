// Det 250 SPMT OPORD template (Captain Russell, 9 Dec 2026), the Fall 2026 Week 15 OPORD cleaned up.
// Layout kept from Week 15: two pages per event (page 1 mission, execution, objectives and weather;
// page 2 risk management), then the weekly 6 hour check, A5/DT and OFC approval and the risk matrix.
// Week 15 is filled in as the example; everything to change each week is highlighted yellow.
// Run from the repo root (uses the docx npm package):
//   node tools/opord-template.js documents/templates/det250-opord-template.docx
//   cd documents/templates && soffice --headless --convert-to pdf det250-opord-template.docx
//   python3 tools/doc-card-art.py tpl-opord
const fs = require('fs');
const d = require('docx');
const { Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, VerticalAlign, ImageRun, Footer, PageNumber, BorderStyle, PageBreak, TableLayoutType } = d;

const OUT = process.argv[2];
const FONT = 'Times New Roman';
const SZ = 20; // 10 pt
const W = 10800; // Letter, 0.5 in side margins
const GRAY = 'D9D9D9', LIGHT = 'F2F2F2';
const B = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
const BORDERS = { top: B, bottom: B, left: B, right: B };
const L = AlignmentType.LEFT, C = AlignmentType.CENTER;

// A string is plain; {t:'...', hl:true} is an example value to replace (yellow).
function p(text, o = {}) {
  const parts = Array.isArray(text) ? text : [text];
  const children = parts.map(x => {
    const t = typeof x === 'string' ? { t: x } : x;
    return new TextRun({ text: t.t, bold: t.b ?? o.bold, italics: o.italics, font: FONT, size: o.size || SZ,
      highlight: (t.hl ?? o.hl) ? 'yellow' : undefined, color: o.color });
  });
  return new Paragraph({ children, alignment: o.align || L, spacing: { before: 0, after: o.after || 0 },
    numbering: o.num ? { reference: 'bul', level: 0 } : undefined });
}
const X = (t) => ({ t, hl: true }); // example value
function cell(content, w, o = {}) {
  const kids = (Array.isArray(content) && content.length && content[0] instanceof Paragraph ? content : [content])
    .map(c => c instanceof Paragraph ? c : p(c, o));
  return new TableCell({ children: kids, width: { size: w, type: WidthType.DXA }, columnSpan: o.span, rowSpan: o.rowSpan,
    verticalAlign: o.v || VerticalAlign.CENTER, borders: BORDERS,
    shading: o.shade ? { type: ShadingType.CLEAR, color: 'auto', fill: o.shade } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 } });
}
const table = (cols, rows) => new Table({ width: { size: W, type: WidthType.DXA }, columnWidths: cols, layout: TableLayoutType.FIXED, rows });
const row = (cells, h) => new TableRow({ children: cells, cantSplit: true, height: h ? { value: h, rule: d.HeightRule.ATLEAST } : undefined });
const gap = (n = 120) => new Paragraph({ children: [], spacing: { after: n } });
const brk = () => new Paragraph({ children: [new PageBreak()] });
const LBL = 1900; // section label column

// ---------- page 1 title block (once, as in Week 15) ----------
function title() {
  const NB = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
  const img = (file, w, h) => new Paragraph({ alignment: C, children: [new ImageRun({ type: 'png', data: fs.readFileSync(file), transformation: { width: w, height: h } })] });
  return table([1800, 7200, 1800], [
    row([cell('IOWA STATE UNIVERSITY', 9000, { span: 2, bold: true, align: C, size: 24 }), cell(X('25 Nov 2026'), 1800, { bold: true, align: C, size: 24 })]),
    row([cell(img('tools/art-src/afrotc-shield.png', 92, 94), 1800),
      cell([p('Air Force ROTC Detachment 250', { bold: true, align: C, size: 26, after: 80 }),
        p('Standard Practical Military Training Operations Order', { bold: true, align: C, size: 24 }),
        p('(SPMT OPORD)', { bold: true, align: C, size: 24 })], 7200),
      cell(img('shared/det250-patch.png', 88, 91), 1800)]),
  ]);
}
function situation() {
  return table([LBL, W - LBL], [
    row([cell([p('1. Situation:', { bold: true, after: 60 }), p('PMT Explanation', { bold: true, align: C })], LBL, { shade: GRAY }),
      cell('All events in this OPORD are Standard Practical Military Training (SPMT). IAW AFROTCI 36-2011, Vol 3, para 10.3, PMT is AFROTC-sponsored training that is uniquely military and meets the requirements in Title 10 U.S.C. 2109. All events in this OPORD are Mandatory SPMT: attendance is required and a cadre member must be physically present for the entire event (para 10.3.1.1).', W - LBL)]),
    row([cell('Guidance', LBL, { bold: true, shade: GRAY }), cell([
      p('All cadets have access to the following instructions:'),
      p('AFROTCI 36-2011, Vol 3, Cadet Operations', { num: true }),
      p('AFROTCI 36-2011, Vol 1, Cadet\'s Guide to LLAB Curriculum', { num: true })], W - LBL)]),
  ]);
}

// ---------- one event: page 1 ----------
function eventPage(e) {
  const k = [];
  const R = W - LBL; // 8900
  k.push(table([LBL, 2100, 2350, 1950, 2500], [
    row([cell('1. Mission', LBL, { bold: true, shade: GRAY }), cell(X(e.title), R, { span: 4, bold: true })]),
    row([cell('a. Background', LBL, { bold: true, shade: GRAY }), cell('Mandatory SPMT', 4450, { span: 2, align: C }), cell('b. Date/Time', 1950, { bold: true, shade: GRAY }), cell(X(e.when), 2500, { align: C })]),
    row([cell('c. UOD', LBL, { bold: true, shade: GRAY }), cell(X(e.uod), 4450, { span: 2, align: C }), cell('d. Main Location', 1950, { bold: true, shade: GRAY }), cell(X(e.where), 2500, { align: C })]),
  ]));
  k.push(gap(100));
  const ec = [LBL, 1400, 2900, 1700, 1300, 1600];
  k.push(table(ec, [
    row([cell('2. Execution', LBL, { bold: true, shade: GRAY, rowSpan: e.rows.length + 1 }),
      ...['a. Cadets', 'b. Activity', 'c. Location', 'd. Time', 'e. OPR'].map((t, i) => cell(t, ec[i + 1], { bold: true, align: C, shade: LIGHT }))]),
    ...e.rows.map(r => row(r.map((t, i) => cell(X(t), ec[i + 1], { align: C })))),
  ]));
  k.push(gap(100));
  const wc = [1500, 1150, 650, 600, 600, 600, 800, 650, 750, 1600];
  k.push(table([LBL, ...wc], [
    row([cell('3. Admin', LBL, { bold: true, shade: GRAY, rowSpan: 7 }), cell('a. Objectives', R, { span: 10, bold: true, align: C, shade: LIGHT })]),
    row([cell(e.obj.map(x => p(X(x), { after: 40 })), R, { span: 10 })]),
    row([cell('b. Weather', R, { span: 10, bold: true, align: C, shade: LIGHT })]),
    row([cell('Event will be conducted:', 1500), cell(X(e.inout), R - 1500, { span: 9 })]),
    row([cell([p('Projected Weather Forecast:'), p('(Source:) AccuWeather', { size: 16 })], 1500),
      cell(X(e.wx[0]), 1150), cell('High:', 650), cell(X(e.wx[1]), 600), cell('Low:', 600), cell(X(e.wx[2]), 600),
      cell('Precip:', 800), cell(X(e.wx[3]), 650), cell('Winds:', 750), cell(X(e.wx[4]), 1600)]),
    row([cell('CAO Date:', 1500), cell(X(e.cao), R - 1500, { span: 9 })]),
    row([cell('Impact Plan:', 1500), cell('In case of weather-related impacts or cancellations, determined by Wing Staff or Cadre, the WG/CC will ensure all cadets are notified ASAP of the mitigation plan or cancellation of SPMT.', R - 1500, { span: 9 })]),
  ]));
  return k;
}

// ---------- one event: page 2 (risk management) ----------
function riskPage(e) {
  const rc = [1900, 850, 600, 1150, 1800, 1150, 1850, 750, 750];
  const s = 18;
  return [brk(), table(rc, [
    row([cell([p([{ t: 'c. Risk Management: ', b: true }, { t: e.short, b: true, hl: true }])], W, { span: 9, shade: GRAY })]),
    row([cell('IAW AFROTCI 36-2011, Vol 3, para 10.2.14.2, risk management has been incorporated into all facets of the detachment, to include the training program. This 5-step deliberate process is IAW DAFI 90-802, Risk Management. Any activity determined to be of medium or high risk after control measures are implemented must receive Det Commander approval.', W, { span: 9, size: s })]),
    row([cell([p('Step 1:', { bold: true, align: C, size: s }), p('ID Hazards', { bold: true, align: C, size: s })], 1900, { shade: LIGHT }),
      cell([p('Step 2:', { bold: true, align: C, size: s }), p('Assess Risk', { bold: true, align: C, size: s })], 2600, { span: 3, shade: LIGHT }),
      cell([p('Step 3:', { bold: true, align: C, size: s }), p('Control Measures', { bold: true, align: C, size: s })], 2950, { span: 2, shade: LIGHT }),
      cell([p('Step 4:', { bold: true, align: C, size: s }), p('Implementation', { bold: true, align: C, size: s })], 1850, { shade: LIGHT }),
      cell([p('Step 5:', { bold: true, align: C, size: s }), p('Supervise', { bold: true, align: C, size: s })], 1500, { span: 2, shade: LIGHT })]),
    row(['Hazard / Causes', 'Severity', 'Prob', 'Assessment', 'Mitigation Measure', 'New Assessment', 'Method', 'A5/DT Initials', 'OFC Initials']
      .map((t, i) => cell(t, rc[i], { bold: true, align: C, size: s }))),
    ...e.haz.map(h => row([h[0], h[1], h[2], h[3], h[4], h[5], h[6], '', '']
      .map((t, i) => cell(t ? X(t) : '', rc[i], { align: (i === 0 || i === 4 || i === 6) ? L : C, size: s })), 700)),
    row([cell('Overall Risk Assessment', 1900, { bold: true, size: s }), cell(X(e.overall[0]), 2600, { span: 3, align: C, size: s }),
      cell('Overall Risk after Controls', 1800, { bold: true, size: s }), cell(X(e.overall[1]), 1150, { align: C, size: s }),
      cell('Det/CC approval if Medium or higher after controls', 1850, { bold: true, size: 16 }), cell([p('Det/CC Initials:', { size: 16 }), p(X('N/A'), { size: s, align: C })], 1500, { span: 2 })]),
  ])];
}

// ---------- the example week (Fall 2026 Week 15, objectives in the 26 Oct 2026 Vol 1 numbering) ----------
const PT_ROWS = [
  ['ALL', 'Check-In', 'Lied Rec', '0605-0610', 'FLT/CCs'],
  ['ALL', 'Warm-Ups', 'Lied Rec', '0610-0620', 'A53/PFO'],
  ['ALL', 'Workout Brief', 'Lied Rec', '0620-0625', 'A53/PFO'],
  ['ALL', 'Workout', 'Lied Rec', '0625-0710', 'A53/PFO'],
  ['ALL', 'Stretching & Announcements', 'Lied Rec', '0710-0720', 'A53/PFO'],
  ['ALL', 'Flight Dismissal', 'Lied Rec', '0720-0725', 'FLT/CCs'],
];
const PT_OBJ = ['GMC: 4.2     POC: 4.2',
  'Increase every cadet\'s physical fitness through calisthenic and aerobic workouts, to prepare cadets for a lifestyle of fitness and to perform well on the Physical Fitness Assessment.',
  '4.2 is assessed with Performance Measure Example 2 (successfully instruct a flight-sized element through a structured physical training session); cadets assigned to lead warm-ups or the workout are evaluated against it.'];
const PT_HAZ = (aed) => [
  ['Dehydration', 'III', 'D', 'Low', 'Cadets will have water bottles to participate', 'Low', 'Cadets have been issued detachment water bottles or bring their own'],
  ['Minor injuries: shoulders, knees, muscles, joints from exercises', 'IV', 'C', 'Low', 'Short breaks let cadets keep or adjust proper form', 'Low', 'The PFO team puts short rest periods in the PT plan'],
  ['Minor injuries: slipping, tripping, falling', 'IV', 'D', 'Low', 'Cadets warn others and clean up a dangerous spot when found', 'Low', 'The POCIC and participating cadets announce observed issues'],
  ['Inclement weather (travel to and from event)', 'III', 'D', 'Low', 'Cadets who need rides to the event get one', 'Low', 'FLT/CCs communicate with their cadets to set up ride shares'],
  ['Cardiac issues', 'I', 'E', 'Medium', aed, 'Low', 'AED will be obtained if needed'],
  ['Severe weather (tornado, blizzard)', 'I', 'E', 'Medium', 'PT will be cancelled', 'Low', 'Cancellation sent through Teams, then a phone call from each FLT/CC; WG/CC notifies cadre'],
  ['Cold or freezing weather', 'III', 'E', 'Low', 'Cadets bring cold weather gear; event is inside', 'Low', 'Cadets told to bring cold weather gear or be sent home; location changes sent on Teams'],
];
const LLAB_HAZ = (aed, wx) => [
  ['Minor injuries: slipping, tripping, falling', 'IV', 'D', 'Low', 'Marching involves inherent tripping risk; trainers make cadets aware of it during instruction', 'Low', 'Evaluators and POC outside the activity announce issues seen'],
  ['Inclement weather (travel to and from event)', 'III', 'D', 'Low', 'Cadets who need rides to the event get one', 'Low', wx],
  ['Cardiac issues', 'I', 'E', 'Medium', aed, 'Low', 'AED will be obtained if needed'],
  ['Severe weather (tornado, blizzard)', 'I', 'E', 'Medium', 'LLAB will be cancelled', 'Low', 'Cancellation sent through Teams, then a phone call from each FLT/CC; WG/CC notifies cadre'],
  ['Cold or freezing weather', 'III', 'E', 'Low', 'Cadets bring cold weather gear; event is inside', 'Low', 'Cadets told to bring cold weather gear or be sent home; location changes sent on Teams'],
];
const EVENTS = [
  { title: 'Week 15 - Monday PT', short: 'Week 15 - Monday PT', when: '30 Nov 2026 at 0605', uod: 'PTG', where: 'Lied Rec', rows: PT_ROWS, obj: PT_OBJ,
    inout: 'Indoors', wx: ['Mostly Sunny', '48°', '29°', '11%', 'NNW 6 mph'], cao: '24 Nov 2026',
    haz: PT_HAZ('AED is on the first floor across from the front desk'), overall: ['Medium', 'Low'] },
  { title: 'Week 15 - Tuesday LLAB: GLP IV', short: 'Week 15 - Tuesday LLAB: GLP IV', when: '1 Dec 2026 at 0605', uod: 'Warrior', where: 'Pearson Hall Rm 2115',
    rows: [['ALL', 'Check-In', 'Pearson 2nd Floor Hallway', '0605-0615', 'FLT/CCs'], ['ALL', 'Opening Ceremonies', 'Pearson 2115', '0615-0618', 'FLT/CCs'],
      ['ALL', 'Brief of LLAB', 'Pearson 2115', '0618-0621', 'POCIC'], ['ALL', 'Split into Flights & Move to Rooms', 'Pearson Rooms', '0621-0624', 'Primary Trainers'],
      ['ALL', 'GLP Scenario Brief', 'Pearson Rooms', '0624-0627', 'Primary Trainers'], ['ALL', 'Execution', 'Pearson Rooms', '0627-0737', 'Primary Trainers'],
      ['ALL', 'Hotwash in Flights', 'Pearson Rooms', '0737-0745', 'Primary Trainers'], ['ALL', 'Transition Back to Main Room', 'Pearson 2115', '0745-0748', 'Primary Trainers'],
      ['ALL', 'Wing Hotwash and Announcements', 'Pearson 2115', '0748-0800', 'POCIC']],
    obj: ['GMC: 1.3, 3.1, 3.3', 'POC: 1.3, 1.4, 3.1, 3.3', 'Evaluator: C/Maj Plassman'],
    inout: 'Indoors', wx: ['Mostly Sunny', '49°', '32°', '19%', 'SSW 8 mph'], cao: '24 Nov 2026',
    haz: LLAB_HAZ('AED is in the wingroom next to the cadet mailboxes', 'FLT/CCs set up ride shares; LLAB is indoors'), overall: ['Medium', 'Low'] },
  { title: 'Week 15 - Wednesday PT: Fist Bump PT', short: 'Week 15 - Wednesday PT', when: '2 Dec 2026 at 0605', uod: 'PTG', where: 'Lied Rec', rows: PT_ROWS, obj: PT_OBJ,
    inout: 'Indoors', wx: ['Mostly Cloudy', '47°', '32°', '19%', 'SSW 8 mph'], cao: '24 Nov 2026',
    haz: PT_HAZ('AED is on the first floor across from the front desk'), overall: ['Medium', 'Low'] },
  { title: 'Week 15 - Thursday BC LLAB: Debrief', short: 'Week 15 - Thursday BC LLAB', when: '3 Dec 2026 at 0605', uod: 'Warrior', where: 'Pearson Hall Rm 2105',
    rows: [['BC, Trainers', 'Check-In', 'Pearson Hallway', '0605-0615', 'FLT/CCs'], ['BC, Trainers', 'Opening Ceremonies', 'Pearson 2105', '0615-0618', 'FLT/CCs'],
      ['BC, Trainers', 'Brief of LLAB', 'Pearson 2105', '0618-0622', 'POCIC'], ['BC, Trainers', 'How to Debrief Briefing', 'Pearson 2105', '0622-0630', 'POCIC'],
      ['BC, Trainers', 'Dismiss to Rooms', 'A/FLT Rm 2115, B/FLT Rm 2125, C/FLT Rm 2131, D/FLT Rm 2157', '0630-0633', 'Trainers'],
      ['BC, Trainers', 'Execution', 'Pearson Rooms', '0633-0722', 'Trainers'], ['BC, Trainers', 'Transition back to Pearson 2105', 'Pearson 2105', '0722-0725', 'FLT/CCs'],
      ['BC, Trainers', 'Wing Debrief and Announcements', 'Pearson 2105', '0725-0730', 'POCIC']],
    obj: ['GMC: 1.3, 3.1, 3.3', 'POC: 1.3, 1.4, 3.1, 3.3', 'Evaluator: C/Maj Plassman'],
    inout: 'Indoors', wx: ['Rain and Sleet', '43°', '30°', '80%', 'NW 8 mph'], cao: '24 Nov 2026',
    haz: LLAB_HAZ('AED is in the 1st floor hallway', 'FLT/CCs set up ride shares; LLAB moves inside if needed'), overall: ['Medium', 'Low'] },
  { title: 'Week 15 - Thursday BCL LLAB: IFTP', short: 'Week 15 - Thursday BCL LLAB', when: '3 Dec 2026 at 0605', uod: 'Warrior', where: 'Armory',
    rows: [['BCL, Trainers', 'Check-In', 'Armory', '0605-0615', 'Secondary Trainers'], ['BCL, Trainers', 'Brief of LLAB', 'Armory', '0615-0618', 'POCIC'],
      ['BCL, Trainers', 'Transition to Location', 'Armory', '0618-0620', 'Secondary Trainers'], ['BCL, Trainers', 'Execution', 'Armory + Campus', '0620-0720', 'Trainers'],
      ['BCL, Trainers', 'Hotwash in Groups', 'Armory', '0720-0725', 'FLT/CCs'], ['BCL, Trainers', 'Wing Hotwash and Announcements', 'Armory', '0725-0730', 'POCIC']],
    obj: ['GMC: N/A', 'POC: 1.4', 'Evaluator: C/Maj Kingery'],
    inout: 'Indoors/Outdoors', wx: ['Rain and Sleet', '43°', '30°', '80%', 'NW 8 mph'], cao: '24 Nov 2026',
    haz: LLAB_HAZ('AED is in the Armory', 'FLT/CCs set up ride shares; outdoor portion moves inside if needed'), overall: ['Medium', 'Low'] },
];

// ---------- last page: weekly hours, approval, matrix ----------
function closing() {
  const hc = [2200, 4600, 2400, 1600];
  const hr = (a) => row(a.map((t, i) => cell(X(t), hc[i], { align: i >= 2 ? C : L })));
  // Approval: a real Word checkbox for Approve and Disapprove, then large signature and date boxes.
  const ac = [LBL, 6200, W - LBL - 6200];
  const box = () => new d.CheckBox({ checked: false, checkedState: { value: '2612', font: 'Segoe UI Symbol' }, uncheckedState: { value: '2610', font: 'Segoe UI Symbol' } });
  const choice = (t) => [box(), new TextRun({ text: ' ' + t, bold: true, font: FONT, size: 22 })];
  const tick = new Paragraph({ spacing: { before: 60, after: 60 }, children: [...choice('APPROVE'), new TextRun({ text: '\t', font: FONT }), ...choice('DISAPPROVE')],
    tabStops: [{ type: d.TabStopType.LEFT, position: 2600 }] });
  const lbl = (t) => new Paragraph({ children: [new TextRun({ text: t, font: FONT, size: 16, color: '595959' })] });
  const sig = (who) => [
    row([cell(who, LBL, { bold: true, rowSpan: 2, v: VerticalAlign.TOP, shade: GRAY }), cell([tick], W - LBL, { span: 2 })]),
    row([cell([lbl('Signature')], ac[1], { v: VerticalAlign.TOP }), cell([lbl('Date')], ac[2], { v: VerticalAlign.TOP })], 1150),
  ];
  const mc = [2800, 1600, 1600, 1600, 1600, 1600];
  const lvl = { EH: ['Extremely High', 'C00000', 'FFFFFF'], H: ['High', 'FF0000', 'FFFFFF'], M: ['Medium', 'F4B183', '000000'], L: ['Low', '70AD47', 'FFFFFF'] };
  const grid = [
    ['Catastrophic (I)', 'Death, loss of limb, loss of eyes', ['EH', 'EH', 'H', 'H', 'M']],
    ['Critical (II)', 'Non-commissioning or unable to fly: loss of consciousness, significant ligament tears or joint damage', ['EH', 'H', 'H', 'M', 'L']],
    ['Moderate (III)', 'Injury that places a cadet on MRS: broken bone, serious sprain, stitches', ['H', 'M', 'M', 'L', 'L']],
    ['Negligible (IV)', 'No impact to MRS: bumps, bruises, minor sprains', ['M', 'L', 'L', 'L', 'L']],
  ];
  const probs = [['Frequent (A)', 'Continuously experienced'], ['Likely (B)', 'Will occur frequently'], ['Occasional (C)', 'Will occur several times'], ['Seldom (D)', 'Unlikely, but can be expected'], ['Unlikely (E)', 'Improbable, but possible']];
  return [brk(),
    table(hc, [
      row([cell('Weekly mandatory SPMT hours (AFROTCI 36-2011, Vol 3, para 10.3.1.1.1: 6 hours a week, Monday through Sunday, unless the Det/CC approves, and never over 8)', W, { span: 4, bold: true, shade: GRAY })]),
      row(['Day', 'Event', 'Time', 'Hours'].map((t, i) => cell(t, hc[i], { bold: true, shade: LIGHT, align: i >= 2 ? C : L }))),
      hr(['Monday', 'PT', '0605-0725', '1.3']),
      hr(['Tuesday', 'LLAB: GLP IV', '0605-0800', '1.9']),
      hr(['Wednesday', 'PT', '0605-0725', '1.3']),
      hr(['Thursday', 'BC LLAB or BCL LLAB (a cadet attends one)', '0605-0730', '1.4']),
      row([cell('Total for a cadet this week', 9200, { span: 3, bold: true, align: AlignmentType.RIGHT }), cell(X('6.0'), 1600, { bold: true, align: C })]),
      row([cell([p([{ t: 'Over 6 hours? ', b: true }, 'The Det/CC approves before the first event. Det/CC initials: ________  Justification: ', X('N/A')])], W, { span: 4 })]),
    ]),
    gap(160),
    table(ac, [row([cell('4. Approval', W, { span: 3, bold: true, shade: GRAY })]), ...sig('a. A5/DT Approval / Signature'), ...sig('b. OFC Approval / Signature')]),
    gap(160),
    table(mc, [
      row([cell('Risk Assessment Matrix (DAFI 90-802)', W, { span: 6, bold: true, shade: GRAY })]),
      row([cell('Severity \\ Probability', 2800, { bold: true, shade: LIGHT }), ...probs.map((x, i) => cell([p(x[0], { bold: true, align: C, size: 18 }), p(x[1], { size: 14, align: C })], mc[i + 1], { shade: LIGHT }))]),
      ...grid.map(g => row([cell([p(g[0], { bold: true, size: 18 }), p(g[1], { size: 14 })], 2800, { shade: LIGHT }),
        ...g[2].map((x, i) => new TableCell({ width: { size: mc[i + 1], type: WidthType.DXA }, borders: BORDERS, verticalAlign: VerticalAlign.CENTER,
          shading: { type: ShadingType.CLEAR, color: 'auto', fill: lvl[x][1] },
          children: [new Paragraph({ alignment: C, children: [new TextRun({ text: lvl[x][0], bold: true, font: FONT, size: 18, color: lvl[x][2] })] })] }))])),
    ]),
  ];
}

const body = [title(), gap(100), situation(), gap(100)];
EVENTS.forEach((e, i) => { if (i) body.push(brk()); body.push(...eventPage(e), ...riskPage(e)); });
body.push(...closing());

const doc = new Document({
  creator: 'AFROTC Detachment 250', title: 'Det 250 SPMT OPORD Template',
  styles: { default: { document: { run: { font: FONT, size: SZ } } } },
  numbering: { config: [{ reference: 'bul', levels: [{ level: 0, format: d.LevelFormat.BULLET, text: '-', alignment: L, style: { paragraph: { indent: { left: 360, hanging: 200 } } } }] }] },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 720, bottom: 720, left: 720, right: 720, footer: 360 } } },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [
      new TextRun({ children: [PageNumber.CURRENT], font: FONT, size: 18 })] })] }) },
    children: body,
  }],
});
Packer.toBuffer(doc).then(b => { fs.writeFileSync(OUT, b); console.log('wrote', OUT); });
