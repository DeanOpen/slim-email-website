/**
 * Public numbers about the project, read from GitHub: downloads of the installers across every release, stars and releases.
 * Shared by the build (scripts/fetch-stats.ts writes a snapshot) and the Worker (/api/stats serves fresh numbers).
 */
/** Where the releases live, newest home first. The repository moved from NextOSP/comail to DeanOpen/slim-email,
 *  and the old address redirects there. Both are asked at once and
 *  the first in this order that answers is used, so nothing is counted twice. Keep in step with the app's updater. */
export const REPO_PATHS = ["DeanOpen/slim-email", "NextOSP/comail"] as const;

/** The mobile app's releases. Its betas are pre-releases, so GitHub's "latest" address doesn't lead to them. */
export const MOBILE_REPO_PATH = "DeanOpen/slim-email-mobile";

export interface Installer { url: string; version: string; size: number; name: string }

/** The newest installer for each platform. Each comes from the newest release that has it, so a release still
 *  building one platform never leaves that platform without a download. */
export interface Installers {
  mac?: Installer;
  windows?: Installer;
  deb?: Installer;
  appImage?: Installer;
  /** The Android beta's .apk. Not part of the download count. */
  android?: Installer;
}

export interface ProjectStats {
  installers?: Installers;
  /** Installer downloads: .dmg, .exe, .msi, .deb, .rpm and .AppImage, every release. */
  downloads: number;
  /** Update bundles the app downloaded to update itself. */
  updates: number;
  stars: number;
  releases: number;
  /** Installer downloads of the last 12 releases, oldest first. */
  recent: number[];
  /** ISO date of the first release. */
  firstRelease: string | null;
  fetchedAt: string;
  /** Which of REPO_PATHS answered. */
  repo?: string;
}

interface Asset { name: string; download_count: number; browser_download_url: string; size: number }
interface Release { tag_name: string; published_at: string | null; draft: boolean; assets: Asset[] }

const INSTALLER = /\.(dmg|exe|msi|deb|rpm|AppImage)$/i;
const UPDATE = /\.(app\.tar\.gz|nsis\.zip|msi\.zip|AppImage\.tar\.gz)$/i;

export function summarize(releases: Release[], stars: number, now = new Date()): ProjectStats {
  const published = releases.filter(release => !release.draft && release.published_at).sort((a, b) => a.published_at!.localeCompare(b.published_at!));
  const installs = (release: Release) => release.assets.filter(asset => INSTALLER.test(asset.name)).reduce((sum, asset) => sum + asset.download_count, 0);
  const updates = published.reduce((sum, release) => sum + release.assets.filter(asset => UPDATE.test(asset.name)).reduce((s, asset) => s + asset.download_count, 0), 0);
  const pick = (pattern: RegExp): Installer | undefined => {
    for (const release of [...published].reverse()) {
      const asset = release.assets.find(entry => pattern.test(entry.name));
      if (asset) return { url: asset.browser_download_url, version: release.tag_name.replace(/^v/, ""), size: asset.size, name: asset.name };
    }
    return undefined;
  };
  return {
    installers: {
      mac: pick(/\.dmg$/i),
      windows: pick(/setup\.exe$/i) ?? pick(/\.msi$/i),
      deb: pick(/\.deb$/i),
      appImage: pick(/\.AppImage$/i),
    },
    downloads: published.reduce((sum, release) => sum + installs(release), 0),
    updates,
    stars,
    releases: published.length,
    recent: published.slice(-12).map(installs),
    firstRelease: published[0]?.published_at ?? null,
    fetchedAt: now.toISOString(),
  };
}

/** The newest .apk, pre-releases included. */
export function newestApk(releases: Release[]): Installer | undefined {
  const newest = releases.filter(release => !release.draft && release.published_at).sort((a, b) => b.published_at!.localeCompare(a.published_at!));
  for (const release of newest) {
    const asset = release.assets.find(entry => /\.apk$/i.test(entry.name));
    if (asset) return { url: asset.browser_download_url, version: release.tag_name.replace(/^v/, ""), size: asset.size, name: asset.name };
  }
  return undefined;
}

export async function fetchStats(token?: string): Promise<ProjectStats> {
  const headers: Record<string, string> = { Accept: "application/vnd.github+json", "User-Agent": "slim-email-website" };
  if (token) headers.Authorization = `Bearer ${token}`;
  const get = async <T>(path: string): Promise<T> => {
    const response = await fetch(`https://api.github.com/${path}`, { headers });
    if (!response.ok) throw new Error(`GitHub ${response.status} for ${path}`);
    return response.json() as Promise<T>;
  };
  const fromRepo = async (path: string): Promise<ProjectStats> => {
    const repo = await get<{ stargazers_count: number }>(`repos/${path}`);
    const releases: Release[] = [];
    for (let page = 1; page <= 10; page++) {
      const batch = await get<Release[]>(`repos/${path}/releases?per_page=100&page=${page}`);
      releases.push(...batch);
      if (batch.length < 100) break;
    }
    return { ...summarize(releases, repo.stargazers_count), repo: path };
  };
  // The desktop numbers don't depend on the mobile app: without an answer the page links to its releases instead.
  const apk = get<Release[]>(`repos/${MOBILE_REPO_PATH}/releases?per_page=30`).then(newestApk).catch(() => undefined);
  const stats = firstAnswer(await Promise.allSettled(REPO_PATHS.map(fromRepo)));
  return { ...stats, installers: { ...stats.installers, android: await apk } };
}

/** The first answer in list order; if none answered, the first failure. */
export function firstAnswer<T>(results: PromiseSettledResult<T>[]): T {
  const answer = results.find((result): result is PromiseFulfilledResult<T> => result.status === "fulfilled");
  if (answer) return answer.value;
  throw (results[0] as PromiseRejectedResult | undefined)?.reason ?? new Error("no repository answered");
}
