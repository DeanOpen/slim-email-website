import { SiteHeader } from "@/components/arc/blocks/site-header/site-header";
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
