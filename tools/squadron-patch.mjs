// Draws the made-up 250th Cyberspace Operations Squadron's patch, in color and in OCP colors.
//   node tools/squadron-patch.mjs
// Writes afas-3420/squadron/art/patch.svg and patch-ocp.svg. The OCP one is sewn on the
// portraits, so run tools/squadron-art.mjs afterwards to redraw them.
import { writeFileSync } from 'node:fs';

const OUT = new URL('../afas-3420/squadron/art/', import.meta.url);

const COLORS = {
  'patch': {
    field: '#0d1730', edge: '#f1be48', net: '#3c7fc4', node: '#6fd3e8',
    line: '#2b1808', body: '#a8703a', wing: '#7d4c22', belly: '#f0d9ae', fleck: '#b98347',
    face: '#fbeed3', iris: '#f1be48', pupil: '#0b0d14', shine: '#fff', beak: '#ee9a35',
    scroll: '#16264a', text: '#f1be48',
  },
  // The body is the lightest cloth on the patch, so the owl stands off the brown field.
  'patch-ocp': {
    field: '#5a2f1a', edge: '#1f1b16', net: '#1f1b16', node: '#c2b48a',
    line: '#1a1712', body: '#b3a475', wing: '#77704a', belly: '#ddd2aa', fleck: '#8b8055',
    face: '#ebe2c0', iris: '#a8703a', pupil: '#14120e', shine: '#f4eed6', beak: '#b06a34',
    scroll: '#8d8460', text: '#1f1b16',
  },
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

const draw = (c) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224" width="224" height="224"><defs><path id="t" d="M22.5 112a89.5 89.5 0 0 1 179.0 0"/><path id="u" d="M13.5 112a98.5 98.5 0 0 0 197.0 0"/></defs><circle cx="112" cy="112" r="84" fill="${c.field}" stroke="${c.edge}" stroke-width="4"/>
${both(`<path d="M58 64L45 86L38 112L46 138L58 160L80 178M38 112H70M46 138H70" fill="none" stroke="${c.net}" stroke-width="2.500" opacity=".8"/><g fill="${c.node}"><circle cx="58" cy="64" r="4.500"/><circle cx="38" cy="112" r="4.500"/><circle cx="58" cy="160" r="4.500"/></g>`)}
<g transform="translate(112 112) scale(.98) translate(-112 -117)">${owl(c)}</g>
<path d="M7.7 87.9A107 107 0 0 1 216.3 87.9L190.9 93.8A81 81 0 0 0 33.1 93.8zM7.7 136.1A107 107 0 0 0 216.3 136.1L190.9 130.2A81 81 0 0 1 33.1 130.2z" fill="${c.scroll}" stroke="${c.edge}" stroke-width="4" stroke-linejoin="round"/>
<g font-family="Arial,Helvetica,sans-serif" font-weight="700" fill="${c.text}" text-anchor="middle"><text font-size="16" letter-spacing="2"><textPath href="#t" startOffset="50%">OCULI IN TENEBRIS</textPath></text><text font-size="12.500" letter-spacing=".3"><textPath href="#u" startOffset="50%">250TH CYBERSPACE OPERATIONS SQ</textPath></text></g></svg>
`;

for (const [name, c] of Object.entries(COLORS)) writeFileSync(new URL(name + '.svg', OUT), draw(c));
