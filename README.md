# slim.email website

The landing page for Slim.email (formerly Comail). Vite, React and TypeScript, built with UIARC blocks.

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

## Promo video

`promo/slim-email-promo.html` is a 25 second promo drawn with CSS 3D from the screenshots in `public/screens`. Open it in a browser to watch it loop. To make the MP4 (1920 × 1080, 30 fps; needs ffmpeg and Chrome):

```sh
PLAYWRIGHT_CORE=<path to playwright-core/index.mjs> CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node promo/render.mjs
```

It renders frame by frame to `promo/slim-email-promo.mp4` (not committed). `--stills 2,6.3,11 <dir>` saves single frames instead.

## Deploy to Cloudflare

Either way serves the static `dist/` folder.

- **Workers (recommended, wrangler.jsonc is ready):** `pnpm deploy` builds and runs `wrangler deploy`. The first time, run `pnpm wrangler login`. Or connect the repository in Workers Builds with the deploy command `pnpm deploy`.
- **Pages:** build command `pnpm build`, output directory `dist`. Pages doesn't run `worker/index.ts`, so the numbers stay at the build's snapshot until the next deploy.

Then add the custom domain `slim.email` in the Cloudflare dashboard. `public/_headers` sets security headers and long caching for hashed assets.

## Edit

- Copy and sections: `src/App.tsx` and `src/site/`.
- Links (repository, releases, Homebrew): `src/site/links.ts`. Change `REPO` there when the project moves.
- Screenshots: `public/screens/<name>-light.webp` and `-dark.webp`, 2400 px wide.
- UIARC blocks live in `src/components/arc/`. Pro blocks need `ARC_PRO_TOKEN` to reinstall; never commit it.
