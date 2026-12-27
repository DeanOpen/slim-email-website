import { useEffect, useState, type ReactNode } from "react";
import { Header } from "./Chrome";
import { Footer } from "./Footer";
import { CONTACT_EMAIL, detectPlatform, installerFor, links, platforms, type Platform } from "./links";
import { SitePalette } from "./SitePalette";
import { useStats } from "./useStats";
import legal from "./legal.module.css";
import styles from "./site.module.css";

/** Change this with every change to either page. */
const UPDATED = "December 27, 2026";

const Contact = () => <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>;

function LegalPage({ title, children }: { title: string; children: ReactNode }) {
  const stats = useStats();
  const [platform, setPlatform] = useState<Platform>("mac");
  useEffect(() => setPlatform(detectPlatform()), []);
  return (
    <div className={styles.page}>
      <Header />
      <main className={legal.main}>
        <h1>{title}</h1>
        <p className={legal.updated}>Last updated {UPDATED}</p>
        {children}
      </main>
      <SitePalette
        platformName={platforms.find(entry => entry.id === platform)?.name ?? "macOS"}
        downloadUrl={installerFor(stats.installers, platform)?.url}
      />
      <Footer installers={stats.installers} />
    </div>
  );
}

/** Every outside service the app contacts, and what it sends there. */
const automatic: { name: string; detail: string }[] = [
  { name: "Your mail and calendar provider", detail: "Gmail, Microsoft, iCloud, Fastmail or whichever you add. The app signs in there to sync, send and organize your mail, calendar and contacts." },
  { name: "GitHub", detail: "The app checks for new versions and for notices from the project. GitHub sees your IP address and the app's version, nothing about your mail." },
  { name: "Sender pictures", detail: "On by default. To show a photo or logo, the app sends a hash of the sender's address to Gravatar, looks up the sender's domain and loads the logo from the company's own website. Those services can see your IP address, and Gravatar can recognize addresses it already knows. Turn off \"Show sender photos and logos\" in Settings to stop this. Photos of colleagues come from your organization's Microsoft 365 directory only if you allow it." },
];

const optional: { name: string; detail: string }[] = [
  { name: "AI providers", detail: "Off until you set one up. When you use an AI feature, or an automation you created runs, the text it needs goes to the provider you chose, under that provider's terms. Apple's on-device model and local models keep it on your computer." },
  { name: "AI apps on your computer", detail: "Off by default. If you connect an app such as Claude or Cursor to Slim Email, that app can read the mail you allow it to, and may send it to its own provider." },
  { name: "Teams and Zoom", detail: "In versions that offer it, creating a meeting sends its title, time, notes and, for Teams, its guests to Microsoft or Zoom. You connect Zoom yourself, and the app only creates, changes and deletes meetings you make in Slim Email." },
  { name: "Webhooks", detail: "If you create one, matching mail is sent to the address you entered." },
  { name: "Google Fonts", detail: "If you pick a font from Google Fonts or browse them in settings, Google sees your IP address." },
  { name: "Remote images", detail: "Blocked by default, because senders use them to see when you open a message. If you load them, the sender's server sees your IP address." },
  { name: "Unsubscribing", detail: "When you use Unsubscribe, the app contacts the address the sender gave for it." },
];

const Services = ({ items }: { items: { name: string; detail: string }[] }) => (
  <dl className={legal.services}>
    {items.map(item => <div key={item.name}><dt>{item.name}</dt><dd>{item.detail}</dd></div>)}
  </dl>
);

export function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy">
      <div className={legal.summary}>
        <ul>
          <li><strong>We never receive your mail.</strong> It moves between your computer and your mail provider, with no server of ours in between.</li>
          <li><strong>No account, no ads, no tracking.</strong> The app sends us no usage data or crash reports.</li>
          <li><strong>Some features contact other services.</strong> Each one is listed below, with what it sends.</li>
        </ul>
      </div>

      <h2>Who we are</h2>
      <p>Slim Email, formerly Comail, is a free and open source mail app maintained by Dean, who is DeanOpen on GitHub. "We" means the project. Questions about privacy go to <Contact />.</p>

      <h2>What stays on your computer</h2>
      <p>Your messages, attachments, drafts, contacts, calendar, settings and search index are stored in the app's data folder on your computer. Passwords and sign-in tokens are kept in your system's keychain or credential store. We can't see, recover or delete any of it.</p>
      <p>The mail database isn't encrypted by the app, so anyone who can open your user account can read it. We recommend turning on disk encryption, such as FileVault or BitLocker.</p>

      <h2>What the app contacts by itself</h2>
      <Services items={automatic} />

      <h2>What it contacts when you choose</h2>
      <Services items={optional} />

      <h2>Google account data</h2>
      <p>If you connect Gmail or Google Calendar, the app uses your permission only to show, search, organize and send your mail and to sync your calendar. This data stays on your computer. It goes elsewhere only through the features listed above. We don't receive it, sell it, use it for ads or use it to train AI models.</p>
      <p>Slim Email's use and transfer of information received from Google APIs adheres to the <a href="https://developers.google.com/terms/api-services-user-data-policy" target="_blank" rel="noopener noreferrer">Google API Services User Data Policy</a>, including the Limited Use requirements.</p>

      <h2>This website</h2>
      <p>slim.email sets no cookies and has no analytics. Cloudflare hosts it and processes visitors' IP addresses to deliver and protect the site. Downloads come from GitHub, which counts them. If you write to us by email or on GitHub, we use your message to answer you.</p>

      <h2>Deleting your data</h2>
      <ul>
        <li>Remove an account in Settings to delete its mail and sign-in from your computer. The mail at your provider stays.</li>
        <li>To remove everything, remove your accounts, then uninstall the app and delete its data folder.</li>
        <li>You can also withdraw access in your <a href="https://myaccount.google.com/connections" target="_blank" rel="noopener noreferrer">Google</a>, <a href="https://account.live.com/consent/Manage" target="_blank" rel="noopener noreferrer">Microsoft</a> or Zoom account.</li>
        <li>To have a message you sent us deleted, write to <Contact />.</li>
      </ul>

      <h2>Children</h2>
      <p>Slim Email isn't aimed at children, and we don't knowingly collect anything from them.</p>

      <h2>Changes</h2>
      <p>If this policy changes, we update this page and its date. Because the app is open source, you can check what it does in the <a href={links.repo} target="_blank" rel="noopener noreferrer">source code</a>.</p>
    </LegalPage>
  );
}

export function TermsPage() {
  return (
    <LegalPage title="Terms of use">
      <div className={legal.summary}>
        <ul>
          <li><strong>The app is free and open source.</strong> Its license gives you the right to use, study, share and change it.</li>
          <li><strong>Your mail is yours.</strong> You're responsible for what you send and for your accounts.</li>
          <li><strong>There is no warranty.</strong> Keep copies of anything you can't afford to lose.</li>
        </ul>
      </div>

      <h2>About these terms</h2>
      <p>These terms cover the official Slim Email app, formerly Comail, and the website slim.email. Dean, who is DeanOpen on GitHub, maintains both. By using them, you accept these terms.</p>

      <h2>The software license</h2>
      <p>The source code is licensed under the <a href={links.license} target="_blank" rel="noopener noreferrer">GNU Affero General Public License, version 3</a>. If these terms and that license disagree about the software, the license applies.</p>

      <h2>Your accounts and other services</h2>
      <p>Slim Email works with services you already use, such as Google, Microsoft, Zoom or an AI provider. Their own terms and prices apply, and they can change or stop their service. You need the right to use every account you connect. A work or school account may need your organization's permission.</p>

      <h2>Using it fairly</h2>
      <p>Don't use Slim Email to send spam or malware, to get into accounts that aren't yours, or to break the law.</p>

      <h2>AI features</h2>
      <p>AI can be wrong. Check summaries, drafts and automations before you rely on them. You decide which AI provider to use, if any.</p>

      <h2>Updates</h2>
      <p>The app checks for new versions and asks before installing one. Features may change or be removed. Paid extras may come later, with their own terms, and you'll see the price before you buy anything.</p>

      <h2>No warranty</h2>
      <p>Slim Email and this website are provided as they are, without a warranty of any kind, as far as the law allows. We can't promise that every message is delivered, that a scheduled message leaves on time or that no data is lost.</p>

      <h2>Liability</h2>
      <p>As far as the law allows, we aren't liable for losses that come from using, or not being able to use, the app or this website. Nothing here limits rights that the law doesn't let you give up, such as consumer rights in your country.</p>

      <h2>Names and logos</h2>
      <p>Gmail, Outlook, Teams, Zoom and other product names belong to their owners. Slim Email isn't affiliated with or endorsed by them.</p>

      <h2>Changes and contact</h2>
      <p>If these terms change, we update this page and its date. Questions go to <Contact />. How we handle data is in the <a href="/privacy/">privacy policy</a>.</p>
    </LegalPage>
  );
}
