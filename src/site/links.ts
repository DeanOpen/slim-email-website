import { MOBILE_REPO_PATH, type Installer, type Installers } from "../../shared/stats";
/** Where the project lives. GitHub still sends its first address, NextOSP/comail, here. */
export const REPO = "https://github.com/DeanOpen/slim-email";

export const links = {
  repo: REPO,
  releases: `${REPO}/releases/latest`,
  mobileReleases: `https://github.com/${MOBILE_REPO_PATH}/releases`,
  changelog: `${REPO}/blob/master/CHANGELOG.md`,
  issues: `${REPO}/issues`,
  discussions: `${REPO}/discussions`,
  license: `${REPO}/blob/master/LICENSE`,
  proton: `${REPO}/blob/master/docs/proton-bridge.md`,
};

/** Where people write about privacy and the terms. */
export const CONTACT_EMAIL = "hello@deanoss.com";

export const brewCommand = "brew install --cask nextosp/comail/comail";

export type Platform = "mac" | "windows" | "linux" | "android";

export const platforms: { id: Platform; name: string; detail: string }[] = [
  { id: "mac", name: "macOS", detail: "Universal .dmg for Apple silicon and Intel" },
  { id: "windows", name: "Windows", detail: "Setup .exe" },
  { id: "linux", name: "Linux", detail: ".deb or .AppImage" },
  { id: "android", name: "Android (beta)", detail: ".apk" },
];

/** The visitor's platform, read after the first render (never during it). */
export function detectPlatform(): Platform {
  const ua = navigator.userAgent;
  if (/Windows/i.test(ua)) return "windows";
  if (/Android/i.test(ua)) return "android";
  if (/Linux|X11/i.test(ua)) return "linux";
  return "mac";
}


/** The installer to offer on this platform: the .dmg, the Windows setup, or the AppImage on Linux. */
export function installerFor(installers: Installers | undefined, platform: Platform): Installer | undefined {
  if (platform === "mac") return installers?.mac;
  if (platform === "windows") return installers?.windows;
  if (platform === "android") return installers?.android;
  return installers?.appImage ?? installers?.deb;
}

/** Where its download button leads: the file itself, or the page with the releases while the file isn't known. */
export const downloadFor = (installers: Installers | undefined, platform: Platform) =>
  installerFor(installers, platform)?.url ?? (platform === "android" ? links.mobileReleases : links.releases);

export const megabytes = (bytes: number) => `${Math.round(bytes / 1_000_000)} MB`;
