"use client";

import { AnimatePresence, motion } from "motion/react";
import { Check, Clock, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { menuById, optionGroups, type MenuItem } from "@/config/catalog";
import { cart, toast, ui, useUI } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { defaultChoices, isAvailable, missingRequired, priceLine, type Choices } from "@/lib/pricing";
import { cn } from "@/lib/utils";
import { FoodTags } from "./food-card";
import { Money, QtyStepper, Sheet } from "./motion";
import { useApp } from "./providers";
import { FoodImage } from "./ui";

export function ItemSheet() {
  const { itemId } = useUI();
  const item = itemId ? menuById[itemId] : null;
  return (
    <Sheet open={Boolean(item)} onClose={ui.closeItem} title={item?.name ?? "Dish"} hideTitle>
      {item && <ItemBody key={item.id} item={item} />}
    </Sheet>
  );
}

function ItemBody({ item }: { item: MenuItem }) {
  const { overrides, accepting } = useApp();
  const [choices, setChoices] = useState<Choices>(() => defaultChoices(item));
  const [qty, setQty] = useState(1);
  const [note, setNote] = useState("");
  const [shake, setShake] = useState(0);
  const available = isAvailable(item.id, overrides) && accepting;
  const priced = useMemo(() => priceLine({ itemId: item.id, qty, choices, note }, overrides), [item.id, qty, choices, note, overrides]);
  const missing = missingRequired(item, choices);

  function pick(gid: string, cid: string) {
    setShake(0);
    setChoices((c) => ({ ...c, [gid]: { [cid]: 1 } }));
  }
  function setMulti(gid: string, cid: string, n: number) {
    setChoices((c) => ({ ...c, [gid]: { ...(c[gid] ?? {}), [cid]: n } }));
  }
  function add() {
    if (missing.length) {
      setShake((s) => s + 1);
      return;
    }
    cart.add(item.id, qty, choices, note.trim() || undefined);
    toast({ title: `${qty} × ${item.name} added`, photo: item.photo, tone: "good" });
    ui.closeItem();
  }

  return (
    <div className="flex min-h-full flex-col">
      <div className="relative">
        <motion.div initial={{ scale: 1.08 }} animate={{ scale: 1 }} transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}>
          <FoodImage id={item.photo} sizes="(min-width:768px) 44rem, 100vw" priority className="aspect-[16/10] w-full sm:aspect-[16/9]" />
        </motion.div>
        <div className="absolute left-4 top-4 flex gap-1.5">
          <FoodTags tags={item.tags} limit={3} />
        </div>
      </div>

      <div className="flex-1 space-y-6 px-5 pb-6 pt-5 sm:px-7">
        <div>
          <h3 className="headline text-2xl sm:text-3xl">{item.name}</h3>
          <p className="mt-2 text-muted">{item.description}</p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-semibold text-muted">
            <span className="text-lg font-extrabold text-ink">{formatNaira(priced?.unitKobo ?? item.priceKobo)}</span>
            <span className="inline-flex items-center gap-1">
              <Clock className="h-4 w-4" /> Ready in about {item.prepMins} min
            </span>
            {item.serves && (
              <span className="inline-flex items-center gap-1">
                <Users className="h-4 w-4" /> {item.serves}
              </span>
            )}
          </div>
        </div>

        {item.groups.map((gid) => {
          const g = optionGroups[gid];
          const picked = choices[gid] ?? {};
          const unmet = g.required && !Object.values(picked).some((n) => n > 0);
          return (
            <motion.fieldset
              key={gid}
              animate={unmet && shake ? { x: [0, -8, 8, -6, 6, 0] } : {}}
              transition={{ duration: 0.4 }}
              className="space-y-2"
            >
              <legend className="mb-2 flex w-full items-center justify-between">
                <span className="font-extrabold">{g.title}</span>
                <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", g.required ? (unmet ? "bg-red text-white" : "bg-green-soft text-green-600") : "bg-cream-200 text-muted")}>
                  {g.required ? (unmet ? "Required" : "Done") : g.hint}
                </span>
              </legend>
              <div className="overflow-hidden rounded-2xl bg-white shadow-card">
                {g.choices.map((c, i) => {
                  const n = picked[c.id] ?? 0;
                  const on = n > 0;
                  return g.type === "single" ? (
                    <label
                      key={c.id}
                      className={cn("flex cursor-pointer items-center gap-3 px-4 py-3.5 transition hover:bg-cream", i > 0 && "border-t border-line/70")}
                    >
                      <input type="radio" name={gid} className="peer sr-only" checked={on} onChange={() => pick(gid, c.id)} />
                      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition peer-focus-visible:ring-4 peer-focus-visible:ring-green-500/30", on ? "border-red bg-red" : "border-ink/25")}>
                        <AnimatePresence>{on && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="h-2 w-2 rounded-full bg-white" />}</AnimatePresence>
                      </span>
                      <span className="flex-1 font-semibold">{c.label}</span>
                      <span className="text-sm font-bold text-muted">{c.priceKobo ? `+${formatNaira(c.priceKobo)}` : "Included"}</span>
                    </label>
                  ) : (
                    <div key={c.id} className={cn("flex items-center gap-3 px-4 py-2.5", i > 0 && "border-t border-line/70")}>
                      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-md border-2 transition", on ? "border-green-500 bg-green-500 text-white" : "border-ink/20")}>
                        {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                      </span>
                      <span className="flex-1 font-semibold">
                        {c.label}
                        <span className="ml-2 text-sm font-bold text-muted">+{formatNaira(c.priceKobo)}</span>
                      </span>
                      <QtyStepper qty={n} onChange={(v) => setMulti(gid, c.id, v)} max={g.maxEach} label={c.label} size="sm" />
                    </div>
                  );
                })}
              </div>
            </motion.fieldset>
          );
        })}

        <div>
          <label htmlFor="item-note" className="mb-2 block font-extrabold">
            Note for the kitchen <span className="text-sm font-semibold text-muted">(optional)</span>
          </label>
          <textarea id="item-note" rows={2} maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="E.g. no onions, extra pepper" className="field resize-none" />
        </div>
      </div>

      <div className="sticky bottom-0 flex items-center gap-3 border-t border-line bg-cream/95 px-5 py-4 backdrop-blur sm:px-7">
        <QtyStepper qty={qty} onChange={setQty} min={1} label={item.name} size="lg" />
        <button
          type="button"
          onClick={add}
          disabled={!available}
          data-autofocus
          className="flex h-12 min-w-0 flex-1 items-center justify-between gap-2 rounded-full bg-red px-4 font-extrabold text-white shadow-pop transition hover:bg-red-600 active:scale-[0.98] disabled:bg-ink/30 disabled:shadow-none sm:gap-3 sm:px-6"
        >
          <span className="min-w-0 truncate">{available ? (missing.length ? `Choose ${missing[0].toLowerCase()}` : "Add to cart") : "Sold out"}</span>
          {available && <Money kobo={priced?.lineKobo ?? 0} className="shrink-0 whitespace-nowrap" />}
        </button>
      </div>
    </div>
  );
}
