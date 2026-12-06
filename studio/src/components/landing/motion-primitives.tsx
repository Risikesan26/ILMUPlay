"use client";

import { motion, useScroll, useSpring, useTransform } from "framer-motion";
import { ReactNode, useRef } from "react";

// ---------------------------------------------------------------------------
// Shared motion primitives for the landing page. All respect reduced-motion
// via explicit reducedMotion props plus Framer Motion's global config.
// ---------------------------------------------------------------------------

export const easeOutExpo = [0.16, 1, 0.3, 1] as const;

/** Fade-and-rise entrance used across section headings. */
export function RiseIn({
  children,
  delay = 0,
  className,
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 26 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.65, delay, ease: easeOutExpo }}
    >
      {children}
    </motion.div>
  );
}

/** Razor-thin spring-smoothed reading progress bar across the top edge. */
export function ScrollProgressBar({
  reducedMotion,
}: {
  reducedMotion: boolean;
}) {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 26,
    restDelta: 0.001,
  });

  if (reducedMotion) return null;

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[2.5px] origin-left bg-gradient-to-r from-[#FFC93C] via-[#F4711C] to-[#2BBFA3] shadow-[0_0_12px_rgba(255,201,60,0.45)]"
    />
  );
}

/**
 * Spring-damped scroll-linked reveal stage.
 * Smoothly glides upward and scales into crisp focus as the user scrolls
 * the element into the viewport, then locks cleanly at rest (y=0, scale=1)
 * so interactive elements inside never jitter while used.
 */
export function ScrollStage({
  children,
  className,
  offsetY = 48,
  fromScale = 0.95,
  fromOpacity = 0.65,
  reducedMotion = false,
}: {
  children: ReactNode;
  className?: string;
  offsetY?: number;
  fromScale?: number;
  fromOpacity?: number;
  reducedMotion?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 98%", "start 74%"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 115,
    damping: 24,
    mass: 0.35,
  });
  const y = useTransform(smooth, [0, 1], [offsetY, 0]);
  const scale = useTransform(smooth, [0, 1], [fromScale, 1]);
  const opacity = useTransform(smooth, [0, 1], [fromOpacity, 1]);

  if (reducedMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={{ y, scale, opacity }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
