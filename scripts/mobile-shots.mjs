// Takes the screenshots that render/phones.py puts on its devices: node scripts/mobile-shots.mjs [name…]
// Run the mobile app first (in slimmail-mobile: pnpm dev) and give its address in APP_URL. It opens the app's own demo
// mailbox, so no real mail shows, and writes render/shots/<name>-light.webp and -dark.webp. Needs cwebp.
// PLAYWRIGHT_CORE and CHROME work as in promo/render.mjs.
import { execFile } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const run = promisify(execFile);
const APP = process.env.APP_URL ?? "http://localhost:1430/";
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const out = fileURLToPath(new URL("../render/shots/", import.meta.url));
mkdirSync(out, { recursive: true });

const ANDROID = "Mozilla/5.0 (Linux; Android 16; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1";
const DEX = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";
/** In CSS pixels. `top` and `bottom` are the room the system takes; the page draws the clock and camera there. */
const devices = {
  // iPhone Duo: 2670 x 1878 inside and 1398 x 2034 outside. The clock sits in a corner and the buttons go down that edge.
  "duo-open": { width: 951, height: 669, top: 0, bottom: 0, query: "fold=inner&bars=right", userAgent: IPHONE },
  "duo-closed": { width: 466, height: 678, top: 0, bottom: 0, query: "fold=outer&bars=right", userAgent: IPHONE },
  // Galaxy Z Fold8: 2448 x 1848 inside, wider than tall, and 1248 x 1972 outside.
  "fold8-open": { width: 932, height: 704, top: 34, bottom: 14, query: "fold=inner", userAgent: ANDROID },
  "fold8-closed": { width: 476, height: 752, top: 40, bottom: 14, query: "fold=outer", userAgent: ANDROID },
  // Galaxy Z Fold8 Ultra: 2256 x 2504 inside and 1080 x 2520 outside.
  "ultra-open": { width: 750, height: 832, top: 34, bottom: 14, query: "fold=inner", userAgent: ANDROID },
  "ultra-closed": { width: 384, height: 896, top: 40, bottom: 14, query: "fold=outer", userAgent: ANDROID },
  "ultra-half": { width: 832, height: 750, top: 34, bottom: 14, query: "fold=tabletop", userAgent: ANDROID },
  iphone: { width: 402, height: 874, top: 58, bottom: 24, query: "fold=single", userAgent: IPHONE },
  dex: { width: 1440, height: 810, top: 0, bottom: 0, query: "fold=single", userAgent: DEX, desktop: true },
};

const openMail = async page => {
  const row = page.getByRole("button", { name: /Ana Moreau, Q3 roadmap/ }).first();
  await (await page.evaluate(() => navigator.maxTouchPoints > 0) ? row.tap() : row.click());
  await page.waitForTimeout(700);
};
const key = (page, ...keys) => keys.reduce((before, k) => before.then(() => page.keyboard.press(k)).then(() => page.waitForTimeout(350)), Promise.resolve());
const writeReply = async page => {
  await openMail(page);
  await key(page, "r");
  await page.waitForTimeout(500);
  await page.keyboard.type("Hi Ana,\n\nThe deck looks great. For slide 7, let's go with one hire plus contractor budget.\n\nThe March numbers are still current.");
};
const shots = {
  "duo-open": ["duo-open", openMail],
  "duo-closed": ["duo-closed", async () => {}],
  "fold8-open": ["fold8-open", openMail],
  "fold8-closed": ["fold8-closed", async () => {}],
  "ultra-open": ["ultra-open", openMail],
  "ultra-closed": ["ultra-closed", async () => {}],
  "fold-half": ["ultra-half", openMail],
  "iphone-calendar": ["iphone", page => key(page, "0")],
  "dex-reply": ["dex", writeReply],
};

const asked = process.argv.slice(2);
const jobs = Object.entries(shots).filter(([name]) => !asked.length || asked.includes(name)).flatMap(([name, shot]) => ["light", "dark"].map(theme => ({ name, theme, shot })));
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? undefined });

async function take({ name, theme, shot: [device, act] }) {
  const { width, height, top, bottom, query, userAgent, desktop = false } = devices[device];
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2, isMobile: !desktop, hasTouch: !desktop, colorScheme: theme, locale: "en-US", userAgent });
  await context.addInitScript(() => sessionStorage.setItem("slimemail.demo", "1"));
  // Key names follow the platform: Ctrl on Android, ⌘ on an iPhone.
  await context.addInitScript(name => Object.defineProperty(navigator, "platform", { get: () => name }), userAgent === IPHONE ? "iPhone" : "Linux armv8l");
  // The room the phone's own bars take, in place before the app measures it. The bar that says "Demo" makes way for it.
  // The Duo's simulator sets some of these itself, and that has to win.
  const force = query.includes("bars") ? "" : " !important";
  // The calendar covers the tab bar in app 0.0.2, hence the z-index.
  const css = `:root:root { --safe-top: ${top}px${force}; --safe-bottom: ${bottom}px${force}; } .demo-bar { display: none !important; } nav[aria-label="Main"] { z-index: 5; } * { caret-color: transparent !important; }`;
  await context.addInitScript(text => {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(text);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
  }, css);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  // The simulator paints a 20 px hinge. These displays are one sheet, and the phones report a fold without a width.
  if (query.includes("tabletop")) await page.route("**/layout/posture.ts*", async route => {
    const answer = await route.fetch();
    await route.fulfill({ response: answer, body: (await answer.text()).replace(/SIM_HINGE = 20/, "SIM_HINGE = 0") });
  });
  await page.goto(`${APP}?${query}`);
  await page.getByText("Ana Moreau").first().waitFor({ timeout: 30_000 });
  await page.waitForTimeout(600);
  await act(page);
  await page.waitForTimeout(1800);
  const png = `${tmpdir()}/slim-mobile-${name}-${theme}.png`;
  await page.screenshot({ path: png });
  await context.close();
  await run("cwebp", ["-quiet", "-q", "86", png, "-o", `${out}${name}-${theme}.webp`]);
  rmSync(png);
}

// A few at a time: enough to be quick without loading the machine.
let failed = 0;
await Promise.all(Array.from({ length: 4 }, async () => {
  for (let job = jobs.shift(); job; job = jobs.shift()) await take(job).catch(error => { failed++; console.error(`${job.name}-${job.theme}: ${error.message.split("\n")[0]}`); });
}));
await browser.close();
process.exit(failed ? 1 : 0);
