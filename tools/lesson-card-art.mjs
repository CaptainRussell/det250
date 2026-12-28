/* Storm HQ (Det 250): card art for a lesson, rendered from the picture the lesson itself uses, so the two always match.
   Needs Playwright (Chromium).
   node tools/lesson-card-art.mjs afas-3420/leader-of-character/art/icon.svg leader-of-character */
import {createRequire} from "node:module";
import {readFileSync, writeFileSync} from "node:fs";
const {chromium} = createRequire(import.meta.url)("playwright");
const [src, name] = process.argv.slice(2);
if (!src || !name) { console.error("usage: node tools/lesson-card-art.mjs <picture.svg> <card art name>"); process.exit(1); }
const browser = await chromium.launch(), page = await browser.newPage();
const url = await page.evaluate(async (src) => {
  const im = new Image(); im.src = src; await im.decode();
  const c = document.createElement("canvas"); c.width = c.height = 224; c.getContext("2d").drawImage(im, 0, 0, 224, 224);
  return c.toDataURL("image/webp", .92);
}, "data:image/svg+xml;base64," + readFileSync(src).toString("base64"));
writeFileSync(new URL("../shared/card-art/" + name + ".webp", import.meta.url), Buffer.from(url.split(",")[1], "base64"));
await browser.close();
