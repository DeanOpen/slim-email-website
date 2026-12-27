import type { Installer, Installers } from "../../shared/stats";
/** Where the project lives. It is moving to DeanOpen/slimemail; GitHub sends this address there after the move, and
 *  the download buttons already follow whichever repository answers (REPO_PATHS in shared/stats.ts). */
export const REPO = "https://github.com/NextOSP/comail";

export const links = {
  repo: REPO,
  releases: `${REPO}/releases/latest`,
  changelog: `${REPO}/blob/master/CHANGELOG.md`,
  issues: `${REPO}/issues`,
  discussions: `${REPO}/discussions`,
  license: `${REPO}/blob/master/LICENSE`,
  proton: `${REPO}/blob/master/docs/proton-bridge.md`,
};

/** Where people write about privacy and the terms. */
export const CONTACT_EMAIL = "hello@deanoss.com";

export const brewCommand = "brew install --cask nextosp/comail/comail";

export type Platform = "mac" | "windows" | "linux";

export const platforms: { id: Platform; name: string; detail: string }[] = [
  { id: "mac", name: "macOS", detail: "Universal .dmg for Apple silicon and Intel" },
  { id: "windows", name: "Windows", detail: "Setup .exe" },
  { id: "linux", name: "Linux", detail: ".deb or .AppImage" },
];

/** The visitor's platform, read after the first render (never during it). */
export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return "windows";
  if (/Linux|X11/i.test(ua) && !/Android/i.test(ua)) return "linux";
  return "mac";
}


/** The installer to offer on this platform: the .dmg, the Windows setup, or the AppImage on Linux. */
export function installerFor(installers: Installers | undefined, platform: Platform): Installer | undefined {
  if (platform === "mac") return installers?.mac;
  if (platform === "windows") return installers?.windows;
  return installers?.appImage ?? installers?.deb;
}

export const megabytes = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;
