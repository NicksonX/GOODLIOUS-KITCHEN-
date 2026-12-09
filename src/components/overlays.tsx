"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bike, CircleCheck, MapPin, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { categories, menuById, menuItems } from "@/config/catalog";
import { cart, dismissToast, setLocation, toast, ui, useCart, useLocation, useToasts, useUI } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { deliveryQuote, optionSummary, priceLine } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { AddressInput } from "./address-input";
import { FoodRow } from "./food-card";
import { ItemSheet } from "./item-sheet";
import { Money, QtyStepper, Sheet } from "./motion";
import { useApp } from "./providers";
import { FoodImage, buttonClass } from "./ui";

export function Overlays() {
  return (
    <>
      <CartSheet />
      <ItemSheet />
      <LocationSheet />
      <SearchSheet />
      <Toaster />
    </>
  );
}

/* -------------------------------- Cart ------------------------------- */

export function useCartTotals() {
  const { lines } = useCart();
  const { overrides } = useApp();
  const priced = useMemo(
    () => lines.map((l) => ({ key: l.key, line: priceLine(l, overrides) })).filter((x): x is { key: string; line: NonNullable<ReturnType<typeof priceLine>> } => x.line !== null),
    [lines, overrides],
  );
  const count = priced.reduce((s, p) => s + p.line.qty, 0);
  const subtotal = priced.reduce((s, p) => s + p.line.lineKobo, 0);
  return { priced, count, subtotal };
}

function CartSheet() {
  const { cartOpen } = useUI();
  const { priced, count, subtotal } = useCartTotals();
  const { current } = useLocation();
  const router = useRouter();
  const quote = deliveryQuote(current?.lat != null && current.lng != null ? { lat: current.lat, lng: current.lng } : null, subtotal);
  const suggestions = menuItems.filter((i) => i.categoryId === "drinks" || i.id === "dodo" || i.id === "puff-puff").filter((i) => !priced.some((p) => p.line.itemId === i.id)).slice(0, 3);

  return (
    <Sheet open={cartOpen} onClose={ui.closeCart} title={count ? `Your cart · ${count} item${count === 1 ? "" : "s"}` : "Your cart"} side="right">
      {priced.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center px-8 py-16 text-center">
          <motion.div initial={{ rotate: -12, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} className="mb-5 grid h-24 w-24 place-items-center rounded-[2rem] bg-cream-100 text-red">
            <ShoppingBag className="h-10 w-10" />
          </motion.div>
          <h3 className="text-xl font-extrabold">Your cart is hungry</h3>
          <p className="mt-1 text-muted">Add a plate of jollof or some small chops to get started.</p>
          <Link href="/menu" onClick={ui.closeCart} className={buttonClass("primary", "md", "mt-6")}>
            Browse the menu
          </Link>
        </div>
      ) : (
        <div className="flex min-h-full flex-col">
          <div className="mx-5 mb-3 flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card sm:mx-6">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-green-soft text-green-600">
              <Bike className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1 text-sm">
              {current ? (
                <>
                  <p className="truncate font-bold">{current.line}</p>
                  <p className="text-muted">{quote?.ok ? `About ${quote.etaMins} min · ${formatNaira(quote.feeKobo)} delivery` : quote ? quote.reason : "Pick from suggestions to see the fee"}</p>
                </>
              ) : (
                <p className="font-bold">Add your address to see delivery time and fee</p>
              )}
            </div>
            <button type="button" onClick={ui.openLocation} className="text-sm font-extrabold text-red hover:underline">
              {current ? "Change" : "Add"}
            </button>
          </div>

          <ul className="flex-1 space-y-3 px-5 sm:px-6">
            <AnimatePresence initial={false}>
              {priced.map(({ key, line }) => (
                <motion.li
                  key={key}
                  layout
                  initial={{ opacity: 0, x: 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -60, height: 0, marginTop: 0 }}
                  transition={{ type: "spring", stiffness: 400, damping: 34 }}
                  className="flex gap-3 rounded-2xl bg-white p-3 shadow-card"
                >
                  <FoodImage id={line.photo} sizes="72px" className="h-[72px] w-[72px] shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold leading-tight">{line.name}</p>
                    {line.options.length > 0 && <p className="mt-0.5 line-clamp-2 text-xs text-muted">{optionSummary(line.options)}</p>}
                    {line.note && <p className="mt-0.5 line-clamp-1 text-xs italic text-muted">“{line.note}”</p>}
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-extrabold">{formatNaira(line.lineKobo)}</span>
                      <QtyStepper qty={line.qty} onChange={(n) => cart.setQty(key, n)} label={line.name} size="sm" />
                    </div>
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>

          {suggestions.length > 0 && (
            <div className="mt-6 px-5 sm:px-6">
              <p className="mb-2 text-sm font-extrabold">Goes well with</p>
              <div className="no-scrollbar -mx-5 flex gap-2.5 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
                {suggestions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => (s.groups.length ? ui.openItem(s.id) : cart.add(s.id, 1, {}))}
                    className="flex w-40 shrink-0 items-center gap-2 rounded-2xl bg-white p-2 text-left shadow-card transition hover:shadow-lift"
                  >
                    <FoodImage id={s.photo} sizes="48px" className="h-12 w-12 shrink-0 rounded-xl" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-bold">{s.name}</span>
                      <span className="text-xs font-bold text-red">+ {formatNaira(s.priceKobo)}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="sticky bottom-0 mt-6 space-y-3 border-t border-line bg-cream/95 px-5 py-4 backdrop-blur sm:px-6">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted">Subtotal</span>
              <Money kobo={subtotal} className="font-extrabold" />
            </div>
            <button
              type="button"
              onClick={() => {
                ui.closeCart();
                router.push("/checkout");
              }}
              className="flex h-14 w-full items-center justify-between rounded-full bg-red px-6 font-extrabold text-white shadow-pop transition hover:bg-red-600 active:scale-[0.98]"
            >
              <span>Go to checkout</span>
              <span className="inline-flex items-center gap-2">
                <Money kobo={subtotal} />
                <ArrowRight className="h-5 w-5" />
              </span>
            </button>
            <button type="button" onClick={cart.clear} className="w-full text-center text-sm font-bold text-muted hover:text-red">
              Clear cart
            </button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

/* ------------------------------ Location ----------------------------- */

function LocationSheet() {
  const { locationOpen } = useUI();
  const { current } = useLocation();
  return (
    <Sheet open={locationOpen} onClose={ui.closeLocation} title="Where should we deliver?">
      <div className="px-5 pb-6 sm:px-6">
        <p className="mb-4 text-sm text-muted">We use this to show the delivery fee and how long the food will take.</p>
        <AddressInput
          value={current}
          autoFocus
          checkDelivery
          onPick={(loc) => {
            setLocation(loc);
            // Close only if we deliver there; otherwise leave the "we only deliver in PH" note on screen.
            const q = loc.lat != null && loc.lng != null ? deliveryQuote({ lat: loc.lat, lng: loc.lng }) : null;
            if (q?.ok) {
              toast({ title: `Delivering to ${loc.line.split(",")[0]}`, body: `${formatNaira(q.feeKobo)} delivery · about ${q.etaMins} min`, tone: "good" });
              window.setTimeout(ui.closeLocation, 600);
            }
          }}
        />
      </div>
    </Sheet>
  );
}

/* ------------------------------- Search ------------------------------ */

function SearchSheet() {
  const { searchOpen } = useUI();
  const [q, setQ] = useState("");
  const term = q.trim().toLowerCase();
  const results = term
    ? menuItems.filter((i) => `${i.name} ${i.description} ${categories.find((c) => c.id === i.categoryId)?.name}`.toLowerCase().includes(term))
    : menuItems.filter((i) => i.tags.includes("popular")).slice(0, 6);
  return (
    <Sheet open={searchOpen} onClose={ui.closeSearch} title="Search the menu">
      <div className="px-5 pb-6 sm:px-6">
        <div className="relative mb-4">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} data-autofocus placeholder="Jollof, suya, egusi…" className="field !pl-12" aria-label="Search dishes" />
        </div>
        <div className="no-scrollbar -mx-5 mb-4 flex gap-2 overflow-x-auto px-5 sm:-mx-6 sm:px-6">
          {["Jollof", "Fried rice", "Chicken", "Suya", "Egusi", "Small chops", "Zobo"].map((s) => (
            <button key={s} type="button" onClick={() => setQ(s)} className="shrink-0 rounded-full bg-white px-3.5 py-1.5 text-sm font-bold shadow-card hover:bg-cream-100">
              {s}
            </button>
          ))}
        </div>
        <p className="mb-2 text-sm font-extrabold text-muted">{term ? `${results.length} result${results.length === 1 ? "" : "s"}` : "Popular right now"}</p>
        <div className="space-y-3">
          {results.map((i) => (
            <div key={i.id} onClickCapture={() => ui.closeSearch()}>
              <FoodRow item={i} />
            </div>
          ))}
          {term && results.length === 0 && <p className="py-8 text-center text-muted">Nothing matches “{q}”. Try “rice” or “chicken”.</p>}
        </div>
      </div>
    </Sheet>
  );
}

/* ------------------------------- Toasts ------------------------------ */

function Toaster() {
  const { items } = useToasts();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-3 z-[95] flex flex-col items-center gap-2 px-3 md:bottom-6 md:left-auto md:right-6 md:top-auto md:items-end">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            layout
            initial={{ opacity: 0, y: -24, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.15 } }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-ink p-2.5 pr-3 text-cream shadow-lift"
          >
            {t.photo ? (
              <FoodImage id={t.photo} sizes="44px" className="h-11 w-11 shrink-0 rounded-xl" />
            ) : (
              <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", t.tone === "bad" ? "bg-red" : "bg-green-500")}>
                <CircleCheck className="h-5 w-5" />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-extrabold">{t.title}</p>
              {t.body && <p className="truncate text-sm text-cream/70">{t.body}</p>}
            </div>
            {t.tone === "good" && t.photo && (
              <button type="button" onClick={() => { dismissToast(t.id); ui.openCart(); }} className="rounded-full bg-red px-3 py-1.5 text-xs font-extrabold text-white">
                View cart
              </button>
            )}
            <button type="button" onClick={() => dismissToast(t.id)} aria-label="Dismiss" className="text-cream/60 hover:text-cream">
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

/* --------------------- Location pill (header/hero) -------------------- */

export function LocationPill({ className, dark }: { className?: string; dark?: boolean }) {
  const { current } = useLocation();
  return (
    <button
      type="button"
      onClick={ui.openLocation}
      className={cn(
        "group flex min-w-0 items-center gap-2 rounded-full py-1.5 pl-1.5 pr-3 text-left transition",
        dark ? "bg-white/10 text-cream hover:bg-white/15" : "bg-white shadow-card hover:shadow-lift",
        className,
      )}
    >
      <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", dark ? "bg-red text-white" : "bg-red-soft text-red")}>
        <MapPin className="h-4 w-4 transition group-hover:-translate-y-0.5" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className={cn("block text-[0.65rem] font-bold", dark ? "text-cream/70" : "text-muted")}>Deliver to</span>
        <span className="block max-w-[11rem] truncate text-sm font-extrabold lg:max-w-[14rem]">{current ? current.line.split(",")[0] : "Set your location"}</span>
      </span>
    </button>
  );
}

export function useMenuItem(id: string) {
  return menuById[id];
}
