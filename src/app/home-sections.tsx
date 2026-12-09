"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bike, ChefHat, CookingPot, CupSoda, Drumstick, Flame, Soup, Sunrise, UtensilsCrossed, Cookie } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { categories, menuItems } from "@/config/catalog";
import { FoodCard } from "@/components/food-card";
import { Reveal, TiltCard } from "@/components/motion";
import { HeroAddress } from "@/components/effects/before-after-hero";
import { buttonClass, FoodImage } from "@/components/ui";
import { cn } from "@/lib/utils";

export const categoryIcon: Record<string, typeof Soup> = {
  rice: CookingPot,
  swallow: Soup,
  grills: Drumstick,
  pasta: UtensilsCrossed,
  snacks: Cookie,
  breakfast: Sunrise,
  drinks: CupSoda,
};

const categoryPhoto: Record<string, string> = {
  rice: "jollof-abuja",
  swallow: "egusi-red-bowl",
  grills: "suya-grill",
  pasta: "jollof-spaghetti",
  snacks: "small-chops-tray",
  breakfast: "akara-box",
  drinks: "zobo-bottle",
};

/* ------------------------------ Mobile hero ----------------------------- */

export function MobileHero() {
  const [mode, setMode] = useState<"food" | "events">("food");
  return (
    <div className="relative overflow-hidden rounded-[2rem] lg:hidden">
      <div className="mb-3 flex gap-1 rounded-full bg-white p-1 shadow-card">
        {(["food", "events"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)} className={cn("relative flex-1 rounded-full py-2.5 text-sm font-extrabold", mode === m ? "text-cream" : "text-ink")}>
            {mode === m && <motion.span layoutId="m-hero" className={cn("absolute inset-0 rounded-full", m === "food" ? "bg-red" : "bg-green")} />}
            <span className="relative">{m === "food" ? "Order food" : "Book an event"}</span>
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait" initial={false}>
        {mode === "food" ? (
          <motion.div key="food" initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 30 }} className="rounded-[2rem] bg-cream-100 p-5 pb-0">
            <h1 className="display text-[2.9rem] text-ink">
              Hungry? <em className="text-red">Jollof</em> dey for you.
            </h1>
            <p className="mt-3 text-muted">Hot Nigerian food, at your door in about 40 minutes.</p>
            <HeroAddress />
            <div className="relative mx-auto mt-6 aspect-square w-[85%] translate-y-[12%]">
              <FoodImage id="jollof-grilled-chicken" sizes="90vw" priority className="h-full w-full rounded-full ring-[10px] ring-white" />
            </div>
          </motion.div>
        ) : (
          <motion.div key="events" initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="relative overflow-hidden rounded-[2rem] bg-green p-5 text-cream">
            <FoodImage id="buffet-service" sizes="100vw" className="absolute inset-0 opacity-35" />
            <div className="relative">
              <h1 className="display text-[2.9rem]">
                Owambe? <em className="text-gold">We go cook.</em>
              </h1>
              <p className="mt-3 text-cream/80">Weddings, JW assemblies and conventions, office events. 20 to 2,000 guests. See your price as you build the menu.</p>
              <Link href="/catering/book" className={buttonClass("primary", "lg", "mt-6 w-full")}>
                Plan my event <ArrowRight className="h-5 w-5" />
              </Link>
              <Link href="/catering" className="mt-3 block text-center font-bold text-cream/85 underline">
                See packages and prices
              </Link>
              <div className="h-40" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ----------------------------- Categories ----------------------------- */

export function CategoryBubbles() {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-2 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-7 lg:gap-6 lg:overflow-visible lg:px-0">
      {categories.map((c, i) => {
        const Icon = categoryIcon[c.id] ?? CookingPot;
        return (
          <Reveal key={c.id} delay={i * 0.05} className="snap-start">
            <Link href={`/menu#${c.id}`} className="group flex w-24 flex-col items-center text-center lg:w-auto">
              <span className="relative block aspect-square w-24 lg:w-full lg:max-w-36">
                <span className="absolute inset-0 rounded-full bg-cream-200 transition-transform duration-500 group-hover:scale-105" />
                <FoodImage id={categoryPhoto[c.id]} sizes="144px" className="absolute inset-[6%] rounded-full transition-transform duration-500 group-hover:rotate-6 group-hover:scale-105" />
                <span className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-white text-red shadow-card transition group-hover:bg-red group-hover:text-white">
                  <Icon className="h-4 w-4" />
                </span>
              </span>
              <span className="mt-3 text-sm font-extrabold leading-tight">{c.name}</span>
              <span className="mt-0.5 hidden text-xs text-muted lg:block">{c.blurb}</span>
            </Link>
          </Reveal>
        );
      })}
    </div>
  );
}

/* ------------------------------- Banners ------------------------------ */

const banners = [
  { title: "Desk lunch, sorted.", body: "Office lunch packs from ₦3,500. Order by 11am for a noon drop.", photo: "takeaway-pack", href: "/menu#rice", cta: "Order lunch", bg: "bg-green text-cream", accent: "text-gold" },
  { title: "Fresh off the coals.", body: "Beef suya, asun and peppered chicken, grilled to order.", photo: "suya-grill", href: "/menu#grills", cta: "Get grills", bg: "bg-red text-white", accent: "text-gold" },
  { title: "Party trays, any day.", body: "Jollof trays, small chops and asun for 25 to 50 people.", photo: "party-rice-tray", href: "/catering/book?occasion=house-party", cta: "Order trays", bg: "bg-gold text-ink", accent: "text-red" },
];

export function PromoBanners() {
  return (
    <div className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
      {banners.map((b, i) => (
        <Reveal key={b.title} delay={i * 0.08} className="w-[85%] shrink-0 snap-center sm:w-[60%] lg:w-auto">
          <TiltCard max={7} className="group h-full">
            <Link href={b.href} className={cn("relative flex h-56 overflow-hidden rounded-[2rem] p-6 sm:h-60", b.bg)}>
              <div aria-hidden className="dots absolute inset-0 opacity-10" />
              <div className="relative z-10 flex w-[58%] flex-col">
                <h3 className="display text-[1.75rem] leading-[1]">{b.title}</h3>
                <p className="mt-2 text-sm opacity-85">{b.body}</p>
                <span className={cn("mt-auto inline-flex items-center gap-1 font-extrabold", b.accent)}>
                  {b.cta} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                </span>
              </div>
              <div className="absolute -right-10 top-1/2 aspect-square h-[115%] -translate-y-1/2 transition-transform duration-700 group-hover:-rotate-12 group-hover:scale-105">
                <FoodImage id={b.photo} sizes="260px" className="h-full w-full rounded-full ring-8 ring-white/25" />
              </div>
            </Link>
          </TiltCard>
        </Reveal>
      ))}
    </div>
  );
}

/* ------------------------------ Popular ------------------------------- */

export function PopularRow() {
  const items = menuItems.filter((i) => i.tags.includes("popular")).slice(0, 8);
  return (
    <div className="no-scrollbar -mx-4 flex snap-x gap-4 overflow-x-auto px-4 pb-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:grid lg:grid-cols-4 lg:gap-6 lg:overflow-visible lg:px-0">
      {items.map((item, i) => (
        <Reveal key={item.id} delay={(i % 4) * 0.06} className="w-[70%] shrink-0 snap-start sm:w-[42%] lg:w-auto">
          <FoodCard item={item} />
        </Reveal>
      ))}
    </div>
  );
}

/* ---------------------------- How it works ---------------------------- */

const steps = [
  { icon: UtensilsCrossed, title: "Pick your food", body: "Tap + to add. Choose your protein, extras and how hot." },
  { icon: Flame, title: "We cook it fresh", body: "Nothing sits under a lamp. Your order starts when you place it." },
  { icon: Bike, title: "Track it to your door", body: "Live status from the pot to your gate, with a rider who calls." },
];

export function HowItWorks() {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {steps.map((s, i) => (
        <Reveal key={s.title} as="li" delay={i * 0.1} className="relative rounded-[2rem] bg-white p-7 shadow-card">
          <span className="absolute right-6 top-5 display text-6xl text-cream-200">{i + 1}</span>
          <motion.span whileHover={{ rotate: -10, scale: 1.1 }} className="relative grid h-14 w-14 place-items-center rounded-2xl bg-red-soft text-red">
            <s.icon className="h-6 w-6" />
          </motion.span>
          <h3 className="relative mt-5 text-xl font-extrabold">{s.title}</h3>
          <p className="relative mt-1.5 text-muted">{s.body}</p>
        </Reveal>
      ))}
    </ol>
  );
}

export function CateringTeaserStats() {
  return (
    <div className="grid grid-cols-3 gap-3 text-center">
      {[
        ["20 – 2k", "guests"],
        ["50%", "deposit to book"],
        ["24 h", "to get a quote"],
      ].map(([a, b]) => (
        <div key={b} className="rounded-2xl bg-white/8 p-4">
          <p className="display text-3xl text-gold">{a}</p>
          <p className="mt-1 text-sm text-cream/75">{b}</p>
        </div>
      ))}
    </div>
  );
}

export function ChefBadge() {
  return (
    <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold">
      <ChefHat className="h-4 w-4 text-gold" /> Event catering
    </span>
  );
}
