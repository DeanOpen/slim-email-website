// Turns the mobile screenshots into the textures the Blender scenes put on their displays: node render/screens.mjs <dir>
// Adds what the system draws (clock, signal, camera) and the black border of the panel, with its rounded corners.
import { mkdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const root = fileURLToPath(new URL("..", import.meta.url));
const out = process.argv[2];
mkdirSync(out, { recursive: true });

/** Screen size in CSS px, corner radius, border, clock size, and where the camera is. */
const kinds = {
  "duo-open": { w: 951, h: 669, r: 44, b: 11, clock: "column", at: [867, 26, 84, 14] },
  "duo-closed": { w: 466, h: 678, r: 44, b: 10, clock: "column", at: [382, 84, 84, 14], cam: [400, 29, 37, 37] },
  "fold8-open": { w: 932, h: 704, r: 34, b: 11, clock: "row", size: 15, pad: 30, cam: [689, 9, 21, 21] },
  "fold8-closed": { w: 476, h: 752, r: 34, b: 9, clock: "row", size: 14, pad: 26, cam: [228, 10, 20, 20] },
  "ultra-open": { w: 750, h: 832, r: 30, b: 10, clock: "row", size: 14, pad: 28, cam: [552, 9, 20, 20] },
  "ultra-closed": { w: 384, h: 896, r: 32, b: 8, clock: "row", size: 14, pad: 26, cam: [182, 11, 20, 20] },
  "ultra-half": { w: 832, h: 750, r: 30, b: 10, clock: "row", size: 14, pad: 38, top: 14, cam: [620, 9, 20, 20] },
  iphone: { w: 402, h: 874, r: 58, b: 9, clock: "row", size: 17, pad: 44, top: 21, cam: [140, 13, 122, 36] },
  dex: { w: 1440, h: 810, r: 0, b: 14, clock: "none" },
};
const jobs = [
  ...Object.keys(kinds).filter(k => !["iphone", "dex", "ultra-half"].includes(k)).map(k => [k, k]),
  ["fold-half", "ultra-half"], ["dex-reply", "dex"],
  ["iphone-calendar", "iphone"],
];
const font = readFileSync(`${root}node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2`).toString("base64");
const icons = `<svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1"/><rect x="5" y="5.5" width="3" height="6.5" rx="1"/><rect x="10" y="3" width="3" height="9" rx="1"/><rect x="15" y="0" width="3" height="12" rx="1"/></svg>
<svg width="17" height="12" viewBox="0 0 17 12"><path d="M8.5 2.3c2.4 0 4.6.9 6.2 2.5l1.2-1.2A10.500 10.500 0 0 0 8.500.5C5.600.5 3 1.700 1.100 3.600l1.200 1.200a8.800 8.800 0 0 1 6.200-2.500Zm0 4c1.300 0 2.500.5 3.400 1.300l1.200-1.200a6.600 6.600 0 0 0-9.200 0l1.200 1.200c.9-.8 2.100-1.300 3.400-1.300Zm0 3.800L10.600 8.900a3 3 0 0 0-4.200 0l2.100 2.200Z"/></svg>
<svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.500" fill="none" stroke="currentColor" opacity=".4"/><rect x="2" y="2" width="16" height="8" rx="2"/><rect x="24" y="4" width="1.500" height="4" rx=".7" opacity=".5"/></svg>`;

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? undefined });
await Promise.all(["light", "dark"].map(async theme => {
  const page = await (await browser.newContext({ deviceScaleFactor: 2, viewport: { width: 1500, height: 960 } })).newPage();
  for (const [name, kind] of jobs) {
    const { w, h, r, b, clock, at, cam, size, pad, top = 12 } = kinds[kind];
    const image = readFileSync(`${root}render/shots/${name}-${theme}.webp`).toString("base64");
    const status = clock === "row" ? `<div class="s" style="left:${pad}px;right:${pad}px;top:${top}px;font-size:${size}px"><b>19:20</b><i style="zoom:${size / 16}">${icons}</i></div>`
      : clock === "column" ? `<div class="s c" style="left:${at[0]}px;top:${at[1]}px;width:${at[2]}px;font-size:${at[3] + 1}px"><b>19:20</b><i style="zoom:.78">${icons}</i></div>` : "";
    await page.setContent(`<style>@font-face{font-family:I;src:url(data:font/woff2;base64,${font});font-weight:100 900}
      body{margin:0;background:#000;font-family:I;color:${theme === "dark" ? "#f4f4f4" : "#111"}}
      .g{position:absolute;left:${b}px;top:${b}px;width:${w}px;height:${h}px;border-radius:${r}px;overflow:hidden}.g>img{display:block;width:100%;height:100%}
      .s{position:absolute;display:flex;justify-content:space-between;align-items:center;letter-spacing:-.02em}.s b{font-weight:600}.s i{display:flex;gap:5px}.s svg{fill:currentColor}
      .c{flex-direction:column;gap:7px}.k{position:absolute;border-radius:99px;background:radial-gradient(circle at 50% 50%,#10131c 0 22%,#000 40%)}</style>
      <div class="g"><img src="data:image/webp;base64,${image}">${status}${cam ? `<div class="k" style="left:${cam[0]}px;top:${cam[1]}px;width:${cam[2]}px;height:${cam[3]}px"></div>` : ""}</div>`);
    await page.waitForFunction(() => document.images[0].complete && document.fonts.status === "loaded");
    // Clipped, not a small window: Chrome repeats the picture in windows under 500 px.
    const clip = { x: 0, y: 0, width: w + 2 * b, height: h + 2 * b };
    await page.screenshot({ path: `${out}/${name}-${theme}.png`, clip });
    // Out of focus, for the display that is turning away or not flat yet. The border and the camera stay sharp.
    if (/^(duo|fold8)-/.test(name)) for (const blur of [3, 9, 30]) {
      await page.evaluate(px => { for (const e of document.querySelectorAll(".g > :not(.k)")) e.style.filter = `blur(${px}px)`; document.querySelector(".g > img").style.scale = 1 + px / 250; }, blur);
      await page.screenshot({ path: `${out}/${name}-${theme}-blur${blur}.png`, clip });
    }
  }
}));
await browser.close();
