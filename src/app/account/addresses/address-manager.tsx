"use client";

import { AnimatePresence, motion } from "motion/react";
import { Briefcase, Home, LoaderCircle, MapPin, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteAddress, saveAddress } from "@/app/actions/auth";
import { AddressInput } from "@/components/address-input";
import { buttonClass, Field } from "@/components/ui";
import { setLocation, toast, type SavedLocation } from "@/lib/client-store";
import type { Address } from "@/lib/db/types";
import { cn } from "@/lib/utils";

export function AddressManager({ addresses }: { addresses: Address[] }) {
  const router = useRouter();
  const [adding, setAdding] = useState(addresses.length === 0);
  const [loc, setLoc] = useState<SavedLocation | null>(null);
  const [label, setLabel] = useState("Home");
  const [landmark, setLandmark] = useState("");
  const [pending, start] = useTransition();

  function save() {
    if (!loc) return toast({ title: "Pick an address first", tone: "bad" });
    start(async () => {
      const r = await saveAddress({ label, line: loc.line, landmark: landmark || undefined, lat: loc.lat, lng: loc.lng });
      if (r.ok) {
        toast({ title: `${label} saved`, tone: "good" });
        setAdding(false);
        setLoc(null);
        setLandmark("");
        router.refresh();
      } else toast({ title: "Couldn't save", body: r.message, tone: "bad" });
    });
  }

  return (
    <div className="space-y-4">
      <ul className="grid gap-3 sm:grid-cols-2">
        <AnimatePresence initial={false}>
          {addresses.map((a) => {
            const Icon = /work|office/i.test(a.label) ? Briefcase : /home/i.test(a.label) ? Home : MapPin;
            return (
              <motion.li key={a.id} layout initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} className="card flex gap-3 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-red-soft text-red">
                  <Icon className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-extrabold">{a.label}</p>
                  <p className="text-sm">{a.line}</p>
                  {a.landmark && <p className="text-xs text-muted">{a.landmark}</p>}
                  <button type="button" onClick={() => (setLocation({ ...a, source: "saved" }), toast({ title: `Delivering to ${a.label}`, tone: "good" }))} className="mt-2 text-sm font-bold text-green-600 hover:underline">
                    Deliver here
                  </button>
                </div>
                <form action={deleteAddress}>
                  <input type="hidden" name="id" value={a.id} />
                  <button type="submit" aria-label={`Delete ${a.label}`} className="grid h-9 w-9 place-items-center rounded-full text-muted transition hover:bg-red-soft hover:text-red">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </form>
              </motion.li>
            );
          })}
        </AnimatePresence>
      </ul>

      <AnimatePresence initial={false} mode="wait">
        {adding ? (
          <motion.div key="form" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} className="card grid gap-4 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold">Add an address</h2>
            <div className="flex flex-wrap gap-2">
              {["Home", "Work", "Mum's place", "Other"].map((l) => (
                <button key={l} type="button" onClick={() => setLabel(l)} className={cn("rounded-full px-4 py-2 text-sm font-bold transition", label === l ? "bg-ink text-cream" : "bg-cream-100 hover:bg-cream-200")}>
                  {l}
                </button>
              ))}
            </div>
            <AddressInput value={loc} onPick={setLoc} showSaved={false} id="new-address" checkDelivery />
            <Field label="Landmark (optional)" htmlFor="lm">
              <input id="lm" value={landmark} onChange={(e) => setLandmark(e.target.value)} className="field" maxLength={120} placeholder="Gate colour, flat number…" />
            </Field>
            <div className="flex gap-2">
              <button type="button" onClick={save} disabled={pending || !loc} className={buttonClass("primary")}>
                {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Save address"}
              </button>
              {addresses.length > 0 && (
                <button type="button" onClick={() => setAdding(false)} className={buttonClass("ghost")}>
                  Cancel
                </button>
              )}
            </div>
          </motion.div>
        ) : (
          <motion.button key="add" type="button" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setAdding(true)} className="flex w-full items-center justify-center gap-2 rounded-[1.5rem] border-2 border-dashed border-line py-5 font-extrabold text-muted transition hover:border-red hover:text-red">
            <Plus className="h-5 w-5" /> Add an address
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
