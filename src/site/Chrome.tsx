import { SiteHeader } from "@/components/arc/blocks/site-header/site-header";
import { SiteFooter } from "@/components/arc/blocks/site-footer/site-footer";
import { Logo } from "./Logo";
import { links } from "./links";
import styles from "./site.module.css";

const brand = { name: "Slim Email", href: "/", mark: <Logo className={styles.mark} /> };

/** The header both pages share. Section links point at the home page, so they work from What's new too. */
export function Header({ current }: { current?: string }) {
  return (
    <SiteHeader
      variant="simple"
      brand={brand}
      current={current}
      items={[
        { value: "features", label: "Features", href: "/#features" },
        { value: "screens", label: "Tour", href: "/#screens" },
        { value: "mobile", label: "Mobile", href: "/#mobile" },
        { value: "ai", label: "AI", href: "/#ai" },
        { value: "compare", label: "Compare", href: "/#compare" },
        { value: "changelog", label: "What's new", href: "/changelog/" },
      ]}
      secondaryAction={{ label: "GitHub", href: links.repo }}
      primaryAction={{ label: "Download", href: "/#download" }}
    />
  );
}

export function Footer() {
  return (
    <SiteFooter
      variant="columns"
      brand={brand}
      tagline="A free, open source mail app for Mac, Windows and Linux."
      newsletter={null}
      status={null}
      year={2026}
      columns={[
        { title: "Product", links: [{ label: "Features", href: "/#features" }, { label: "Tour", href: "/#screens" }, { label: "Mobile", href: "/#mobile" }, { label: "AI", href: "/#ai" }, { label: "Compare", href: "/#compare" }, { label: "FAQ", href: "/#faq" }] },
        { title: "Download", links: [{ label: "Latest release", href: links.releases, external: true }, { label: "What's new", href: "/changelog/" }] },
        { title: "Project", links: [{ label: "Source code", href: links.repo, external: true }, { label: "Discussions", href: links.discussions, external: true }, { label: "Report a bug", href: links.issues, external: true }] },
      ]}
      legal={[{ label: "Privacy", href: "/privacy/" }, { label: "Terms", href: "/terms/" }, { label: "AGPL-3.0 license", href: links.license, external: true }]}
      socials={[]}
    />
  );
}
