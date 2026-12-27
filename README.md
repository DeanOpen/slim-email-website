# slim.email website

The landing page for Slim Email (formerly Comail). Vite, React and TypeScript, built with UIARC blocks.

## Develop

```sh
pnpm install
pnpm dev        # http://localhost:5173
pnpm build      # type check, then build to dist/
pnpm preview    # serve dist/ locally
```

## Download numbers

The stats band and the hero show real numbers from GitHub: installer downloads summed over every release, stars and releases.

- `pnpm build` runs `scripts/fetch-stats.ts` first and saves a snapshot to `src/site/stats.json`, so the page shows numbers on first paint (an offline build keeps the old snapshot).
- On Cloudflare, the Worker in `worker/index.ts` answers `/api/stats` with fresh numbers, cached for an hour, and the page swaps them in.
- Optional: `pnpm wrangler secret put GITHUB_TOKEN` (a read-only token) so the GitHub rate limit isn't shared with other sites.

## What's new page

`/changelog/` (its own entry, `changelog/index.html`) lists every release from the app's CHANGELOG.md, filterable by New, Improved and Fixed. `pnpm build` fetches and parses the changelog into `src/site/changelog.json` (`shared/changelog.ts`), so a deploy after each release picks it up. `pnpm data` refreshes both snapshots without building.

## Privacy and terms

`/privacy/` and `/terms/` share `src/site/LegalPages.tsx`. The privacy page lists every outside service the app contacts, so update it (and `UPDATED`) in the same release that adds or removes one. Mail, Google and Zoom reviews read these pages.

## Promo video

A one minute 3D promo in `promo/`: a violet envelope opens, the app slides out as the letter and walks through every feature, then goes home for an undo send. It's WebGL (three.js) with the screenshots in `public/screens`.

- `promo/script.json`: the voiceover lines, key presses and sound cues with their times, plus the voice, music and effect prompts. The page and the audio both read it.
- `promo/record.mjs`: records the real app doing each feature (opening an email, switching tabs, J/E/H/Z, ⌘K, Ask AI, search, the calendar) into `promo/clips/`, timed to the film's scenes and key presses. Run the app's web build with demo data first (`pnpm dev --port 1420` in the app repo).
- `promo/slim-email-promo.html`: the animation. With `pnpm dev` running, open `/promo/slim-email-promo.html` to watch it loop.
- `promo/render.mjs`: renders it frame by frame to `promo/slim-email-promo-video.mp4` (1920 × 1080, 30 fps, silent). `--stills 2,18,40 <dir>` saves single frames instead.
- `promo/audio.mjs`: makes the voiceover, effects and music with ElevenLabs, mixes them (music ducks under the voice, -14 LUFS) and writes `promo/slim-email-promo.mp4`. It needs `ELEVENLABS_API_KEY` in `.env`, with the Text to Speech, Music and Sound Effects permissions; without the last two it mixes the voice alone. Audio is cached in `promo/audio/` per request, so editing one line only regenerates that line. It flags any line that runs into the next.

```sh
export PLAYWRIGHT_CORE=<path to playwright-core/index.mjs> CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
node promo/record.mjs && node promo/render.mjs && node promo/audio.mjs
```

The MP4s and generated audio are not committed.

## Deploy to Cloudflare

Either way serves the static `dist/` folder.

- **Workers (recommended, wrangler.jsonc is ready):** `pnpm deploy` builds and runs `wrangler deploy`. The first time, run `pnpm wrangler login`. Or connect the repository in Workers Builds with the deploy command `pnpm deploy`.
- **Pages:** build command `pnpm build`, output directory `dist`. Pages doesn't run `worker/index.ts`, so the numbers stay at the build's snapshot until the next deploy.

Then add the custom domain `slim.email` in the Cloudflare dashboard. `public/_headers` sets security headers and long caching for hashed assets.

## Edit

- Copy and sections: `src/App.tsx` and `src/site/`.
- Links (repository, releases, Homebrew): `src/site/links.ts`. Change `REPO` there when the project moves.
- Screenshots: `public/screens/<name>-light.webp` and `-dark.webp`, 2400 px wide.
- Phones, foldables and the desk (`public/mobile/`) are Blender renders. `scripts/mobile-shots.mjs` takes the screenshots from the mobile app's demo into `render/shots/`, `render/screens.mjs <textures>` adds the clock and camera, `render/phones.py` renders the scenes (usage at the top of the file), and `render/encode.sh <renders>` writes the WebP files.
- UIARC blocks live in `src/components/arc/`. Pro blocks need `ARC_PRO_TOKEN` to reinstall; never commit it.
