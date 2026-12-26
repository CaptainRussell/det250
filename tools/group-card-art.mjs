/* Storm HQ (Det 250): card art for the hub cards that hold other tools, drawn from those
   tools' own tiles. Needs Playwright (Chromium).
   node tools/group-card-art.mjs            writes shared/card-art/activities.webp and lessons.webp */
import {createRequire} from "node:module";
import {readFileSync, writeFileSync} from "node:fs";
const {chromium} = createRequire(import.meta.url)("playwright");
const DIR = new URL("../shared/card-art/", import.meta.url);
const JOBS = {
  activities: {bg: "#0e7490,#083f4f", size: 126, at: [["practicum-adventure", 10, 10], ["storm-front", 88, 88]]},
  lessons: {bg: "#b45309,#5f2c06", size: 100, at: [["financial-readiness", 13, 14], ["cyberwarfare", 111, 14], ["spin-the-wheel", 62, 110]]}
};
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [name, j] of Object.entries(JOBS)){
  const tiles = j.at.map(([k, x, y]) => ({x, y, src: "data:image/webp;base64," + readFileSync(new URL(k + ".webp", DIR)).toString("base64")}));
  const url = await page.evaluate(async ({bg, size, tiles}) => {
    const c = document.createElement("canvas"); c.width = c.height = 224;
    const g = c.getContext("2d"), box = (x, y, s, r) => { g.beginPath(); g.roundRect(x, y, s, s, r); };
    box(0, 0, 224, 56); g.clip();
    const f = g.createLinearGradient(0, 0, 224, 224); bg.split(",").forEach((v, i) => f.addColorStop(i, v));
    g.fillStyle = f; g.fillRect(0, 0, 224, 224);
    g.imageSmoothingQuality = "high";
    for (const t of tiles){
      const im = new Image(); im.src = t.src; await im.decode();
      const r = size / 4;
      g.save(); g.shadowColor = "rgba(0,0,0,.5)"; g.shadowBlur = 10; g.shadowOffsetY = 4; g.fillStyle = "#16161a"; box(t.x, t.y, size, r); g.fill(); g.restore();
      g.save(); box(t.x, t.y, size, r); g.clip(); g.drawImage(im, t.x, t.y, size, size); g.restore();
      g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 2; box(t.x, t.y, size, r); g.stroke();
    }
    return c.toDataURL("image/webp", .92);
  }, {...j, tiles});
  writeFileSync(new URL(name + ".webp", DIR), Buffer.from(url.split(",")[1], "base64"));
}
await browser.close();
