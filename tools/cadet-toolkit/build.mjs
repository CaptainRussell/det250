/* AFROTC Cadet Toolkit (Captain Russell, 30 Dec 2026): the PFRA Calculator, Ribbon Rack Builder and
   Officer Classification Directory packaged for every AFROTC detachment. It is BUILT from the Storm HQ
   tools, never edited by hand, so a fix made in pfra/, ribbon-rack/ or afsc/ reaches the toolkit on the
   next build. It leaves out everything that is Det 250's own: the roster, the sign-in, the bar, the patch.

     node tools/cadet-toolkit/build.mjs <output folder outside the repo> [--date "30 Dec 2026"]

   writes  <out>/AFROTC-Cadet-Toolkit.html   one file, works offline from a double-click
           <out>/site/                       the same toolkit as a normal website (the link version)

   Every change to a tool's own text or code goes through swap(), which stops the build when the words it
   looks for are gone, so a later edit to a tool can't quietly bring Det 250 text back. */
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, "../..");
const args = process.argv.slice(2), out = args[0] && path.resolve(args[0]);
if (!out || !path.relative(ROOT, out).startsWith("..")) { console.error("Give an output folder outside the repo."); process.exit(1); }
const di = args.indexOf("--date");
const DATE = di > 0 ? args[di + 1] : new Date().toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const NAME = "AFROTC Cadet Toolkit", EMAIL = "scott.russell.27@us.af.mil";
/* where the regulations and the 9 MB HAMR track are served from; both versions link to them */
const DOCS = "https://captainrussell.github.io/det250/";
const CREDIT = `<p class="ctk-credit">Created by <b>Captain Scott Russell</b>, AFROTC Detachment 250, Iowa State University <span>Contact <a href="mailto:${EMAIL}">${EMAIL}</a></span></p>`;
/* `more`: what each tool does beyond the regulation (Captain Russell, 30 Dec 2026: that is the point to show
   other detachments and region). Only list what the tool really does. */
const TOOLS = [
  { id: "pfra", tab: "PFRA", short: "PFRA", q: "What's my PFA score?", name: "PFRA Calculator", art: "pfra",
    more: ["Reads the official instructions out loud", "Applies the altitude correction for you", "Works out your lap pace for any size track", "Shows how to reach the score you want"] },
  { id: "ribbon-rack", tab: "Ribbon Rack", short: "Ribbons", q: "How do I build my rack?", name: "Ribbon Rack Builder", art: "ribbon-rack",
    more: ["Puts your ribbons in the right order", "Adds oak leaf clusters, stars and devices", "Prints at actual size to check your real rack", "Tells you how each ribbon is earned"] },
  { id: "afsc", tab: "Officer Careers", short: "Careers", q: "Which jobs fit my major?", name: "Officer Classification Directory", art: "afsc",
    more: ["Sorts the career fields by your major", "Sums up each job in plain words", "Shows clearance, commitment and training base", "Compares your top picks side by side"] }
];

const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const MIME = { webp: "image/webp", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml", mp3: "audio/mpeg", m4a: "audio/mp4", js: "text/javascript", json: "application/json" };
const b64 = (buf, ext) => `data:${MIME[ext]};base64,${Buffer.from(buf).toString("base64")}`;
function swap(text, from, to, what) {
  const hit = typeof from === "string" ? text.includes(from) : from.test(text);
  if (!hit) throw new Error(`Not found (${what || "swap"}): ${String(from).slice(0, 90)}`);
  if (from instanceof RegExp) from.lastIndex = 0;
  return typeof from === "string" ? text.split(from).join(to) : text.replace(from, () => to);
}
const jsSafe = (s) => s.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--");

/* The one file has to fit in an email, so its read-aloud clips are packed smaller (needs ffmpeg). */
function small(p) {
  const to = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "ctk-")), "a.m4a");
  execFileSync("ffmpeg", ["-v", "error", "-i", path.join(ROOT, p), "-ac", "1", "-ar", "22050", "-c:a", "aac", "-b:a", "24k", "-movflags", "+faststart", to]);
  return b64(fs.readFileSync(to), "m4a");
}

function build(mode) {
  const site = mode === "site", dir = path.join(out, "site");
  /* an asset's address: a data URI in the one file, a copied file on the site (depth 1 = inside a tool's folder) */
  const asset = (p, depth = 1) => {
    const file = path.join(ROOT, p);
    if (!site) return b64(fs.readFileSync(file), path.extname(p).slice(1));
    const to = "assets/" + p.replace(/[\/]/g, "-");
    fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
    fs.copyFileSync(file, path.join(dir, to));
    return (depth ? "../" : "") + to;
  };
  const text = (body, ext, name) => {              // the same for text the build has changed
    if (!site) return b64(body, ext);
    fs.mkdirSync(path.join(dir, "assets"), { recursive: true });
    fs.writeFileSync(path.join(dir, "assets", name), body);
    return "../assets/" + name;
  };
  const logo = (d) => asset("tools/cadet-toolkit/logo.svg", d), art = (t, d) => asset(`shared/card-art/${t.art}.webp`, d);
  const css = read("shared/det250.css").replace(/\/\*[\s\S]*?\*\//g, "");
  const barCss = read("tools/cadet-toolkit/bar.css");

  const bar = (on, d) => `<nav class="ctk-bar" aria-label="${NAME}"><a class="ctk-home" href="${site ? (d ? "../" : "./") : "#"}"${on ? "" : ' aria-current="page"'}><img src="${logo(d)}" alt="" width="28" height="28"><b>${NAME}</b></a><span class="ctk-tabs">${
    TOOLS.map((t) => `<a data-tool="${t.id}" href="${site ? (d ? "../" : "") + t.id + "/" : "#" + t.id}"${on === t.id ? ' aria-current="page"' : ""} aria-label="${t.name}"><img src="${art(t, d)}" alt="" width="24" height="24"><i class="l">${t.tab}</i><i class="s">${t.short}</i></a>`).join("")}</span></nav>`;

  /* ---- the references a tool cites: only those, opening the official PDF in a new tab ---- */
  const box = { window: {} }; vm.createContext(box);
  vm.runInContext(read("data/documents.js"), box); vm.runInContext(read("documents/library.js"), box);
  function refs(html, extra = []) {
    const pages = {}, ids = new Set(extra);
    for (const m of html.split("D250Refs.mount(").pop().split("]});")[0].matchAll(/\{id: "([\w.-]+)"(?:, page: (\d+))?/g)) { ids.add(m[1]); if (m[2]) pages[m[1]] = m[2]; }
    const docs = [...ids].map((id) => {
      const d = box.window.D250_DOCS.find((x) => x.id === id);
      if (!d) throw new Error("No such document: " + id);
      const at = d.dl || d.src || d.href;
      return { id, sec: d.sec, num: d.num, title: d.title, what: d.what, art: d.art && asset("documents/" + d.art),
        href: /^https?:/.test(at) ? at : new URL(at, DOCS + "documents/").href + (pages[id] ? "#page=" + pages[id] : "") };
    });
    const used = new Set(docs.map((d) => d.sec));
    const secs = box.window.D250_DOC_SECTIONS.filter((s) => used.has(s.id)).map((s) => ({ id: s.id, tone: s.tone }));
    let js = read("shared/doc-refs.js").replace(/^\/\*[\s\S]*?\*\//, "");
    js = swap(js, "/^https?:/.test(d.art) ? d.art : ROOT + \"documents/\" + d.art", "d.art", "reference art");
    js = swap(js, /\n\s*<a class="d250r-all"[^\n]*<\/a>`;/, "`;", "Documents and Policy link");
    return `<script>window.D250_DOC_SECTIONS=${JSON.stringify(secs)};window.D250_DOCS=${JSON.stringify(docs)};</script>\n<script>${jsSafe(js)}</script>`;
  }

  /* ---- what every tool page gets ---- */
  function common(html, t) {
    html = html.replace(/<!--[\s\S]*?-->/g, "");
    html = swap(html, " · Storm HQ</title>", ` · ${NAME}</title>`, "title");
    html = swap(html, "../shared/det250-patch-icon.png\"", logo() + '"', "icon");
    html = swap(html, /<a class="d250-bar"[\s\S]*?<\/a>/, site ? bar(t.id, 1) : "", "bar");
    html = swap(html, /<link rel="stylesheet" href="\.\.\/shared\/det250\.css[^>]*>/, `<style>${css}\n${barCss}${site ? "" : "\n:root{--d250-bar-h:0px}"}</style>`, "shared styles");
    html = swap(html, `../shared/card-art/${t.art}.webp`, art(t), "card art");
    html = swap(html, /<p class="d250-eyebrow">[^<]*<\/p>/, `<p class="d250-eyebrow">${NAME}</p>`, "eyebrow");
    html = swap(html, /(<footer class="d250-foot">)[\s\S]*?(?=<p class="source-line">)/, '<footer class="d250-foot">\n', "footer top");
    html = swap(html, /<p class="created-by">[^<]*<\/p>/, `<p class="ctk-note">Unofficial. As of ${DATE}.</p>${CREDIT}`, "credit");
    html = swap(html, /<script src="\.\.\/shared\/profile\.js[^>]*><\/script>/, "", "sign-in");
    /* an outside link always opens its own tab; the one file can't rewrite an address, so it doesn't try */
    const boot = `document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[href]");if(a&&/^https?:/.test(a.getAttribute("href")))a.target="_blank",a.rel="noopener"},true);` +
      (site ? "" : `history.replaceState=function(){};`);
    return swap(html, "</head>", `<script>${boot}</script>\n</head>`, "head");
  }
  const noStorm = (s, key) => swap(s, `d250-${key}`, `ctk-${key}`, "storage key");

  /* ---- PFRA Calculator ---- */
  function pfra(t) {
    let html = common(read("pfra/index.html"), t);
    let style = read("pfra/styles.css").replace(/\/\*[\s\S]*?\*\//g, "");
    style = swap(swap(style, 'url("assets/det250-patch.png")', "none"), 'url("assets/afrotc-shield.png")', "none");
    html = swap(html, /<link rel="stylesheet" href="styles\.css[^>]*>/, `<style>${style}</style>`, "styles");
    html = swap(html, "Unofficial PFRA score calculator for AFROTC Detachment 250 cadets at Iowa State University.", "Unofficial PFRA score calculator for AFROTC cadets.");
    html = swap(html, /\s*Det 250 assesses at Ames,\s*about 955 feet\./, "", "altitude");
    html = swap(html, /Each one opens in Documents and Policy, and the back button\s*brings you here\./, "Each one opens in a new tab.", "references intro");
    html = swap(html, /<script src="\.\.\/data\/documents\.js"><\/script>\s*<script src="\.\.\/documents\/library\.js"><\/script>\s*<script src="\.\.\/shared\/doc-refs\.js"><\/script>/, refs(html), "references");
    if (!site) html = swap(html, "</head>", "<style>#share-result{display:none!important}</style></head>");

    let app = read("pfra/app.js");
    const files = {};
    for (const f of fs.readdirSync(path.join(ROOT, "pfra/charts")).filter((f) => f.endsWith(".webp"))) files["charts/" + f] = asset("pfra/charts/" + f);
    for (const f of fs.readdirSync(path.join(ROOT, "pfra/audio"))) files["audio/" + f] = site ? asset("pfra/audio/" + f) : small("pfra/audio/" + f);
    app = swap(app, /fetch\('\.\/pfra-scoring-data\.json[^']*'\)/, `fetch('${asset("pfra/pfra-scoring-data.json")}')`, "scoring data");
    app = swap(app, /fetch\('\.\/charts\/map\.json[^']*'\)/, `fetch('${asset("pfra/charts/map.json")}')`, "chart map");
    app = swap(app, "`./charts/p${page.page}.webp?v=1`", "CTK_FILES[`charts/p${page.page}.webp`]");
    app = swap(app, "`audio/${key}.mp3`", "CTK_FILES[`audio/${key}.mp3`]");
    app = swap(app, "'art/ribbon-pf-star.svg'", `'${asset("pfra/art/ribbon-pf-star.svg")}'`);
    app = swap(app, "'art/ribbon-pf.svg'", `'${asset("pfra/art/ribbon-pf.svg")}'`);
    app = swap(app, "'references/hamr-audio.m4a'", `'${DOCS}pfra/references/hamr-audio.m4a'`);
    app = swap(app, "'../documents/view/?id=pfra-scoring-charts&from=pfra'", `'${DOCS}pfra/references/pfra-scoring-charts.pdf'`);
    app = swap(app, "${CHART_DOC}&page=", "${CHART_DOC}#page=");
    app = swap(app, /'2026-01, para 3\.15\.16\.2\)\. Det 250 assesses at Ames, ' \+\s*'about 955 feet\.'/, "'2026-01, para 3.15.16.2).'", "altitude");
    app = swap(app, "· AFROTC Detachment 250`", `· ${NAME}\``);
    app = noStorm(app, "pfra-progress-v1");
    if (!site) app = swap(app, "${location.origin}${location.pathname}?", "https://offline.invalid/?");
    /* the modules, innermost first: each import becomes the address of the module it names */
    const mods = {};
    const link = (src) => src.replace(/(from\s+')\.\/(?:src\/)?(\w+)\.js[^']*'/g, (_, a, n) => `${a}${mod(n)}'`);
    const mod = (n) => mods[n] || (mods[n] = text(link(read(`pfra/src/${n}.js`)), "js", `pfra-${n}.js`));
    app = `const CTK_FILES = ${JSON.stringify(files)};\n` + link(app);
    if (/from\s+'\.\//.test(app)) throw new Error("An import was left behind in pfra/app.js");
    const tag = site ? `<script type="module" src="${text(app, "js", "pfra-app.js")}"></script>` : `<script type="module">${jsSafe(app)}</script>`;
    return swap(html, /<script type="module" src="app\.js[^>]*><\/script>/, tag, "app");
  }

  /* ---- Ribbon Rack Builder ---- */
  function rack(t) {
    let html = common(read("ribbon-rack/index.html"), t);
    let data = swap(read("ribbon-rack/ribbons.js").replace(/^\/\*[\s\S]*?\*\//, ""), "Captain Russell, Nov 2026;", "AFROTC Detachment 250 cadre, Nov 2026;");
    html = swap(html, '<script src="ribbons.js"></script>', `<script>${jsSafe(data)}</script>`);
    html = swap(html, "are from Det 250 cadre.", "are from AFROTC Detachment 250 cadre.");
    html = swap(html, "Storm HQ, Ribbon Rack Builder.", `${NAME}, Ribbon Rack Builder.`);
    html = swap(html, "references/afrotc-ribbon-chart-thumb.jpg", asset("ribbon-rack/references/afrotc-ribbon-chart-thumb.jpg"));
    html = swap(html, 'href="references/afrotc-ribbon-chart.jpg" download', `href="${asset("ribbon-rack/references/afrotc-ribbon-chart.jpg")}" download="afrotc-ribbon-chart.jpg"`);
    html = swap(html, '"references/afrotc-ribbon-chart.jpg"', 'document.querySelector("a[download]").href');
    html = noStorm(html, "ribbon-rack-v1");
    if (!site) html = swap(html, "</head>", "<style>#linkBtn{display:none!important}</style></head>");
    return swap(html, /<script src="\.\.\/data\/documents\.js"><\/script>\s*<script src="\.\.\/documents\/library\.js"><\/script>\s*<script src="\.\.\/shared\/doc-refs\.js"><\/script>/, refs(html), "references");
  }

  /* ---- Officer Classification Directory ---- */
  function afsc(t) {
    let html = common(read("afsc/index.html"), t);
    const data = read("afsc/data.js").replace(/\/\*[\s\S]*?\*\//g, ""), badges = {};
    for (const m of data.matchAll(/badge:"([^"]+)"/g)) badges[m[1]] = asset(m[1].includes("/") ? "afsc/" + m[1] : `documents/storm-standard/art/badge-${m[1]}.webp`);
    html = swap(html, '<script src="data.js"></script>', `<script>${jsSafe(data)}\nwindow.CTK_BADGES=${JSON.stringify(badges)};</script>`);
    html = swap(html, 'j.badge && (j.badge.indexOf("/")>=0 ? j.badge : BADGE+j.badge+".webp")', "j.badge && CTK_BADGES[j.badge]");
    html = swap(html, 'var BADGE = "../documents/storm-standard/art/badge-";', "");
    html = swap(html, 's.src = "afocd.js"', `s.src = "${asset("afsc/afocd.js")}"`);
    html = swap(html, "AFOCD-31Oct2026.pdf", DOCS + "afsc/AFOCD-31Oct2026.pdf");
    html = swap(html, "Badges from The Storm Standard and official Air Force artwork.", "Badges are official Air Force artwork.");
    return noStorm(html, "afsc-explorer-v1");
  }

  const pages = { pfra: pfra(TOOLS[0]), "ribbon-rack": rack(TOOLS[1]), afsc: afsc(TOOLS[2]) };
  for (const [id, html] of Object.entries(pages)) {
    const seen = html.replace(/data:[\w/+-]+;base64,[A-Za-z0-9+/=]+/g, "").replace(/https:\/\/captainrussell\.github\.io\/det250\/[^"'`\\ ]*/g, "");
    const left = seen.match(/.{0,50}(Storm HQ|We Are The Storm|roster\.js|profile\.js|det250-patch|"\.\.\/(?:data|documents|shared)\/).{0,50}/);
    if (left) throw new Error(`Det 250 text left in ${id}: ${left[0]}`);
  }

  /* ---- the home page ---- */
  const badge = (n) => `<div><img src="${asset(n.includes("/") ? n : `documents/storm-standard/art/badge-${n}.webp`, 0)}" alt=""></div>`;
  const show = {
    pfra: '<div class="score"><small>COMPOSITE</small><strong>91.5</strong><div class="m"><i></i></div><span>Excellent</span></div>',
    "ribbon-rack": `<img class="rk" src="${asset("tools/cadet-toolkit/rack.svg", 0)}" alt="">`,
    afsc: `<div class="bad">${["pilot", "cyberspace-operator", "intelligence", "afsc/badges/maintenance.webp"].map(badge).join("")}</div>`
  };
  const cards = TOOLS.map((t) => `<a class="c" href="${site ? t.id + "/" : "#" + t.id}"><span class="p" aria-hidden="true">${show[t.id]}</span><span class="b"><img src="${art(t, 0)}" alt="" width="52" height="52"><span class="q">${t.q}</span><span class="n">${t.name}</span></span><ul>${t.more.map((x) => `<li>${x}</li>`).join("")}</ul></a>`).join("\n");
  const fill = { NAME, DATE, CREDIT, CARDS: cards, BAR: bar("", 0), BARCSS: barCss, LOGO: logo(0),
    OFFLINE: site ? `<a class="c dl" href="AFROTC-Cadet-Toolkit.html" download><span class="i" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10.500l5 5 5-5M4 20.500h16"/></svg></span><span class="t"><span class="q">Take it offline</span><span class="n">All three tools in one file. Works on any computer with no internet. Only the regulation links and the HAMR pacing track need it.</span></span><span class="go">Download (${Math.round(fs.statSync(path.join(out, "AFROTC-Cadet-Toolkit.html")).size / 1e6)} MB)</span></a>` : "",
    FRAMES: site ? "" : `<div id="frames"></div>\n${TOOLS.map((t) => `<script type="application/json" id="p-${t.id}">${JSON.stringify(pages[t.id]).replace(/</g, "\\u003c")}</script>`).join("\n")}\n<script>${read("tools/cadet-toolkit/shell.js")}</script>` };
  const home = read("tools/cadet-toolkit/home.html").replace(/\{\{(\w+)\}\}/g, (_, k) => fill[k]);

  if (!site) return fs.writeFileSync(path.join(out, "AFROTC-Cadet-Toolkit.html"), home);
  fs.writeFileSync(path.join(dir, "index.html"), home);
  for (const [id, html] of Object.entries(pages)) { fs.mkdirSync(path.join(dir, id), { recursive: true }); fs.writeFileSync(path.join(dir, id, "index.html"), html); }
  fs.copyFileSync(path.join(out, "AFROTC-Cadet-Toolkit.html"), path.join(dir, "AFROTC-Cadet-Toolkit.html"));
}

fs.mkdirSync(out, { recursive: true });
build("file"); build("site");
console.log("AFROTC-Cadet-Toolkit.html", (fs.statSync(path.join(out, "AFROTC-Cadet-Toolkit.html")).size / 1e6).toFixed(1) + " MB");
