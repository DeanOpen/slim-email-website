import { Rss } from "lucide-react";
import { ChangelogFeed, type ChangelogEntry, type ChangelogMonth } from "@/components/arc/blocks/changelog-feed/changelog-feed";
import type { ReleaseNote } from "../../shared/changelog";
import notes from "./changelog.json";
import { Header } from "./Chrome";
import { Footer } from "./Footer";
import { useEffect, useState } from "react";
import { detectPlatform, installerFor, links, platforms, type Platform } from "./links";
import { useStats } from "./useStats";
import { SitePalette } from "./SitePalette";
import styles from "./site.module.css";

const monthLabel = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const monthShort = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const longDate = new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });

const releases = notes as ReleaseNote[];

const entries: ChangelogEntry[] = releases.map(note => {
  const date = new Date(`${note.iso}T00:00:00Z`);
  return {
    id: note.id,
    month: note.iso.slice(0, 7),
    date: dayLabel.format(date),
    iso: note.iso,
    version: note.version,
    kind: note.kind,
    title: note.title,
    summary: note.summary,
    details: note.details,
  };
});

const months: ChangelogMonth[] = [...new Set(entries.map(entry => entry.month))].map(key => {
  const date = new Date(`${key}-01T00:00:00Z`);
  return { key, label: monthLabel.format(date), short: monthShort.format(date) };
});

const latest = releases[0];
const first = releases[releases.length - 1];
const versions = new Set(releases.map(note => note.version)).size;

export function ChangelogPage() {
  const stats = useStats();
  const [platform, setPlatform] = useState<Platform>("mac");
  useEffect(() => setPlatform(detectPlatform()), []);
  const platformName = platforms.find(entry => entry.id === platform)?.name ?? "macOS";
  const installer = installerFor(stats.installers, platform);
  return (
    <div className={styles.page}>
      <Header current="changelog" />
      <main className={styles.changelogMain}>
        <ChangelogFeed
          title="What's new"
          subtitle={latest ? `Version ${latest.version} shipped on ${longDate.format(new Date(`${latest.iso}T00:00:00Z`))}. The app updates itself, so you already have it.` : undefined}
          entries={entries}
          months={months}
          action={<a className={styles.follow} href={`${links.repo}/releases.atom`}><Rss size={15} strokeWidth={1.75} aria-hidden="true" />Follow releases</a>}
          endNote={first ? `That's all ${versions} releases since the first one on ${longDate.format(new Date(`${first.iso}T00:00:00Z`))}.` : undefined}
        />
        <p className={styles.changelogNote}>
          Full notes for every version live in the <a href={links.changelog}>changelog on GitHub</a>.
        </p>
      </main>
      <SitePalette platformName={platformName} downloadUrl={installer?.url} />
      <Footer installers={stats.installers} />
    </div>
  );
}
