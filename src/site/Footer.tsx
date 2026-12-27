import { ArrowUpRight } from "lucide-react";
import type { Installers } from "../../shared/stats";
import { Logo } from "./Logo";
import { CONTACT_EMAIL, installerFor, links, platforms } from "./links";
import snapshot from "./stats.json";
import styles from "./footer.module.css";

interface Item { label: string; href?: string; external?: boolean; note?: string }

/** The foot of every page. The name at the end is also the room the floating command bar needs, so it never covers a link. */
export function Footer({ installers = snapshot.installers }: { installers?: Installers }) {
  const version = installers?.mac?.version;
  const columns: { title: string; items: Item[] }[] = [
    { title: "Product", items: [
      { label: "Features", href: "/#features" },
      { label: "Tour", href: "/#screens" },
      { label: "Phones and foldables", href: "/#mobile" },
      { label: "AI", href: "/#ai" },
      { label: "Keyboard", href: "/#keyboard" },
      { label: "Compare", href: "/#compare" },
    ] },
    { title: "Download", items: [
      ...platforms.map(platform => ({ label: platform.name, href: installerFor(installers, platform.id)?.url ?? links.releases })),
      { label: "Mobile apps", note: "Coming" },
      { label: "All releases", href: `${links.repo}/releases`, external: true },
    ] },
    { title: "Help", items: [
      { label: "Questions", href: "/#faq" },
      { label: "What's new", href: "/changelog/" },
      { label: "Discussions", href: links.discussions, external: true },
      { label: "Report a bug", href: links.issues, external: true },
      { label: "Email us", href: `mailto:${CONTACT_EMAIL}` },
    ] },
    { title: "Open source", items: [
      { label: "Source code", href: links.repo, external: true },
      { label: "AGPL-3.0 license", href: links.license, external: true },
      { label: "Privacy", href: "/privacy/" },
      { label: "Terms", href: "/terms/" },
    ] },
  ];
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.intro}>
            <a className={styles.brand} href="/"><Logo size={36} />Slim Email</a>
            <p>A free, open source mail app that keeps your mail on your computer.</p>
          </div>
          <nav className={styles.columns} aria-label="Footer">
            {columns.map(column => (
              <div key={column.title}>
                <h2>{column.title}</h2>
                <ul>
                  {column.items.map(item => (
                    <li key={item.label}>
                      {item.href
                        ? <a href={item.href} {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{item.label}{item.external && <ArrowUpRight size={13} strokeWidth={2} aria-hidden="true" />}</a>
                        : <span className={styles.soon}>{item.label}<small>{item.note}</small></span>}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className={styles.bottom}>
          <span>© 2026 Slim Email, formerly Comail</span>
          {version && <a href="/changelog/">Version {version}</a>}
        </div>
      </div>
      <div className={styles.name} aria-hidden="true">Slim Email</div>
    </footer>
  );
}
