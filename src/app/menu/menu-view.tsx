"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bike, Search, ShoppingBag, Store, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { categories, menuItems, type MenuItem } from "@/config/catalog";
import { site } from "@/config/site";
import { categoryIcon } from "@/app/home-sections";
import { FoodCard, FoodRow } from "@/components/food-card";
import { Money, QtyStepper } from "@/components/motion";
import { LocationPill, useCartTotals } from "@/components/overlays";
import { useApp } from "@/components/providers";
import { buttonClass, EmptyState, FoodImage } from "@/components/ui";
import { cart, useLocation } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { deliveryQuote, optionSummary } from "@/lib/pricing";
import { cn } from "@/lib/utils";

const filters = [
  { id: "all", label: "All" },
  { id: "popular", label: "Popular" },
  { id: "spicy", label: "Spicy" },
  { id: "value", label: "Good value" },
  { id: "veg", label: "No meat" },
] as const;

function matches(item: MenuItem, q: string) {
  if (!q) return true;
  const hay = `${item.name} ${item.description} ${categories.find((c) => c.id === item.categoryId)?.name ?? ""}`.toLowerCase();
  return q
    .toLowerCase()
    .split(/\s+/)
    .every((w) => hay.includes(w));
}

export function MenuView() {
  const { accepting } = useApp();
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [active, setActive] = useState(categories[0].id);
  const tabsRef = useRef<HTMLDivElement>(null);
  const clickScroll = useRef(false);

  const groups = useMemo(() => {
    return categories
      .map((c) => ({ cat: c, items: menuItems.filter((i) => i.categoryId === c.id && matches(i, q) && (filter === "all" || i.tags.includes(filter))) }))
      .filter((g) => g.items.length > 0);
  }, [q, filter]);

  // Scrollspy: highlight the category you're looking at.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        if (clickScroll.current) return;
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (top) setActive(top.target.id);
      },
      { rootMargin: "-140px 0px -60% 0px" },
    );
    groups.forEach((g) => {
      const el = document.getElementById(g.cat.id);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
  }, [groups]);

  // Keep the active tab in view in the horizontal strip.
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`[data-cat="${active}"]`);
    el?.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" });
  }, [active]);

  function jump(id: string) {
    setActive(id);
    clickScroll.current = true;
    const el = document.getElementById(id);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 150, behavior: "smooth" });
    setTimeout(() => (clickScroll.current = false), 900);
  }

  // Respect #category links from the homepage.
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (h && categories.some((c) => c.id === h)) setTimeout(() => jump(h), 200);
  }, []);

  return (
    <>
      {/* Cover */}
      <section className="wrap pt-3 lg:pt-6">
        <div className="relative overflow-hidden rounded-[2rem] bg-green text-cream lg:rounded-[2.5rem]">
          <FoodImage id="table-spread" sizes="(min-width: 1280px) 1280px, 100vw" priority className="absolute inset-0 opacity-45" />
          <div className="absolute inset-0 bg-gradient-to-r from-green via-green/80 to-transparent" />
          <div className="relative flex flex-col gap-5 p-6 sm:p-10 lg:flex-row lg:items-end lg:justify-between lg:p-12">
            <div>
              <p className="font-bold text-gold">{site.kitchen.label} · {site.city}</p>
              <h1 className="display mt-2 text-5xl sm:text-6xl">Our menu</h1>
              <div className="mt-4 flex flex-wrap gap-2 text-sm">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-bold backdrop-blur">
                  <Bike className="h-4 w-4 text-gold" /> Delivery 25 – 60 min
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 font-bold backdrop-blur">
                  <Store className="h-4 w-4 text-gold" /> Pickup in {site.kitchen.area}
                </span>
                <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 font-bold", accepting ? "bg-green-500 text-white" : "bg-red text-white")}>
                  <span className={cn("h-2 w-2 rounded-full", accepting ? "animate-pulse bg-white" : "bg-white/70")} />
                  {accepting ? "Open now" : "Closed for orders"}
                </span>
              </div>
            </div>
            <LocationPill dark className="lg:min-w-80" />
          </div>
        </div>
      </section>

      {/* Sticky search + tabs */}
      <div className="sticky top-[var(--header-h,4rem)] z-30 mt-5 border-b border-line/70 bg-cream/90 backdrop-blur-xl">
        <div className="wrap flex flex-col gap-3 py-3 lg:flex-row lg:items-center">
          <label className="relative block lg:w-72">
            <span className="sr-only">Search the menu</span>
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search jollof, suya, zobo…" className="field !h-12 !rounded-full !pl-12 pr-10" type="search" />
            {q && (
              <button type="button" onClick={() => setQ("")} aria-label="Clear search" className="absolute right-3 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full bg-cream-200">
                <X className="h-4 w-4" />
              </button>
            )}
          </label>
          <div ref={tabsRef} className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-1 lg:px-0" role="tablist" aria-label="Menu categories">
            {groups.map(({ cat }) => {
              const Icon = categoryIcon[cat.id];
              const on = active === cat.id;
              return (
                <button
                  key={cat.id}
                  data-cat={cat.id}
                  role="tab"
                  aria-selected={on}
                  type="button"
                  onClick={() => jump(cat.id)}
                  className={cn("relative flex shrink-0 items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-extrabold transition", on ? "text-white" : "text-ink hover:bg-cream-200")}
                >
                  {on && <motion.span layoutId="menu-tab" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
                  <Icon className="relative h-4 w-4" />
                  <span className="relative">{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="wrap mt-4 flex gap-2 overflow-x-auto no-scrollbar">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={cn("shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-bold transition", filter === f.id ? "border-red bg-red-soft text-red-700" : "border-line bg-white hover:border-ink/30")}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="wrap mt-6 grid gap-10 lg:grid-cols-[1fr_22rem] xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          {groups.length === 0 && (
            <EmptyState
              icon={<Search className="h-7 w-7" />}
              title="Nothing matches that"
              body={`We couldn't find "${q}". Try "rice", "chicken" or "suya".`}
              action={
                <button type="button" onClick={() => (setQ(""), setFilter("all"))} className={buttonClass("outline")}>
                  Clear search
                </button>
              }
            />
          )}
          {groups.map(({ cat, items }) => (
            <section key={cat.id} id={cat.id} className="mb-12 scroll-mt-40" aria-labelledby={`h-${cat.id}`}>
              <div className="mb-4 flex items-baseline justify-between">
                <h2 id={`h-${cat.id}`} className="headline text-2xl sm:text-3xl">
                  {cat.name}
                </h2>
                <span className="text-sm font-bold text-muted">{items.length} items</span>
              </div>
              <div className="hidden gap-5 sm:grid sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item, i) => (
                  <motion.div key={item.id} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ delay: (i % 3) * 0.05 }}>
                    <FoodCard item={item} />
                  </motion.div>
                ))}
              </div>
              <div className="grid gap-3 sm:hidden">
                {items.map((item) => (
                  <FoodRow key={item.id} item={item} />
                ))}
              </div>
            </section>
          ))}
        </div>
        <aside className="hidden lg:block">
          <div className="sticky top-44">
            <CartPanel />
          </div>
        </aside>
      </div>
    </>
  );
}

function CartPanel() {
  const { priced, count, subtotal } = useCartTotals();
  const { current } = useLocation();
  const quote = deliveryQuote(current?.lat != null && current.lng != null ? { lat: current.lat, lng: current.lng } : null, subtotal);
  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="text-lg font-extrabold">Your order</h2>
        {count > 0 && (
          <button type="button" onClick={cart.clear} className="text-sm font-bold text-muted hover:text-red">
            Clear
          </button>
        )}
      </div>
      {priced.length === 0 ? (
        <div className="px-6 py-10 text-center">
          <span className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-cream-100 text-red">
            <ShoppingBag className="h-7 w-7" />
          </span>
          <p className="mt-4 font-extrabold">Nothing here yet</p>
          <p className="mt-1 text-sm text-muted">Tap + on any dish to add it.</p>
        </div>
      ) : (
        <>
          <ul className="max-h-[42vh] space-y-3 overflow-y-auto px-5 py-4">
            <AnimatePresence initial={false}>
              {priced.map(({ key, line }) => (
                <motion.li key={key} layout initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} className="flex gap-3">
                  <FoodImage id={line.photo} sizes="56px" className="h-14 w-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{line.name}</p>
                    {line.options.length > 0 && <p className="line-clamp-1 text-xs text-muted">{optionSummary(line.options)}</p>}
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-sm font-extrabold">{formatNaira(line.lineKobo)}</span>
                      <QtyStepper qty={line.qty} onChange={(n) => cart.setQty(key, n)} label={line.name} size="sm" />
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
          <div className="space-y-1.5 border-t border-line bg-cream-100/50 px-5 py-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted">Subtotal</span>
              <Money kobo={subtotal} className="font-bold" />
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Delivery</span>
              <span className="font-bold">{quote?.ok ? formatNaira(quote.feeKobo) : "At checkout"}</span>
            </div>
            <Link href="/checkout" className={buttonClass("primary", "lg", "mt-3 w-full justify-between")}>
              <span>Checkout</span>
              <span className="flex items-center gap-2">
                <Money kobo={subtotal + (quote?.ok ? quote.feeKobo : 0)} /> <ArrowRight className="h-5 w-5" />
              </span>
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
