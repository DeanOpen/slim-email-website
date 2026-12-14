import { useEffect, useState } from "react";
import { SiteHeader } from "@/components/arc/blocks/site-header/site-header";
import { StatsBand } from "@/components/arc/blocks/stats-band/stats-band";
import { FeatureBento } from "@/components/arc/blocks/feature-bento/feature-bento";
import { FaqSection } from "@/components/arc/blocks/faq-section/faq-section";
import { CtaSection } from "@/components/arc/blocks/cta-section/cta-section";
import { SiteFooter } from "@/components/arc/blocks/site-footer/site-footer";
import { Logo } from "@/site/Logo";
import { detectPlatform, links, platforms, type Platform } from "@/site/links";
import { AiSection, DownloadCard, Keyboard, Screens, WorksWith } from "@/site/sections";
import { ComparisonTable } from "@/components/arc/blocks/comparison-table/comparison-table";
import { HeroSlim } from "@/site/HeroSlim";
import { useStats } from "@/site/useStats";
import { SitePalette } from "@/site/SitePalette";
import { SearchVisual, SplitInboxVisual, UndoSendVisual } from "@/site/visuals";
import styles from "@/site/site.module.css";

const brand = { name: "Slim.email", href: "#top", mark: <Logo className={styles.mark} /> };

const features = [
  { id: "split", title: "A split inbox that sorts itself", description: "Important mail gets its own tab. Newsletters, receipts and alerts wait in theirs.", visual: "sync" as const, size: "wide" as const },
  { id: "command", title: "Everything is a keystroke away", description: "Cmd K runs any action by name, even plain language like archive everything from LinkedIn.", visual: "command" as const, size: "tall" as const },
  { id: "search", title: "Search that finds what you meant", description: "Ask in your own words. The understanding happens on your computer.", visual: "chart" as const },
  { id: "rules", title: "Rules that run on their own", description: "Send newsletters to a label and keep them out of the inbox for good.", visual: "flow" as const },
  { id: "privacy", title: "Private by design", description: "No account and no telemetry. Your mailbox lives on your computer.", visual: "permissions" as const, size: "half" as const },
  { id: "undo", title: "Undo send that really stops it", description: "Mail waits a few seconds before it leaves, so you can take it back. Or schedule it for later.", visual: "history" as const, size: "half" as const },
];

const faq = [
  { id: "rename", question: "Is this the same app as Comail?", answer: "Yes. Comail becomes Slim.email on 31 December 2026. Your mail, accounts and settings stay as they are, and the app updates itself, so there's nothing to reinstall." },
  { id: "keychain", question: "Will my Mac ask for my password after the update?", answer: "The Mac app will be signed by its new publisher. macOS may ask once for your Mac password so Slim.email can use its saved sign-ins. Choose Always Allow and you won't be asked again." },
  { id: "price", question: "What does it cost?", answer: "The desktop app is free and open source under the AGPL-3.0 license, with no account and no subscription. Optional paid extras, starting with the mobile apps, are on the way." },
  { id: "storage", question: "Where is my mail stored?", answer: "On your computer. Slim.email talks to your mail provider directly, with no server of ours in between, so everything opens instantly and keeps working offline." },
  { id: "accounts", question: "Which accounts work?", answer: "Gmail, Microsoft 365 and Outlook, iCloud, Fastmail, and any IMAP server, plus Proton Mail through Bridge. Calendars sync with Google, Microsoft 365 and any CalDAV server." },
  { id: "ai", question: "Do I need an AI subscription?", answer: "No. Search understands plain language on your computer without any AI service. Connecting an AI to ask questions across your mail is optional, and on a Mac with Apple Intelligence you can use Apple's on-device model with no key at all." },
  { id: "mobile", question: "Is there a mobile app?", answer: "Not yet. Mobile apps are in the works, and they'll be the first paid part of Slim.email." },
];

const number = new Intl.NumberFormat("en-US");
const month = new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
const since = (iso: string | null) => (iso ? `Since ${month.format(new Date(iso))}` : "And counting");

export default function App() {
  const stats = useStats();
  const [platform, setPlatform] = useState<Platform>("mac");
  useEffect(() => setPlatform(detectPlatform()), []);
  const platformName = platforms.find(entry => entry.id === platform)?.name ?? "macOS";
  const download = { label: `Download for ${platformName}`, href: "#download" };

  return (
    <div id="top" className={styles.page}>
      <SiteHeader
        variant="simple"
        brand={brand}
        items={[
          { value: "features", label: "Features", href: "#features" },
          { value: "screens", label: "Tour", href: "#screens" },
          { value: "ai", label: "AI", href: "#ai" },
          { value: "compare", label: "Compare", href: "#compare" },
          { value: "faq", label: "FAQ", href: "#faq" },
        ]}
        secondaryAction={{ label: "GitHub", href: links.repo }}
        primaryAction={{ label: "Download", href: "#download" }}
      />
      <main>
        <HeroSlim
          announcement={{ label: "Comail is now Slim.email", href: "#faq" }}
          primaryAction={download}
          secondaryAction={{ label: "Take the tour", href: "#screens" }}
          downloads={stats.downloads}
        />
        <StatsBand
          layout="divided"
          locale="en-US"
          stats={[
            { value: stats.downloads, label: "Downloads", detail: "Installers from GitHub releases", context: `Plus ${number.format(stats.updates)} automatic updates` },
            { value: stats.stars, label: "GitHub stars", detail: "On the open source repository", context: "Star it to follow along" },
            { value: stats.releases, label: "Releases shipped", detail: since(stats.firstRelease), context: "Each one installs itself, with your OK" },
            { value: 5, label: "Languages", detail: "English, Spanish, French, Vietnamese and Chinese", context: "Translations welcome on GitHub" },
          ]}
        />
        <div id="features">
          <FeatureBento
            title="Everything you do in email, faster"
            description="Triage with single keys, find anything in seconds, and let rules keep the noise out of your inbox."
            features={features}
            visuals={{ split: <SplitInboxVisual />, search: <SearchVisual />, undo: <UndoSendVisual /> }}
          />
        </div>
        <Screens />
        <AiSection />
        <Keyboard />
        <WorksWith />
        <div id="compare">
          <ComparisonTable
            title="A free alternative to Superhuman and Spark"
            description="The speed and keyboard flow you'd pay a subscription for, on every desktop, with your mail kept on your computer."
            columns={[
              { id: "slim", name: "Slim.email", caption: "Free, open source", highlight: true },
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
                { id: "mobile", feature: "iPhone and Android", values: { slim: "Coming soon", superhuman: true, spark: true } },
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
            description="About the app, the new name, and what comes next."
            items={faq}
            defaultValue={["rename"]}
            contact={{ label: "Ask on GitHub", description: "Can't find your answer? Start a discussion.", href: links.discussions }}
          />
        </div>
        <div id="download">
          <CtaSection
            variant="split"
            title="Get Slim.email"
            description="Download it for your computer. It keeps itself up to date and asks before it installs anything."
            primaryAction={{ label: `Download for ${platformName}`, href: links.releases }}
            secondaryAction={{ label: "See what's new", href: links.changelog }}
            points={["Mac, Windows and Linux", "Free and open source", "Updates itself, with your OK"]}
            visual={<DownloadCard platform={platform} />}
          />
        </div>
      </main>
      <SitePalette platformName={platformName} />
      <SiteFooter
        variant="columns"
        brand={brand}
        tagline="Email that keeps up with you."
        newsletter={null}
        status={null}
        year={2026}
        columns={[
          { title: "Product", links: [{ label: "Features", href: "#features" }, { label: "Tour", href: "#screens" }, { label: "Keyboard", href: "#keyboard" }, { label: "FAQ", href: "#faq" }] },
          { title: "Download", links: [{ label: "Latest release", href: links.releases, external: true }, { label: "What's new", href: links.changelog, external: true }] },
          { title: "Project", links: [{ label: "Source code", href: links.repo, external: true }, { label: "Discussions", href: links.discussions, external: true }, { label: "Report a bug", href: links.issues, external: true }] },
        ]}
        legal={[{ label: "AGPL-3.0 license", href: links.license, external: true }]}
        socials={[]}
      />
    </div>
  );
}
