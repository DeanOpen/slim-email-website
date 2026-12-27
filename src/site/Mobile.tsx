import { useState, type ReactNode } from "react";
import { BatteryFull, Minus, Signal, Square, Wifi, X } from "lucide-react";
import SegmentedControl from "@/components/arc/segmented-control/segmented-control";
import site from "./site.module.css";
import styles from "./mobile.module.css";

/** Sizes of the screenshots, from scripts/mobile-shots.mjs. */
const sizes = {
  "duo-open": [1902, 1338], "duo-closed": [932, 1356],
  "fold8-open": [1864, 1408], "fold8-closed": [952, 1504],
  "ultra-open": [1500, 1664], "ultra-closed": [768, 1792], "ultra-half": [1664, 1500],
  iphone: [804, 1748], dex: [2880, 1620],
} as const;
type Device = keyof typeof sizes;

/** A screenshot that follows the light or dark theme, like the desktop ones. */
function Shot({ name, alt, device }: { name: string; alt: string; device: Device }) {
  const [width, height] = sizes[device];
  return (
    <picture className={styles.shot}>
      <source media="(prefers-color-scheme: dark)" srcSet={`/screens/mobile/${name}-dark.webp`} />
      <img src={`/screens/mobile/${name}-light.webp`} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
    </picture>
  );
}

/** The frame of a device: the metal, the glass, and what the system draws on top. */
function Frame({ device, children }: { device: Device; children: ReactNode }) {
  return (
    <div className={styles.device} data-device={device}>
      <div className={styles.glass}>
        {children}
        <Status />
        {/* The iPhone Duo's inner camera is under the display. */}
        {device !== "duo-open" && <span className={styles.camera} aria-hidden="true" />}
        {device.endsWith("-open") && <span className={styles.crease} aria-hidden="true" />}
      </div>
    </div>
  );
}

function Status() {
  return (
    <span className={styles.status} aria-hidden="true">
      <span>19:20</span>
      <span className={styles.statusIcons}><Signal /><Wifi /><BatteryFull /></span>
    </span>
  );
}

const foldables = [
  { value: "duo", label: "iPhone Duo", caption: "On iPhone Duo the buttons run down the edge, under the clock, so mail gets the full height.", open: "An unfolded iPhone Duo with the inbox on the left half, an email on the right half and the buttons down the right edge", closed: "A closed iPhone Duo showing the inbox" },
  { value: "fold8", label: "Galaxy Z Fold8", caption: "The wide inner screen of the Galaxy Z Fold8 has room for a side bar, the list and the email.", open: "An unfolded Galaxy Z Fold8 with a side bar, the inbox and an open email", closed: "A closed Galaxy Z Fold8 showing the inbox" },
  { value: "ultra", label: "Z Fold8 Ultra", caption: "On the taller Galaxy Z Fold8 Ultra, the list and the email each get exactly half.", open: "An unfolded Galaxy Z Fold8 Ultra with the inbox on the left half and an email on the right half", closed: "A closed Galaxy Z Fold8 Ultra showing the inbox on its narrow cover screen" },
] as const;

const phones = [
  { name: "iphone-inbox", title: "Inbox", text: "Your tabs, with live counts", alt: "The inbox on an iPhone, with tabs for Important, GitHub and News" },
  { name: "iphone-reading", title: "Reading", text: "Actions within reach", alt: "An email with attachments on an iPhone, with archive, delete, snooze and reply at the bottom" },
  { name: "iphone-compose", title: "Writing", text: "Send now or later", alt: "A new message on an iPhone" },
  { name: "iphone-search", title: "Search", text: "Across every account", alt: "Search results for roadmap on an iPhone" },
  { name: "iphone-calendar", title: "Calendar", text: "Agenda, day, week or month", alt: "The calendar agenda on an iPhone" },
];

const keyViews = [
  { value: "next", keys: ["J"], label: "Next email", alt: "The next email opened beside the list" },
  { value: "reply", keys: ["R"], label: "Reply", alt: "A reply opened beside the email it answers" },
  { value: "menu", keys: ["Ctrl", "K"], label: "Command menu", alt: "The command menu listing snooze commands with their shortcuts" },
  { value: "help", keys: ["?"], label: "All shortcuts", alt: "The list of keyboard shortcuts for triage and navigation" },
];

const keyRows = [
  ["Q", "W", "E", "R", "T", "Y", "U", "I", "O", "P"],
  ["A", "S", "D", "F", "G", "H", "J", "K", "L"],
  ["Shift", "Z", "X", "C", "V", "B", "N", "M", "?"],
  ["Ctrl", "Alt", "Space", "Esc", "Enter"],
];

export function Mobile() {
  const [device, setDevice] = useState<string>("duo");
  const [pressed, setPressed] = useState("next");
  const current = foldables.find(entry => entry.value === device) ?? foldables[0];
  const lit = keyViews.find(view => view.value === pressed)?.keys ?? [];
  return (
    <section id="mobile" className={site.section} aria-labelledby="mobile-title">
      <div className={site.inner}>
        <header className={site.headerCentered}>
          <h2 id="mobile-title" className={site.title}>Built for phones, and phones that fold</h2>
          <p className={site.lead}>Slim Email is coming to iPhone and Android, redrawn for touch. On a foldable it uses both screens and the fold between them, and your draft carries over when you open or close the phone.</p>
        </header>

        <div className={site.viewSwitch}>
          <SegmentedControl label="Foldable phone" options={foldables.map(({ value, label }) => ({ value, label }))} value={device} onValueChange={setDevice} />
        </div>
        <figure className={site.viewFigure}>
          <div className={styles.views}>
            {foldables.map(entry => (
              <div key={entry.value} className={site.view} data-active={entry.value === device ? "" : undefined} aria-hidden={entry.value === device ? undefined : true}>
                <div className={styles.foldStage} data-model={entry.value}>
                  <div className={styles.cover}><Frame device={`${entry.value}-closed`}><Shot device={`${entry.value}-closed`} name={`${entry.value}-closed`} alt={entry.closed} /></Frame></div>
                  <Frame device={`${entry.value}-open`}><Shot device={`${entry.value}-open`} name={`${entry.value}-open`} alt={entry.open} /></Frame>
                </div>
              </div>
            ))}
          </div>
          <figcaption className={site.caption} aria-live="polite">{current.caption}</figcaption>
        </figure>

        <ul className={styles.points}>
          <li>
            <div className={styles.pointShot}><Frame device="fold8-open"><Shot device="fold8-open" name="fold-reply" alt="An unfolded phone with an email on the left and the reply to it on the right" /></Frame></div>
            <h3>Reply beside the email</h3>
            <p>What you're answering stays in view while you write. Drag the divider to give either side more room.</p>
          </li>
          <li>
            <div className={styles.pointShot}><HalfOpen alt="A half-open phone with an email on the upper half and large Reply, Archive and Snooze buttons on the lower half" /></div>
            <h3>Set it down half open</h3>
            <p>The email stands up, and large buttons lie flat under your thumbs. Nothing sits on the fold.</p>
          </li>
          <li>
            <div className={styles.pointShot}><Frame device="fold8-open"><Shot device="fold8-open" name="fold-calendar" alt="An unfolded phone showing a week in the calendar" /></Frame></div>
            <h3>See the whole week</h3>
            <p>The calendar opens up with the phone: an agenda when it's closed, a full week when it's open.</p>
          </li>
        </ul>

        <h3 className={styles.subtitle}>On iPhone</h3>
        <ul className={styles.phones} tabIndex={0} aria-label="iPhone screenshots">
          {phones.map(phone => (
            <li key={phone.name}>
              <Frame device="iphone"><Shot device="iphone" name={phone.name} alt={phone.alt} /></Frame>
              <p className={styles.phoneText}><b>{phone.title}</b><span>{phone.text}</span></p>
            </li>
          ))}
        </ul>

        <div className={[styles.keyboard, styles.dex].join(" ")}>
          <div className={styles.monitor}>
            <div className={styles.monitorGlass}>
              <div className={styles.windowBar} aria-hidden="true"><span>Slim Email</span><Minus /><Square /><X /></div>
              <Shot device="dex" name="dex" alt="Slim Email in a window on a monitor through Samsung DeX, with a side bar, the inbox and an open email" />
            </div>
            <div className={styles.stand} aria-hidden="true" />
          </div>
          <header className={site.header}>
            <h3 className={site.title}>On a monitor with Samsung DeX</h3>
            <p className={site.lead}>Plug your Galaxy into a display and Slim Email lays itself out like a desktop app, with right-click menus, buttons that appear on hover, and panes you can resize.</p>
          </header>
        </div>

        <div className={styles.keyboard}>
          <div className={site.keyboardCopy}>
            <header className={site.header}>
              <h3 className={site.title}>Full keyboard support</h3>
              <p className={site.lead}>Connect a keyboard to any phone, foldable or tablet, or use the one on your DeX desk. The shortcuts are the ones you know from the desktop app, and you can change any of them in Settings.</p>
            </header>
            <div className={site.keyPad} role="group" aria-label="Shortcuts to try">
              {keyViews.map(view => (
                <button key={view.value} type="button" className={site.keyButton} aria-pressed={view.value === pressed} data-lit={view.value === pressed ? "" : undefined} onClick={() => setPressed(view.value)}>
                  {view.keys.map(key => <kbd key={key}>{key}</kbd>)}
                  <span>{view.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div className={styles.desk}>
            <div className={styles.views}>
              {keyViews.map(view => (
                <div key={view.value} className={site.view} data-active={view.value === pressed ? "" : undefined} aria-hidden={view.value === pressed ? undefined : true}>
                  <Frame device="fold8-open"><Shot device="fold8-open" name={view.value === "reply" ? "fold-reply" : `keys-${view.value}`} alt={view.alt} /></Frame>
                </div>
              ))}
            </div>
            <div className={styles.board} aria-hidden="true">
              {keyRows.map(row => (
                <div key={row[0]} className={styles.boardRow}>
                  {row.map(key => <span key={key} data-key={key} data-lit={lit.includes(key) ? "" : undefined}>{key === "Space" ? "" : key}</span>)}
                </div>
              ))}
            </div>
          </div>
        </div>
        <p className={styles.note}>iPhone is a trademark of Apple Inc. Galaxy, Galaxy Z Fold and Samsung DeX are trademarks of Samsung Electronics.</p>
      </div>
    </section>
  );
}

/** One screenshot across two halves: the upper one stands, the lower one lies on the table. */
function HalfOpen({ alt }: { alt: string }) {
  return (
    <div className={styles.half}>
      <div className={styles.halfTop}>
        <div className={styles.halfGlass}><Shot device="ultra-half" name="fold-half" alt={alt} /><Status /><span className={styles.camera} aria-hidden="true" /></div>
      </div>
      <div className={styles.halfBottom}>
        <div className={styles.halfGlass}><Shot device="ultra-half" name="fold-half" alt="" /></div>
      </div>
    </div>
  );
}
