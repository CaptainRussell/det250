// The made-up 230th Cyberspace Operations Group's shield: node tools/group-patch.mjs
// Writes afas-3420/squadron/art/patch-230.svg (color) and patch-230-ocp.svg (what Col Frank wears; squadron-art.mjs sews it on).
// Drawn on a 1932 wide board, the shape of a real group's shield over a name scroll, then scaled to the 224 box every patch uses.
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const ART = path.join(path.dirname(fileURLToPath(import.meta.url)), '../afas-3420/squadron/art');
const shield = 'M402 20H1530L1712 202Q1590 370 1590 640C1590 800 1648 930 1648 1060C1648 1150 1622 1200 1590 1235C1430 1410 1150 1410 966 1592C782 1410 502 1410 342 1235C310 1200 284 1150 284 1060C284 930 342 800 342 640Q342 370 220 202Z';
// half of the scroll; the other half is its mirror image
const tail = 'M92 890Q72 1010 20 1098Q-16 1168 84 1226Q130 1130 214 1020L150 1000Z';
const half = 'M966 1600V1886C840 1780 700 1716 540 1664C330 1596 84 1490 84 1270C84 1150 212 1080 212 985Q212 940 172 912L132 985C76 935 92 852 155 852C215 852 262 920 278 1030L342 1235Z';
const bolt = 'M1420 196L716 700L896 716L508 1160L1216 772L1030 744Z';
const mirror = (s) => `<g transform="translate(1932 0) scale(-1 1)">${s}</g>`;
const draw = (c) => {
  const side = `<g fill="${c.scroll}" stroke="${c.edge}" stroke-width="30" stroke-linejoin="round"><path d="${tail}"/><circle cx="170" cy="965" r="46" stroke="none"/><path d="${half}"/></g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 224 224" width="224" height="224"><defs><path id="g230l" d="M160 1310C250 1480 440 1560 600 1614Q790 1674 910 1760"/><path id="g230r" d="M1022 1760Q1142 1674 1332 1614C1492 1560 1682 1480 1772 1310"/><clipPath id="g230c"><circle cx="966" cy="690" r="400"/></clipPath></defs>
<g transform="translate(0 1.500) scale(.1159)">
${side}${mirror(side)}<path d="M949 1580V1852L966 1867L983 1852V1580Z" fill="${c.scroll}"/>
<path d="${shield}" fill="${c.field}" stroke="${c.edge}" stroke-width="44" stroke-linejoin="round"/>
<circle cx="966" cy="690" r="400" fill="${c.globe}"/>
<g clip-path="url(#g230c)" fill="none" stroke="${c.grid}" stroke-width="20"><path d="M566 690H1366M966 290V1090M560 480Q966 560 1372 480M560 900Q966 820 1372 900"/><ellipse cx="966" cy="690" rx="215" ry="400"/></g>
<circle cx="966" cy="690" r="400" fill="none" stroke="${c.line}" stroke-width="24"/>
<path d="${bolt}" fill="${c.bolt}" stroke="${c.line}" stroke-width="34" stroke-linejoin="miter"/>
<g font-family="Arial,Helvetica,sans-serif" font-weight="700" font-size="118" fill="${c.text}"><text textLength="905" lengthAdjust="spacingAndGlyphs"><textPath href="#g230l">230TH CYBERSPACE</textPath></text><text textLength="905" lengthAdjust="spacingAndGlyphs"><textPath href="#g230r">OPERATIONS GROUP</textPath></text></g>
</g></svg>
`;
};
fs.writeFileSync(path.join(ART, 'patch-230.svg'), draw({ field: '#14275c', edge: '#f1be48', globe: '#2f7fc4', grid: '#cfe6f7', line: '#0b1433', bolt: '#f1be48', scroll: '#ffffff', text: '#14275c' }));
fs.writeFileSync(path.join(ART, 'patch-230-ocp.svg'), draw({ field: '#46462f', edge: '#1f1b16', globe: '#6f3b20', grid: '#b7a77a', line: '#1f1b16', bolt: '#c8b88a', scroll: '#8d8560', text: '#1f1b16' }));
