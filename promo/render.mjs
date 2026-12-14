// Renders promo/slim-email-promo.html to an MP4, one frame at a time, so motion is smooth however slow the machine is.
// It starts its own Vite server (the page imports three.js), drives Chrome through playwright-core, and pipes frames
// into ffmpeg.
//   node promo/render.mjs [out.mp4] [fps]          the whole video
//   node promo/render.mjs --stills 1,5,10 [dir]    a few frames as PNGs, to check a scene
// PLAYWRIGHT_CORE points at playwright-core's index.mjs when it isn't installed here; CHROME at a Chrome binary.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const { chromium } = await import(process.env.PLAYWRIGHT_CORE ?? "playwright-core");

const server = await createServer({ root, logLevel: "error", server: { port: 5199, strictPort: false, hmr: false, watch: null } }); // no reloads mid-render
await server.listen();
const base = server.resolvedUrls.local[0];

const browser = await chromium.launch({ executablePath: process.env.CHROME ?? undefined, args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=metal"] });
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on("pageerror", error => console.error("page error:", error.message));
await page.goto(`${base}promo/slim-email-promo.html?render`);
await page.waitForFunction(() => window.promoReady === true, null, { timeout: 60_000 });
const frame = page.locator("#frame");

const args = process.argv.slice(2);
try {
  if (args[0] === "--stills") {
    const dir = args[2] ?? ".";
    for (const t of args[1].split(",").map(Number)) {
      await page.evaluate(t => window.renderAt(t), t);
      await frame.screenshot({ path: `${dir}/still-${t}.png` });
    }
  } else {
    const out = args[0] ?? fileURLToPath(new URL("./slim-email-promo.mp4", import.meta.url));
    const fps = Number(args[1] ?? 30);
    const duration = await page.evaluate(() => window.DURATION);
    const ffmpeg = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-",
      "-c:v", "libx264", "-preset", "slow", "-crf", "16", "-pix_fmt", "yuv420p", "-movflags", "+faststart", out], { stdio: ["pipe", "inherit", "inherit"] });
    const frames = Math.round(duration * fps);
    for (let i = 0; i < frames; i++) {
      await page.evaluate(t => window.renderAt(t), i / fps);
      const jpg = await frame.screenshot({ type: "jpeg", quality: 95 });
      if (!ffmpeg.stdin.write(jpg)) await new Promise(resolve => ffmpeg.stdin.once("drain", resolve));
      if (i % fps === 0) process.stdout.write(`\r${Math.round(i / fps)}s / ${duration}s`);
    }
    ffmpeg.stdin.end();
    await new Promise((resolve, reject) => ffmpeg.on("close", code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`))));
    console.log(`\nwrote ${out}`);
  }
} finally {
  await browser.close();
  await server.close();
}
