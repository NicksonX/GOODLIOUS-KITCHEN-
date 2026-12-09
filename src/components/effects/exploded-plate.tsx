"use client";

import { motion, useReducedMotion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/utils";
import { FoodImage } from "../ui";

type Part = { id: string; photo: string; label: string; note: string; angle: number; dist: number };

const parts: Part[] = [
  { id: "rice", photo: "party-rice-tray", label: "Smoky party jollof", note: "Long-grain rice, cooked down in tatashe, tomato and scotch bonnet until the bottom smokes.", angle: -150, dist: 1 },
  { id: "chicken", photo: "jollof-chicken-leg", label: "Grilled chicken", note: "Marinated overnight in ginger, garlic and suya spice, then flame-grilled.", angle: -35, dist: 1.05 },
  { id: "dodo", photo: "dodo", label: "Dodo", note: "Very ripe plantain, fried until the edges caramelise.", angle: 25, dist: 1 },
  { id: "sauce", photo: "peppered-beef", label: "Pepper sauce", note: "Ata dindin: fried pepper, onions and locust beans.", angle: 150, dist: 1 },
  { id: "drink", photo: "zobo-bottle", label: "Cold zobo", note: "Hibiscus, ginger and pineapple, chilled.", angle: 90, dist: 0.85 },
];

/**
 * Exploded view: as you scroll, the plate breaks apart into its labelled
 * parts, then everything comes back together.
 */
export function ExplodedPlate() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  // 0 → 0.45 explode, hold, 0.7 → 1 come back together.
  const spread = useTransform(scrollYProgress, [0, 0.1, 0.45, 0.65, 0.92, 1], [0, 0, 1, 1, 0, 0]);
  const plateScale = useTransform(spread, [0, 1], [1, 0.62]);
  const plateRotate = useTransform(scrollYProgress, [0, 1], [0, 140]);
  const headingY = useTransform(scrollYProgress, [0, 0.45], [0, -20]);

  if (reduce) return <StaticPlate />;

  return (
    <section ref={ref} className="relative h-[320vh]" aria-label="What's in a Goodlicious plate">
      <div className="sticky top-0 flex h-dvh flex-col items-center justify-center overflow-hidden">
        <motion.div style={{ y: headingY }} className="absolute top-[9vh] z-10 px-4 text-center">
          <p className="eyebrow">Inside the plate</p>
          <h2 className="headline mt-2 text-3xl sm:text-5xl">
            Every part, <span className="display italic text-red">made from scratch.</span>
          </h2>
        </motion.div>

        <div className="relative mt-10 aspect-square w-[min(78vw,30rem)]">
          <motion.div style={{ scale: plateScale, rotate: plateRotate }} className="absolute inset-0">
            <FoodImage id="jollof-grilled-chicken" sizes="480px" className="h-full w-full rounded-full shadow-[0_50px_90px_-30px_rgb(28_23_18/0.55)] ring-[12px] ring-white" />
          </motion.div>
          {parts.map((p) => (
            <ExplodedPart key={p.id} part={p} spread={spread} />
          ))}
        </div>

        <ProgressHint progress={scrollYProgress} />
      </div>
    </section>
  );
}

function ExplodedPart({ part, spread }: { part: Part; spread: MotionValue<number> }) {
  const rad = (part.angle * Math.PI) / 180;
  // Distances as a share of the plate size; wider on big screens via CSS var.
  const x = useTransform(spread, (s) => `calc(${Math.cos(rad) * part.dist * s} * var(--explode, 62vw))`);
  const y = useTransform(spread, (s) => `calc(${Math.sin(rad) * part.dist * s} * var(--explode, 62vw) * 0.62)`);
  const scale = useTransform(spread, [0, 1], [0.2, 1]);
  const opacity = useTransform(spread, [0, 0.25, 1], [0, 1, 1]);
  const labelOpacity = useTransform(spread, [0.55, 0.95], [0, 1]);
  const lineScale = useTransform(spread, [0.3, 1], [0, 1]);
  const left = Math.cos(rad) < -0.1;

  return (
    <motion.div className="absolute left-1/2 top-1/2 z-10 [--explode:44vw] lg:[--explode:28rem]" style={{ x, y, opacity }}>
      <div className="-translate-x-1/2 -translate-y-1/2">
        <motion.div style={{ scale }} className="relative">
          <FoodImage id={part.photo} sizes="160px" className="h-24 w-24 rounded-full shadow-lift ring-[6px] ring-white sm:h-32 sm:w-32 lg:h-36 lg:w-36" />
          <motion.div
            style={{ opacity: labelOpacity }}
            className={cn(
              "absolute top-1/2 w-44 -translate-y-1/2 sm:w-56",
              left ? "right-full mr-3 text-right" : "left-full ml-3",
              part.angle === 90 && "left-1/2 top-full ml-0 mt-3 -translate-x-1/2 translate-y-0 text-center",
            )}
          >
            <motion.span style={{ scaleX: lineScale }} className={cn("mb-2 block h-0.5 w-10 bg-red", left ? "ml-auto origin-right" : "origin-left", part.angle === 90 && "mx-auto")} />
            <p className="font-extrabold leading-tight">{part.label}</p>
            <p className="mt-1 hidden text-sm text-muted sm:block">{part.note}</p>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
}

function ProgressHint({ progress }: { progress: MotionValue<number> }) {
  const width = useTransform(progress, [0, 1], ["0%", "100%"]);
  return (
    <div className="absolute bottom-[7vh] h-1 w-40 overflow-hidden rounded-full bg-ink/10">
      <motion.div className="h-full rounded-full bg-red" style={{ width }} />
    </div>
  );
}

function StaticPlate() {
  return (
    <section className="wrap py-20">
      <h2 className="headline text-center text-3xl sm:text-5xl">Every part, made from scratch.</h2>
      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-5">
        {parts.map((p) => (
          <li key={p.id} className="text-center">
            <FoodImage id={p.photo} sizes="144px" className="mx-auto h-36 w-36 rounded-full" />
            <p className="mt-3 font-extrabold">{p.label}</p>
            <p className="text-sm text-muted">{p.note}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
