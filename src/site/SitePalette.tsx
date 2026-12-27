import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowDownToLine, BookOpen, Bot, Code2, Copy, Users, Keyboard, LayoutGrid, MessagesSquare, Scale, Search, Smartphone, Sparkles } from "lucide-react";
import { CommandPalette, type CommandItem } from "@/components/arc/command-palette/command-palette";
import { motionTokens } from "@/components/arc/lib/motion-tokens";
import { brewCommand, links } from "./links";
import styles from "./palette.module.css";

const ICON = { size: 16, strokeWidth: 1.75 } as const;

const go = (id: string) => { const node = document.getElementById(id); if (node) node.scrollIntoView({ behavior: "smooth", block: "start" }); else window.location.href = `/#${id}`; };
const open = (url: string) => window.open(url, "_blank", "noopener");

function buildItems(platformName: string, downloadUrl: string, androidUrl: string): (CommandItem & { run: () => void })[] {
  return [
    { id: "download", group: "Get it", label: `Download for ${platformName}`, description: "Starts the download", keywords: ["install", "dmg", "exe", "deb", "appimage"], icon: <ArrowDownToLine {...ICON} />, run: () => { window.location.href = downloadUrl; } },
    { id: "downloads", group: "Get it", label: "Go to downloads", description: "Every platform", keywords: ["windows", "linux", "mac"], icon: <LayoutGrid {...ICON} />, shortcut: "D", run: () => go("download") },
    { id: "brew", group: "Get it", label: "Copy the Homebrew command", description: brewCommand, keywords: ["brew", "mac", "terminal"], icon: <Copy {...ICON} />, run: () => void navigator.clipboard?.writeText(brewCommand) },
    { id: "releases", group: "Get it", label: "Releases on GitHub", keywords: ["release", "older versions"], icon: <Code2 {...ICON} />, run: () => open(links.releases) },
    { id: "features", group: "Go to", label: "Features", icon: <Sparkles {...ICON} />, run: () => go("features") },
    { id: "screens", group: "Go to", label: "Take the tour", keywords: ["screenshots", "calendar"], icon: <Search {...ICON} />, run: () => go("screens") },
    { id: "android", group: "Get it", label: "Download the Android beta", description: "An .apk file", keywords: ["apk", "phone", "mobile", "samsung", "fold"], icon: <Smartphone {...ICON} />, run: () => { window.location.href = androidUrl; } },
    { id: "mobile", group: "Go to", label: "Phones and foldables", keywords: ["mobile", "iphone", "android", "fold", "ios"], icon: <Smartphone {...ICON} />, run: () => go("mobile") },
    { id: "ai", group: "Go to", label: "AI", keywords: ["apple intelligence", "ask"], icon: <Bot {...ICON} />, run: () => go("ai") },
    { id: "keyboard", group: "Go to", label: "Try the keyboard demo", keywords: ["shortcuts", "keys"], icon: <Keyboard {...ICON} />, run: () => go("keyboard") },
    { id: "compare", group: "Go to", label: "Compare with Superhuman and Spark", keywords: ["alternative", "vs"], icon: <Scale {...ICON} />, run: () => go("compare") },
    { id: "faq", group: "Go to", label: "Questions", keywords: ["faq", "help", "price"], icon: <MessagesSquare {...ICON} />, run: () => go("faq") },
    { id: "source", group: "Project", label: "Source code", keywords: ["github", "open source"], icon: <Code2 {...ICON} />, run: () => open(links.repo) },
    { id: "changelog", group: "Project", label: "What's new", keywords: ["changelog", "release notes"], icon: <BookOpen {...ICON} />, run: () => { window.location.href = "/changelog/"; } },
    { id: "discuss", group: "Project", label: "Discussions", keywords: ["community", "help"], icon: <Users {...ICON} />, run: () => open(links.discussions) },
  ];
}

/**
 * Cmd K (Ctrl K) anywhere on the page opens a command palette, like the app's. The floating bar at the bottom opens it too,
 * and D jumps to the downloads.
 */
export function SitePalette({ platformName, downloadUrl = links.releases, androidUrl = links.mobileReleases }: { platformName: string; downloadUrl?: string; androidUrl?: string }) {
  const [isOpen, setOpen] = useState(false);
  const reduced = !!useReducedMotion();
  const items = buildItems(platformName, downloadUrl, androidUrl);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setOpen(value => !value); return; }
      if (event.key === "Escape") { setOpen(false); return; }
      const target = event.target as HTMLElement | null;
      const typing = target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (!typing && !event.metaKey && !event.ctrlKey && !event.altKey && event.key.toLowerCase() === "d" && !isOpen) go("download");
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const fade = { duration: reduced ? 0 : motionTokens.duration.fast };
  return (
    <>
      <button type="button" className={styles.bar} onClick={() => setOpen(true)} aria-label="Open the command menu">
        <Search size={15} strokeWidth={1.75} aria-hidden="true" />
        <span className={styles.barText}>Search or run a command</span>
        <span className={styles.barKeys}><kbd>⌘</kbd><kbd>K</kbd></span>
        <span className={styles.barHint}>Downloads <kbd>D</kbd></span>
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div className={styles.overlay} data-palette-open="" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={fade} onMouseDown={event => { if (event.target === event.currentTarget) setOpen(false); }}>
            <motion.div
              className={styles.panel}
              role="dialog"
              aria-modal="true"
              aria-label="Command menu"
              initial={reduced ? false : { opacity: 0, y: -8, scale: .98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: .99 }}
              transition={{ duration: reduced ? 0 : motionTokens.duration.standard, ease: [...motionTokens.ease.enter] }}
            >
              <CommandPalette
                items={items}
                autoFocus
                placeholder="Search Slim Email"
                onClose={() => setOpen(false)}
                onSelect={item => { setOpen(false); items.find(entry => entry.id === item.id)?.run(); }}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
