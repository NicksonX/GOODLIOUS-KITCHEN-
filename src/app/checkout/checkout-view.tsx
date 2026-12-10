"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Banknote, Bike, CalendarClock, CreditCard, Landmark, LoaderCircle, Lock, MapPin, ShoppingBag, Store, Zap } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { placeOrder } from "@/app/actions/orders";
import { AddressInput } from "@/components/address-input";
import { Money, QtyStepper } from "@/components/motion";
import { useCartTotals } from "@/components/overlays";
import { useApp } from "@/components/providers";
import { buttonClass, EmptyState, Field, FoodImage } from "@/components/ui";
import { site } from "@/config/site";
import { cart, setLocation, toast, useCart, useLocation, type SavedLocation } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { deliveryQuote, optionSummary } from "@/lib/pricing";
import { cn } from "@/lib/utils";

type Payment = "transfer" | "cash" | "pos" | "bachs";

const payments: Array<{ id: Payment; label: string; body: string; pickupLabel?: string; pickupBody?: string; icon: typeof Banknote }> = [
  { id: "bachs", label: "Pay online", body: "Card, bank transfer or USSD — secured by Bachs.", icon: CreditCard },
  { id: "pos", label: "Card on delivery", body: "The rider brings a POS machine.", pickupLabel: "Card at pickup", pickupBody: "Pay by card at the counter.", icon: Landmark },
  { id: "cash", label: "Cash on delivery", body: "Please have the exact amount if you can.", pickupLabel: "Cash at pickup", pickupBody: "Pay at the counter when you collect.", icon: Banknote },
];

function slots() {
  const out: Array<{ day: string; label: string; times: Array<{ iso: string; label: string }> }> = [];
  const now = new Date();
  for (let d = 0; d < 2; d++) {
    const day = new Date(now);
    day.setDate(now.getDate() + d);
    const times: Array<{ iso: string; label: string }> = [];
    for (let m = 10 * 60; m <= 21 * 60 + 30; m += 30) {
      const t = new Date(day);
      t.setHours(Math.floor(m / 60), m % 60, 0, 0);
      if (t.getTime() < now.getTime() + 45 * 60_000) continue;
      times.push({ iso: t.toISOString(), label: t.toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" }) });
    }
    if (times.length) out.push({ day: day.toDateString(), label: d === 0 ? "Today" : "Tomorrow", times });
  }
  return out;
}

export function CheckoutView({ onlinePay }: { onlinePay: boolean }) {
  const router = useRouter();
  const { viewer, accepting } = useApp();
  const { lines } = useCart();
  const { priced, subtotal, count } = useCartTotals();
  const { current } = useLocation();
  const [fulfilment, setFulfilment] = useState<"delivery" | "pickup">("delivery");
  const [address, setAddress] = useState<SavedLocation | null>(current);
  const [landmark, setLandmark] = useState(current?.landmark ?? "");
  const [when, setWhen] = useState<"asap" | "later">("asap");
  const schedule = useMemo(() => slots(), []);
  const [dayIdx, setDayIdx] = useState(0);
  const [slot, setSlot] = useState<string | null>(null);
  const [name, setName] = useState(viewer?.name ?? "");
  const [phone, setPhone] = useState(viewer?.phone ?? "");
  const [email, setEmail] = useState(viewer?.email ?? "");
  const [note, setNote] = useState("");
  const options = onlinePay ? payments : payments.filter((p) => p.id !== "bachs");
  const [payment, setPayment] = useState<Payment>(options[0].id);
  const [error, setError] = useState<{ message: string; field?: string } | null>(null);
  const [pending, start] = useTransition();

  const quote = fulfilment === "delivery" ? deliveryQuote(address?.lat != null && address.lng != null ? { lat: address.lat, lng: address.lng } : null, subtotal) : null;
  const deliveryFee = fulfilment === "delivery" && quote?.ok ? quote.feeKobo : 0;
  const total = subtotal + deliveryFee + (count ? site.delivery.serviceFeeKobo : 0);

  function pickAddress(loc: SavedLocation) {
    setAddress(loc);
    setLandmark(loc.landmark ?? "");
    setLocation(loc);
    if (error?.field === "address") setError(null);
  }

  function submit() {
    setError(null);
    start(async () => {
      const res = await placeOrder({
        lines: lines.map((l) => ({ itemId: l.itemId, qty: l.qty, choices: l.choices, note: l.note })),
        fulfilment,
        address: fulfilment === "delivery" && address ? { line: address.line, landmark: landmark || undefined, lat: address.lat, lng: address.lng, label: address.label } : null,
        when,
        scheduledFor: when === "later" ? slot : null,
        name,
        phone,
        email,
        note,
        payment,
      });
      if (res.ok) {
        cart.clear();
        toast({ title: "Order placed", body: `Reference ${res.ref}`, tone: "good" });
        router.push(`/orders/${res.ref}?placed=1`);
      } else {
        setError({ message: res.message, field: res.field });
        const el = document.getElementById(`sec-${res.field === "name" || res.field === "phone" || res.field === "email" ? "contact" : res.field === "scheduledFor" ? "when" : res.field || "summary"}`);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        // Putting the cursor back in the address field reopens the suggestions,
        // so the fix is one tap away instead of "retype your address".
        if (res.field === "address") {
          requestAnimationFrame(() => document.getElementById("checkout-address")?.focus());
        }
      }
    });
  }

  if (count === 0) {
    return (
      <div className="wrap py-16">
        <EmptyState
          icon={<ShoppingBag className="h-7 w-7" />}
          title="Your cart is empty"
          body="Add something tasty from the menu, then come back here to check out."
          action={
            <Link href="/menu" className={buttonClass("primary")}>
              Browse the menu
            </Link>
          }
        />
      </div>
    );
  }

  const fieldErr = (f: string) => (error?.field === f ? error.message : undefined);

  return (
    <div className="wrap pb-32 pt-4 lg:pb-16 lg:pt-8">
      <Link href="/menu" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to menu
      </Link>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Checkout</h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_24rem] xl:grid-cols-[1fr_26rem]">
        <div className="space-y-5">
          {/* Delivery or pickup */}
          <Section n={1} title="How do you want it?">
            <div className="grid grid-cols-2 gap-2 rounded-2xl bg-cream-100 p-1.5">
              {(["delivery", "pickup"] as const).map((f) => (
                <button key={f} type="button" onClick={() => setFulfilment(f)} className={cn("relative flex items-center justify-center gap-2 rounded-xl py-3 font-extrabold transition", fulfilment === f ? "text-ink" : "text-muted")}>
                  {fulfilment === f && <motion.span layoutId="fulfil" className="absolute inset-0 rounded-xl bg-white shadow-card" />}
                  <span className="relative flex items-center gap-2">
                    {f === "delivery" ? <Bike className="h-5 w-5" /> : <Store className="h-5 w-5" />}
                    {f === "delivery" ? "Delivery" : "Pickup"}
                  </span>
                </button>
              ))}
            </div>
          </Section>

          <AnimatePresence mode="wait" initial={false}>
            {fulfilment === "delivery" ? (
              <motion.div key="del" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
                <Section n={2} title="Delivery address" id="sec-address">
                  <AddressInput value={address} onPick={pickAddress} invalid={error?.field === "address"} id="checkout-address" checkDelivery />
                  {address && (
                    <div className="mt-3 flex items-start gap-3 rounded-2xl bg-green-soft p-3.5 text-sm">
                      <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                      <div className="min-w-0 flex-1">
                        <p className="font-extrabold">{address.line}</p>
                        <p className="text-green-600">
                          {quote?.ok ? `${quote.km.toFixed(1)} km from the kitchen · about ${quote.etaMins} min · ${formatNaira(quote.feeKobo)}` : quote ? quote.reason : "Pick from the suggestions or use your location to see the fee."}
                        </p>
                      </div>
                    </div>
                  )}
                  {fieldErr("address") && <p className="mt-2 text-sm font-semibold text-red-700">{fieldErr("address")}</p>}
                  <Field label="Landmark or directions (optional)" htmlFor="landmark" className="mt-4">
                    <input id="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} placeholder="e.g. Blue gate opposite the church, flat 3" className="field" maxLength={160} />
                  </Field>
                </Section>
              </motion.div>
            ) : (
              <motion.div key="pick" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}>
                <Section n={2} title="Pickup from">
                  <div className="flex items-center gap-4 rounded-2xl bg-cream-100 p-4">
                    <span className="grid h-12 w-12 place-items-center rounded-xl bg-green text-cream">
                      <Store className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="font-extrabold">{site.kitchen.label}</p>
                      <p className="text-sm text-muted">{site.kitchen.address} · ready in about {site.prepMinutes} min</p>
                    </div>
                  </div>
                </Section>
              </motion.div>
            )}
          </AnimatePresence>

          <Section n={3} title="When?" id="sec-when">
            <div className="grid gap-2 sm:grid-cols-2">
              <Choice on={when === "asap"} onClick={() => setWhen("asap")} icon={<Zap className="h-5 w-5" />} title="As soon as possible" body={fulfilment === "delivery" && quote?.ok ? `About ${quote.etaMins} min` : `About ${site.prepMinutes}+ min`} />
              <Choice on={when === "later"} onClick={() => setWhen("later")} icon={<CalendarClock className="h-5 w-5" />} title="Schedule for later" body="Today or tomorrow" disabled={schedule.length === 0} />
            </div>
            <AnimatePresence initial={false}>
              {when === "later" && schedule.length > 0 && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="mt-4 flex gap-2">
                    {schedule.map((d, i) => (
                      <button key={d.day} type="button" onClick={() => (setDayIdx(i), setSlot(null))} className={cn("rounded-full px-4 py-2 text-sm font-extrabold transition", dayIdx === i ? "bg-ink text-white" : "bg-cream-100")}>
                        {d.label}
                      </button>
                    ))}
                  </div>
                  <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto pb-1">
                    {schedule[Math.min(dayIdx, schedule.length - 1)].times.map((t) => (
                      <button key={t.iso} type="button" onClick={() => setSlot(t.iso)} className={cn("shrink-0 rounded-xl border-2 px-3.5 py-2 text-sm font-bold transition", slot === t.iso ? "border-red bg-red-soft text-red-700" : "border-line bg-white hover:border-ink/30")}>
                        {t.label}
                      </button>
                    ))}
                  </div>
                  {fieldErr("scheduledFor") && <p className="mt-2 text-sm font-semibold text-red-700">{fieldErr("scheduledFor")}</p>}
                </motion.div>
              )}
            </AnimatePresence>
          </Section>

          <Section n={4} title="Your details" id="sec-contact">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name" htmlFor="name" error={fieldErr("name")}>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="field" aria-invalid={!!fieldErr("name") || undefined} />
              </Field>
              <Field label="Phone" htmlFor="phone" error={fieldErr("phone")} hint="The rider will call this number">
                <input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" className="field" aria-invalid={!!fieldErr("phone") || undefined} />
              </Field>
              <Field label="Email (optional)" htmlFor="email" error={fieldErr("email")} className="sm:col-span-2">
                <input id="email" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" className="field" />
              </Field>
            </div>
            {!viewer && (
              <p className="mt-3 text-sm text-muted">
                <Link href="/sign-in?next=/checkout" className="font-bold text-red hover:underline">
                  Sign in
                </Link>{" "}
                to save your address and see this order in your account.
              </p>
            )}
          </Section>

          <Section n={5} title="Payment">
            <div className="grid gap-2">
              {options.map((p) => (
                <Choice key={p.id} on={payment === p.id} onClick={() => setPayment(p.id)} icon={<p.icon className="h-5 w-5" />} title={fulfilment === "pickup" ? (p.pickupLabel ?? p.label) : p.label} body={fulfilment === "pickup" ? (p.pickupBody ?? p.body) : p.body} radio />
              ))}
            </div>
          </Section>

          <Section n={6} title="Note for the kitchen (optional)">
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={300} placeholder="Allergies, extra pepper, call when you're at the gate…" className="field !h-auto py-3" />
          </Section>
        </div>

        {/* Summary */}
        <aside id="sec-summary" className="lg:sticky lg:top-24 lg:self-start">
          <div className="card overflow-hidden">
            <h2 className="border-b border-line px-5 py-4 text-lg font-extrabold">Order summary</h2>
            <ul className="max-h-[38vh] space-y-3 overflow-y-auto px-5 py-4">
              {priced.map(({ key, line }) => (
                <li key={key} className="flex gap-3">
                  <FoodImage id={line.photo} sizes="56px" className="h-14 w-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{line.name}</p>
                    {line.options.length > 0 && <p className="line-clamp-1 text-xs text-muted">{optionSummary(line.options)}</p>}
                    <div className="mt-1.5 flex items-center justify-between">
                      <span className="text-sm font-extrabold">{formatNaira(line.lineKobo)}</span>
                      <QtyStepper qty={line.qty} onChange={(n) => cart.setQty(key, n)} label={line.name} size="sm" />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t border-line bg-cream-100/50 px-5 py-4 text-sm">
              <Row label="Subtotal" value={<Money kobo={subtotal} />} />
              <Row label="Delivery" value={fulfilment === "pickup" ? "Free (pickup)" : quote?.ok ? <Money kobo={deliveryFee} /> : "Add address"} />
              <Row label="Service fee" value={formatNaira(site.delivery.serviceFeeKobo)} />
              <div className="flex items-center justify-between border-t border-dashed border-line pt-3 text-base">
                <dt className="font-extrabold">Total</dt>
                <dd className="text-xl font-extrabold">
                  <Money kobo={total} />
                </dd>
              </div>
            </dl>
            <div className="hidden px-5 pb-5 lg:block">
              <PlaceButton pending={pending} disabled={!accepting} onClick={submit} total={total} />
              {error && !["name", "phone", "email", "address", "scheduledFor"].includes(error.field ?? "") && <p className="mt-3 text-sm font-semibold text-red-700">{error.message}</p>}
              <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-muted">
                <Lock className="h-3.5 w-3.5" /> Prices are checked again by the kitchen when you order.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile sticky bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        {error && <p className="mb-2 px-1 text-sm font-semibold text-red-700">{error.message}</p>}
        <PlaceButton pending={pending} disabled={!accepting} onClick={submit} total={total} />
      </div>
    </div>
  );
}

function PlaceButton({ pending, disabled, onClick, total }: { pending: boolean; disabled: boolean; onClick: () => void; total: number }) {
  return (
    <motion.button whileTap={{ scale: 0.98 }} type="button" onClick={onClick} disabled={pending || disabled} className={buttonClass("primary", "lg", "w-full justify-between")}>
      {pending ? (
        <span className="mx-auto flex items-center gap-2">
          <LoaderCircle className="h-5 w-5 animate-spin" /> Placing your order…
        </span>
      ) : disabled ? (
        <span className="mx-auto">Kitchen closed for orders</span>
      ) : (
        <>
          <span>Place order</span>
          <Money kobo={total} />
        </>
      )}
    </motion.button>
  );
}

function Section({ n, title, children, id }: { n: number; title: string; children: React.ReactNode; id?: string }) {
  return (
    <section id={id} className="card scroll-mt-28 p-5 sm:p-6">
      <h2 className="mb-4 flex items-center gap-3 text-lg font-extrabold">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-ink text-sm text-cream">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function Choice({ on, onClick, icon, title, body, disabled, radio }: { on: boolean; onClick: () => void; icon: React.ReactNode; title: string; body: string; disabled?: boolean; radio?: boolean }) {
  return (
    <button
      type="button"
      role={radio ? "radio" : undefined}
      aria-checked={radio ? on : undefined}
      aria-pressed={radio ? undefined : on}
      onClick={onClick}
      disabled={disabled}
      className={cn("flex items-center gap-3 rounded-2xl border-2 p-3.5 text-left transition disabled:opacity-50", on ? "border-red bg-red-soft/60" : "border-line bg-white hover:border-ink/25")}
    >
      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl transition", on ? "bg-red text-white" : "bg-cream-100 text-ink")}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-extrabold">{title}</span>
        <span className="block text-sm text-muted">{body}</span>
      </span>
      <span className={cn("grid h-5 w-5 shrink-0 place-items-center rounded-full border-2 transition", on ? "border-red" : "border-line")}>{on && <motion.span layoutId={radio ? "pay-dot" : undefined} className="h-2.5 w-2.5 rounded-full bg-red" />}</span>
    </button>
  );
}

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className="font-bold">{value}</dd>
    </div>
  );
}
