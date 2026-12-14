// Writes src/site/stats.json, the numbers the page shows before /api/stats answers. Keeps the old file when GitHub is
// unreachable, so an offline build still works. Run by `pnpm build`; set GITHUB_TOKEN to avoid the anonymous rate limit.
import { writeFileSync } from "node:fs";
import { fetchStats } from "../shared/stats.ts";

const out = new URL("../src/site/stats.json", import.meta.url);
try {
  const stats = await fetchStats(process.env.GITHUB_TOKEN);
  writeFileSync(out, `${JSON.stringify(stats, null, 2)}\n`);
  console.log(`stats: ${stats.downloads} downloads, ${stats.stars} stars, ${stats.releases} releases`);
} catch (error) {
  console.warn(`stats: kept the saved snapshot (${(error as Error).message})`);
}
