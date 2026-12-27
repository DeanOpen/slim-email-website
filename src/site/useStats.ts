import { useEffect, useState } from "react";
import type { ProjectStats } from "../../shared/stats";
import snapshot from "./stats.json";

/** The build's snapshot first (so the first render never waits), then fresh numbers from the Worker when it answers. */
export function useStats(): ProjectStats {
  const [stats, setStats] = useState<ProjectStats>(snapshot);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/stats", { signal: controller.signal })
      .then(response => (response.ok ? response.json() : null))
      .then((fresh: ProjectStats | null) => {
        if (fresh && typeof fresh.downloads === "number" && fresh.downloads >= snapshot.downloads) setStats({ ...fresh, installers: { ...snapshot.installers, ...fresh.installers } });
      })
      .catch(() => {});
    return () => controller.abort();
  }, []);
  return stats;
}
