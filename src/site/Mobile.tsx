import { useEffect, useRef, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { ArrowDownToLine } from "lucide-react";
import type { Installers } from "../../shared/stats";
import { downloadFor, megabytes } from "./links";
import site from "./site.module.css";
import styles from "./mobile.module.css";

/** Rendered from 3D models by render/phones.py, with screenshots of the app on the displays. */
const src = (name: string, theme: "light" | "dark") => `/mobile/${name}-${theme}.webp`;

function Render({ name, alt, width, height }: { name: string; alt: string; width: number; height: number }) {
  return (
    <picture className={styles.render}>
      <source media="(prefers-color-scheme: dark)" srcSet={src(name, "dark")} />
      <img src={src(name, "light")} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
    </picture>
  );
}

const FRAMES = 48;
const LAST = String(FRAMES - 1).padStart(2, "0");

/** Resolves with the loaded picture, or null when it fails twice. */
const fetchFrame = (url: string, again = true) => new Promise<HTMLImageElement | null>(done => {
  const image = new Image();
  image.onload = () => done(image);
  image.onerror = () => { if (again) setTimeout(() => done(fetchFrame(url, false)), 1000); else done(null); };
  image.src = url;
});

/**
 * The two foldables stay in the middle of the window while the page scrolls on, and that scrolling opens them; back up, they close. The last frame is an ordinary picture;
 * the others load once the section is near, and people who asked for less motion only ever get the picture.
 */
function Unfold({ children }: { children: ReactNode }) {
  const calm = !!useReducedMotion();
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = track.current;
    const held = stage.current;
    const surface = canvas.current;
    if (calm || !node || !held || !surface) return;
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    let frames: HTMLImageElement[] = [];
    let gone = false;
    let shown = -1;
    let at: number | null = null;
    let ticking = 0;

    /** Closed until they are held in place, open a little before they are let go. */
    const wanted = () => {
      const from = parseFloat(getComputedStyle(held).top);
      const scrolled = (from - node.getBoundingClientRect().top) / (node.offsetHeight - held.offsetHeight);
      return Math.min(1, Math.max(0, (scrolled - .06) / .74)) * (FRAMES - 1);
    };
    const draw = () => {
      ticking = 0;
      if (!frames.length) return;
      const goal = wanted();
      // Follows the scroll with a little weight, so a mouse wheel's steps don't show.
      at = at == null ? goal : at + (goal - at) * .18;
      if (Math.abs(goal - at) < .05) at = goal;
      const index = Math.round(at);
      if (index !== shown) {
        shown = index;
        const image = frames[index];
        const pen = surface.getContext("2d");
        if (surface.width !== image.naturalWidth) { surface.width = image.naturalWidth; surface.height = image.naturalHeight; }
        pen?.clearRect(0, 0, surface.width, surface.height);
        pen?.drawImage(image, 0, 0);
      }
      if (at !== goal) ticking = requestAnimationFrame(draw);
    };
    const nudge = () => { if (!ticking) ticking = requestAnimationFrame(draw); };
    const load = async () => {
      const theme = dark.matches ? "dark" : "light";
      // Waits for the files only: decoding them all ahead takes 200 MB, and Chrome gives up on some when it is busy.
      const next = await Promise.all(Array.from({ length: FRAMES }, (_, i) => fetchFrame(src(`unfold-${String(i).padStart(2, "0")}`, theme))));
      if (gone || theme !== (dark.matches ? "dark" : "light")) return;
      // One that never came is stood in for by the one before it.
      const first = next.find(image => image != null);
      if (!first) return;
      let last = first;
      frames = next.map(image => (last = image ?? last));
      shown = -1;
      draw();
      setReady(true);
    };
    const near = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      near.disconnect();
      void load();
      dark.addEventListener("change", load);
    }, { rootMargin: "120% 0px" });
    near.observe(node);
    window.addEventListener("scroll", nudge, { passive: true });
    window.addEventListener("resize", nudge);
    return () => {
      gone = true;
      near.disconnect();
      cancelAnimationFrame(ticking);
      dark.removeEventListener("change", load);
      window.removeEventListener("scroll", nudge);
      window.removeEventListener("resize", nudge);
      setReady(false);
    };
  }, [calm]);

  return (
    <div className={styles.track} ref={track} data-calm={calm ? "" : undefined}>
      <div className={styles.stage} ref={stage}>
        <div className={styles.unfold} data-ready={ready ? "" : undefined}>
          <Render name={`unfold-${LAST}`} width={1900} height={817} alt="An iPhone Duo and a Galaxy Z Fold8 side by side, both open, with the inbox on the left half and an email on the right half" />
          <canvas ref={canvas} aria-hidden="true" />
        </div>
        {children}
      </div>
    </div>
  );
}

export function Mobile({ installers }: { installers?: Installers }) {
  const apk = installers?.android;
  return (
    <section id="mobile" className={site.section} aria-labelledby="mobile-title">
      <div className={[site.inner, styles.inner].join(" ")}>
        <header className={site.headerCentered}>
          <h2 id="mobile-title" className={site.title}>On Android now, iPhone next, and the ones that fold</h2>
          <p className={site.lead}>Open the phone and the email you were reading moves over beside your inbox. Close it and you're back to one screen, draft included.</p>
          <div className={styles.beta}>
            <a href={downloadFor(installers, "android")} download><ArrowDownToLine size={16} strokeWidth={1.75} aria-hidden="true" />Download the Android beta</a>
            <p>{apk ? `Version ${apk.version}, ${megabytes(apk.size)} .apk` : "An .apk file"} for Android 8 or newer</p>
          </div>
        </header>

        <Unfold>
          <div className={styles.pairText}>
            <div>
              <h3>iPhone Duo</h3>
              <p>Buttons run down the edge, under the clock, so mail gets the full height.</p>
            </div>
            <div>
              <h3>Galaxy Z Fold8 and Z Fold8 Ultra</h3>
              <p>List and email meet at the fold. The wide screen adds a side bar.</p>
            </div>
          </div>
        </Unfold>

        <div className={styles.row}>
          <Render name="half" width={1600} height={1109} alt="A Galaxy Z Fold8 Ultra half open on a table: the email stands upright and large Reply, Forward and Archive buttons lie flat" />
          <div className={site.header}>
            <h3 className={site.title}>Set it down half open</h3>
            <p className={site.lead}>The email stands up in front of you. Reply, archive and snooze become large buttons on the half that lies flat.</p>
          </div>
        </div>

        <div className={styles.row} data-flip="">
          <Render name="phones" width={1600} height={1477} alt="An iPhone showing the calendar beside an Android phone showing the inbox" />
          <div className={site.header}>
            <h3 className={site.title}>The same app on both</h3>
            <p className={site.lead}>Tabs and New email sit at the bottom, where your thumb is. Swipe a row to archive or snooze it. Mail, search and calendar work the same on iPhone and Android.</p>
          </div>
        </div>

        <div className={styles.desk}>
          <Render name="desk" width={1600} height={1160} alt="Slim Email on a monitor through Samsung DeX, with a keyboard in front and the phone it runs on beside it" />
          <div className={styles.deskText}>
            <div className={site.header}>
              <h3 className={site.title}>A desktop with Samsung DeX</h3>
              <p className={site.lead}>Connect your Galaxy to a monitor and Slim Email spreads out: right-click menus, buttons on hover, and panes you can resize.</p>
            </div>
            <div className={site.header}>
              <h3 className={site.title}>Full keyboard support</h3>
              <p className={site.lead}>Any phone, foldable or tablet with a keyboard gets the desktop app's shortcuts, and you can change them. <a href="#keyboard">Try them here</a></p>
            </div>
          </div>
        </div>
        <p className={styles.note}>iPhone is a trademark of Apple Inc. Galaxy, Galaxy Z Fold and Samsung DeX are trademarks of Samsung Electronics.</p>
      </div>
    </section>
  );
}
