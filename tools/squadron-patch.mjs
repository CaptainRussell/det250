// Draws the six patches people proposed for the made-up 250th Cyberspace Operations Squadron, in color and in OCP colors (Captain Russell,
// 29 Dec 2026: the class votes six down to three, then picks one, in lesson 1), and patch-none.svg, the empty one from before the vote.
//   node tools/squadron-patch.mjs
// Writes afas-3420/squadron/art/patch-<name>.svg and patch-<name>-ocp.svg. The OCP ones are sewn on the portraits, so run
// tools/squadron-art.mjs afterwards to redraw them. Each one is a disc of 250 COS shape: a motto scroll above, the name below.
import { writeFileSync } from 'node:fs';

const OUT = new URL('../afas-3420/squadron/art/', import.meta.url);

const COLORS = {
  'owl': {
    field: '#0d1730', edge: '#f1be48', net: '#3c7fc4', node: '#6fd3e8',
    line: '#2b1808', body: '#a8703a', wing: '#7d4c22', belly: '#f0d9ae', fleck: '#b98347',
    face: '#fbeed3', iris: '#f1be48', pupil: '#0b0d14', shine: '#fff', beak: '#ee9a35',
    scroll: '#16264a', text: '#f1be48',
  },
  // The body is the lightest cloth on the patch, so the owl stands off the brown field.
  'owl-ocp': {
    field: '#5a2f1a', edge: '#1f1b16', net: '#1f1b16', node: '#c2b48a',
    line: '#1a1712', body: '#b3a475', wing: '#77704a', belly: '#ddd2aa', fleck: '#8b8055',
    face: '#ebe2c0', iris: '#a8703a', pupil: '#14120e', shine: '#f4eed6', beak: '#b06a34',
    scroll: '#8d8460', text: '#1f1b16',
  },
  'spider': { field: '#0e5a66', edge: '#f1be48', net: '#8fdde4', node: '#d9f6f8', line: '#0a0f1a', body: '#1c2234', leg: '#141929', iris: '#f1be48', shine: '#fff', bolt: '#f1be48', scroll: '#0d2230', text: '#f1be48' },
  'spider-ocp': { field: '#46462f', edge: '#1f1b16', net: '#a79c70', node: '#c9bd90', line: '#14120e', body: '#5a2f1a', leg: '#1f1b16', iris: '#d8cba0', shine: '#f4eed6', bolt: '#d8cba0', scroll: '#8d8460', text: '#1f1b16' },
  'wolf': { field: '#1f4fa3', edge: '#f1be48', line: '#0b1433', dark: '#4a5468', fur: '#8e9ab0', light: '#e9edf4', iris: '#f1be48', nose: '#10141f', bolt: '#f1be48', scroll: '#10214a', text: '#f1be48' },
  'wolf-ocp': { field: '#5a2f1a', edge: '#1f1b16', line: '#1a1712', dark: '#5c5a3e', fur: '#968b62', light: '#ddd2aa', iris: '#b06a34', nose: '#14120e', bolt: '#c8b88a', scroll: '#8d8460', text: '#1f1b16' },
  'none': { field: '#0d1730', edge: '#f1be48', scroll: '#16264a', text: '#f1be48' },
  'octopus': { field: '#132a5c', edge: '#f1be48', line: '#1d0b1d', body: '#c8543c', dark: '#96362a', light: '#f2a184', face: '#fbeed3', pupil: '#0b0d14', shine: '#fff', node: '#6fd3e8', bolt: '#f1be48', scroll: '#0d1b3e', text: '#f1be48' },
  'octopus-ocp': { field: '#5a2f1a', edge: '#1f1b16', line: '#1a1712', body: '#b3a475', dark: '#77704a', light: '#ddd2aa', face: '#ebe2c0', pupil: '#14120e', shine: '#f4eed6', node: '#c2b48a', bolt: '#c8b88a', scroll: '#8d8460', text: '#1f1b16' },
  'raven': { field: '#c9d3e3', edge: '#f1be48', line: '#0a0e1a', body: '#1a2338', wing: '#2f3d5f', sheen: '#5673ad', beak: '#3a4250', iris: '#f1be48', bolt: '#e0a32a', scroll: '#16264a', text: '#f1be48' },
  'raven-ocp': { field: '#a79c70', edge: '#1f1b16', line: '#14120e', body: '#1f1b16', wing: '#46462f', sheen: '#77704a', beak: '#5a2f1a', iris: '#ddd2aa', bolt: '#5a2f1a', scroll: '#8d8460', text: '#1f1b16' },
  'cobra': { field: '#171d2b', edge: '#f1be48', line: '#06130d', body: '#2f9a5f', dark: '#1c6a42', light: '#e6d79a', bar: '#c3a85a', iris: '#f1be48', tongue: '#e2574a', bolt: '#f1be48', scroll: '#10301f', text: '#f1be48' },
  'cobra-ocp': { field: '#5a2f1a', edge: '#1f1b16', line: '#1a1712', body: '#8b8055', dark: '#5c5a3e', light: '#ddd2aa', bar: '#a79c70', iris: '#d8cba0', tongue: '#b06a34', bolt: '#c8b88a', scroll: '#8d8460', text: '#1f1b16' },
};

const both = (f) => f + `<g transform="matrix(-1 0 0 1 224 0)">${f}</g>`;

const owl = (c) => `<g stroke="${c.line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
${both(`<path d="M98 177v7M91 176l-3 7M105 176l2 7" fill="none" stroke="${c.beak}" stroke-width="5"/>`)}
<path d="M112 58c12 0 22 2 30 6 5-6 11-10 18-12 2 10 1 19-3 27 6 9 8 19 8 31 0 42-18 68-53 68s-53-26-53-68c0-12 2-22 8-31-4-8-5-17-3-27 7 2 13 6 18 12 8-4 18-6 30-6z" fill="${c.body}"/>
${both(`<path d="M61 118c-10 14-10 32 1 45 11-7 15-22 12-38z" fill="${c.wing}"/>`)}
<path d="M112 128c20 0 30 10 30 23 0 15-12 25-30 25s-30-10-30-25c0-13 10-23 30-23z" fill="${c.belly}" stroke="none"/>
<path d="M93 143q4.500 5 9 0M107.500 143q4.500 5 9 0M122 143q4.500 5 9 0M100 153q4.500 5 9 0M115 153q4.500 5 9 0M107.500 163q4.500 5 9 0" fill="none" stroke="${c.fleck}" stroke-width="3"/>
</g>
${both(`<circle cx="88" cy="102" r="25" fill="${c.face}" stroke="${c.line}" stroke-width="3"/><circle cx="90" cy="103" r="18.500" fill="${c.iris}"/><circle cx="90.500" cy="103" r="14" fill="${c.pupil}"/>`)}
${[85, 128].map((x) => `<circle cx="${x + 1}" cy="97" r="5" fill="${c.shine}"/><circle cx="${x + 10}" cy="109" r="2.400" fill="${c.shine}"/>`).join('')}
<path d="M112 113c6 0 9 3 8 6-2 5-5 8-8 10-3-2-6-5-8-10-1-3 2-6 8-6z" fill="${c.beak}" stroke="${c.line}" stroke-width="2.500" stroke-linejoin="round"/>`;

const owlArt = (c) => `${both(`<path d="M58 64L45 86L38 112L46 138L58 160L80 178M38 112H70M46 138H70" fill="none" stroke="${c.net}" stroke-width="2.500" opacity=".8"/><g fill="${c.node}"><circle cx="58" cy="64" r="4.500"/><circle cx="38" cy="112" r="4.500"/><circle cx="58" cy="160" r="4.500"/></g>`)}
<g transform="translate(112 112) scale(.98) translate(-112 -117)">${owl(c)}</g>`;

// a spider seen from above on a web that doubles as a network: every crossing on the third ring is a node
const at = (r, a) => [112 + r * Math.sin(a * Math.PI / 180), 112 - r * Math.cos(a * Math.PI / 180)].map((v) => v.toFixed(1)).join(' ');
const SPOKES = [0, 36, 72, 108, 144, 180, 216, 252, 288, 324].map((a) => a + 18);
const ring = (r) => 'M' + at(r, SPOKES[0]) + SPOKES.map((a) => `Q${at(r * 0.86, a + 18)} ${at(r, a + 36)}`).join('');
const spiderArt = (c) => `<g fill="none" stroke="${c.net}" stroke-width="2.200" stroke-linejoin="round"><path d="${SPOKES.map((a) => `M112 112L${at(82, a)}`).join('')}"/><path d="${ring(28)}${ring(48)}${ring(68)}"/></g><g fill="${c.node}">${SPOKES.map((a) => `<circle cx="${at(68, a).split(' ')[0]}" cy="${at(68, a).split(' ')[1]}" r="3.600"/>`).join('')}</g>
<g fill="none" stroke-linecap="round" stroke-linejoin="round">${[['#', 10], ['', 6.5]].map(([o, w]) => `<g stroke="${o ? c.field : c.leg}" stroke-width="${w}">${both('<path d="M101 88L82 72L79 45M98 95L68 86L51 66M98 102L67 108L49 131M101 108L78 128L74 165"/>')}</g>`).join('')}</g>
<g stroke="${c.line}" stroke-width="3.500"><path d="M112 106c19 0 29 15 29 32 0 19-13 34-29 34s-29-15-29-34c0-17 10-32 29-32z" fill="${c.body}"/><path d="M112 65c17 0 27 11 27 24s-11 23-27 23-27-10-27-23 10-24 27-24z" fill="${c.body}"/></g>
<path d="M117 117L100 143h10l-4 21 18-28h-10z" fill="${c.bolt}" stroke="${c.line}" stroke-width="2" stroke-linejoin="round"/>
${both(`<circle cx="101" cy="87" r="9.500" fill="${c.iris}"/><circle cx="102" cy="87" r="6.200" fill="${c.line}"/>`)}<g fill="${c.shine}"><circle cx="100" cy="84.500" r="2.400"/><circle cx="120" cy="84.500" r="2.400"/></g>`;

// a wolf looking straight at you, a bolt on each side
const HEAD = 'L98 66L74 34L67 78L57 104L64 108L56 126L68 128L64 144L79 146L88 164L112 182';
const wolfArt = (c) => `<g transform="translate(112 114) scale(.93) translate(-112 -109)">${both(`<path d="M59 62L33 106h13l-7 40 27-50H52z" fill="${c.bolt}" stroke="${c.line}" stroke-width="3" stroke-linejoin="round"/>`)}
${both(`<path d="M112 70${HEAD}" fill="${c.dark}" stroke="${c.line}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`)}<path d="M108 74h8v102h-8z" fill="${c.dark}"/>
${both(`<path d="M113 72L100 70L82 86L70 106L78 110L72 124L84 126L82 138L94 142L100 160L113 172z" fill="${c.fur}"/>`)}${both(`<path d="M78 47L74 78L92 68z" fill="${c.light}"/><path d="M113 118L103 108L84 98L76 110L84 114L80 124L92 128L92 138L101 144L104 160L113 170z" fill="${c.light}"/>`)}
${both(`<path d="M113 74L106 92L113 116z" fill="${c.dark}"/><path d="M81 96L103 105L99 113L88 110z" fill="${c.iris}" stroke="${c.line}" stroke-width="3" stroke-linejoin="round"/><circle cx="96" cy="107.500" r="3.600" fill="${c.line}"/>`)}
<path d="M112 138c8 0 13 3 13 7 0 5-7 11-13 11s-13-6-13-11c0-4 5-7 13-7z" fill="${c.nose}"/><path d="M112 155v8M112 163q-7 6-13 1M112 163q7 6 13 1" fill="none" stroke="${c.nose}" stroke-width="3" stroke-linecap="round"/></g>`;

// an octopus with a job in every arm
const arm = (d, c) => `<path d="${d}" stroke="${c.line}" stroke-width="18"/><path d="${d}" stroke="${c.body}" stroke-width="11.500"/>`;
const octopusArt = (c) => `<g fill="none" stroke-linecap="round" stroke-linejoin="round">${both(arm('M90 122C66 128 62 104 48 104C38 104 38 118 48 119', c) + arm('M94 130C76 146 60 134 50 146C44 155 56 162 62 154', c))}${both(arm('M104 134C102 156 84 154 80 168C79 178 91 180 94 172', c))}</g>
<path d="M112 46c27 0 43 18 43 42 0 16-8 24-10 34-2 14-14 22-33 22s-31-8-33-22c-2-10-10-18-10-34 0-24 16-42 43-42z" fill="${c.body}" stroke="${c.line}" stroke-width="4"/>
<path d="M86 66c5-8 13-12 22-12" fill="none" stroke="${c.light}" stroke-width="6" stroke-linecap="round"/><g fill="${c.dark}"><circle cx="134" cy="62" r="4"/><circle cx="143" cy="73" r="3"/><circle cx="131" cy="73" r="2.500"/></g>
${both(`<circle cx="94" cy="102" r="15.500" fill="${c.face}" stroke="${c.line}" stroke-width="3"/><circle cx="96" cy="103" r="9.500" fill="${c.pupil}"/>`)}<g fill="${c.shine}"><circle cx="93" cy="99" r="3.600"/><circle cx="125" cy="99" r="3.600"/></g>
<path d="M104 126q8 7 16 0" fill="none" stroke="${c.line}" stroke-width="3.500" stroke-linecap="round"/>
${both(`<g fill="${c.light}"><circle cx="66" cy="112" r="2"/><circle cx="74" cy="121" r="2"/><circle cx="66" cy="140" r="2"/><circle cx="78" cy="140" r="2"/><circle cx="92" cy="153" r="2"/></g>`)}
<path d="M115 150L101 170h9l-4 17 17-24h-10z" fill="${c.bolt}" stroke="${c.line}" stroke-width="2.500" stroke-linejoin="round"/>`;

// a raven coming in with a bolt in its claws
const ravenArt = (c) => `<path d="M122 150L92 170l16 1-16 17 38-22-16-1z" fill="${c.bolt}" stroke="${c.line}" stroke-width="3" stroke-linejoin="round"/>
<g stroke="${c.line}" stroke-width="4" stroke-linejoin="round"><path d="M104 108L84 154L96 150L100 166L110 154L120 164L124 148L138 150L128 112z" fill="${c.wing}"/>
${both(`<path d="M104 92C96 70 78 56 48 58L54 70L36 72L46 84L32 92L46 99L36 112L52 114L48 128L66 122L70 134L98 128z" fill="${c.wing}"/><path d="M104 92C96 76 82 67 62 66L70 80L58 84L70 92L62 101L76 104L78 114L100 116z" fill="${c.sheen}" stroke="none"/>`)}
<path d="M112 74c16 0 24 16 22 36-1 18-9 34-22 42-13-8-21-24-22-42-2-20 6-36 22-36z" fill="${c.body}"/></g>
<path d="M102 112l5 8 5-8 5 8 5-8M102 126l5 8 5-8 5 8 5-8" fill="none" stroke="${c.sheen}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
<g stroke="${c.line}" stroke-linejoin="round"><path d="M128 64L158 73C150 80 140 83 124 84z" fill="${c.beak}" stroke-width="3.500"/><path d="M130 75L156 73" stroke-width="2.500"/><path d="M90 96C86 68 96 50 114 50C130 50 136 62 134 74C132 86 126 92 128 100z" fill="${c.body}" stroke="none"/><path d="M91 90C87 66 96 50 114 50C130 50 136 62 134 74C132 82 129 86 128 92" fill="none" stroke-width="4" stroke-linecap="round"/></g>
<circle cx="119" cy="68" r="6.500" fill="${c.iris}"/><circle cx="120.500" cy="68" r="3.200" fill="${c.line}"/><path d="M110 60l18 4" stroke="${c.line}" stroke-width="3.500" stroke-linecap="round"/>`;

// a cobra up on its coils, hood open
const cobraArt = (c) => `<g stroke="${c.line}" stroke-width="4" stroke-linejoin="round">${both(`<path d="M58 62L40 98h12l-7 32 26-42H59z" fill="${c.bolt}" stroke-width="3"/>`)}
<ellipse cx="112" cy="168" rx="50" ry="14" fill="${c.dark}"/><ellipse cx="112" cy="154" rx="40" ry="13" fill="${c.body}"/>
<path d="M112 46c14 0 20 7 25 16 9 12 18 26 13 46-4 16-18 24-22 44h-32c-4-20-18-28-22-44-5-20 4-34 13-46 5-9 11-16 25-16z" fill="${c.body}"/>
<path d="M112 84c10 0 15 6 15 18 0 16-7 28-3 50h-24c4-22-3-34-3-50 0-12 5-18 15-18z" fill="${c.light}" stroke="none"/></g>
<path d="M98 104h28M99 114h26M101 124h22M102 134h20M101 144h22" stroke="${c.bar}" stroke-width="3" stroke-linecap="round"/>
${both(`<path d="M86 74C78 86 78 104 88 118" fill="none" stroke="${c.dark}" stroke-width="7" stroke-linecap="round"/>`)}
<path d="M106 90v10l-6 8M106 100l5 8" transform="translate(6 -2)" fill="none" stroke="${c.tongue}" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M112 42c15 0 23 10 22 22-1 10-6 14-9 22-2 6-7 9-13 9s-11-3-13-9c-3-8-8-12-9-22-1-12 7-22 22-22z" fill="${c.body}" stroke="${c.line}" stroke-width="4"/>
${both(`<path d="M92 61L108 69L104 76L95 72z" fill="${c.iris}" stroke="${c.line}" stroke-width="2.500" stroke-linejoin="round"/><path d="M102 66v8" stroke="${c.line}" stroke-width="3"/><circle cx="108" cy="83" r="1.600" fill="${c.line}"/>`)}`;

const noneArt = (c) => `<circle cx="112" cy="112" r="66" fill="none" stroke="${c.edge}" stroke-width="3.500" stroke-dasharray="11 9" stroke-linecap="round" opacity=".75"/><path d="M92 92c1-13 9-20 21-20 13 0 21 8 21 19 0 15-20 17-20 34" fill="none" stroke="${c.edge}" stroke-width="13" stroke-linecap="round"/><circle cx="114" cy="148" r="8.500" fill="${c.edge}"/>`;

const DRAW = { none: [noneArt, ''], octopus: [octopusArt, 'MULTAE MANUS UNA MENS'], raven: [ravenArt, 'AUDIMUS OMNIA'], cobra: [cobraArt, 'SILENTIO FERIMUS'], owl: [owlArt, 'OCULI IN TENEBRIS'], spider: [spiderArt, 'OMNE FILUM SENTIMUS'], wolf: [wolfArt, 'SEMPER VENAMUR'] };
const draw = (c, art, motto) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224" width="224" height="224"><defs><path id="t" d="M22.5 112a89.5 89.5 0 0 1 179.0 0"/><path id="u" d="M13.5 112a98.5 98.5 0 0 0 197.0 0"/></defs><circle cx="112" cy="112" r="84" fill="${c.field}" stroke="${c.edge}" stroke-width="4"/>
${art(c)}
<path d="M7.7 87.9A107 107 0 0 1 216.3 87.9L190.9 93.8A81 81 0 0 0 33.1 93.8zM7.7 136.1A107 107 0 0 0 216.3 136.1L190.9 130.2A81 81 0 0 1 33.1 130.2z" fill="${c.scroll}" stroke="${c.edge}" stroke-width="4" stroke-linejoin="round"/>
<g font-family="Arial,Helvetica,sans-serif" font-weight="700" fill="${c.text}" text-anchor="middle"><text font-size="${motto.length > 20 ? 14.5 : 16}" letter-spacing="${motto.length > 20 ? .5 : motto.length > 18 ? 1 : 2}"><textPath href="#t" startOffset="50%">${motto}</textPath></text><text font-size="12.500" letter-spacing=".3"><textPath href="#u" startOffset="50%">250TH CYBERSPACE OPERATIONS SQ</textPath></text></g></svg>
`;

for (const [name, c] of Object.entries(COLORS)) writeFileSync(new URL(`patch-${name}.svg`, OUT), draw(c, ...DRAW[name.split('-')[0]]));
