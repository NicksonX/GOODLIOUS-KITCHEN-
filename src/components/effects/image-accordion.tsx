"use client";

import { motion } from "motion/react";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { occasions } from "@/config/catalog";
import { cn } from "@/lib/utils";
import { FoodImage } from "../ui";

/**
 * Image accordion: hover (or tap) one photo and it stretches open while the
 * others squeeze to make room. Vertical on phones.
 */
export function ImageAccordion() {
  const [active, setActive] = useState(0);
  return (
    <div className="flex h-[38rem] flex-col gap-2 md:h-[30rem] md:flex-row lg:h-[34rem]">
      {occasions.map((o, i) => {
        const on = i === active;
        return (
          <motion.div
            key={o.id}
            layout
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            animate={{ flexGrow: on ? 6 : 1 }}
            transition={{ type: "spring", stiffness: 180, damping: 26 }}
            className="group relative min-h-14 min-w-0 basis-0 cursor-pointer overflow-hidden rounded-[1.75rem] md:min-w-16"
          >
            <FoodImage id={o.photo} sizes="(min-width:768px) 60vw, 100vw" className="absolute inset-0" imgClassName={cn("transition-transform duration-[1.2s]", on ? "scale-100" : "scale-125")} />
            <div className={cn("absolute inset-0 transition-colors duration-500", on ? "bg-gradient-to-t from-ink/85 via-ink/20 to-transparent" : "bg-ink/45")} />
            {/* Collapsed label */}
            <span
              className={cn(
                "absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 whitespace-nowrap font-extrabold text-cream transition-opacity duration-300 md:-rotate-90",
                on ? "opacity-0" : "opacity-100",
              )}
            >
              {o.label}
            </span>
            {/* Expanded content */}
            <motion.div
              initial={false}
              animate={{ opacity: on ? 1 : 0, y: on ? 0 : 20 }}
              transition={{ delay: on ? 0.15 : 0, duration: 0.4 }}
              className="absolute inset-x-0 bottom-0 p-5 text-cream sm:p-7"
              aria-hidden={!on}
            >
              <p className="text-sm font-bold text-gold">0{i + 1}</p>
              <h3 className="display mt-1 text-3xl sm:text-4xl">{o.label}</h3>
              <p className="mt-2 max-w-sm text-cream/85">{o.line}</p>
              <Link
                href={`/catering/book?occasion=${o.id}`}
                tabIndex={on ? 0 : -1}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-cream px-4 py-2 text-sm font-extrabold text-ink transition hover:bg-white"
              >
                Plan this event <ArrowUpRight className="h-4 w-4" />
              </Link>
            </motion.div>
          </motion.div>
        );
      })}
    </div>
  );
}
