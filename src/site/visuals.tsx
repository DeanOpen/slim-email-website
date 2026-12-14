import { Paperclip, Search, Undo2 } from "lucide-react";
import styles from "./visuals.module.css";

const ICON = { size: 14, strokeWidth: 1.75, "aria-hidden": true } as const;

const tabs = [
  { name: "Important", count: 4 },
  { name: "News", count: 12 },
  { name: "Receipts", count: 3 },
  { name: "Other", count: null },
];

const important = [
  { from: "Ana Moreau", subject: "Q3 roadmap review", clip: true },
  { from: "Tom Okafor", subject: "Re: Sync engine notes", clip: false },
  { from: "Priya Raman", subject: "Offer letter to sign", clip: true },
];
const news = [
  { from: "The Pragmatic Engineer", subject: "The week in engineering", clip: false },
  { from: "Margins Weekly", subject: "Why small tools win", clip: false },
  { from: "Lumen Notes", subject: "Release notes, December", clip: false },
];

/** Split inbox: the tab highlight glides from Important to News and the rows swap with it. */
export function SplitInboxVisual() {
  return (
    <div className={styles.split}>
      <div className={styles.tabs}>
        <span className={styles.tabHighlight} />
        {tabs.map((tab, index) => (
          <span key={tab.name} className={styles.tab} data-tab={index}>
            {tab.name}
            {tab.count != null && <span className={styles.count}>{tab.count}</span>}
          </span>
        ))}
      </div>
      <div className={styles.rows}>
        {[important, news].map((list, listIndex) => (
          <ul key={listIndex} className={styles.list} data-list={listIndex === 0 ? "important" : "news"}>
            {list.map((row, index) => (
              <li key={row.from} className={styles.row} style={{ "--i": index } as React.CSSProperties}>
                <span className={styles.dot} />
                <span className={styles.from}>{row.from}</span>
                <span className={styles.subject}>{row.subject}</span>
                {row.clip && <Paperclip {...ICON} className={styles.clip} />}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}

/** Search: a plain-language question finds the thread that never used those words. */
export function SearchVisual() {
  return (
    <div className={styles.search}>
      <div className={styles.field}>
        <Search {...ICON} />
        <span className={styles.queryWrap}>
          <span className={styles.query}>what did ana want changed</span>
        </span>
        <span className={styles.caret} />
      </div>
      <div className={styles.result}>
        <span className={styles.resultFrom}>Ana Moreau</span>
        <span className={styles.resultSubject}>Q3 roadmap review, final deck</span>
        <span className={styles.resultSnippet}>
          Two things I'd still like your <mark>eyes on: slide 7</mark>, the headcount ask
        </span>
      </div>
    </div>
  );
}

/** Undo send: the countdown drains, Undo is pressed, and the message is back in drafts. */
export function UndoSendVisual() {
  return (
    <div className={styles.undo}>
      <div className={styles.toast}>
        <span className={styles.swap}>
          <span data-now="">Sending "Q3 roadmap review"</span>
          <span data-past="">Back in drafts</span>
        </span>
        <span className={styles.undoButton}>
          <Undo2 {...ICON} />
          Undo
        </span>
        <span className={styles.timer}><span className={styles.timerFill} /></span>
      </div>
    </div>
  );
}
