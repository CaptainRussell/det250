/* Storm Front: the drawn pictures for the five COAs and the six perks (Captain Russell, 23 Dec 2026: the schemes of
   maneuver became the COAs, and the abilities once called COAs became perks). Neither borrows a unit's or a main
   effort's photo. A perk's picture shows what the perk does (PERKS in engine.js), once per side in its color; the
   aircraft are the map's own shapes (storm-front/shapes.js). A COA's picture is a small map sketch, the same for both.
   Writes storm-front/art/perk-<key>-<side>.svg and storm-front/art/coa-<key>.svg (800 x 450).
   Run: node tools/storm-front-coa-art.mjs */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "storm-front");
(0, eval)(readFileSync(join(ROOT, "shapes.js"), "utf8"));
const SHAPE = globalThis.SFShape;

const INK = "#eef0f4", GOLD = "#f1be48", DARK = "#0b1220";
/* the same colors as .chip.mt in style.css */
const SIDE = {
  usa: { a: "#a5d0ff", b: "#3d86ee", k: "#071326", deep: "#123a75", foe: "china", ftr: "f22", low: "f35", lift: "c17" },
  china: { a: "#ffc48f", b: "#ec7413", k: "#241003", deep: "#6d3208", foe: "usa", ftr: "j20", low: "j35", lift: "y20" }
};

const star = (cx, cy, r, extra = "") => {
  const p = [];
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.42 : r; p.push((cx + q * Math.cos(a)).toFixed(1) + "," + (cy + q * Math.sin(a)).toFixed(1)); }
  return `<polygon points="${p.join(" ")}" ${extra}/>`;
};
/* one of the map's unit shapes, centered at x, y, size px across, nose turned `turn` degrees from up */
const unit = (t, side, x, y, size, turn = 0) => {
  const c = SIDE[side];
  return `<g transform="translate(${x - size / 2} ${y - size / 2}) scale(${size / 100})">` +
    SHAPE.art(t, turn).replaceAll("var(--ua)", c.a).replaceAll("var(--ub)", c.b).replaceAll("var(--uk)", c.k) + "</g>";
};
const line = (d, color, w, extra = "") => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra}/>`;
const flame = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 0C-46 -6 -58 -52 -34 -88C-30 -68 -20 -62 -14 -66C-26 -108 -2 -140 18 -164C16 -128 48 -112 50 -66C58 -72 60 -84 60 -92C80 -54 60 -6 0 0Z" fill="#f97b16"/><path d="M4 0C-24 -4 -30 -34 -12 -58C-8 -46 0 -46 4 -52C0 -78 12 -92 20 -104C22 -78 42 -66 38 -36C36 -14 24 -2 4 0Z" fill="#ffd24a"/><path d="M6 0C-8 -4 -8 -22 4 -36C10 -26 22 -20 18 -8C16 -2 12 0 6 0Z" fill="#fff6d6"/></g>`;
const crate = (x, y, s, tone = "#8a6a3c") => `<g transform="translate(${x} ${y})"><rect width="${s}" height="${s * 0.78}" rx="5" fill="${tone}" stroke="${DARK}" stroke-width="6"/><path d="M6 6H${s - 6}V${s * 0.24}H6Z" fill="#fff" fill-opacity=".18"/><path d="M0 ${s * 0.26}H${s}M${s / 2} ${s * 0.26}V${s * 0.78}" stroke="${DARK}" stroke-width="5"/></g>`;
const chute = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-46 0L0 66L46 0M-16 4L0 66L16 4" stroke="${INK}" stroke-width="4" fill="none"/><path d="M-50 2C-48 -58 48 -58 50 2C38 -8 28 -8 17 2C8 -8 -8 -8 -17 2C-28 -8 -38 -8 -50 2Z" fill="${c.b}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/><path d="M-44 -8C-38 -44 -10 -46 -6 -42C-20 -30 -20 -10 -18 -4C-28 -10 -38 -10 -44 -8Z" fill="${c.a}"/><rect x="-14" y="62" width="28" height="24" rx="4" fill="#8a6a3c" stroke="${DARK}" stroke-width="5"/></g>`;
const flag = (x, y, h, c) => `<g transform="translate(${x} ${y})"><path d="M0 0V${-h}" stroke="${DARK}" stroke-width="18" stroke-linecap="round"/><path d="M0 0V${-h}" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M5 ${-h}C${h * 0.25} ${-h * 1.12} ${h * 0.4} ${-h * 0.86} ${h * 0.72} ${-h}V${-h * 0.56}C${h * 0.4} ${-h * 0.42} ${h * 0.25} ${-h * 0.68} 5 ${-h * 0.54}Z" fill="${c.b}" stroke="${DARK}" stroke-width="7" stroke-linejoin="round"/>${star(h * 0.33, -h * 0.77, h * 0.13, `fill="${INK}"`)}</g>`;
const waves = (y0) => [0, 1, 2, 3].map((i) => line(`M${40 + i * 190} ${y0 + (i % 2) * 26}q18 -12 36 0t36 0`, "#fff", 5, 'stroke-opacity=".22"')).join("");
const tower = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-16 0V-112H16V0Z" fill="#53627c" stroke="${DARK}" stroke-width="6"/><path d="M-34 -112L-42 -152H42L34 -112Z" fill="${c.a}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/><path d="M-46 -152H46V-168H-46Z" fill="${c.b}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/></g>`;
const hangar = (x, y, w, c) => `<g transform="translate(${x} ${y})"><path d="M0 0V${-w * 0.34}C${w * 0.12} ${-w * 0.66} ${w * 0.88} ${-w * 0.66} ${w} ${-w * 0.34}V0Z" fill="${c.b}" stroke="${DARK}" stroke-width="7" stroke-linejoin="round"/><path d="M${w * 0.18} 0V${-w * 0.3}H${w * 0.82}V0Z" fill="#1a2436" stroke="${DARK}" stroke-width="5"/><path d="M${w * 0.1} ${-w * 0.4}C${w * 0.24} ${-w * 0.56} ${w * 0.5} ${-w * 0.56} ${w * 0.62} ${-w * 0.54}" stroke="${c.a}" stroke-width="8" fill="none" stroke-linecap="round"/></g>`;

const PERK = {
  /* Aces: a fighter on its star, an enemy going down */
  air: (s, c) => star(330, 224, 214, `fill="${GOLD}" fill-opacity=".95" stroke="#7a5510" stroke-width="10" stroke-linejoin="round"`) +
    star(330, 224, 166, 'fill="#ffe09a" fill-opacity=".55"') +
    line("M612 70C650 130 664 190 650 268", "#2b303b", 40, 'stroke-opacity=".85"') + line("M604 60C640 116 652 180 646 250", "#596273", 18, 'stroke-opacity=".8"') +
    flame(652, 306, 0.62) + unit(SIDE[c.foe].ftr, c.foe, 648, 322, 170, 164) +
    unit(c.ftr, s, 330, 226, 350, 38),
  /* Hold on landing: the flag goes up as the garrison lands */
  seize: (s, c) => waves(396) + `<ellipse cx="400" cy="372" rx="318" ry="70" fill="#5fb6cf" fill-opacity=".35"/><path d="M112 366C170 306 252 318 300 288C368 246 470 252 520 296C580 306 656 318 690 366C620 412 190 418 112 366Z" fill="#e5cd92" stroke="${DARK}" stroke-width="7"/><path d="M178 356C222 318 282 330 322 300C376 266 454 270 500 308C552 318 600 326 626 356C560 384 246 390 178 356Z" fill="#5f8f4a"/><path d="M330 322C376 288 446 288 486 324C440 340 376 342 330 322Z" fill="#7bab5c"/>` +
    flag(392, 326, 232, c) + chute(176, 136, 1.2, c) + chute(660, 176, 1.02, c) + unit(c.lift, s, 96, 66, 124, 82),
  /* Burn their stockpile: supply crates on fire, a missile coming in */
  strike: (s, c) => `<path d="M0 392H800V450H0Z" fill="#1c222e"/><path d="M0 392H800" stroke="#4a5468" stroke-width="6"/>` +
    `<path d="M250 210C190 150 260 110 220 40C300 60 340 20 420 0H560C520 60 600 90 540 160C520 210 330 250 250 210Z" fill="#2b303b" fill-opacity=".9"/>` +
    flame(300, 330, 1.5) + flame(520, 330, 1.35) + flame(410, 292, 1.75) + crate(206, 298, 122) + crate(344, 298, 122, "#9b7741") + crate(482, 298, 122) + crate(276, 206, 116, "#9b7741") + crate(414, 206, 116) +
    flame(252, 402, 0.7) + flame(566, 402, 0.7) + flame(410, 404, 0.62) +
    `<g transform="translate(676 96) rotate(142)"><path d="M-160 0H-60" stroke="#ffd24a" stroke-width="22" stroke-linecap="round" stroke-opacity=".85"/><path d="M-150 0H-70" stroke="#fff6d6" stroke-width="9" stroke-linecap="round"/><path d="M-56 -20H74Q112 -12 124 0Q112 12 74 20H-56Z" fill="${c.b}" stroke="${DARK}" stroke-width="7" stroke-linejoin="round"/><path d="M-50 -16H76Q100 -10 112 -2H-50Z" fill="${c.a}"/><path d="M-34 -20L-66 -52L-60 -20M-34 20L-66 52L-60 20M24 -20L4 -42L4 -20M24 20L4 42L4 20" fill="${c.b}" stroke="${DARK}" stroke-width="6" stroke-linejoin="round"/></g>`,
  /* Second look: one satellite, two photos */
  isr: (s, c) => {
    const f = SIDE[c.foe], shot = (x, y, r, u, t) => `<g transform="translate(${x} ${y}) rotate(${r})"><rect x="-122" y="-84" width="244" height="168" rx="10" fill="${INK}" stroke="${DARK}" stroke-width="6"/><rect x="-106" y="-68" width="212" height="136" rx="4" fill="#1d4f6d"/><path d="M-106 30C-60 0 -20 44 30 20C60 6 84 20 106 8V68H-106Z" fill="#6f8f55"/>${unit(u, c.foe, 0, -2, 112, t)}<path d="M-88 -30V-52H-66M66 -52H88V-30M88 30V52H66M-66 52H-88V30" fill="none" stroke="${GOLD}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`;
    return `<path d="M380 118L70 330H330Z" fill="${c.a}" fill-opacity=".28"/><path d="M420 118L470 330H730Z" fill="${c.a}" fill-opacity=".28"/>` +
      `<g transform="translate(400 88) rotate(-12)"><path d="M-60 0H60" stroke="${INK}" stroke-width="10"/><g fill="${c.b}" stroke="${DARK}" stroke-width="6"><rect x="-210" y="-36" width="146" height="72" rx="5"/><rect x="64" y="-36" width="146" height="72" rx="5"/></g><path d="M-162 -36V36M-112 -36V36M112 -36V36M162 -36V36M-210 0H-64M64 0H210" stroke="${c.a}" stroke-width="4"/><rect x="-42" y="-50" width="84" height="100" rx="12" fill="#d9deea" stroke="${DARK}" stroke-width="7"/><path d="M-34 -42H8V42H-34Z" fill="#fff" fill-opacity=".6"/><circle cx="0" cy="52" r="24" fill="${DARK}" stroke="${GOLD}" stroke-width="8"/></g>` +
      shot(206, 312, -5, f.low, 60) + shot(594, 312, 5, SIDE.usa === f ? "patriot" : "hq9", 0);
  },
  /* Scramble: parked fighters go up from the ramp, inside the base's guard */
  defend: (s, c) => `<path d="M70 404A330 330 0 0 1 730 404Z" fill="${c.b}" fill-opacity=".2"/>` + line("M70 400A330 330 0 0 1 730 400", c.a, 12) + line("M118 400A282 282 0 0 1 682 400", c.a, 5, 'stroke-dasharray="4 18" stroke-opacity=".8"') +
    `<path d="M0 392H800V450H0Z" fill="#1c222e"/><path d="M330 450L372 300H428L470 450Z" fill="#3a4356" stroke="${DARK}" stroke-width="6"/><path d="M400 312V332M400 352V378M400 400V440" stroke="${INK}" stroke-width="7"/>` +
    hangar(120, 402, 176, c) + tower(604, 402, c) +
    line("M400 300V250M262 262L286 224M538 262L514 224", "#ffd24a", 14, 'stroke-opacity=".9"') +
    unit(c.low, s, 252, 184, 150, -26) + unit(c.low, s, 548, 184, 150, 26) + unit(c.ftr, s, 400, 166, 208, 0),
  /* Fast builders: an Outpost going up under a crane */
  sustain: (s, c) => `<path d="M0 374C160 344 300 360 420 356C560 352 680 340 800 366V450H0Z" fill="#4c6b3f"/><path d="M40 398H760V432H40Z" fill="#3a4356" stroke="${DARK}" stroke-width="6"/><path d="M76 415H126M176 415H226M276 415H326M376 415H426M476 415H526M576 415H626M676 415H726" stroke="${INK}" stroke-width="7"/>` +
    hangar(52, 392, 236, c) + tower(382, 392, c) +
    `<path d="M598 392V62M646 392V62M598 392L646 336L598 280L646 224L598 168L646 112L598 62H646" fill="none" stroke="${DARK}" stroke-width="18" stroke-linejoin="round"/><path d="M598 392V62M646 392V62M598 392L646 336L598 280L646 224L598 168L646 112L598 62H646" fill="none" stroke="${GOLD}" stroke-width="9" stroke-linejoin="round"/>` +
    `<path d="M196 62H750M196 62L622 18L750 62" fill="none" stroke="${DARK}" stroke-width="20" stroke-linejoin="round"/><path d="M196 62H750M196 62L622 18L750 62" fill="none" stroke="${GOLD}" stroke-width="10" stroke-linejoin="round"/><rect x="694" y="62" width="58" height="46" rx="4" fill="#53627c" stroke="${DARK}" stroke-width="6"/>` +
    `<path d="M500 66V152M500 152L452 188M500 152L548 188" stroke="${INK}" stroke-width="6" fill="none"/>` + crate(444, 186, 112, "#9b7741") + crate(490, 316, 92)
};
const SKY = { air: ["#20365c", "#0d1526"], seize: ["#1f4a6c", "#0e2740"], strike: ["#4a2514", "#15121a"], isr: ["#131d38", "#0a1020"], defend: ["#1b3152", "#0d1526"], sustain: ["#2c4a6e", "#16243a"] };
function perkSvg(k, side) {
  const c = SIDE[side];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450" width="800" height="450" role="img"><defs><linearGradient id="s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${SKY[k][0]}"/><stop offset="1" stop-color="${SKY[k][1]}"/></linearGradient><radialGradient id="g" cx="50%" cy="45%" r="62%"><stop offset="0" stop-color="${c.b}" stop-opacity=".38"/><stop offset="1" stop-color="${c.b}" stop-opacity="0"/></radialGradient><clipPath id="c"><rect width="800" height="450"/></clipPath></defs><g clip-path="url(#c)"><rect width="800" height="450" fill="url(#s)"/><rect width="800" height="450" fill="url(#g)"/>${PERK[k](side, c)}</g></svg>\n`;
}

/* ---- the COAs: small map sketches, widened to 16 x 9. White is our move, gold is where it ends; same for both sides. */
const isle = (x, y, s, on) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-22 4C-24 -10 -8 -16 4 -14C18 -14 26 -4 22 6C18 16 -18 18 -22 4Z" fill="${on ? GOLD : "#8fae6a"}" stroke="${DARK}" stroke-width="3"/></g>`;
const head = (x, y, a, c = INK, s = 1) => `<path transform="translate(${x} ${y}) rotate(${a}) scale(${s})" d="M4 0L-13 -10L-9 0L-13 10Z" fill="${c}" stroke="${DARK}" stroke-width="2.5" stroke-linejoin="round"/>`;
const go = (d, c = INK, extra = "") => line(d, DARK, 11, extra) + line(d, c, 6.5, extra);
const base = (x, y, c) => `<g transform="translate(${x} ${y})"><path d="M-22 14V-4C-18 -16 2 -16 6 -4V14ZM11 14V-20H22V14Z" fill="${c}" stroke="${DARK}" stroke-width="3" stroke-linejoin="round"/><path d="M-15 14V0H-1V14Z" fill="${DARK}"/></g>`;
const COA = {
  hop: isle(28, 94, 1) + isle(80, 64, 1.05) + isle(132, 34, 1.1, 1) + go("M26 76C28 48 48 38 66 44") + head(76, 50, 32) + go("M80 46C84 20 100 12 114 14") + head(124, 19, 28),
  sweep: isle(112, 90, 1.35, 1) + go("M16 100C14 44 62 12 122 26") + head(136, 31, 20) + line("M36 104C38 70 62 46 96 48", INK, 4, 'stroke-dasharray="1 9"') +
    `<g transform="translate(112 58)"><path d="M-14 0L0 22L14 0" stroke="${INK}" stroke-width="2.5" fill="none"/><path d="M-16 1C-15 -18 15 -18 16 1C10 -3 5 -3 0 1C-5 -3 -10 -3 -16 1Z" fill="${INK}" stroke="${DARK}" stroke-width="2.5"/></g>`,
  base: base(108, 78, GOLD) + `<circle cx="107" cy="74" r="35" fill="none" stroke="${INK}" stroke-width="5"/>` + line("M107 30V46M107 102V116M63 74H78M136 74H152", INK, 5) + go("M14 16L56 42") + head(68, 50, 33, INK, 1.15) + go("M12 60L34 66") + head(46, 69, 14),
  turtle: `<path d="M22 98A58 58 0 0 1 138 98Z" fill="${INK}" fill-opacity=".16"/>` + go("M22 98A58 58 0 0 1 138 98") + base(80, 82, GOLD) + line("M10 104H150", INK, 5) + line("M8 14L24 34M152 14L136 34M80 6V20", "#9aa6bd", 6, "") + head(30, 42, 52, "#9aa6bd", 0.9) + head(130, 42, 128, "#9aa6bd", 0.9) + head(80, 28, 90, "#9aa6bd", 0.9),
  feint: isle(126, 30, 1.15) + isle(126, 90, 1.25, 1) + line("M16 56C40 34 62 26 82 27", "#9aa6bd", 6.5, 'stroke-dasharray="9 10"') + head(97, 28, 4, "#9aa6bd") + go("M16 64C36 84 54 92 76 92") + head(91, 92, 0, INK, 1.1)
};
const coaSvg = (k) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-26.7 0 213.4 120" width="800" height="450" role="img"><rect x="-27" width="214" height="120" fill="#17395a"/><path d="M-27 40H187M-27 80H187M0 0V120M160 0V120M40 0V120M80 0V120M120 0V120" stroke="#fff" stroke-opacity=".08" stroke-width="2"/>${COA[k]}</svg>\n`;

for (const k of Object.keys(PERK)) for (const s of ["usa", "china"]) writeFileSync(join(ROOT, "art", `perk-${k}-${s}.svg`), perkSvg(k, s));
for (const k of Object.keys(COA)) writeFileSync(join(ROOT, "art", `coa-${k}.svg`), coaSvg(k));
console.log("wrote", Object.keys(PERK).length * 2, "perk pictures and", Object.keys(COA).length, "COA pictures");
