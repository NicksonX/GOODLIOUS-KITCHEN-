"use client";

import { Check, LoaderCircle, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setItemAvailability, setItemPrice } from "@/app/actions/admin";
import { FoodImage } from "@/components/ui";
import { categories, menuItems } from "@/config/catalog";
import { toast } from "@/lib/client-store";
import type { MenuOverrides } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export function MenuManager({ overrides }: { overrides: MenuOverrides }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const items = menuItems.filter((i) => (cat === "all" || i.categoryId === cat) && i.name.toLowerCase().includes(q.toLowerCase()));
  const soldOut = menuItems.filter((i) => overrides[i.id]?.available === false).length;

  function toggle(id: string, available: boolean) {
    setBusy(id);
    start(async () => {
      await setItemAvailability(id, available);
      setBusy(null);
      router.refresh();
    });
  }

  function savePrice(id: string) {
    const naira = Number((prices[id] ?? "").replace(/[,₦\s]/g, ""));
    setBusy(id);
    start(async () => {
      const r = await setItemPrice(id, naira);
      setBusy(null);
      if (r.ok) {
        toast({ title: "Price updated", tone: "good" });
        setPrices((p) => {
          const n = { ...p };
          delete n[id];
          return n;
        });
        router.refresh();
      } else toast({ title: "Not saved", body: r.message, tone: "bad" });
    });
  }

  return (
    <div>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <label className="relative lg:w-72">
          <span className="sr-only">Search dishes</span>
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dishes" className="field !rounded-full !pl-12" />
        </label>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {[{ id: "all", name: "All" }, ...categories].map((c) => (
            <button key={c.id} type="button" onClick={() => setCat(c.id)} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-bold transition", cat === c.id ? "bg-ink text-cream" : "bg-white shadow-card")}>
              {c.name}
            </button>
          ))}
        </div>
        {soldOut > 0 && <span className="text-sm font-bold text-red-700 lg:ml-auto">{soldOut} sold out</span>}
      </div>
      <ul className="mt-5 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {items.map((i) => {
          const available = overrides[i.id]?.available !== false;
          const price = (overrides[i.id]?.priceKobo ?? i.priceKobo) / 100;
          const draft = prices[i.id];
          return (
            <li key={i.id} className={cn("card flex items-center gap-3 p-3 transition", !available && "opacity-70")}>
              <FoodImage id={i.photo} sizes="64px" className={cn("h-16 w-16 shrink-0 rounded-xl", !available && "grayscale")} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-extrabold">{i.name}</p>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    savePrice(i.id);
                  }}
                  className="mt-1 flex items-center gap-1.5"
                >
                  <span className="text-sm font-bold text-muted">₦</span>
                  <input value={draft ?? String(price)} onChange={(e) => setPrices((p) => ({ ...p, [i.id]: e.target.value }))} inputMode="numeric" aria-label={`Price of ${i.name} in naira`} className="w-24 rounded-lg border border-line px-2 py-1 text-sm font-bold tabular-nums focus:border-red focus:outline-none" />
                  {draft !== undefined && Number(draft) !== price && (
                    <button type="submit" aria-label="Save price" className="grid h-7 w-7 place-items-center rounded-full bg-green text-cream">
                      <Check className="h-4 w-4" />
                    </button>
                  )}
                </form>
              </div>
              <div className="flex flex-col items-center gap-1">
                {busy === i.id ? (
                  <LoaderCircle className="h-5 w-5 animate-spin text-muted" />
                ) : (
                  <button type="button" role="switch" aria-checked={available} aria-label={`${i.name} available`} onClick={() => toggle(i.id, !available)} className={cn("relative h-7 w-12 rounded-full transition", available ? "bg-green-500" : "bg-cream-300")}>
                    <span className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all", available ? "left-6" : "left-1")} />
                  </button>
                )}
                <span className={cn("text-[0.65rem] font-bold", available ? "text-green-600" : "text-red-700")}>{available ? "On menu" : "Sold out"}</span>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
