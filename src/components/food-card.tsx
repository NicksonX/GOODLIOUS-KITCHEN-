"use client";

import { motion } from "motion/react";
import { Clock, Flame, Leaf, Sparkles, Star } from "lucide-react";
import type { MenuItem, Tag as TagT } from "@/config/catalog";
import { cart, toast, ui, useItemQty } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { basePrice, defaultChoices, isAvailable } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { QtyStepper, TiltCard } from "./motion";
import { useApp } from "./providers";
import { FoodImage, Tag } from "./ui";

const tagMeta: Record<TagT, { label: string; className: string; icon?: typeof Flame }> = {
  popular: { label: "Popular", className: "bg-gold text-ink", icon: Star },
  spicy: { label: "Spicy", className: "bg-red text-white", icon: Flame },
  new: { label: "New", className: "bg-green text-cream", icon: Sparkles },
  chef: { label: "Chef's pick", className: "bg-ink text-cream" },
  veg: { label: "Veggie", className: "bg-green-soft text-green-600", icon: Leaf },
  value: { label: "Good value", className: "bg-white text-ink" },
};

export function FoodTags({ tags, limit = 2 }: { tags: TagT[]; limit?: number }) {
  return (
    <>
      {tags.slice(0, limit).map((t) => {
        const m = tagMeta[t];
        const Icon = m.icon;
        return (
          <Tag key={t} className={cn("shadow-sm", m.className)}>
            {Icon && <Icon className="h-3 w-3" />}
            {m.label}
          </Tag>
        );
      })}
    </>
  );
}

export function useQuickAdd(item: MenuItem) {
  const { overrides, accepting } = useApp();
  const qty = useItemQty(item.id);
  const available = isAvailable(item.id, overrides) && accepting;
  const hasChoices = item.groups.length > 0;
  function change(next: number) {
    if (!available) return;
    if (next > qty && qty === 0 && hasChoices) return ui.openItem(item.id);
    cart.stepItem(item.id, next - qty, defaultChoices(item));
    if (next > qty && qty === 0) toast({ title: "Added to your cart", body: item.name, photo: item.photo, tone: "good" });
  }
  return { qty, available, change, price: basePrice(item, overrides) };
}

export function FoodCard({ item, priority, className }: { item: MenuItem; priority?: boolean; className?: string }) {
  const { qty, available, change, price } = useQuickAdd(item);
  return (
    <TiltCard max={6} className={cn("group h-full", className)}>
      <motion.article
        whileHover={{ y: -4 }}
        transition={{ type: "spring", stiffness: 300, damping: 22 }}
        className={cn("card flex h-full cursor-pointer flex-col overflow-hidden transition-shadow hover:shadow-lift", !available && "opacity-70")}
        onClick={() => ui.openItem(item.id)}
      >
        <div className="relative">
          <FoodImage
            id={item.photo}
            sizes="(min-width:1280px) 300px, (min-width:768px) 33vw, 50vw"
            priority={priority}
            className="aspect-[4/3]"
            imgClassName="transition-transform duration-700 ease-out group-hover:scale-110"
          />
          <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1">
            <FoodTags tags={item.tags} />
          </div>
          {!available && (
            <div className="absolute inset-0 grid place-items-center bg-ink/45">
              <span className="rounded-full bg-white px-3 py-1 text-xs font-extrabold">Sold out</span>
            </div>
          )}
          <div className="absolute bottom-2.5 right-2.5" style={{ transform: "translateZ(30px)" }}>
            {available && <QtyStepper qty={qty} onChange={change} label={item.name} />}
          </div>
        </div>
        <div className="flex flex-1 flex-col p-3.5 sm:p-4">
          <h3 className="line-clamp-1 text-[0.98rem] font-extrabold leading-tight sm:text-base">{item.name}</h3>
          <p className="mt-1 line-clamp-2 text-[0.82rem] leading-snug text-muted sm:text-sm">{item.description}</p>
          <div className="mt-auto flex items-center justify-between pt-3">
            <span className="text-base font-extrabold text-ink">{formatNaira(price)}</span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted">
              <Clock className="h-3.5 w-3.5" />
              {item.prepMins} min
            </span>
          </div>
        </div>
      </motion.article>
    </TiltCard>
  );
}

/** Horizontal row card used on the menu page on phones and in search. */
export function FoodRow({ item }: { item: MenuItem }) {
  const { qty, available, change, price } = useQuickAdd(item);
  return (
    <article
      className={cn("flex cursor-pointer gap-3 rounded-3xl bg-white p-3 shadow-card transition active:scale-[0.99]", !available && "opacity-60")}
      onClick={() => ui.openItem(item.id)}
    >
      <div className="min-w-0 flex-1 py-1">
        <div className="mb-1 flex gap-1">
          <FoodTags tags={item.tags} limit={1} />
        </div>
        <h3 className="line-clamp-1 font-extrabold">{item.name}</h3>
        <p className="mt-0.5 line-clamp-2 text-sm leading-snug text-muted">{item.description}</p>
        <p className="mt-2 font-extrabold">{formatNaira(price)}</p>
      </div>
      <div className="relative shrink-0">
        <FoodImage id={item.photo} sizes="120px" className="h-28 w-28 rounded-2xl" />
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2">
          {available ? <QtyStepper qty={qty} onChange={change} label={item.name} size="sm" /> : <span className="rounded-full bg-ink px-2 py-1 text-[0.7rem] font-bold text-white">Sold out</span>}
        </div>
      </div>
    </article>
  );
}
