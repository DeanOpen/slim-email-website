import { useCallback, useRef, useState } from "react";
import { InboxDemo, demoKeys } from "./InboxDemo";
import { ArrowDownToLine, Laptop, Monitor, Terminal } from "lucide-react";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import { CopyButton } from "@/components/arc/copy-button/copy-button";
import { brewCommand, links, megabytes, type Platform } from "./links";
import type { Installer, Installers } from "../../shared/stats";
import styles from "./site.module.css";

/** A product screenshot that follows the light or dark theme. */
export function Screen({ name, alt, priority, width = 2400, height = 1500 }: { name: string; alt: string; priority?: boolean; width?: number; height?: number }) {
  return (
    <picture className={styles.screen}>
      <source media="(prefers-color-scheme: dark)" srcSet={`/screens/${name}-dark.webp`} />
      <img src={`/screens/${name}-light.webp`} alt={alt} width={width} height={height} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : "auto"} decoding="async" />
    </picture>
  );
}

const views = [
  { value: "inbox", label: "Inbox", alt: "The inbox: tabs with unread counts, a calm list of mail and a command bar at the bottom", caption: "Your inbox tabs sit in the top bar with live counts. Everything else is one keystroke away." },
  { value: "conversation", label: "Reading", alt: "An open email from Ana Moreau with six attachments and the reply shortcuts underneath", caption: "Open an email and it gets the whole window. Attachments preview right where they are." },
  { value: "command", label: "Commands", alt: "The command menu finding Snooze, Go to Snoozed and a search for snooze", caption: "Press Cmd K and type what you want. Every action, view and setting is there." },
  { value: "calendar", label: "Calendar", alt: "A week calendar with a mini month, calendar list and events", caption: "A real calendar, built in. Invites become events, and it syncs both ways." },
];

export function Screens() {
  const [view, setView] = useState("inbox");
  const current = views.find(entry => entry.value === view) ?? views[0];
  return (
    <section id="screens" className={styles.section} aria-labelledby="screens-title">
      <div className={styles.inner}>
        <header className={styles.headerCentered}>
          <h2 id="screens-title" className={styles.title}>Calm by default</h2>
          <p className={styles.lead}>One column, no clutter. The shortcuts that matter right now float at the bottom of the window.</p>
        </header>
        <div className={styles.viewSwitch}>
          <SegmentedControl label="Screen" options={views.map(({ value, label }) => ({ value, label }))} value={view} onValueChange={setView} />
        </div>
        <figure className={styles.viewFigure}>
          <div className={styles.frame}>
            {views.map(entry => (
              <div key={entry.value} className={styles.view} data-active={entry.value === view ? "" : undefined} aria-hidden={entry.value === view ? undefined : true}>
                <Screen name={entry.value} alt={entry.alt} />
              </div>
            ))}
          </div>
          <figcaption className={styles.caption} aria-live="polite">{current.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}

const moreShortcuts: { keys: string[]; action: string }[] = [
  { keys: ["⌘", "K"], action: "Run any command" },
  { keys: ["/"], action: "Search" },
  { keys: ["C"], action: "Compose" },
  { keys: ["R"], action: "Reply" },
  { keys: ["⌘", "U"], action: "Unsubscribe" },
  { keys: ["?"], action: "Every shortcut" },
];

export function Keyboard() {
  const [pressed, setPressed] = useState<string | null>(null);
  const count = useRef(0);
  const press = useCallback((key: string) => { count.current += 1; setPressed(`${key}:${count.current}`); }, []);
  const lit = pressed?.split(":")[0];
  return (
    <section id="keyboard" className={styles.section} aria-labelledby="keyboard-title">
      <div className={[styles.inner, styles.split].join(" ")}>
        <div className={styles.keyboardCopy}>
          <header className={styles.header}>
            <h2 id="keyboard-title" className={styles.title}>Try it. Your hands never leave the keyboard</h2>
            <p className={styles.lead}>This inbox is live. Press the keys on your keyboard, or tap them here. Every action in the app is one key, and you can rebind any of them.</p>
          </header>
          <div className={styles.keyPad} role="group" aria-label="Demo keys">
            {demoKeys.map(entry => (
              <button key={`${entry.key}-${lit === entry.key ? pressed : ""}`} type="button" className={styles.keyButton} data-lit={lit === entry.key ? "" : undefined} onClick={() => press(entry.key)}>
                <kbd>{entry.key}</kbd>
                <span>{entry.label}</span>
              </button>
            ))}
          </div>
          <ul className={styles.keys}>
            {moreShortcuts.map(entry => (
              <li key={entry.action} className={styles.keyRow}>
                <span className={styles.keyCaps}>{entry.keys.map(key => <kbd key={key}>{key}</kbd>)}</span>
                <span>{entry.action}</span>
              </li>
            ))}
          </ul>
        </div>
        <InboxDemo pressed={pressed} onPress={press} />
      </div>
    </section>
  );
}

const providers = ["Gmail", "Microsoft 365", "Outlook.com", "iCloud", "Fastmail", "Proton Mail Bridge", "Any IMAP server"];
const calendars = ["Google Calendar", "Microsoft 365", "iCloud", "Fastmail", "Any CalDAV server"];

export function WorksWith() {
  return (
    <section className={styles.section} aria-labelledby="works-title">
      <div className={[styles.inner, styles.worksGrid].join(" ")}>
        <header className={styles.header}>
          <h2 id="works-title" className={styles.title}>Works with the mail you already have</h2>
          <p className={styles.lead}>Add every account in one place, each with its own color. Regular IMAP accounts only need an app password.</p>
        </header>
        <div className={styles.worksLists}>
          <div>
            <h3 className={styles.listTitle}>Mail</h3>
            <ul className={styles.chips}>{providers.map(name => <li key={name}>{name}</li>)}</ul>
          </div>
          <div>
            <h3 className={styles.listTitle}>Calendar and contacts</h3>
            <ul className={styles.chips}>{calendars.map(name => <li key={name}>{name}</li>)}</ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const platformIcon: Record<Platform, typeof Laptop> = { mac: Laptop, windows: Monitor, linux: Terminal };

/** The download card beside the closing call to action: each platform links straight to its installer. */
export function DownloadCard({ platform, installers }: { platform: Platform; installers?: Installers }) {
  const rows: { id: Platform; name: string; files: { label: string; installer?: Installer }[] }[] = [
    { id: "mac", name: "macOS", files: [{ label: "Universal .dmg for Apple silicon and Intel", installer: installers?.mac }] },
    { id: "windows", name: "Windows", files: [{ label: "Setup .exe", installer: installers?.windows }] },
    { id: "linux", name: "Linux", files: [{ label: ".AppImage", installer: installers?.appImage }, { label: ".deb", installer: installers?.deb }] },
  ];
  return (
    <div className={styles.downloadCard}>
      <ul className={styles.platforms}>
        {rows.map(row => {
          const Icon = platformIcon[row.id];
          const [main, ...more] = row.files;
          return (
            <li key={row.id} className={styles.platformRow} data-current={row.id === platform ? "" : undefined}>
              <a className={styles.platform} href={main.installer?.url ?? links.releases} download>
                <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                <span className={styles.platformText}>
                  <span>{row.name}</span>
                  <span>{main.label}{main.installer ? ` · ${megabytes(main.installer.size)} · v${main.installer.version}` : ""}</span>
                </span>
                <ArrowDownToLine className={styles.platformArrow} size={16} strokeWidth={1.75} aria-hidden="true" />
              </a>
              {more.map(file => file.installer && (
                <a key={file.label} className={styles.platformAlt} href={file.installer.url} download>{file.label} · {megabytes(file.installer.size)}</a>
              ))}
            </li>
          );
        })}
      </ul>
      <div className={styles.brew}>
        <span className={styles.prompt} aria-hidden="true">$</span>
        <code>{brewCommand}</code>
        <CopyButton value={brewCommand} label="Copy Homebrew command" iconOnly variant="plain" />
      </div>
    </div>
  );
}

const aiPoints = [
  { title: "Ask your inbox", text: "\"What does Ana still need from me?\" Answers come with numbered sources you can open in one click." },
  { title: "On your Mac, at no cost", text: "With Apple Intelligence on macOS 26 and Apple silicon, the model runs on your computer. No key, nothing leaves your machine." },
  { title: "Or bring your own", text: "Connect the AI provider you already pay for with your own key. Nothing is billed through us." },
  { title: "Summaries and plain language", text: "Summarize a long thread, or type \"lunch with Ana tuesday 12:30\" and get a calendar event, in any language." },
  { title: "You stay in charge", text: "Anything that would change your mail waits for your approval. AI apps that support MCP can use your inbox the same way." },
];

export function AiSection() {
  return (
    <section id="ai" className={[styles.section, styles.aiSection].join(" ")} aria-labelledby="ai-title">
      <div className={styles.inner}>
        <header className={styles.headerCentered}>
          <h2 id="ai-title" className={styles.title}>AI that works for you, not on your data</h2>
          <p className={styles.lead}>Optional, and private by default. Use the model on your Mac, or your own key, and keep every answer tied to the emails it came from.</p>
        </header>
        <div className={styles.aiGrid}>
          <div className={styles.aiShot}><Screen name="ask" width={1620} height={1440} alt="Ask AI in Slim.email: a question about the roadmap deck and suggestions like What needs a reply from me today" /></div>
          <ul className={styles.aiPoints}>
            {aiPoints.map(point => (
              <li key={point.title}>
                <h3>{point.title}</h3>
                <p>{point.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
