"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useTransform } from "motion/react";
import { useId, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { FoodImage } from "../ui";

/**
 * Liquid distortion: as you scroll past, the photo ripples and melts down into
 * the next section. SVG turbulence drives the displacement; the scroll
 * position sets how strong it is.
 */
export function LiquidImage({ id, children, className, meltInto = "var(--color-cream)" }: { id: string; children?: ReactNode; className?: string; meltInto?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const disp = useRef<SVGFEDisplacementMapElement>(null);
  const turb = useRef<SVGFETurbulenceElement>(null);
  const fid = useId().replace(/:/g, "");
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const melt = useTransform(scrollYProgress, [0.45, 0.95], [0, 1]);
  const meltHeight = useTransform(melt, [0, 1], ["0%", "70%"]);
  const imgY = useTransform(scrollYProgress, [0, 1], ["-8%", "8%"]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    if (reduce) return;
    const m = Math.max(0, (p - 0.4) / 0.6);
    disp.current?.setAttribute("scale", String(4 + m * 90));
    turb.current?.setAttribute("baseFrequency", `${0.006 + m * 0.01} ${0.02 + m * 0.05}`);
    turb.current?.setAttribute("seed", String(Math.round(p * 40)));
  });

  return (
    <div ref={ref} className={cn("relative overflow-hidden", className)}>
      <svg aria-hidden className="absolute h-0 w-0">
        <filter id={fid} x="-10%" y="-10%" width="120%" height="130%">
          <feTurbulence ref={turb} type="fractalNoise" baseFrequency="0.006 0.02" numOctaves={2} seed={1} />
          <feDisplacementMap ref={disp} in="SourceGraphic" scale={4} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </svg>
      <motion.div className="absolute inset-[-8%]" style={{ y: imgY, filter: reduce ? undefined : `url(#${fid})` }}>
        <FoodImage id={id} sizes="100vw" className="h-full w-full" />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-r from-ink/80 via-ink/45 to-transparent" />
      <motion.div aria-hidden className="absolute inset-x-0 bottom-0" style={{ height: meltHeight, background: `linear-gradient(to bottom, transparent, ${meltInto} 85%)` }} />
      <div className="relative">{children}</div>
    </div>
  );
}
