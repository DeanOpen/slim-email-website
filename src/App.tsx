import { useEffect, useState } from "react";
import { StatsBand } from "@/components/arc/blocks/stats-band/stats-band";
import { FeatureBento } from "@/components/arc/blocks/feature-bento/feature-bento";
import { FaqSection } from "@/components/arc/blocks/faq-section/faq-section";
import { CtaSection } from "@/components/arc/blocks/cta-section/cta-section";
import { Header } from "@/site/Chrome";
import { Footer } from "@/site/Footer";
import { detectPlatform, downloadFor, links, platforms, type Platform } from "@/site/links";
import { AiSection, DownloadCard, Keyboard, Screens, WorksWith } from "@/site/sections";
import { Mobile } from "@/site/Mobile";
import { ComparisonTable } from "@/components/arc/blocks/comparison-table/comparison-table";
import { HeroSlim } from "@/site/HeroSlim";
import { useStats } from "@/site/useStats";
import { SitePalette } from "@/site/SitePalette";
import { SearchVisual, SplitInboxVisual, UndoSendVisual } from "@/site/visuals";
import styles from "@/site/site.module.css";

const features = [
  { id: "split", title: "Split inbox", description: "Important mail gets its own tab. Newsletters, receipts and alerts go to theirs, each with its own unread count.", visual: "sync" as const, size: "wide" as const },
  { id: "command", title: "Command menu", description: "Press Cmd K and type the name of any action, view or setting. With AI on, you can also type a request like archive everything from LinkedIn.", visual: "command" as const, size: "tall" as const },
  { id: "search", title: "Search by meaning", description: "Type what you remember, not the exact words. The search model runs on your computer.", visual: "chart" as const },
  { id: "rules", title: "Rules", description: "Label newsletters and keep them out of the inbox. Rules run as new mail arrives.", visual: "flow" as const },
  { id: "privacy", title: "No account, no telemetry", description: "The app talks to your mail provider directly. There is no server of ours in between.", visual: "permissions" as const, size: "half" as const },
  { id: "undo", title: "Undo send and send later", description: "Mail waits a few seconds before it leaves, so Undo stops it. Or pick a time to send it.", visual: "history" as const, size: "half" as const },
];

const faq = [
  { id: "price", question: "What does Slim Email cost?", answer: "The desktop app is free and open source under the AGPL-3.0 license, with no account and no subscription. Optional paid extras, starting with the mobile apps, are on the way." },
  { id: "platforms", question: "Which computers does it run on?", answer: "Mac, both Apple Silicon and Intel, Windows and Linux. Slim Email checks for new versions when it starts and installs them after asking you." },
  { id: "accounts", question: "Which accounts work?", answer: "Gmail, Microsoft 365 and Outlook, iCloud, Fastmail, and any IMAP server, plus Proton Mail through Bridge. Calendars sync with Google, Microsoft 365 and any CalDAV server." },
  { id: "storage", question: "Where is my mail stored?", answer: "On your computer. Slim Email talks to your mail provider directly, with no server of ours in between, so everything opens instantly and keeps working offline." },
  { id: "keyboard", question: "Can I do everything from the keyboard?", answer: "Nearly everything. J and K move through your mail, E marks it done, and Cmd or Ctrl+K finds any action by name. Press ? to see every shortcut, and change any of them in Settings." },
  { id: "ai", question: "Do I need an AI subscription?", answer: "No. Search understands plain language on your computer without any AI service. Connecting an AI to ask questions across your mail is optional, and on a Mac with Apple Intelligence you can use Apple's on-device model with no key at all." },
  { id: "mobile", question: "Is there a mobile app?", answer: "Yes, a beta for Android: download the .apk from this page. The iPhone app comes later. The mobile apps will be the first paid part, and the desktop app stays free." },
  { id: "foldables", question: "Will it work on foldables and Samsung DeX?", answer: "Yes. The mobile app is built for iPhone Duo, Galaxy Z Fold8 and Z Fold8 Ultra: open the phone and your inbox appears beside the email you were reading. On a monitor through Samsung DeX it spreads out like a desktop app, with the same keyboard shortcuts." },
];

const number = new Intl.NumberFormat("en-US");
const month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const since = (iso: string | null) => (iso ? `Since ${month.format(new Date(iso))}` : "And counting");

/** The rename ships in 0.2.68: until the latest release has it the pill announces it, after that it states it. */
const RENAME_VERSION = [0, 2, 68];
const renamed = (version?: string) => {
  const parts = (version ?? "").split(".").map(Number);
  for (let i = 0; i < RENAME_VERSION.length; i++) {
    if ((parts[i] || 0) !== RENAME_VERSION[i]) return (parts[i] || 0) > RENAME_VERSION[i];
  }
  return true;
};
const renameLabel = (version?: string) => renamed(version) ? "Comail is now Slim Email" : "Comail is becoming Slim Email";

export default function App() {
  const stats = useStats();
  const [platform, setPlatform] = useState<Platform>("mac");
  useEffect(() => setPlatform(detectPlatform()), []);
  const platformName = platforms.find(entry => entry.id === platform)?.name ?? "macOS";
  const downloadUrl = downloadFor(stats.installers, platform);
  const download = { label: `Download for ${platformName}`, href: downloadUrl };

  return (
    <div id="top" className={styles.page}>
      <Header />
      <main>
        <HeroSlim
          announcement={{ label: renameLabel(stats.installers?.mac?.version), href: "/changelog/" }}
          primaryAction={download}
          secondaryAction={{ label: "Take the tour", href: "#screens" }}
          downloads={stats.downloads}
        />
        <StatsBand
          layout="divided"
          locale="en-US"
          stats={[
            { value: stats.downloads, label: "Downloads", detail: "Installers from GitHub releases", context: `Plus ${number.format(stats.updates)} automatic updates` },
            { value: stats.stars, label: "GitHub stars", detail: "On GitHub" },
            { value: stats.releases, label: "Releases shipped", detail: since(stats.firstRelease) },
            { value: 5, label: "Languages", detail: "English, Spanish, French, Vietnamese and Chinese" },
          ]}
        />
        <div id="features">
          <FeatureBento
            title="What's in the app"
            description="The parts you use every day, each one a key or two away."
            features={features}
            visuals={{ split: <SplitInboxVisual />, search: <SearchVisual />, undo: <UndoSendVisual /> }}
          />
        </div>
        <Screens />
        <Mobile installers={stats.installers} />
        <AiSection />
        <Keyboard />
        <WorksWith />
        <div id="compare">
          <ComparisonTable
            title="A free alternative to Superhuman and Spark"
            description="Price, platforms, accounts and AI, side by side."
            columns={[
              { id: "slim", name: "Slim Email", caption: "Free, open source", highlight: true },
              { id: "superhuman", name: "Superhuman", caption: "Paid subscription" },
              { id: "spark", name: "Spark", caption: "Free, paid plans" },
            ]}
            sections={[
              { id: "price", title: "Price and openness", rows: [
                { id: "free", feature: "Every feature free", values: { slim: true, superhuman: false, spark: { value: "partial", note: "Some features need a paid plan" } } },
                { id: "open", feature: "Open source", hint: "Read the code, build it yourself", values: { slim: true, superhuman: false, spark: false } },
                { id: "account", feature: "No account with the app maker", values: { slim: true, superhuman: false, spark: false } },
              ] },
              { id: "platforms", title: "Platforms", rows: [
                { id: "mac", feature: "Mac and Windows", values: { slim: true, superhuman: true, spark: true } },
                { id: "linux", feature: "Linux", values: { slim: true, superhuman: false, spark: false } },
                { id: "mobile", feature: "iPhone and Android", values: { slim: "Android beta", superhuman: true, spark: true } },
              ] },
              { id: "accounts", title: "Accounts", rows: [
                { id: "gmail", feature: "Gmail and Microsoft 365", values: { slim: true, superhuman: true, spark: true } },
                { id: "imap", feature: "iCloud, Fastmail and any IMAP", values: { slim: true, superhuman: false, spark: true } },
              ] },
              { id: "ai", title: "AI", rows: [
                { id: "ask", feature: "Ask questions across your inbox", values: { slim: true, superhuman: true, spark: true } },
                { id: "device", feature: "On-device AI", hint: "Apple Intelligence on a Mac", values: { slim: true, superhuman: false, spark: false } },
                { id: "byok", feature: "Use your own AI key", values: { slim: true, superhuman: false, spark: false } },
              ] },
            ]}
            cta={{ label: "Download free", href: "#download" }}
            stickyTop={65}
          />
          <p className={styles.compareNote}>Compared from each app's public information in December 2026. Superhuman and Spark are trademarks of their owners.</p>
        </div>
        <div id="faq">
          <FaqSection
            variant="accordion"
            title="Questions"
            description="About Slim Email and what comes next."
            items={faq}
            defaultValue={["price"]}
            contact={{ label: "Ask on GitHub", description: "Can't find your answer? Start a discussion.", href: links.discussions }}
          />
        </div>
        <div id="download">
          <CtaSection
            variant="split"
            title="Get Slim Email"
            description="Free for Mac, Windows and Linux, with a beta for Android. It checks for updates and asks before installing one."
            primaryAction={{ label: `Download for ${platformName}`, href: downloadUrl }}
            secondaryAction={{ label: "See what's new", href: "/changelog/" }}
            points={["No account to create", "Source code on GitHub under AGPL-3.0"]}
            visual={<DownloadCard platform={platform} installers={stats.installers} />}
          />
        </div>
      </main>
      <SitePalette platformName={platformName} downloadUrl={downloadUrl} androidUrl={downloadFor(stats.installers, "android")} />
      <Footer installers={stats.installers} />
    </div>
  );
}
