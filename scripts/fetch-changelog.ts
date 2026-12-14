// Writes src/site/changelog.json for the What's new page from the app's CHANGELOG.md. Keeps the saved file when the
// changelog can't be fetched, so an offline build still works.
import { writeFileSync } from "node:fs";
import { CHANGELOG_URL, parseChangelog } from "../shared/changelog.ts";

const out = new URL("../src/site/changelog.json", import.meta.url);
try {
  const response = await fetch(CHANGELOG_URL, { headers: { "User-Agent": "slim-email-website" } });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const notes = parseChangelog(await response.text());
  if (!notes.length) throw new Error("no releases found");
  writeFileSync(out, `${JSON.stringify(notes, null, 1)}\n`);
  console.log(`changelog: ${notes.length} entries, latest ${notes[0].version}`);
} catch (error) {
  console.warn(`changelog: kept the saved copy (${(error as Error).message})`);
}
