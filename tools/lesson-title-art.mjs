/* Storm HQ (Det 250): the picture on an AFAS 3420 lesson's title slide (Captain Russell, 31 Dec 2026: a picture of what the lesson is about, in place of an aircraft).
   Each scene is drawn here around the squadron's own portraits (afas-3420/squadron/art/), and a lesson shows it with art: 'art/title.webp' in AFAS.lesson.
   The lesson's name sits over the left half, so a scene belongs in the right half and fades out at the left. Needs Playwright (Chromium).
   node tools/lesson-title-art.mjs            (every lesson)
   node tools/lesson-title-art.mjs leadership (one) */
import {createRequire} from "node:module";
import {readFileSync, writeFileSync} from "node:fs";
const {chromium} = createRequire(import.meta.url)("playwright");
const ROOT = new URL("../afas-3420/", import.meta.url), W = 1600, H = 900;

// a portrait without its background, as a picture inside the scene
const bust = (id, x, y, s, more = "") => {
  const svg = readFileSync(new URL("squadron/art/" + id + ".svg", ROOT), "utf8").replace('<rect width="240" height="240" fill="url(#bg)"/>', "").replace(/<circle cx="120" cy="96" r="92" fill="#fff" opacity="[.\d]+"\/>/, "");
  return `<image x="${x}" y="${y}" width="${s}" height="${s}" href="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}" ${more}/>`;
};
const rep = (n, f) => Array.from({length: n}, (_, i) => f(i)).join("");

// ---- lesson 1: three people, one desk, and no name on it yet
function character() {
  const X = [800, 1062, 1324], Y = 378, S = 290;
  const flag = (x, us) => `<g transform="translate(${x} 96)"><rect x="-5" y="-6" width="10" height="620" rx="5" fill="#b98a2f"/><path d="M0-40l13 22-13 14-13-14z" fill="#f1be48"/>${us
    ? `<clipPath id="uf"><path d="M4 6c60 20 92 110 84 250 4 90-6 170-22 232-20-26-46-30-66-14z"/></clipPath><g clip-path="url(#uf)"><rect x="0" y="0" width="110" height="520" fill="#f3efe6"/>${rep(5, (i) => `<path d="M${10 + i * 22} -10q34 260-8 540h12q42-280 8-540z" fill="#b3293a"/>`)}<path d="M0 0h110v150q-60 60-110 40z" fill="#22386b"/>${rep(14, (i) => `<circle cx="${14 + (i % 4) * 22 + (i % 8 > 3 ? 10 : 0)}" cy="${30 + Math.floor(i / 4) * 34}" r="4.500" fill="#fff"/>`)}<path d="M56 0q40 240 4 520" stroke="#000" stroke-opacity=".18" stroke-width="16" fill="none"/></g>`
    : `<path d="M-4 6c-60 20-92 110-84 250-4 90 6 170 22 232 20-26 46-30 66-14z" fill="#1d4b96"/><path d="M-30 30q-40 220-6 440M-62 90q-16 200 4 350" stroke="#0f2f66" stroke-width="12" fill="none"/><path d="M-4 6c-60 20-92 110-84 250-4 90 6 170 22 232" stroke="#f1be48" stroke-width="7" fill="none" stroke-dasharray="3 5"/>`}</g>`;
  return `<defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#15294e"/><stop offset="1" stop-color="#2b4470"/></linearGradient><radialGradient id="lamp" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#ffe3a1" stop-opacity=".55"/><stop offset="1" stop-color="#ffe3a1" stop-opacity="0"/></radialGradient><linearGradient id="wood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6d4427"/><stop offset="1" stop-color="#3d2413"/></linearGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#wall)"/>${rep(8, (i) => `<rect x="${580 + i * 130}" y="40" width="112" height="560" rx="6" fill="none" stroke="#3d5a8c" stroke-opacity=".5" stroke-width="3"/>`)}
    ${X.map((x) => `<path d="M${x + S / 2 - 26} 0h52l150 660h-352z" fill="url(#lamp)"/>`).join("")}
    ${flag(790, 1)}${flag(1590, 0)}
    ${X.map((x) => bust(["hayes-board", "cole-board", "price-board"][X.indexOf(x)], x, Y, S)).join("")}
    <rect x="560" y="660" width="1060" height="26" rx="6" fill="#8a5a35"/><rect x="560" y="684" width="1060" height="220" fill="url(#wood)"/>${rep(3, (i) => `<rect x="${640 + i * 330}" y="720" width="290" height="150" rx="8" fill="none" stroke="#2b170a" stroke-width="5"/>`)}
    ${X.map((x, i) => `<g transform="translate(${x + S / 2 - 62} 650) "><path d="M0 26l12-22h100l12 22z" fill="#e8d3a2"/><path d="M12 4h34l6-7h26l5 7" fill="#d7bd83"/><rect x="0" y="25" width="124" height="6" fill="#a98b52"/></g>`).join("")}
    <g transform="translate(1207 716)"><path d="M-232 0h464l16 112h-496z" fill="#0c1526"/><path d="M-222 9h444l12 94h-468z" fill="none" stroke="#f1be48" stroke-width="4"/><text y="50" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="46" fill="#f6e2ae">Lt Col ?</text><text y="88" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="29" letter-spacing="5" fill="#f1be48">COMMANDER</text></g>`;
}

// ---- lesson 2: the power's out, and the new lieutenant is the one everybody looks at
function leadership() {
  let seed = 7; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const rack = (x) => `<g transform="translate(${x} 110)"><rect width="164" height="600" rx="8" fill="#0d1526" stroke="#2a3b5e" stroke-width="4"/>${rep(13, (i) => `<rect x="14" y="${18 + i * 44}" width="136" height="34" rx="4" fill="#16223c"/>${rep(3, (k) => `<path d="M${24 + k * 22} ${28 + i * 44}v14" stroke="#2a3b5e" stroke-width="7"/>`)}${rep(3, (k) => { const on = r() < 0.72; return `<circle cx="${102 + k * 17}" cy="${35 + i * 44}" r="${on ? 5 : 4}" fill="${on ? "#ff4d4d" : "#3a2630"}"/>${on ? `<circle cx="${102 + k * 17}" cy="${35 + i * 44}" r="13" fill="#ff4d4d" opacity=".22"/>` : ""}`; })}`)}</g>`;
  return `<defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232c63"/><stop offset="1" stop-color="#6f6bb5"/></linearGradient><radialGradient id="red" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff3b3b" stop-opacity=".42"/><stop offset="1" stop-color="#ff3b3b" stop-opacity="0"/></radialGradient><radialGradient id="lit" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#cfe0ff" stop-opacity=".5"/><stop offset="1" stop-color="#cfe0ff" stop-opacity="0"/></radialGradient><clipPath id="win"><rect x="1030" y="70" width="380" height="330" rx="10"/></clipPath></defs>
    <rect width="${W}" height="${H}" fill="#0a1122"/>${rack(660)}${rack(840)}${rack(1434)}
    <g clip-path="url(#win)"><rect x="1030" y="70" width="380" height="330" fill="url(#sky)"/><path d="M1030 150q50-60 110-34 40-50 110-20 60-36 160 20v-80h-380z" fill="#151a3d"/><path d="M1262 108l-62 122h44l-34 140 104-178h-48l44-84z" fill="#fff6c9"/><path d="M1262 108l-62 122h44l-34 140 104-178h-48l44-84z" fill="none" stroke="#ffe27a" stroke-width="16" stroke-opacity=".35"/>${rep(46, () => { const x = 1020 + r() * 400, y = 80 + r() * 310; return `<path d="M${x.toFixed(0)} ${y.toFixed(0)}l-9 30" stroke="#c9d4ff" stroke-opacity=".5" stroke-width="2.500"/>`; })}</g><path d="M1030 70h380v330h-380zM1220 70v330" fill="none" stroke="#3a4d77" stroke-width="12"/>
    <circle cx="1220" cy="240" r="420" fill="url(#lit)"/>
    <circle cx="820" cy="420" r="330" fill="url(#red)"/><circle cx="1520" cy="420" r="330" fill="url(#red)"/>
    <g style="filter:brightness(.74) saturate(.9)">${bust("lind-panic", 950, 430, 210)}${bust("holt-panic", 1270, 430, 210)}${bust("diaz-panic", 794, 402, 236)}${bust("snow-panic", 1396, 404, 236)}</g>
    <path d="M560 634h1060v280h-1060z" fill="#0d1730"/><path d="M560 634h1060" stroke="#34507f" stroke-width="6"/>${[700, 1440].map((x) => `<g transform="translate(${x} 672)"><rect width="190" height="118" rx="9" fill="#070c18" stroke="#34507f" stroke-width="5"/><path d="M83 30l24 0-3 38h-18zM86 80h18v16h-18z" fill="#ff4d4d"/></g>`).join("")}
    <ellipse cx="1218" cy="700" rx="330" ry="330" fill="url(#lit)" opacity=".6"/>${bust("blake", 968, 400, 500)}`;
}

// ---- lesson 3: one sentence, six different reactions
function communication() {
  const say = (x, y, w, h, body, tail) => `<g transform="translate(${x} ${y})"><path d="M26 0h${w - 52}a26 26 0 0 1 26 26v${h - 52}a26 26 0 0 1-26 26h-${w - 52 - tail - 44}l-34 46 2-46h-${tail - 14}a26 26 0 0 1-26-26v-${h - 52}a26 26 0 0 1 26-26z" fill="#fff"/>${body}</g>`;
  const SY = {
    what: '<path d="M-9-10a10 10 0 1 1 14 9c-4 2-5 4-5 8M0 16v.1" stroke="#1d5fc4"/>', no: '<path d="M0-18V4M0 15v.1" stroke="#d22c3c"/>', fine: '<path d="M-13 1l9 10 17-22" stroke="#1f8f55"/>',
    dots: '<path d="M-14 0v.1M0 0v.1M14 0v.1" stroke="#10182c"/>', mad: '<path d="M-16 8c4-20 14-20 10-4s8 12 8 0 10-10 14 6" stroke="#d22c3c"/>', tired: '<path d="M-14-14H2L-14 4H2M6 2h10L6 14h10" stroke="#5b4aa8"/>' };
  const re = (x, y, k, flip) => `<g transform="translate(${x} ${y})"><path d="M-36-32h72a14 14 0 0 1 14 14v34a14 14 0 0 1-14 14h${flip ? "-52l-14 18 0-18h-6" : "-6l0 18-14-18h-52"}a14 14 0 0 1-14-14v-34a14 14 0 0 1 14-14z" fill="#fff"/><g fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${SY[k]}</g></g>`;
  const B = [["nash-upset", 1112, 424, 200], ["ford-happy", 1254, 410, 214], ["lind-upset", 1402, 424, 200]], F = [["quinn-upset", 1124, 664, 236], ["mills-happy", 1254, 664, 236], ["snow-upset", 1386, 664, 236]];
  return `<defs><linearGradient id="room" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b335f"/><stop offset="1" stop-color="#3c5a8d"/></linearGradient><radialGradient id="warm" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe3a1" stop-opacity=".28"/><stop offset="1" stop-color="#ffe3a1" stop-opacity="0"/></radialGradient></defs>
    <rect width="${W}" height="${H}" fill="url(#room)"/><g transform="translate(1100 70)"><rect width="420" height="226" rx="10" fill="#eef2fa" stroke="#8fa4c8" stroke-width="8"/>${rep(4, (i) => rep(7, (k) => `<rect x="${26 + k * 53}" y="${24 + i * 46}" width="45" height="38" rx="5" fill="${(i + k) % 4 < 2 ? (i % 2 ? "#23406f" : "#f1be48") : "#cfd8e8"}"/>`))}</g>
    <circle cx="1180" cy="520" r="560" fill="url(#warm)"/>
    ${B.map((b) => bust(...b)).join("")}${re(1196, 398, "mad")}${re(1361, 384, "fine", 1)}${re(1510, 398, "what", 1)}
    <path d="M560 622h1060v290h-1060z" fill="#1a3058"/><path d="M560 622h1060" stroke="#4a6aa3" stroke-width="6"/>
    ${F.map((b) => bust(...b)).join("")}${re(1220, 650, "no")}${re(1374, 650, "dots", 1)}${re(1520, 650, "tired", 1)}
    ${bust("mercer", 744, 470, 430)}
    ${say(776, 322, 330, 128, '<text x="165" y="56" text-anchor="middle" font-family="Barlow Condensed" font-weight="700" font-size="42" fill="#10182c">We\'re changing<tspan x="165" dy="42">the schedule.</tspan></text>', 130)}`;
}

const SCENE = {"leader-of-character": character, leadership, communication};
const want = process.argv.slice(2).filter((a) => SCENE[a]), browser = await chromium.launch(), page = await browser.newPage({viewport: {width: W, height: H}});
const font = `@font-face{font-family:'Barlow Condensed';font-weight:700;src:url(data:font/woff2;base64,${readFileSync(new URL("engine/fonts/barlow-condensed-latin-700-normal.woff2", ROOT)).toString("base64")})}`;
for (const k of want.length ? want : Object.keys(SCENE)) {
  await page.setContent(`<style>${font}body{margin:0;background:transparent}svg{display:block;-webkit-mask:linear-gradient(90deg,transparent 37%,rgba(0,0,0,.5) 44%,#000 51%)}</style><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">${SCENE[k]()}</svg>`);
  await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
  const png = (await page.screenshot({omitBackground: true})).toString("base64");
  const url = await page.evaluate(async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; c.getContext("2d").drawImage(im, 0, 0); return c.toDataURL("image/webp", .86); }, "data:image/png;base64," + png);
  const buf = Buffer.from(url.split(",")[1], "base64"); writeFileSync(new URL(k + "/art/title.webp", ROOT), buf); console.log(k, Math.round(buf.length / 1024) + " KB");
}
await browser.close();
