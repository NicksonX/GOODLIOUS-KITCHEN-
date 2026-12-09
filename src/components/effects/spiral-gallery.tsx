"use client";

import { useAnimationFrame, useMotionValue, useReducedMotion, useScroll, useVelocity, motion, useTransform, type MotionValue } from "motion/react";
import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { FoodImage } from "../ui";

const ring = ["party-rice-tray", "small-chops-tray", "suya-grill", "egusi-red-bowl", "chapman-glass", "plantain-chafing", "peppered-chicken", "puff-puff-bowl", "grilled-fish-dodo", "fried-rice-chicken", "zobo-bottle", "asun"];

/**
 * Spiral gallery: instead of a grid, the dishes slowly orbit the headline in
 * 3D. Scrolling speeds the orbit up.
 */
const noop = () => () => {};

export function SpiralGallery({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const angle = useMotionValue(0);
  const { scrollY } = useScroll();
  const velocity = useVelocity(scrollY);
  // Orbit positions depend on time, so draw them only in the browser (avoids a hydration mismatch).
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  useAnimationFrame((_, delta) => {
    if (reduce) return;
    const boost = Math.min(6, Math.abs(velocity.get()) / 400);
    angle.set(angle.get() + (delta / 1000) * (8 + boost * 18));
  });

  return (
    <div ref={ref} className="relative flex h-[42rem] items-center justify-center overflow-hidden lg:h-[48rem]">
      {mounted && ring.map((id, i) => (
        <Orbiter key={id} id={id} index={i} count={ring.length} angle={angle} />
      ))}
      <div className="relative z-[90] mx-auto max-w-2xl rounded-[2rem] bg-cream/70 px-6 py-8 text-center backdrop-blur-md">{children}</div>
    </div>
  );
}

function Orbiter({ id, index, count, angle }: { id: string; index: number; count: number; angle: MotionValue<number> }) {
  const base = (index / count) * 360;
  const tier = index % 3; // three spiral rungs at different heights
  const t = useTransform(angle, (a) => ((a + base) * Math.PI) / 180);
  const x = useTransform(t, (r) => `calc(${Math.cos(r)} * var(--rx))`);
  const y = useTransform(t, (r) => `calc(${Math.sin(r) * 0.32 + (tier - 1) * 0.42} * var(--ry))`);
  const depth = useTransform(t, (r) => Math.sin(r)); // -1 back, 1 front
  const scale = useTransform(depth, [-1, 1], [0.55, 1.1]);
  const zIndex = useTransform(depth, (d) => Math.round((d + 1) * 40));
  const opacity = useTransform(depth, [-1, 0, 1], [0.35, 0.8, 1]);
  const blur = useTransform(depth, [-1, -0.2, 1], ["blur(3px)", "blur(0px)", "blur(0px)"]);
  return (
    <motion.div
      className="absolute left-1/2 top-1/2 [--rx:44vw] [--ry:26rem] lg:[--rx:34rem] lg:[--ry:30rem]"
      style={{ x, y, scale, zIndex, opacity, filter: blur }}
    >
      <div className="-translate-x-1/2 -translate-y-1/2">
        <FoodImage id={id} sizes="200px" className="h-28 w-28 rounded-[1.75rem] shadow-lift ring-4 ring-white sm:h-36 sm:w-36 lg:h-44 lg:w-44" />
      </div>
    </motion.div>
  );
}
