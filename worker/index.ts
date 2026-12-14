// The site's Worker: serves the built files, plus /api/stats with fresh numbers from GitHub, cached for an hour at the edge.
import { fetchStats } from "../shared/stats.ts";

interface Env {
  ASSETS: { fetch(request: Request): Promise<Response> };
  /** Optional: a fine-grained read-only token, so the GitHub rate limit is per token rather than per Cloudflare IP. */
  GITHUB_TOKEN?: string;
}

const CACHE_SECONDS = 3600;

export default {
  async fetch(request: Request, env: Env, ctx: { waitUntil(promise: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api/stats") return env.ASSETS.fetch(request);

    const cache = (caches as unknown as { default: Cache }).default;
    const key = new Request(`${url.origin}/api/stats`);
    const hit = await cache.match(key);
    if (hit) return hit;
    try {
      const stats = await fetchStats(env.GITHUB_TOKEN);
      const response = new Response(JSON.stringify(stats), {
        headers: { "Content-Type": "application/json", "Cache-Control": `public, max-age=${CACHE_SECONDS}` },
      });
      ctx.waitUntil(cache.put(key, response.clone()));
      return response;
    } catch {
      return new Response(JSON.stringify({ error: "unavailable" }), { status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
    }
  },
};
