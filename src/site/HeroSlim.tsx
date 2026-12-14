import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { motionTokens } from "@/components/arc/lib/motion-tokens";
import { ActionLink } from "@/components/arc/blocks/hero-section/hero-content";
import type { HeroAction } from "@/components/arc/blocks/hero-section/hero-content";
import { HeroMesh } from "@/components/arc/blocks/hero-section/hero-mesh";
import type { HeroMeshPoint } from "@/components/arc/blocks/hero-section/hero-mesh";
import { heroGroup, heroRise } from "@/components/arc/blocks/hero-section/hero-motion";
import shell from "@/components/arc/blocks/hero-section/hero-section.module.css";
import lumen from "@/components/arc/blocks/hero-section/hero-lumen.module.css";
import own from "./hero.module.css";

/** Soft light across the screen: cool tints at the top, a warm one low behind the window. */
const MESH: HeroMeshPoint[] = [
  { x: .1, y: .92, spread: .7 },
  { x: .92, y: .86, spread: .66 },
  { x: .14, y: .08, spread: .64 },
  { x: .86, y: .04, spread: .6 },
  { x: .5, y: .38, spread: .46 },
];

const number = new Intl.NumberFormat("en-US");

export interface HeroSlimProps {
  announcement: { label: string; href: string };
  primaryAction: HeroAction;
  secondaryAction: HeroAction;
  downloads: number;
}

/**
 * One full screen: the headline over a drifting mesh, and the real app rising from the bottom edge. The window settles from a
 * tilt as it enters and runs off the bottom of the screen into a fade.
 */
export function HeroSlim({ announcement, primaryAction, secondaryAction, downloads }: HeroSlimProps) {
  const calm = !!useReducedMotion();
  return (
    <MotionConfig reducedMotion="user">
      <section className={[shell.hero, shell.screen, lumen.hero, own.hero].join(" ")}>
        <HeroMesh className={lumen.mesh} points={MESH} grain={.18} speed={.55} />
        <motion.div className={lumen.copy} variants={heroGroup} initial="hidden" animate="shown">
          <motion.a variants={heroRise} className={own.announcement} href={announcement.href}>
            <span className={own.dot} aria-hidden="true" />
            {announcement.label}
            <ArrowRight size={14} strokeWidth={1.75} aria-hidden="true" />
          </motion.a>
          <motion.h1 variants={heroRise} className={[shell.title, lumen.title, own.title].join(" ")}>Email that keeps up with you</motion.h1>
          <motion.p variants={heroRise} className={[shell.description, lumen.description].join(" ")}>
            A fast, keyboard-first mail app for Mac, Windows and Linux. Your whole mailbox lives on your computer, so everything opens instantly and search finds what you meant.
          </motion.p>
          <motion.div variants={heroRise} className={lumen.actions}>
            <ActionLink action={primaryAction} kind="primary" />
            <ActionLink action={secondaryAction} kind="secondary" />
          </motion.div>
          <motion.p variants={heroRise} className={lumen.fine}>
            {number.format(downloads)} downloads. Free and open source, no account, no telemetry.
          </motion.p>
        </motion.div>

        <motion.div
          className={lumen.stage}
          initial={{ opacity: 0, y: 56 }}
          animate={{ opacity: 1, y: 0 }}
          // motion: page-load hero stage reveal, a one-off entrance timeline.
          transition={calm ? { duration: motionTokens.duration.standard } : { duration: 1.1, ease: [...motionTokens.ease.enter], delay: .32 }}
        >
          <div className={lumen.glow} aria-hidden="true" />
          <div className={lumen.perspective}>
            <motion.div
              className={[lumen.tilt, own.tilt].join(" ")}
              initial={{ rotateX: 22, scale: .94 }}
              animate={{ rotateX: 0, scale: 1 }}
              // motion: the screen tilts flat as part of the hero entrance timeline.
              transition={{ duration: 1.5, ease: [...motionTokens.ease.enter], delay: .36 }}
            >
              <picture className={[lumen.window, own.window].join(" ")}>
                <source media="(prefers-color-scheme: dark)" srcSet="/screens/inbox-dark.webp" />
                <img src="/screens/inbox-light.webp" alt="Slim.email's inbox: tabs with unread counts, a calm list of mail and a command bar" width={2400} height={1500} fetchPriority="high" />
              </picture>
            </motion.div>
          </div>
        </motion.div>
      </section>
    </MotionConfig>
  );
}
