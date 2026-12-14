// Records the real app doing each feature, for the promo's screen: node promo/record.mjs
// Run the app's web build with its demo data first (in the app repo: pnpm dev --port 1420). Each clip starts when its
// scene does (`at` in script.json's clips) and its actions happen at set offsets, so the 3D key presses in the film land
// on the same moments as in the app. Frames come from Chrome's screencast and are written as 30 fps MP4s to
// promo/clips/. PLAYWRIGHT_CORE and CHROME work as in render.mjs; APP_URL overrides the app's address.
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const here = fileURLToPath(new URL(".", import.meta.url));
const APP = process.env.APP_URL ?? "http://localhost:1420/?beta=1";
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? "playwright-core");
const outDir = `${here}clips/`;
mkdirSync(outDir, { recursive: true });

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? undefined });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 }, deviceScaleFactor: 4 / 3, colorScheme: "light",
  userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/131 Safari/537.36",
});
// No project notice over the demo.
await context.addInitScript(() => localStorage.setItem("comail.notice.seen", "slim-email-rename-2026-12"));
const page = await context.newPage();

/** Clicks an inbox tab in the top bar by its name. */
async function clickTab(name) {
  const box = await page.evaluate(name => {
    const hit = [...document.querySelectorAll("button, [role=tab], a")].find(el => {
      const r = el.getBoundingClientRect();
      return r.top < 40 && r.height > 0 && el.textContent.trim().startsWith(name);
    });
    if (!hit) return null;
    const r = hit.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, name);
  if (!box) throw new Error(`no tab ${name}`);
  await page.mouse.click(box.x, box.y);
}

/** Each clip: how long it runs and what happens when, in seconds from its start. */
const clips = {
  open: { seconds: 4.4, steps: [
    [1.3, () => page.getByText("Q3 roadmap review", { exact: false }).first().click()],
    [3.4, () => page.keyboard.press("Escape")],
  ] },
  // Visits each tab once first, so none shows its loading placeholder on camera.
  tabs: { seconds: 4.6, warm: async () => { for (const tab of ["GitHub", "News", "Important"]) { await clickTab(tab); await page.waitForTimeout(900); } }, steps: [
    [.9, () => clickTab("GitHub")],
    [2.0, () => clickTab("News")],
    [3.3, () => clickTab("Important")],
  ] },
  triage: { seconds: 5.4, steps: [
    [1.2, () => page.keyboard.press("j")],
    [1.7, () => page.keyboard.press("j")],
    [2.4, () => page.keyboard.press("e")],
    [3.1, () => page.keyboard.press("h")],
    [3.5, () => page.getByText("Tomorrow", { exact: true }).first().click()],
    [3.8, () => page.keyboard.press("z")],
  ] },
  command: { seconds: 4.4, steps: [
    [1.2, () => page.keyboard.press("Meta+k")],
    [1.6, () => page.keyboard.type("snooze", { delay: 95 })],
    [3.3, () => page.keyboard.press("ArrowDown")],
  ] },
  ask: { seconds: 5.0, steps: [
    [.5, () => page.keyboard.press("/")],
    [.8, () => page.keyboard.type("What did Ana want changed on the roadmap deck?", { delay: 30 })],
    [2.9, () => page.getByRole("button", { name: /Ask AI/ }).first().click()],
  ] },
  search: { seconds: 4.4, steps: [
    [.4, () => page.keyboard.press("/")],
    [.7, () => page.keyboard.type("roadmap deck", { delay: 75 })],
    [1.9, () => page.keyboard.press("Enter")],
  ] },
  calendar: { seconds: 3.4, steps: [
    [.3, () => page.keyboard.press("2")],
    [1.4, () => page.getByRole("button", { name: "Work week", exact: true }).click()],
    [2.5, () => page.getByRole("button", { name: "Week", exact: true }).click()],
  ] },
};

const only = process.argv.slice(2);
for (const [name, clip] of Object.entries(clips)) {
  if (only.length && !only.includes(name)) continue;
  await page.goto(APP);
  await page.waitForTimeout(2500);
  if (clip.warm) { await clip.warm(); await page.waitForTimeout(600); }
  await page.mouse.move(1430, 890);

  const frames = [];
  const cdp = await context.newCDPSession(page);
  cdp.on("Page.screencastFrame", ({ data, metadata, sessionId }) => {
    frames.push({ at: metadata.timestamp, data: Buffer.from(data, "base64") });
    cdp.send("Page.screencastFrameAck", { sessionId }).catch(() => {});
  });
  const start = Date.now() / 1000;
  await cdp.send("Page.startScreencast", { format: "jpeg", quality: 92, maxWidth: 1920, maxHeight: 1200, everyNthFrame: 1 });
  // Nudge a repaint so the first frame arrives at the start.
  await page.evaluate(() => document.body.style.setProperty("--promo-tick", "1"));
  for (const [at, step] of clip.steps) {
    const wait = start + at - Date.now() / 1000;
    if (wait > 0) await page.waitForTimeout(wait * 1000);
    await step();
  }
  const rest = start + clip.seconds - Date.now() / 1000;
  if (rest > 0) await page.waitForTimeout(rest * 1000);
  await cdp.send("Page.stopScreencast");
  await cdp.detach();

  // Each frame shows until the next one; the first covers from the clip's start.
  const dir = `${outDir}${name}-frames/`;
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir);
  const list = ["ffconcat version 1.0"];
  frames.forEach((frame, i) => {
    const file = `${dir}${String(i).padStart(5, "0")}.jpg`;
    writeFileSync(file, frame.data);
    const from = i === 0 ? start : frame.at;
    const to = i + 1 < frames.length ? frames[i + 1].at : start + clip.seconds;
    list.push(`file '${file}'`, `duration ${Math.max(.001, to - from).toFixed(4)}`);
  });
  list.push(`file '${dir}${String(frames.length - 1).padStart(5, "0")}.jpg'`);
  writeFileSync(`${dir}list.txt`, `${list.join("\n")}\n`);
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", `${dir}list.txt`, "-vf", "fps=30,scale=1920:1200:flags=lanczos,setsar=1,format=yuv420p",
    "-t", String(clip.seconds), "-c:v", "libx264", "-preset", "slow", "-crf", "14", "-g", "1", "-movflags", "+faststart", `${outDir}${name}.mp4`]);
  rmSync(dir, { recursive: true, force: true });
  console.log(`${name}: ${frames.length} frames, ${clip.seconds}s`);
}
await browser.close();
