"use client";

import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "motion/react";
import { ArrowRight, Bike, ChefHat, ChevronsLeftRight, Clock, LocateFixed, MapPin, Star, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { setLocation, toast, ui, useLocation } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { deliveryQuote } from "@/lib/pricing";
import { accuracyNote, useLocate } from "@/lib/use-locate";
import { cn } from "@/lib/utils";
import { buttonClass, FoodImage } from "../ui";
import { DepthImage } from "./depth-image";

/**
 * Before/after hero: two complete heroes, food delivery and event catering,
 * with a divider you drag across to swap between them.
 */
export function BeforeAfterHero() {
  const box = useRef<HTMLDivElement>(null);
  const pos = useMotionValue(56); // percent from the left
  const reduce = useReducedMotion();
  const clip = useTransform(pos, (v) => `inset(0 ${100 - v}% 0 0)`);
  const handleLeft = useTransform(pos, (v) => `${v}%`);
  const [side, setSide] = useState<"food" | "events">("food");
  const dragging = useRef(false);

  useMotionValueEvent(pos, "change", (v) => setSide(v >= 50 ? "food" : "events"));

  // A little nudge on load so people see it moves.
  useEffect(() => {
    if (reduce) return;
    const seq = async () => {
      await new Promise((r) => setTimeout(r, 1200));
      await animate(pos, 44, { duration: 0.7, ease: [0.65, 0, 0.35, 1] });
      await animate(pos, 62, { duration: 0.8, ease: [0.65, 0, 0.35, 1] });
      await animate(pos, 56, { duration: 0.5, ease: [0.65, 0, 0.35, 1] });
    };
    seq();
  }, [pos, reduce]);

  function setFromClient(x: number) {
    const r = box.current!.getBoundingClientRect();
    pos.set(Math.min(96, Math.max(4, ((x - r.left) / r.width) * 100)));
  }

  return (
    <div
      ref={box}
      className="relative h-[min(86vh,46rem)] min-h-[38rem] select-none overflow-hidden rounded-[2.5rem] bg-green shadow-lift"
      onPointerMove={(e) => dragging.current && setFromClient(e.clientX)}
      onPointerUp={() => (dragging.current = false)}
      onPointerLeave={() => (dragging.current = false)}
    >
      {/* Catering hero (underneath) */}
      <div className="absolute inset-0 text-cream">
        <FoodImage id="buffet-service" sizes="(min-width: 1280px) 1280px, 100vw" priority className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-l from-green via-green/85 to-green/20" />
        <div className="relative flex h-full items-center justify-end">
          <div className="w-[44%] max-w-xl pr-12 xl:pr-16">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold backdrop-blur">
              <ChefHat className="h-4 w-4 text-gold" /> Event catering
            </p>
            <h1 className="display text-6xl xl:text-7xl">
              Owambe? <br />
              <em className="text-gold">We go cook.</em>
            </h1>
            <p className="mt-5 max-w-md text-lg text-cream/80">Weddings, JW assemblies and conventions, office lunches and burials, from 20 to 2,000 guests. Pick your menu, see the price, book in minutes.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/catering/book" className={buttonClass("primary", "lg")}>
                Plan my event <ArrowRight className="h-5 w-5" />
              </Link>
              <Link href="/catering#packages" className={buttonClass("white", "lg", "!bg-white/10 !text-cream !shadow-none backdrop-blur hover:!bg-white/20")}>
                See packages
              </Link>
            </div>
            <div className="mt-8 flex gap-6 text-sm text-cream/75">
              <span className="flex items-center gap-2">
                <Users className="h-4 w-4 text-gold" /> 20 – 2,000 guests
              </span>
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-gold" /> Quote in 24 hours
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Food delivery hero (on top, clipped) */}
      <motion.div className="absolute inset-0 bg-cream-100" style={{ clipPath: clip }}>
        <div aria-hidden className="dots absolute inset-0 text-red/[0.07]" />
        <div className="relative flex h-full items-center">
          <div className="relative z-10 w-[52%] max-w-2xl pl-10 xl:w-[48%] xl:pl-16">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm font-bold shadow-card">
              <Bike className="h-4 w-4 text-red" /> Food delivery in Port Harcourt
            </p>
            <h1 className="display text-6xl text-ink xl:text-[5.25rem]">
              Hungry? <br />
              <em className="text-red">Jollof</em> dey for you.
            </h1>
            <p className="mt-5 max-w-md text-lg text-muted">Smoky jollof, fried rice, suya, egusi and small chops, cooked fresh and at your door in about 40 minutes.</p>
            <HeroAddress />
          </div>
          <div className="absolute right-[-18%] top-1/2 aspect-square h-[88%] -translate-y-1/2 xl:right-[-6%] xl:h-[118%]">
            <div className="absolute inset-[6%] rounded-full bg-red/10" />
            <motion.div initial={{ rotate: -20, scale: 0.85, opacity: 0 }} animate={{ rotate: 0, scale: 1, opacity: 1 }} transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-[10%]">
              <DepthImage id="jollof-grilled-chicken" round className="h-full w-full shadow-[0_40px_80px_-30px_rgb(28_23_18/0.6)] ring-[14px] ring-white" />
            </motion.div>
            <FloatChip className="left-[2%] top-[22%]" delay={0.6}>
              <Star className="h-4 w-4 fill-gold text-gold" /> Most ordered
            </FloatChip>
            <FloatChip className="bottom-[20%] left-[0%]" delay={0.8} r="-4deg">
              <Clock className="h-4 w-4 text-red" /> 25 – 40 min
            </FloatChip>
          </div>
        </div>
      </motion.div>

      {/* Divider */}
      <motion.div className="absolute inset-y-0 z-20 w-0" style={{ left: handleLeft }}>
        <div className="absolute inset-y-0 -left-px w-0.5 bg-white/90 shadow-[0_0_20px_rgb(0_0_0/0.3)]" />
        <button
          type="button"
          role="slider"
          aria-label="Drag to switch between food delivery and event catering"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(pos.get())}
          aria-valuetext={side === "food" ? "Showing food delivery" : "Showing event catering"}
          onPointerDown={(e) => {
            dragging.current = true;
            (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => dragging.current && setFromClient(e.clientX)}
          onPointerUp={() => (dragging.current = false)}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") pos.set(Math.max(4, pos.get() - 6));
            if (e.key === "ArrowRight") pos.set(Math.min(96, pos.get() + 6));
          }}
          className="absolute left-1/2 top-1/2 grid h-16 w-16 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize touch-none place-items-center rounded-full bg-white text-ink shadow-lift ring-4 ring-white/40 transition-transform hover:scale-110 active:scale-95"
        >
          <ChevronsLeftRight className="h-7 w-7" />
        </button>
        <div className="absolute left-1/2 top-[calc(50%+3rem)] -translate-x-1/2 whitespace-nowrap rounded-full bg-ink/80 px-3 py-1 text-xs font-bold text-cream backdrop-blur">Drag me</div>
      </motion.div>

      {/* Quick-switch labels */}
      <div className="absolute bottom-5 left-1/2 z-30 flex -translate-x-1/2 gap-1 rounded-full bg-white/90 p-1 shadow-card backdrop-blur">
        {(["food", "events"] as const).map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => animate(pos, s === "food" ? 92 : 8, { duration: 0.8, ease: [0.16, 1, 0.3, 1] })}
            className={cn("relative rounded-full px-4 py-2 text-sm font-extrabold transition", side === s ? "text-cream" : "text-ink")}
          >
            {side === s && <motion.span layoutId="ba-pill" className={cn("absolute inset-0 rounded-full", s === "food" ? "bg-red" : "bg-green")} />}
            <span className="relative">{s === "food" ? "Order food" : "Book an event"}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function FloatChip({ children, className, delay = 0, r = "3deg" }: { children: React.ReactNode; className?: string; delay?: number; r?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20, scale: 0.8 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ delay, type: "spring", stiffness: 260, damping: 18 }}
      className={cn("absolute z-10", className)}
    >
      <div className="flex animate-float items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 text-sm font-extrabold shadow-lift" style={{ ["--r" as string]: r }}>
        {children}
      </div>
    </motion.div>
  );
}

/** Address bar in the hero, like the delivery apps: type or tap to locate. */
export function HeroAddress({ dark }: { dark?: boolean }) {
  const { current } = useLocation();
  const { locate, busy, status, error } = useLocate();
  const [note, setNote] = useState<string | null>(null);
  async function onLocate() {
    setNote(null);
    const l = await locate();
    if (!l) return;
    setLocation({ line: l.line, lat: l.lat, lng: l.lng, source: "gps" });
    setNote(accuracyNote(l));
    const q = deliveryQuote({ lat: l.lat, lng: l.lng });
    if (q && !q.ok) toast({ title: "We can't deliver there yet", body: q.reason, tone: "bad" });
    else if (q) toast({ title: `Delivering to ${l.line.split(",")[0]}`, body: `${formatNaira(q.feeKobo)} delivery · about ${q.etaMins} min`, tone: "good" });
  }
  return (
    <div className="mt-8 max-w-lg">
      <div className={cn("flex items-center gap-2 rounded-full p-2 shadow-lift", dark ? "bg-white/10 backdrop-blur" : "bg-white")}>
        <button type="button" onClick={ui.openLocation} className="flex min-w-0 flex-1 items-center gap-3 pl-3 text-left">
          <MapPin className="h-5 w-5 shrink-0 text-red" />
          <span className={cn("truncate", status || current ? "font-bold text-ink" : "text-muted")}>{status ?? (current ? current.line : "Enter your delivery address")}</span>
        </button>
        <button
          type="button"
          onClick={onLocate}
          disabled={busy}
          aria-label="Use my current location"
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-cream-100 text-green transition hover:bg-green-soft disabled:opacity-70"
        >
          <LocateFixed className={cn("h-5 w-5", busy && "animate-spin")} />
        </button>
        <Link href="/menu" className={buttonClass("primary", "md", "shrink-0 !h-11")}>
          Order now
        </Link>
      </div>
      <div aria-live="polite">
        {error && <p className="mt-2 pl-4 text-sm font-semibold text-red-700">{error}</p>}
        {!error && note && <p className="mt-2 pl-4 text-sm font-semibold text-muted">{note}</p>}
      </div>
    </div>
  );
}
