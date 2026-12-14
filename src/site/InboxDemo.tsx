import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Paperclip, RotateCcw } from "lucide-react";
import { motionTokens } from "@/components/arc/lib/motion-tokens";
import styles from "./demo.module.css";

interface Mail { id: number; from: string; subject: string; snippet: string; time: string; clip?: boolean; unread?: boolean }

const MAIL: Mail[] = [
  { id: 1, from: "Ana Moreau", subject: "Q3 roadmap review, final deck", snippet: "Two things I'd still like your eyes on", time: "9:41", clip: true, unread: true },
  { id: 2, from: "Tom Okafor", subject: "Re: Sync engine notes", snippet: "Sketch looks good. One wrinkle: the gate", time: "9:12", unread: true },
  { id: 3, from: "Priya Raman", subject: "Offer letter to sign", snippet: "Legal needs your signature by Friday", time: "8:57", clip: true, unread: true },
  { id: 4, from: "Fieldnotes Coffee", subject: "Your receipt", snippet: "Flat white, pastel de nata", time: "8:30" },
  { id: 5, from: "Kenji Watanabe", subject: "Design crit, round 3", snippet: "Screens and a short walkthrough", time: "Yesterday", unread: true },
  { id: 6, from: "Sofia Lindqvist", subject: "Lisbon in August?", snippet: "Two meals a day and he sits on the router", time: "Yesterday" },
];

type Action = "done" | "snooze";
interface Undo { mail: Mail; index: number; action: Action }

export const demoKeys = [
  { key: "J", label: "Next" },
  { key: "K", label: "Previous" },
  { key: "E", label: "Done" },
  { key: "H", label: "Snooze" },
  { key: "Z", label: "Undo" },
] as const;

/**
 * A small inbox you can triage with the real keys. Keys only act while the demo is on screen and nothing else has focus, so
 * the page never steals typing. The key buttons beside it do the same thing for touch and mouse.
 */
export function InboxDemo({ pressed, onPress }: { pressed: string | null; onPress: (key: string) => void }) {
  const reduced = !!useReducedMotion();
  const [mail, setMail] = useState(MAIL);
  const [cursor, setCursor] = useState(0);
  const [history, setHistory] = useState<Undo[]>([]);
  const [status, setStatus] = useState<string>("Press J or K to move, E to mark done.");
  const root = useRef<HTMLDivElement>(null);
  const visible = useRef(false);

  const act = useCallback((key: string) => {
    const k = key.toLowerCase();
    if (k === "j" || k === "arrowdown") setCursor(c => Math.min(c + 1, Math.max(mail.length - 1, 0)));
    else if (k === "k" || k === "arrowup") setCursor(c => Math.max(c - 1, 0));
    else if ((k === "e" || k === "h") && mail.length) {
      const target = mail[Math.min(cursor, mail.length - 1)];
      const action: Action = k === "e" ? "done" : "snooze";
      setHistory(h => [...h, { mail: target, index: mail.indexOf(target), action }]);
      setMail(m => m.filter(entry => entry.id !== target.id));
      setCursor(c => Math.min(c, Math.max(mail.length - 2, 0)));
      setStatus(action === "done" ? `Marked done: ${target.subject}` : `Snoozed until tomorrow: ${target.subject}`);
    } else if (k === "z" && history.length) {
      const last = history[history.length - 1];
      setHistory(h => h.slice(0, -1));
      setMail(m => { const next = [...m]; next.splice(Math.min(last.index, next.length), 0, last.mail); return next; });
      setCursor(last.index);
      setStatus(`Undone: ${last.mail.subject} is back`);
    } else return false;
    return true;
  }, [mail, cursor, history]);

  // Buttons beside the demo call onPress; the demo hears it here.
  const lastPress = useRef<string | null>(null);
  useEffect(() => {
    if (pressed && pressed !== lastPress.current) act(pressed.split(":")[0]);
    lastPress.current = pressed;
  }, [pressed, act]);

  useEffect(() => {
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => { visible.current = entry.isIntersecting; }, { threshold: .5 });
    observer.observe(node);
    const onKey = (event: KeyboardEvent) => {
      if (!visible.current || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))) return;
      if (document.querySelector("[data-palette-open]")) return;
      const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
      if (!["J", "K", "E", "H", "Z", "ArrowDown", "ArrowUp"].includes(key)) return;
      event.preventDefault();
      onPress(key);
    };
    document.addEventListener("keydown", onKey);
    return () => { observer.disconnect(); document.removeEventListener("keydown", onKey); };
  }, [onPress]);

  const reset = () => { setMail(MAIL); setCursor(0); setHistory([]); setStatus("Fresh inbox. Try E on the first one."); };
  const spring = reduced ? { duration: 0 } : { type: "spring" as const, stiffness: 520, damping: 42 };

  return (
    <div ref={root} className={styles.demo} role="group" aria-label="Interactive inbox demo">
      <div className={styles.bar}>
        <span className={styles.barTitle}>Inbox</span>
        <span className={styles.barCount}>{mail.filter(m => m.unread).length} unread</span>
        <button type="button" className={styles.reset} onClick={reset} aria-label="Reset the demo"><RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
      <div className={styles.list}>
        <AnimatePresence initial={false} mode="popLayout">
          {mail.map((entry, index) => (
            <motion.div
              key={entry.id}
              layout
              className={styles.row}
              data-active={index === Math.min(cursor, mail.length - 1) ? "" : undefined}
              data-unread={entry.unread ? "" : undefined}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 48, transition: { duration: reduced ? 0 : motionTokens.duration.standard } }}
              transition={spring}
              onClick={() => setCursor(index)}
            >
              {index === Math.min(cursor, mail.length - 1) && <motion.span layoutId="demo-cursor" className={styles.cursor} transition={spring} />}
              <span className={styles.dot} />
              <span className={styles.from}>{entry.from}</span>
              <span className={styles.text}><span className={styles.subject}>{entry.subject}</span><span className={styles.snippet}>{entry.snippet}</span></span>
              {entry.clip && <Paperclip size={13} strokeWidth={1.75} className={styles.clip} aria-hidden="true" />}
              <span className={styles.time}>{entry.time}</span>
            </motion.div>
          ))}
        </AnimatePresence>
        {mail.length === 0 && (
          <motion.div className={styles.zero} initial={{ opacity: 0, scale: .96 }} animate={{ opacity: 1, scale: 1 }}>
            <strong>Inbox zero</strong>
            <span>Six emails in a few keystrokes. Press Z to bring one back, or</span>
            <button type="button" onClick={reset}>Start over</button>
          </motion.div>
        )}
      </div>
      <div className={styles.status} aria-live="polite">{status}</div>
    </div>
  );
}
