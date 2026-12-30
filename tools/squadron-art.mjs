/* Draws the portraits of the made-up 250 COS: node tools/squadron-art.mjs [id ...]
 * Reads each person's `look` in afas-3420/squadron/squadron.js and writes afas-3420/squadron/art/<id>.svg (240 x 240; add #owl, #wolf
 * and so on for the squadron patch on the sleeve). To use a photo
 * instead, put it in that folder and name it in the person's `pic` (say 'stone.webp'). Ranks are the real insignia (art/rank/). */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '../afas-3420/squadron');
globalThis.window = {};
(0, eval)(fs.readFileSync(path.join(DIR, 'squadron.js'), 'utf8'));
const { people, others, patches } = window.SQUADRON;

// [skin, shadow, lip]
const SKIN = [['#f6d3bd', '#e2ae95', '#c9786c'], ['#efc3a4', '#d79f7e', '#bd6e60'], ['#e2b08a', '#c68e68', '#ac6250'], ['#cd9468', '#ae764d', '#97533f'], ['#b07a50', '#8f5f3b', '#834833'], ['#8a5a3c', '#6d442c', '#6b3529'], ['#643f2b', '#4b2d1e', '#512820']];
const HAIR = [['#1b1614', '#3a302b'], ['#3a271c', '#5b4030'], ['#5f4128', '#83603f'], ['#8f4722', '#b96a3a'], ['#6f6c6b', '#94918f'], ['#c9c7c4', '#e9e7e4'], ['#c79a55', '#e6c183']];
const BG = { c: ['#2b4a7c', '#16294a'], a: ['#8a5a1e', '#45290c'], b: ['#1f6e6c', '#0d3636'] };
const f = (n) => +n.toFixed(1);

// real insignia, the same pictures as the Cyberwarfare briefing: art/rank/<rank>.png, and <rank>-ocp.png as sewn on the OCP
// (spice brown thread, and black for 1st Lt, Capt, Lt Col and Col)
const rankKey = (p) => p.title === 'First Sergeant' ? 'first' : p.rank.toLowerCase().replace(' ', '-');
const png = (k) => 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, 'art/rank', k + '.png')).toString('base64');
const insignia = (k, x, y, w, h, extra) => `<image href="${png(k)}" x="${f(x - w / 2)}" y="${f(y - h / 2)}" width="${w}" height="${h}" ${extra || ''}/>`;

// career field badge (squadron.js `badge`), its foot at y: pinned on blues, sewn over the U.S. Air Force tape on the OCP
const badge = (p, x, y) => {
  if (!p.badge) return '';
  const file = path.join(DIR, 'art/badge', p.badge + (p.look.blues ? '' : '-ocp') + '.png'), b = fs.readFileSync(file);
  const w = /operator/.test(p.badge) ? 37 : 28, h = w * b.readUInt32BE(20) / b.readUInt32BE(16); // PNG header: width, height
  const cloth = p.look.blues ? '' : `<rect x="${f(x - w / 2 - 2)}" y="${f(y - h - 1.5)}" width="${w + 4}" height="${f(h + 3)}" rx="1.500" fill="url(#tape)" stroke="#6b6447" stroke-width=".8"/>`;
  return `${cloth}<image href="data:image/png;base64,${b.toString('base64')}" x="${f(x - w / 2)}" y="${f(y - h)}" width="${w}" height="${f(h)}"/>`;
};

// the Commander's Insignia, small (about a quarter of the name tape's width), sewn over the name tape: only on someone in command (`cmd` in squadron.js)
const command = (p, x, y) => p.cmd ? `<rect x="${x - 6.5}" y="${y - 13.5}" width="13" height="12.500" rx="1" fill="url(#tape)" stroke="#6b6447" stroke-width=".8"/><image href="data:image/png;base64,${fs.readFileSync(path.join(DIR, 'art/badge/commander-ocp.png')).toString('base64')}" x="${x - 5.5}" y="${y - 12.6}" width="11" height="10.600"/>` : '';

// what the OCP sleeves carry, on Velcro: the flag (stars to the front) over the squadron patch on the wearer's right sleeve, and the
// duty identifier tab over the Air Combat Command patch on the left. `tab` in squadron.js wins over the badge's own.
const TAB = { operator: 'CYBER', support: 'COMM', intel: 'ISR' };
const patch = (file) => fs.readFileSync(path.join(DIR, 'art', file + '.svg'), 'utf8').replace(/<\/?svg[^>]*>/g, '').trim();
const ACC = patch('acc-ocp');
// every design is inside the portrait and hidden, and the address picks the one that shows: art/<id>.svg#wolf. With none, the Velcro is bare
const cut = (s) => s.replace(/<defs>.*?<\/defs>/s, '');
const SQ = `<style>.pt{display:none}.pt:target{display:inline}</style>${patch('patch-owl-ocp').match(/<defs>.*?<\/defs>/s)[0]}${Object.keys(patches).map((k) => `<g class="pt" id="${k}">${cut(patch(`patch-${k}-ocp`))}</g>`).join('')}`;
const FLAG = `<rect x="-17.500" y="-10" width="35" height="20" rx="1" fill="#b3a47c" stroke="#7d7250" stroke-width=".8"/><path d="${Array.from({ length: 7 }, (_, i) => `M-16 ${f(-7.8 + i * 2.6)}h32`).join('')}" stroke="#6e3524" stroke-width="1.300"/><rect x="2" y="-8.500" width="14" height="9.700" fill="#5c2c20"/><g fill="#c9bb92">${Array.from({ length: 12 }, (_, i) => `<circle cx="${f(4 + (i % 4) * 3.3)}" cy="${f(-6.8 + Math.floor(i / 4) * 3)}" r=".7"/>`).join('')}</g>`;
const velcro = (y, h) => `<rect x="-19.500" y="${y}" width="39" height="${h}" rx="1.500" fill="#80704e" stroke="#5b553d" stroke-width=".8"/><rect x="-19.500" y="${y}" width="39" height="${h}" rx="1.500" fill="url(#vel)"/>`;
const sleeves = (p, B, bs) => {
  const tab = p.tab || TAB[(p.badge || '').split('-')[0]];
  const pocket = `<rect x="-21" y="-12.500" width="42" height="74" rx="2" fill="url(#ocp)" stroke="#5b553d" stroke-width="1"/>`;
  const sx = 97 * bs + (bs < 0.95 ? 4 : 0), k = bs < 0.9 ? 0.9 : bs < 0.95 ? 0.95 : 1, ax = 74 * bs, y = 228 + B.sh * 0.7, bow = B.hip > 4 ? 10 : B.hip < -9 ? -9 : -3;
  return `<path d="M${f(120 - ax)} ${f(y + 8)}q${-bow - 6} 28 ${-bow} 62M${f(120 + ax)} ${f(y + 8)}q${bow + 6} 28 ${bow} 62" fill="none" stroke="#5b553d" stroke-width="1.800"/>
    <g transform="translate(${f(120 - sx)} ${f(y)}) rotate(7) scale(${k})">${pocket}${velcro(-11, 71)}${FLAG}${p.patch === '' ? '' : `<g transform="translate(0 34) scale(.156) translate(-112 -112)">${p.patch ? patch(p.patch) : SQ}</g>`}</g>
    <g transform="translate(${f(120 + sx)} ${f(y)}) rotate(-7) scale(${k})">${pocket}${velcro(-11, 22)}${velcro(14, 46)}${tab ? `<rect x="-17.500" y="-10" width="35" height="20" rx="1" fill="url(#tape)" stroke="#6e3a22" stroke-width="1.400"/><text y="${3 + 5 / tab.length}" font-family="Arial,sans-serif" font-size="${[13, 10, 9.4][tab.length - 3]}" font-weight="700" fill="#6e3a22" text-anchor="middle">${tab}</text>` : ''}<g transform="translate(0 37) scale(.165) translate(-112 -108)">${ACC}</g></g>`;
};

// how a person is built (`build` in their look; `up` moves them up or down in the frame for height). s = shoulder width, sh and tr = how far
// the shoulder and the slope beside the neck drop, neck = added neck width, face and jaw = added face width, head = head size (it grows with
// the shoulders, so no one gets a small head on a big frame), hip = how far the body widens below
const BUILD = {
  skinny: { s: 0.84, sh: 10, tr: 7, neck: -6, face: 0.88, jaw: -0.07, head: 1.05, hip: -8 },
  slim: { s: 0.94, sh: 3, tr: 2, neck: -2, face: 0.96, jaw: -0.03, head: 1.09, hip: -3 },
  average: { s: 1, sh: 0, tr: 0, neck: 0, face: 1, jaw: 0, head: 1.13, hip: 0 },
  athletic: { s: 1.05, sh: -4, tr: -4, neck: 4, face: 1.03, jaw: 0.05, head: 1.15, hip: -8 },
  buff: { s: 1.16, sh: -13, tr: -15, neck: 10, face: 1.05, jaw: 0.1, head: 1.22, hip: -14 },
  stocky: { s: 1.06, sh: -1, tr: -2, neck: 5, face: 1.08, jaw: 0.07, head: 1.13, hip: 5 },
  heavy: { s: 1.11, sh: 0, tr: -3, neck: 12, face: 1.17, jaw: 0.12, head: 1.13, hip: 16 },
};

function draw(id, p) {
  const L = Object.assign({ skin: 1, hair: 'part', hc: 0, jaw: 0.76, wide: 1, old: 0, mood: 'calm' }, p.look), F = L.sex === 'F', B = BUILD[L.build || 'average'];
  L.wide *= B.face; L.jaw += B.jaw;
  const [sk, sh, lip] = SKIN[L.skin], [h1, h2] = HAIR[L.hc], [b1, b2] = BG[p.flight || 'c'];
  const cx = 120, w = 40 * L.wide * (F ? 0.95 : 1), j = w * (F ? L.jaw * 0.9 : L.jaw + 0.04), chin = F ? 148 : 151;
  const l = f(cx - w), r = f(cx + w), out = [];
  const dome = F ? 44 : 33, face = `M${l} 84C${l} ${dome} ${r} ${dome} ${r} 84C${r} 104 ${f(cx + w * 0.97)} 112 ${f(cx + j)} 128C${f(cx + j * 0.8)} ${chin - 8} ${f(cx + 13)} ${chin} ${cx} ${chin}C${f(cx - 13)} ${chin} ${f(cx - j * 0.8)} ${chin - 8} ${f(cx - j)} 128C${f(cx - w * 0.97)} 112 ${l} 104 ${l} 84z`;
  out.push(`<rect width="240" height="240" fill="url(#bg)"/><circle cx="120" cy="96" r="92" fill="#fff" opacity=".07"/><g transform="translate(23 8) scale(.81) translate(0 ${-(L.up || 0)})">`);

  // hair behind the head, then the body, then the head: the head is scaled from the chin so it sits on the neck the same way for every build
  const head = `<g transform="translate(120 ${chin}) scale(${B.head}) translate(-120 ${-chin})">`;
  out.push(head);
  // hair is drawn for a head 40 wide on each side of the middle (x) and fitted to this one: U takes absolute M, L, C, Q and Z only
  const U = (d) => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, x, y) => `${f(cx + x * w / 40)} ${y}`);
  const H = `fill="${h1}"`, S = `fill="none" stroke="${h2}" stroke-linecap="round" stroke-width="2" opacity=".55"`;
  if (L.hair === 'bun') out.push(`<circle cx="120" cy="38" r="15" ${H}/><path d="M110 34q10-9 20 0" ${S}/>`);
  if (L.hair === 'curlybun') out.push(`<g ${H}><circle cx="104" cy="36" r="13"/><circle cx="120" cy="30" r="15"/><circle cx="137" cy="36" r="13"/><circle cx="120" cy="42" r="14"/></g>`);
  if (L.hair === 'pony') out.push(`<path d="${U('M14 44C52 40 62 100 48 146C45 152 35 151 36 143C40 116 38 88 20 66Z')}" ${H}/><path d="${U('M46 74C51 94 50 118 44 138')}" ${S}/>`);
  if (L.hair === 'bob') out.push(`<path d="${U('M-46 88C-52 18 52 18 46 88C48 106 50 120 45 134C38 141 27 140 22 133L-22 133C-27 140 -38 141 -45 134C-50 120 -48 106 -46 88Z')}" ${H}/>`);
  if (L.hair === 'braids') out.push(`<ellipse cx="120" cy="42" rx="25" ry="17" ${H}/><path d="M100 40q20-14 40 0M103 47q17-12 34 0M108 33q12-7 24 0" ${S}/>`);
  out.push('</g>');

  // body
  const bs = B.s * (F ? 0.89 : 1), X = (x) => f(cx + (x - cx) * bs), M = (x) => f(cx - (x - cx) * bs), ys = 212 + B.sh, yt = 177 + B.tr, hp = B.hip;
  const cloth = `M${X(-6 - hp)} 310C${X(-8 - hp)} 270 ${X(-10 - hp / 3)} ${ys + 26} ${X(0)} ${ys}C${X(8)} ${ys - 19} ${X(34)} ${yt + 6} ${X(62)} ${yt}C${X(80)} ${yt - 5} 94 ${168 + B.tr * 0.6} 100 162H140C146 ${168 + B.tr * 0.6} ${M(80)} ${yt - 5} ${M(62)} ${yt}C${M(34)} ${yt + 6} ${M(8)} ${ys - 19} ${M(0)} ${ys}C${M(-10 - hp / 3)} ${ys + 26} ${M(-8 - hp)} 270 ${M(-6 - hp)} 310z`;
  const neckW = (F ? 19 : 22) + B.neck * (F ? 0.8 : 1);
  const neck = `<path d="M${cx - neckW} 130h${neckW * 2}v36q${-neckW} 20 ${-neckW * 2} 0z" fill="${sk}"/><path d="M${cx - neckW} 136q${neckW} 26 ${neckW * 2} 0v10q${-neckW} 18 ${-neckW * 2} 0z" fill="${sh}"/>`;
  // shading that shows the build: chest and shoulder muscle, or a round middle
  // the collar follows the neck: each side starts right at the edge of the neck, so it fits a thin one and a thick one alike
  const co = Math.max(0, neckW - 18), side = (d) => { const x = (n) => f(cx + d * n); return `M${x(neckW - 0.5)} 158L${x(neckW + 16)} ${f(174 + co * 0.15)}L${x(14 + co * 0.45)} ${f(198 + co * 0.2)}L${cx} 184Q${x(neckW * 0.72)} 176 ${x(neckW - 0.5)} 158z`; };
  const collar = side(-1) + side(1);
  const shape = { buff: `<path d="M${X(34)} ${ys - 6}q14 10 10 34M${M(34)} ${ys - 6}q-14 10-10 34M50 258q30 20 62 6M190 258q-30 20-62 6" fill="none" stroke="#3a3522" stroke-width="5" stroke-linecap="round" opacity=".28"/>`,
    heavy: `<path d="M44 300q10-34 76-36 66 2 76 36z" fill="#fff" opacity=".08"/><path d="M40 268q26 14 58 10M200 268q-26 14-58 10" fill="none" stroke="#2c2818" stroke-width="4" stroke-linecap="round" opacity=".25"/>` }[L.build] || '';
  if (L.civ) {
    const C = { plaid: '#7b3a34', cardigan: '#5b6f8f', polo: '#38664e' }[L.civ];
    out.push(`<path d="${cloth}" fill="${C}"/>${shape}`);
    if (L.civ === 'plaid') out.push(`<clipPath id="cl"><path d="${cloth}"/></clipPath><g clip-path="url(#cl)" opacity=".5"><path d="${Array.from({ length: 9 }, (_, i) => `M${8 + i * 28} 160v140`).join('')}" stroke="#251614" stroke-width="7"/><path d="M-6 188h252M0 212h240M0 236h240M0 260h240M0 284h240" stroke="#251614" stroke-width="6"/><path d="${Array.from({ length: 9 }, (_, i) => `M${20 + i * 28} 160v140`).join('')}M0 200h240M0 224h240M0 248h240M0 272h240" stroke="#e2b76a" stroke-width="1.6"/></g>`);
    if (L.civ === 'cardigan') out.push(`<path d="M88 176l32 64 32-64-12-8h-40z" fill="#efe6d8"/><path d="M88 175l30 65M152 175l-30 65" stroke="#465674" stroke-width="5"/>`);
    out.push(neck);
    if (L.civ !== 'cardigan') out.push(`<path d="${collar}" fill="${C}" stroke="#0004" stroke-width="2"/><path d="M120 184v116" stroke="#0004" stroke-width="2"/><g fill="#efe6d8"><circle cx="124" cy="204" r="2"/><circle cx="124" cy="224" r="2"/><circle cx="124" cy="244" r="2"/><circle cx="124" cy="264" r="2"/></g>`);
  } else if (L.blues) {
    out.push(`<path d="${cloth}" fill="#22345a"/><path d="M92 172l28 50 28-50-10-8h-36z" fill="#d6e2f1"/>`, neck, `<path d="M102 163l-9 9 17 18 10-10zM138 163l9 9-17 18-10-10z" fill="#e6eef8" stroke="#a9b9d0" stroke-width="1"/><path d="M114 181h12l-2 9 5 38-9 12-9-12 5-38z" fill="#15213f"/><path d="M91 171l-18 14 14 12-7 6 34 37h6zM149 171l18 14-14 12 7 6-34 37h-6z" fill="#1b2a4b" stroke="#101a33" stroke-width="1"/>
      ${badge(p, 178, 226)}<rect x="50" y="216" width="38" height="11" rx="1.5" fill="#d5d9df" stroke="#8d95a2" stroke-width=".8"/><text x="69" y="224.4" font-family="Arial,sans-serif" font-size="7.5" font-weight="700" fill="#1c3a7a" text-anchor="middle">${p.last.toUpperCase()}</text>
      ${[-1, 1].map((d) => `<g transform="translate(${120 + d * 59} 195) rotate(${d * 21})"><path d="M${d * -18} -7.500h${d * 36}q${d * 3} 7.500 0 15h${d * -36}z" fill="#22345a" stroke="#101a33" stroke-width="1"/><circle cx="${d * -13}" cy="0" r="1.900" fill="#cfd5dd" stroke="#7d8694" stroke-width=".6"/>${p.rank === 'Col' ? insignia('col', 5, 0, 22, 11, d > 0 ? '' : 'transform="scale(-1 1)"') : insignia(rankKey(p), 0, 0, 14.5, 14.5, `transform="translate(${d * 9} 0) rotate(${d * -90})"`)}</g>`).join('')}`);
  } else {
    const tx = bs < 0.9 ? 5 : bs < 0.95 ? 3 : bs > 1.08 ? -4 : 0;
    out.push(`<path d="${cloth}" fill="url(#ocp)"/>${shape}<path d="M103 164h34l-4 24h-26z" fill="#a08a63"/>`, neck, `<path d="${collar}" fill="url(#ocp)" stroke="#5b553d" stroke-width="1.600"/><path d="M120 184v116" stroke="#5b553d" stroke-width="2.500"/>
      <rect x="106.500" y="230" width="27" height="28" rx="1.500" fill="url(#tape)" stroke="#6b6447" stroke-width=".9"/>${insignia(rankKey(p) + '-ocp', 120, 244, 23, /Lt/.test(p.rank) ? 16.5 : /Capt|Maj/.test(p.rank) ? 19.5 : 24)}
      <g transform="translate(${tx} 0)"><g font-family="Arial,sans-serif" font-size="8.500" font-weight="700" fill="#6b3a22" text-anchor="middle"><rect x="46" y="213" width="52" height="11" fill="url(#tape)" stroke="#6b6447" stroke-width=".8"/><text x="72" y="221.700">${p.last.toUpperCase()}</text></g>${command(p, 72, 210)}</g><g transform="translate(${-tx} 0)"><g font-family="Arial,sans-serif" font-weight="700" fill="#6b3a22" text-anchor="middle"><rect x="142" y="213" width="52" height="11" fill="url(#tape)" stroke="#6b6447" stroke-width=".8"/><text x="168" y="221.700" font-size="6">U.S. AIR FORCE</text></g>${badge(p, 167, 210)}</g><clipPath id="arm"><path d="${cloth}"/></clipPath><g clip-path="url(#arm)">${sleeves(p, B, bs)}</g>`);
  }

  // head
  out.push(head, `<ellipse cx="${l + 1}" cy="98" rx="7.500" ry="11" fill="${sh}"/><ellipse cx="${r - 1}" cy="98" rx="7.500" ry="11" fill="${sh}"/><path d="${face}" fill="${sk}"/><clipPath id="fc"><path d="${face}"/></clipPath>`);
  out.push(`<g clip-path="url(#fc)"><path d="M${cx + w * 0.45} 40C${cx + w * 0.8} 90 ${cx + w * 0.55} 130 ${cx + 4} ${chin + 2}H200V40z" fill="${sh}" opacity=".35"/>${F || L.mood === 'smile' ? `<g fill="${lip}" opacity=".2"><ellipse cx="${cx - w * 0.58}" cy="116" rx="9" ry="6"/><ellipse cx="${cx + w * 0.58}" cy="116" rx="9" ry="6"/></g>` : ''}
    ${!F && !L.civ && L.skin < 5 && !L.blues ? `<path d="M${l} 118C${cx - 18} 128 ${cx - 14} 118 ${cx} 119C${cx + 14} 118 ${cx + 18} 128 ${r} 118V160H${l}z" fill="${h1}" opacity=".07"/>` : ''}</g>`);
  if (L.frk) out.push(`<g fill="${sh}">${[[-24, 108], [-18, 111], [-28, 113], [-21, 116], [24, 108], [18, 111], [28, 113], [21, 116], [-4, 107], [5, 108]].map(([x, y]) => `<circle cx="${cx + x}" cy="${y}" r="1.300"/>`).join('')}</g>`);
  if (L.old) out.push(`<g fill="none" stroke="${sh}" stroke-width="1.800" stroke-linecap="round"><path d="M${cx - 16} 116q-7 7-6 14M${cx + 16} 116q7 7 6 14M${cx - 31} 101l-5 3M${cx + 31} 101l5 3"/>${L.old > 1 ? `<path d="M${cx - 17} 69q17-4 34 0M${cx - 14} 76q14-3 28 0M${cx - 24} 107q7 3 13 0M${cx + 11} 107q6 3 13 0"/>` : ''}</g>`);
  if (L.tired) out.push(`<g fill="none" stroke="${sh}" stroke-width="2.200" stroke-linecap="round"><path d="M${cx - 25} 106q8 5 15 1M${cx + 10} 107q7 4 15-1"/></g>`);

  if (L.build === 'heavy') out.push(`<path d="M${f(cx - j * 0.8)} ${chin - 15}C${f(cx - j * 0.66)} ${chin + 14} ${f(cx + j * 0.66)} ${chin + 14} ${f(cx + j * 0.8)} ${chin - 15}Q${f(cx + j * 0.5)} ${chin + 1} ${cx} ${chin + 1}T${f(cx - j * 0.8)} ${chin - 15}z" fill="${sk}"/><path d="M${f(cx - j * 0.62)} ${chin - 5}Q${f(cx - j * 0.4)} ${chin + 0.5} ${cx} ${chin + 0.5}T${f(cx + j * 0.62)} ${chin - 5}" fill="none" stroke="${sh}" stroke-width="2" stroke-linecap="round"/><path d="M${cx - 27} 117q-6 6-3 12M${cx + 27} 117q6 6 3 12" fill="none" stroke="${sh}" stroke-width="1.800" stroke-linecap="round"/>`);
  if (L.build === 'skinny') out.push(`<path d="M${f(cx - w + 4)} 111q8 6 9 17M${f(cx + w - 4)} 111q-8 6-9 17" fill="none" stroke="${sh}" stroke-width="2.200" stroke-linecap="round" opacity=".8"/>`);

  // eyes, brows, nose, mouth
  const scared = L.mood === 'panic', ey = 98, dx = 17, lid = L.mood === 'grump' || L.tired ? 1 : 0, iris = [2, 6, 3].includes(L.hc) && L.skin < 3 ? '#4d7590' : '#4a2d1a', bc = L.hc === 5 ? '#aaa6a2' : L.hc === 6 ? '#a27a40' : h1;
  for (const s of [-1, 1]) {
    const x = cx + s * dx;
    if (scared) out.push(`<ellipse cx="${x}" cy="${ey - 1}" rx="9" ry="9.500" fill="#fff" stroke="#2a1c14" stroke-width="${F ? 2.4 : 1.8}"/><circle cx="${x}" cy="${ey - 1}" r="3" fill="${iris}"/><circle cx="${x}" cy="${ey - 1}" r="1.500" fill="#120c08"/>`);
    else out.push(`<path d="M${x - 7.5} ${ey}q7.500 ${lid ? -5 : -8} 15 0q-7.500 6.500-15 0z" fill="#fbfaf7"/><circle cx="${x}" cy="${ey - 0.4}" r="3.900" fill="${iris}"/><circle cx="${x}" cy="${ey - 0.4}" r="2" fill="#120c08"/><circle cx="${x + 1.4}" cy="${ey - 1.9}" r="1" fill="#fff"/><path d="M${x - 8} ${ey + 0.4}q8 ${lid ? -6.5 : -9.5} 16 0" fill="none" stroke="#2a1c14" stroke-width="${F ? 2.6 : 1.9}" stroke-linecap="round"/>${F ? `<path d="M${x + s * 7.5} ${ey - 0.6}l${s * 3}-2.400" stroke="#2a1c14" stroke-width="2" stroke-linecap="round"/>` : ''}`);
    const by = scared ? 81 : 85, inn = scared ? -5 : L.mood === 'grump' ? 5 : L.mood === 'smirk' && s > 0 ? -2 : 0;
    out.push(`<path d="M${x - s * 9} ${by + 1 + inn}q${s * 9} -${F ? 6 : 4.5} ${s * 19} ${1 - inn * 0.6}" fill="none" stroke="${bc}" stroke-width="${F ? 2.8 : 4.2}" stroke-linecap="round"/>`);
  }
  out.push(`<path d="M${cx + 1} 92c1 8 6 14 6 18-1 5-12 5-14 1" fill="none" stroke="${sh}" stroke-width="2.600" stroke-linecap="round"/>`);
  const my = 129;
  if (L.beard) out.push(`<path d="M${l + 1} 104c2 6 5 10 8 14 10-2 18-5 ${w - 9}-5s${w - 19} 3 ${w - 9} 5c3-4 6-8 8-14 2 26-6 56-${w - 1} 57S${l - 1} 130 ${l + 1} 104z" ${H}/><path d="M${cx - 24} 146q4 9 10 11M${cx + 24} 146q-4 9-10 11M${cx} 146v12" ${S}/>`);
  if (L.mood === 'smile') out.push(`<path d="M${cx - 14} ${my - 3}q14 4 28 0q-4 13-14 13t-14-13z" fill="#7b2f2a"/><path d="M${cx - 12} ${my - 2}q12 3.500 24 0l-2.500 4.500q-9.500 2-19 0z" fill="#fff"/><path d="M${cx - 15} ${my - 3.5}q15 4.500 30 0" fill="none" stroke="${lip}" stroke-width="2.200" stroke-linecap="round"/><path d="M${cx - 9} ${my + 9}q9 4 18 0" fill="none" stroke="${lip}" stroke-width="2.400" stroke-linecap="round"/>`);
  else if (scared) out.push(`<path d="M${cx - 12} ${my + 7}C${cx - 14} ${my - 8} ${cx + 14} ${my - 8} ${cx + 12} ${my + 7}q-4 5-8 2t-8 0-8-2z" fill="#5d1f1c" stroke="${lip}" stroke-width="2.400" stroke-linejoin="round"/><path d="M${cx - 8} ${my - 1}q8-4.500 16 0l-1 2.500q-7-2-14 0z" fill="#fff"/>`);
  else { const c = { calm: 2.5, smirk: 4, grump: -4 }[L.mood], t = L.mood === 'smirk' ? -4 : 0; out.push(`${F ? `<path d="M${cx - 11} ${my}q5.500-4.500 11-2 5.500-2.500 11 2-11 ${7 + c}-22 0z" fill="${lip}"/>` : `<path d="M${cx - 7} ${my + 6}q7 3 14 0" fill="none" stroke="${sh}" stroke-width="2.600" stroke-linecap="round"/>`}<path d="M${cx - 12} ${my}q12 ${c} 24 ${t}" fill="none" stroke="${F ? '#7b3a33' : lip}" stroke-width="${F ? 1.6 : 3}" stroke-linecap="round"/>`); }
  if (L.mus) out.push(L.mus > 1 ? `<path d="M${cx} 116c-8-3-22 0-24 14 0 5 6 6 8 1 4-6 10-7 16-7s12 1 16 7c2 5 8 4 8-1-2-14-16-17-24-14z" fill="${L.hc === 5 ? '#d8d5d1' : h1}"/>` : `<path d="M${cx} 117c-7-2-14 1-15 7 6 0 10-1 15-1s9 1 15 1c-1-6-8-9-15-7z" fill="${h1}"/>`);

  // hair on top. Short cuts are one solid scalp (skin showing through toward the ears, never the background) with the longer top over it
  const mix = (a, b, t) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const T = (d, hi) => out.push(`<path d="${U(d)}" ${H}/>${hi ? `<path d="${U(hi)}" ${S}/>` : ''}`);
  const scalp = (d, top, low) => out.push(`<linearGradient id="fd" gradientUnits="userSpaceOnUse" x1="0" y1="58" x2="0" y2="97"><stop offset="0" stop-color="${mix(h1, sk, top)}"/><stop offset="1" stop-color="${mix(h1, sk, low)}"/></linearGradient><path d="${U(d)}" fill="url(#fd)"/>`);
  const SHORT = 'M-40.5 97C-45 70 -42 39 0 39C42 39 45 70 40.5 97L36.5 95C37 86 37 79 34 73C31 66 24 64 0 64C-24 64 -31 66 -34 73C-37 79 -37 86 -36.5 95Z';
  switch (L.hair) {
    case 'fade': scalp(SHORT, 0.1, 0.55); T('M-39 71C-42 48 -27 36 0 36C27 36 42 48 39 71C36 66 32 64 27 63.500C12 62 -12 62 -27 63.500C-32 64 -36 66 -39 71Z', 'M-22 47C-10 42 10 42 22 47'); break;
    case 'flat': scalp(SHORT, 0.1, 0.5); T('M-39 72C-44 54 -39 40 -25 36C-12 32.500 12 32.500 25 36C39 40 44 54 39 72C36 66 32 63.500 27 62.500C12 60 -12 60 -27 62.500C-32 63.500 -36 66 -39 72Z', 'M-18 41L-18 51M-6 39L-6 50M7 39L7 50M18 41L18 51'); break;
    case 'part': scalp(SHORT, 0.05, 0.4); T('M-40 76C-46 48 -28 31 2 31C30 30 45 49 40 76C38 68 32 61 21 55C10 63 -10 66 -27 65C-34 66 -38 70 -40 76Z', 'M21 55C20 47 15 41 8 37M10 52C-2 58 -16 59 -28 57M4 44C-8 49 -20 50 -30 48'); break;
    case 'quiff': scalp(SHORT, 0.05, 0.4); T('M-40 74C-45 50 -34 34 -14 30C2 21 46 26 40 74C38 68 34 64 29 62C10 64 -8 61 -21 57C-28 60 -36 65 -40 74Z', 'M-24 51C-18 38 2 32 20 36M-12 54C-4 44 14 41 28 45'); break;
    case 'buzz': scalp(SHORT.replace(/ 39/g, ' 41'), 0.2, 0.5); break;
    case 'curly': scalp(SHORT, 0.05, 0.45); out.push(`<g ${H}>${[[-32, 62, 9], [-29, 50, 11], [-17, 41, 12], [0, 37, 13], [17, 41, 12], [29, 50, 11], [32, 62, 9], [-12, 54, 11], [12, 54, 11], [0, 55, 11], [-22, 58, 9], [22, 58, 9]].map(([x, y, q]) => `<circle cx="${f(cx + x * w / 40)}" cy="${y}" r="${q}"/>`).join('')}</g><path d="${U('M-22 46Q-17 40 -12 46M-5 39Q0 33 5 39M12 48Q17 42 22 48M-10 54Q-5 49 0 54')}" ${S}/>`); break;
    // receding at the temples, still short and neat
    case 'thin': scalp('M-40.5 97C-45 70 -42 40 0 40C42 40 45 70 40.5 97L36.5 95C37 88 37 82 35 77C35 68 32 58 21 55C16 60 8 61 0 61C-8 61 -16 60 -21 55C-32 58 -35 68 -35 77C-37 82 -37 88 -36.5 95Z', 0.08, 0.4); out.push(`<path d="${U('M-20 48C-8 43 8 43 20 48')}" ${S}/>`); break;
    case 'horseshoe': T('M-40 99C-46 84 -44 66 -30 55C-30 62 -32 69 -34.500 75C-37 81 -36.500 88 -36.500 96ZM40 99C46 84 44 66 30 55C30 62 32 69 34.500 75C37 81 36.500 88 36.500 96Z'); out.push(`<ellipse cx="${cx - 9}" cy="54" rx="14" ry="5" fill="#fff" opacity=".14"/>`); break;
    case 'bald': out.push(`<ellipse cx="${cx - 10}" cy="55" rx="15" ry="6" fill="#fff" opacity=".12"/>`); break;
    case 'crop': T('M-41 96C-51 20 51 19 41 96C40 86 38 78 33 71C25 66 19 61 14 54C3 66 -16 72 -33 74C-38 80 -40 87 -41 96Z', 'M14 54C13 50 10 47 5 44M4 56C-8 63 -20 65 -31 65M-2 47C-12 53 -22 55 -32 54'); break;
    case 'bob': T('M-44 104C-53 16 53 16 44 104C42 88 35 72 17 54C5 68 -18 75 -35 79C-40 86 -43 94 -44 104Z', 'M17 54C16 49 12 45 7 42M6 57C-6 65 -20 69 -34 70M0 47C-12 54 -24 57 -36 57M27 56C33 63 37 71 40 80'); break;
    case 'curlybun': case 'braids': case 'bun': case 'pony':
      T('M-41 95C-50 21 50 21 41 95C39 80 32 68 20 62C10 58 -10 58 -20 62C-32 68 -39 80 -41 95Z', 'M-31 68C-26 55 -18 48 -9 45M-16 59C-13 52 -9 48 -4 45M31 68C26 55 18 48 9 45M16 59C13 52 9 48 4 45');
  }
  if (F) out.push(`<g fill="#e8e8ee"><circle cx="${l}" cy="110" r="1.700"/><circle cx="${r}" cy="110" r="1.700"/></g>`);
  if (L.glasses) out.push(`<g fill="#fff" fill-opacity=".12" stroke="${L.civ ? '#5a3b22' : '#17181c'}" stroke-width="2.600"><rect x="${cx - 31}" y="88" width="26" height="20" rx="7"/><rect x="${cx + 5}" y="88" width="26" height="20" rx="7"/><path d="M${cx - 5} 95q5-3 10 0M${cx - 31} 94l-${f(w - 30)}-1M${cx + 31} 94l${f(w - 30)}-1" fill="none"/></g>`);

  // sweat, for the panicking night crew
  if (scared) out.push(`<g fill="#8fd0ff" stroke="#fff" stroke-width="1">${[[l - 9, 70, 1], [r + 9, 62, 1.2], [r + 15, 92, 0.85], [l - 15, 98, 0.8]].map(([x, y, k]) => `<path transform="translate(${f(x)} ${y}) scale(${k})" d="M0-9C4-2 5 1 5 4a5 5 0 0 1-10 0C-5 1-4-2 0-9z"/>`).join('')}</g>`);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240"><defs><radialGradient id="bg" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="${b1}"/><stop offset="1" stop-color="${b2}"/></radialGradient>${L.civ || L.blues ? '' : `<pattern id="ocp" width="46" height="40" patternUnits="userSpaceOnUse"><rect width="46" height="40" fill="#978a66"/><path d="M0 6q9-7 17-1t14 0 15 4v7q-10 5-18 0t-16 2-12-3z" fill="#6f7350"/><path d="M4 27q8-6 15-1t17-2q8 0 7 6t-14 5-19 2-6-10z" fill="#77593c" opacity=".75"/><path d="M22 14q8-3 13 2t-5 6-8-8zM0 22q5-2 8 1t-8 5zM40 34q4-3 6 0v5h-5z" fill="#c4b68d" opacity=".8"/></pattern><pattern id="tape" width="34" height="22" patternUnits="userSpaceOnUse" patternTransform="scale(.62)"><rect width="34" height="22" fill="#b9ac84"/><path d="M0 4q6-5 12-1t10 0 12 2v4q-7 3-13 0t-12 1-9-2z" fill="#949a6e"/><path d="M5 15q5-4 10-1t11-1q6 0 4 4t-9 3-13 1-3-6z" fill="#a58a62"/><path d="M17 9q5-2 8 1t-4 3-4-4zM0 12q3-1 5 1t-5 3zM29 18q3-2 5 0v3h-4z" fill="#d6cba6"/></pattern><pattern id="vel" width="3" height="3" patternUnits="userSpaceOnUse"><path d="M.3 1.200l1-.9M1.800 2.700l.9-1" stroke="#a4946c" stroke-width=".5"/></pattern>`}</defs>${out.join('\n')}</g></g></svg>\n`.replace(/ font=""/g, '');
}
const only = process.argv.slice(2);
let n = 0;
for (const [id, p] of Object.entries({ ...people, ...others })) { if (only.length && !only.includes(id)) continue; fs.writeFileSync(path.join(DIR, 'art', id + '.svg'), draw(id, p)); n++;
  // the night crew in a panic, for lesson 2 (Captain Russell, 30 Dec 2026)
  if (['blake', 'diaz', 'nash', 'long', 'lind', 'snow', 'holt'].includes(id)) { fs.writeFileSync(path.join(DIR, 'art', id + '-panic.svg'), draw(id, { ...p, look: { ...p.look, mood: 'panic', tired: 0 } })); n++; }
  // Alpha Flight taking the news well and badly, for lesson 3
  if (['mercer', 'banks', 'cruz', 'quinn', 'ford', 'mills', 'marsh', 'park', 'webb', 'hunt', 'blake', 'diaz', 'nash', 'long', 'lind', 'snow', 'holt'].includes(id)) for (const [v, mood] of [['happy', 'smile'], ['upset', 'grump']]) { fs.writeFileSync(path.join(DIR, 'art', id + '-' + v + '.svg'), draw(id, { ...p, look: { ...p.look, mood, tired: 0 } })); n++; }
  // the three who are up for the job, as they look to the board: not in command yet, and not in the 250th
  if (window.SQUADRON.ccs.includes(id)) { fs.writeFileSync(path.join(DIR, 'art', id + '-board.svg'), draw(id, { ...p, cmd: 0, patch: '' })); n++; } }
console.log(n + ' portraits');
