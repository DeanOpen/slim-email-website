// Renders promo/slim-email-promo.html to an MP4, one frame at a time, so motion is smooth no matter how slow the machine is.
//   node promo/render.mjs [out.mp4] [fps]          the whole video
//   node promo/render.mjs --stills 1,5,10 [dir]    a few frames as PNGs, to check a scene
import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
const PW = process.env.PLAYWRIGHT_CORE ?? "playwright-core";
const { chromium } = await import(PW);
const page_url = pathToFileURL(fileURLToPath(new URL("./slim-email-promo.html", import.meta.url))).href + "?render";
const browser = await chromium.launch({ executablePath: process.env.CHROME ?? undefined });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
await page.goto(page_url); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
const args = process.argv.slice(2);
if (args[0] === "--stills") {
  const dir = args[2] ?? ".";
  for (const t of args[1].split(",").map(Number)) {
    await page.evaluate(t => window.renderAt(t), t);
    await page.screenshot({ path: `${dir}/still-${t}.png` });
  }
} else {
  const out = args[0] ?? fileURLToPath(new URL("./slim-email-promo.mp4", import.meta.url));
  const fps = Number(args[1] ?? 30);
  const duration = await page.evaluate(() => window.DURATION);
  const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
    "-c:v", "libx264", "-preset", "slow", "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
  const frames = Math.round(duration * fps);
  for (let i = 0; i < frames; i++) {
    await page.evaluate(t => window.renderAt(t), i / fps);
    const jpg = await page.screenshot({ type: "jpeg", quality: 95 });
    if (!ffmpeg.stdin.write(jpg)) await new Promise(r => ffmpeg.stdin.once("drain", r));
    if (i % fps === 0) process.stdout.write(`\r${Math.round(i / fps)}s / ${duration}s`);
  }
  ffmpeg.stdin.end();
  await new Promise((resolve, reject) => ffmpeg.on("close", code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
  console.log(`\nwrote ${out}`);
}
await browser.close();
