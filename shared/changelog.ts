/**
 * Turns the app's CHANGELOG.md (Keep a Changelog) into entries for the What's new page: one entry per release and kind
 * (New, Improved, Fixed), titled by its first bold line.
 */
export type ReleaseKind = "new" | "improved" | "fixed";

export interface ReleaseNote {
  id: string;
  version: string;
  /** YYYY-MM-DD */
  iso: string;
  kind: ReleaseKind;
  title: string;
  summary: string;
  details: string[];
}

/** The app's CHANGELOG.md in each home of the repository, newest first (see REPO_PATHS in stats.ts). */
export const CHANGELOG_URLS = [
  "https://raw.githubusercontent.com/DeanOpen/slim-email/master/CHANGELOG.md",
  "https://raw.githubusercontent.com/NextOSP/comail/master/CHANGELOG.md",
] as const;

/** CHANGELOG.md from whichever address has it: both are asked at once, the first in list order wins. */
export async function fetchChangelog(): Promise<string> {
  const results = await Promise.allSettled(CHANGELOG_URLS.map(async url => {
    const response = await fetch(url, { headers: { "User-Agent": "slim-email-website" } });
    if (!response.ok) throw new Error(`HTTP ${response.status} for ${url}`);
    return response.text();
  }));
  const answer = results.find((result): result is PromiseFulfilledResult<string> => result.status === "fulfilled");
  if (answer) return answer.value;
  throw (results[0] as PromiseRejectedResult).reason;
}

const KIND: Record<string, ReleaseKind> = { added: "new", changed: "improved", removed: "improved", deprecated: "improved", security: "fixed", fixed: "fixed" };

/** Markdown inline marks to plain text. */
const plain = (text: string) => text
  .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
  .replace(/\*\*(.+?)\*\*/g, "$1")
  .replace(/`([^`]+)`/g, "$1")
  .replace(/(^|\s)_(.+?)_(?=\s|$|[.,;:])/g, "$1$2")
  .replace(/\s+/g, " ")
  .trim();

/** "**Title.** Rest" to its title and rest; a bullet without a bold lead has none. */
function splitLead(bullet: string): { lead: string | null; rest: string } {
  const match = /^\*\*(.+?)\*\*\s*(.*)$/s.exec(bullet.trim());
  if (!match) return { lead: null, rest: plain(bullet) };
  return { lead: plain(match[1]).replace(/[.:]$/, ""), rest: plain(match[2]) };
}

export function parseChangelog(markdown: string): ReleaseNote[] {
  const notes: ReleaseNote[] = [];
  let version = "", iso = "", kind: ReleaseKind | null = null;
  let bullets: string[] = [];
  const flush = () => {
    if (version && iso && kind && bullets.length) {
      const first = splitLead(bullets[0]);
      const label = kind === "fixed" ? "fix" : kind === "new" ? "addition" : "change";
      const title = first.lead ?? (bullets.length > 1 ? `${bullets.length} ${label}${label === "fix" ? "es" : "s"}` : first.rest);
      // A bold lead that runs on into the sentence ("**A bundle opens** instead of...") reads whole as the summary.
      const runsOn = first.lead != null && /^[a-z]/.test(first.rest);
      const summary = first.lead ? (runsOn ? `${first.lead} ${first.rest}` : first.rest) : bullets.length > 1 ? first.rest : "";
      const details = bullets.slice(1).map(bullet => { const { lead, rest } = splitLead(bullet); return lead ? `${lead}. ${rest}`.trim() : rest; });
      const id = `${version}-${kind}`;
      const existing = notes.find(note => note.id === id);
      if (existing) existing.details.push(...bullets.map(bullet => { const { lead, rest } = splitLead(bullet); return lead ? `${lead}. ${rest}`.trim() : rest; }));
      else notes.push({ id, version, iso, kind, title, summary, details });
    }
    bullets = [];
  };
  for (const raw of markdown.split("\n")) {
    const release = /^## \[(\d+\.\d+\.\d+)\]\s*-\s*(\d{4}-\d{2}-\d{2})/.exec(raw);
    if (release) { flush(); version = release[1]; iso = release[2]; kind = null; continue; }
    if (/^## /.test(raw)) { flush(); version = ""; continue; }
    const section = /^### (\w+)/.exec(raw);
    if (section) { flush(); kind = KIND[section[1].toLowerCase()] ?? null; continue; }
    if (!version || !kind) continue;
    if (/^- /.test(raw)) bullets.push(raw.slice(2));
    else if (/^\s{2,}\S/.test(raw) && bullets.length) bullets[bullets.length - 1] += ` ${raw.trim().replace(/^- /, "")}`;
    else if (/^\[.+\]: /.test(raw)) flush();
  }
  flush();
  return notes;
}
