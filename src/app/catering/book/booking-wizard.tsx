"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Building2, CalendarDays, Check, ChevronDown, Clock, LoaderCircle, MapPin, PackageCheck, Sparkles, Sun, Trees, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import { submitBooking } from "@/app/actions/catering";
import { AddressInput } from "@/components/address-input";
import { Money, QtyStepper } from "@/components/motion";
import { useApp } from "@/components/providers";
import { buttonClass, Field, FoodImage } from "@/components/ui";
import { cateringItems, cateringPackages, occasions, services, type CateringItem } from "@/config/catalog";
import { site } from "@/config/site";
import { toast, type SavedLocation } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { cateringEstimate, suggestedStaff } from "@/lib/pricing";
import { cn, formatDate, formatTime } from "@/lib/utils";

const STEPS = ["Event", "Venue", "Menu", "Services", "Contact", "Review"] as const;
const GROUPS: CateringItem["group"][] = ["Rice", "Proteins", "Swallow & soups", "Small chops", "Sides", "Drinks", "Stations"];
const TIMES = Array.from({ length: 27 }, (_, i) => {
  const m = 7 * 60 + i * 30;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});
const PHONE = /^\+?[\d\s-]{10,16}$/;

function earliestDate() {
  const d = new Date(Date.now() + site.catering.leadTimeDays * 86_400_000);
  return d.toISOString().slice(0, 10);
}

export function BookingWizard({ initialOccasion, initialPackage, custom }: { initialOccasion?: string; initialPackage?: string; custom?: boolean }) {
  const router = useRouter();
  const { viewer } = useApp();
  const [step, setStep] = useState(0);
  const [dir, setDir] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const [occasion, setOccasion] = useState(occasions.some((o) => o.id === initialOccasion) ? initialOccasion! : "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("13:00");
  const [guests, setGuests] = useState(100);
  const [venue, setVenue] = useState<SavedLocation | null>(null);
  const [landmark, setLandmark] = useState("");
  const [venueType, setVenueType] = useState<"indoor" | "outdoor" | "both">("indoor");
  const [mode, setMode] = useState<"package" | "custom">(custom ? "custom" : "package");
  const [packageId, setPackageId] = useState<string | null>(cateringPackages.some((p) => p.id === initialPackage) ? initialPackage! : custom ? null : "owambe");
  const [items, setItems] = useState<Record<string, number>>({});
  const [svc, setSvc] = useState<Record<string, number>>({});
  const [name, setName] = useState(viewer?.name ?? "");
  const [phone, setPhone] = useState(viewer?.phone ?? "");
  const [email, setEmail] = useState(viewer?.email ?? "");
  const [notes, setNotes] = useState("");

  const activePackage = mode === "package" ? packageId : null;
  const estimate = useMemo(
    () =>
      cateringEstimate({
        guests,
        packageId: activePackage,
        items: Object.entries(items).map(([itemId, qty]) => ({ itemId, qty })),
        services: Object.entries(svc).map(([id, qty]) => ({ id, qty })),
      }),
    [guests, activePackage, items, svc],
  );

  function check(s: number): string | null {
    if (s === 0) {
      if (!occasion) return "Pick the kind of event.";
      if (!date) return "Pick the event date.";
      if (date < earliestDate()) return `We need ${site.catering.leadTimeDays} days' notice. Pick ${formatDate(earliestDate())} or later.`;
      if (guests < site.catering.minGuests) return `We cater for ${site.catering.minGuests} guests or more.`;
      if (guests > site.catering.maxGuests) return `For more than ${site.catering.maxGuests.toLocaleString()} guests, please chat with us.`;
    }
    if (s === 1 && (!venue || venue.line.trim().length < 6)) return "Add the venue address. Use your location or search for it.";
    if (s === 2 && !activePackage && !Object.values(items).some((q) => q > 0)) return "Pick a package or add at least one dish.";
    if (s === 4) {
      if (name.trim().length < 2) return "Add your name.";
      if (!PHONE.test(phone.trim())) return "Add a phone number we can call, e.g. 0803 123 4567.";
      if (email && !/^\S+@\S+\.\S+$/.test(email)) return "That email doesn't look right.";
    }
    return null;
  }

  function go(to: number) {
    if (to > step) {
      for (let s = step; s < to; s++) {
        const e = check(s);
        if (e) {
          setError(e);
          if (s !== step) setStep(s);
          return;
        }
      }
    }
    setError(null);
    setDir(to > step ? 1 : -1);
    setStep(to);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function submit() {
    for (let s = 0; s < 5; s++) {
      const e = check(s);
      if (e) {
        setError(e);
        setStep(s);
        return;
      }
    }
    start(async () => {
      const res = await submitBooking({
        occasion,
        date,
        time,
        guests,
        venue: { line: venue!.line, landmark: landmark || undefined, lat: venue!.lat, lng: venue!.lng, type: venueType },
        packageId: activePackage,
        items: Object.entries(items).map(([itemId, qty]) => ({ itemId, qty })),
        services: Object.entries(svc).map(([id, qty]) => ({ id, qty })),
        name,
        phone,
        email,
        notes,
      });
      if (res.ok) {
        toast({ title: "Request sent", body: `Reference ${res.ref}`, tone: "good" });
        router.push(`/catering/bookings/${res.ref}?new=1`);
      } else setError(res.message);
    });
  }

  function setItem(it: CateringItem, next: number, prev: number) {
    let qty = next;
    if (it.basis === "per_guest") qty = next > prev ? (prev === 0 ? guests : prev + 10) : prev - 10 < 10 ? 0 : prev - 10;
    setItems((s) => ({ ...s, [it.id]: qty }));
  }

  const occ = occasions.find((o) => o.id === occasion);

  return (
    <div className="wrap pb-36 pt-4 lg:pb-16 lg:pt-8">
      <Link href="/catering" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Catering
      </Link>
      <h1 className="display mt-3 text-4xl sm:text-5xl">Plan your event</h1>

      {/* Progress */}
      <ol className="no-scrollbar mt-6 flex gap-2 overflow-x-auto pb-1" aria-label="Steps">
        {STEPS.map((s, i) => (
          <li key={s} className="shrink-0">
            <button
              type="button"
              onClick={() => (i < step ? go(i) : i > step ? go(i) : null)}
              aria-current={i === step ? "step" : undefined}
              className={cn("flex items-center gap-2 rounded-full py-1.5 pl-1.5 pr-4 text-sm font-extrabold transition", i === step ? "bg-ink text-cream" : i < step ? "bg-green-soft text-green" : "bg-cream-100 text-muted")}
            >
              <span className={cn("grid h-7 w-7 place-items-center rounded-full text-xs", i === step ? "bg-red text-white" : i < step ? "bg-green-500 text-white" : "bg-white")}>
                {i < step ? <Check className="h-4 w-4" /> : i + 1}
              </span>
              {s}
            </button>
          </li>
        ))}
      </ol>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_22rem] xl:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          <AnimatePresence mode="wait" custom={dir} initial={false}>
            <motion.div
              key={step}
              custom={dir}
              initial={{ opacity: 0, x: dir * 60 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -60 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              {step === 0 && (
                <div className="space-y-6">
                  <Card title="What's the occasion?">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {occasions.map((o) => (
                        <button key={o.id} type="button" onClick={() => setOccasion(o.id)} className={cn("group relative overflow-hidden rounded-2xl text-left ring-offset-2 ring-offset-cream transition", occasion === o.id ? "ring-4 ring-red" : "hover:ring-2 hover:ring-ink/20")}>
                          <FoodImage id={o.photo} sizes="200px" className="aspect-[4/3]" imgClassName="transition-transform duration-500 group-hover:scale-110" />
                          <span className="absolute inset-0 bg-gradient-to-t from-ink/80 to-transparent" />
                          <span className="absolute bottom-2.5 left-3 right-3 font-extrabold leading-tight text-cream">{o.label}</span>
                          {occasion === o.id && (
                            <motion.span layoutId="occ-check" className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-red text-white">
                              <Check className="h-4 w-4" />
                            </motion.span>
                          )}
                        </button>
                      ))}
                    </div>
                  </Card>
                  <Card title="When is it?">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Field label="Event date" htmlFor="date" hint={`${site.catering.leadTimeDays} days' notice or more`}>
                        <div className="relative">
                          <CalendarDays className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                          <input id="date" type="date" min={earliestDate()} value={date} onChange={(e) => setDate(e.target.value)} className="field !pl-12" />
                        </div>
                      </Field>
                      <Field label="Serving time" htmlFor="time">
                        <div className="relative">
                          <Clock className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                          <select id="time" value={time} onChange={(e) => setTime(e.target.value)} className="field appearance-none !pl-12">
                            {TIMES.map((t) => (
                              <option key={t} value={t}>
                                {formatTime(t)}
                              </option>
                            ))}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
                        </div>
                      </Field>
                    </div>
                  </Card>
                  <Card title="How many guests?">
                    <div className="flex flex-col items-center gap-5 sm:flex-row">
                      <div className="flex items-center gap-3">
                        <button type="button" onClick={() => setGuests((g) => Math.max(site.catering.minGuests, g - 10))} className="grid h-12 w-12 place-items-center rounded-full bg-cream-100 text-xl font-extrabold transition hover:bg-cream-200" aria-label="10 fewer guests">
                          −
                        </button>
                        <label className="sr-only" htmlFor="guests">
                          Guests
                        </label>
                        <input
                          id="guests"
                          type="number"
                          inputMode="numeric"
                          min={site.catering.minGuests}
                          max={site.catering.maxGuests}
                          value={guests}
                          onChange={(e) => setGuests(Math.max(0, Math.min(site.catering.maxGuests, Number(e.target.value) || 0)))}
                          className="w-28 rounded-2xl border-2 border-line bg-white py-2 text-center text-3xl font-extrabold tabular-nums focus:border-red focus:outline-none"
                        />
                        <button type="button" onClick={() => setGuests((g) => Math.min(site.catering.maxGuests, g + 10))} className="grid h-12 w-12 place-items-center rounded-full bg-red text-xl font-extrabold text-white transition hover:bg-red-700" aria-label="10 more guests">
                          +
                        </button>
                      </div>
                      <div className="flex flex-wrap justify-center gap-2">
                        {[50, 100, 200, 300, 500].map((n) => (
                          <button key={n} type="button" onClick={() => setGuests(n)} className={cn("rounded-full px-3.5 py-1.5 text-sm font-bold transition", guests === n ? "bg-ink text-cream" : "bg-cream-100 hover:bg-cream-200")}>
                            {n}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input type="range" min={site.catering.minGuests} max={1000} step={10} value={Math.min(guests, 1000)} onChange={(e) => setGuests(Number(e.target.value))} className="mt-5 w-full accent-[var(--color-red)]" aria-label="Guests slider" />
                  </Card>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-6">
                  <Card title="Where's the event?">
                    <p className="-mt-2 mb-4 text-sm text-muted">At the venue now? Tap “Use my current location”. Otherwise search the street, hall or estate.</p>
                    <AddressInput value={venue} onPick={(l) => (setVenue(l), setLandmark(l.landmark ?? ""), setError(null))} placeholder="Search venue, hall, street or estate" id="venue" />
                    {venue && (
                      <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-3 flex items-start gap-3 rounded-2xl bg-green-soft p-3.5 text-sm">
                        <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-green-600" />
                        <p className="font-extrabold">{venue.line}</p>
                      </motion.div>
                    )}
                    <Field label="Hall name, gate or directions (optional)" htmlFor="landmark" className="mt-4">
                      <input id="landmark" value={landmark} onChange={(e) => setLandmark(e.target.value)} className="field" maxLength={160} placeholder="e.g. Harbour Point, Hall B" />
                    </Field>
                  </Card>
                  <Card title="Indoor or outdoor?">
                    <div className="grid grid-cols-3 gap-2">
                      {(
                        [
                          ["indoor", "Indoor", Building2],
                          ["outdoor", "Outdoor", Trees],
                          ["both", "Both", Sun],
                        ] as const
                      ).map(([id, label, Icon]) => (
                        <button key={id} type="button" onClick={() => setVenueType(id)} className={cn("flex flex-col items-center gap-2 rounded-2xl border-2 p-4 font-extrabold transition", venueType === id ? "border-red bg-red-soft/60" : "border-line bg-white hover:border-ink/25")}>
                          <Icon className={cn("h-6 w-6", venueType === id ? "text-red" : "text-muted")} />
                          {label}
                        </button>
                      ))}
                    </div>
                  </Card>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-cream-100 p-1.5">
                    {(["package", "custom"] as const).map((m) => (
                      <button key={m} type="button" onClick={() => setMode(m)} className={cn("relative rounded-xl py-3 font-extrabold transition", mode === m ? "text-ink" : "text-muted")}>
                        {mode === m && <motion.span layoutId="menu-mode" className="absolute inset-0 rounded-xl bg-white shadow-card" />}
                        <span className="relative">{m === "package" ? "Choose a package" : "Build my own menu"}</span>
                      </button>
                    ))}
                  </div>

                  {mode === "package" && (
                    <div className="grid gap-3 sm:grid-cols-2">
                      {cateringPackages.map((p) => {
                        const on = packageId === p.id;
                        return (
                          <button key={p.id} type="button" onClick={() => setPackageId(p.id)} className={cn("overflow-hidden rounded-[1.5rem] border-2 bg-white text-left transition", on ? "border-red shadow-lift" : "border-line hover:border-ink/25")}>
                            <div className="relative">
                              <FoodImage id={p.photo} sizes="260px" className="aspect-[16/10]" />
                              {on && (
                                <span className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-red text-white">
                                  <Check className="h-5 w-5" />
                                </span>
                              )}
                              {p.highlight && <span className="absolute left-2 top-2 rounded-full bg-gold px-2.5 py-1 text-xs font-extrabold">Most booked</span>}
                            </div>
                            <div className="p-4">
                              <p className="font-extrabold">{p.name}</p>
                              <p className="text-sm">
                                <strong>{formatNaira(p.perGuestKobo)}</strong> <span className="text-muted">/ guest</span>
                              </p>
                              <p className="mt-2 line-clamp-3 text-xs text-muted">{p.includes.join(" · ")}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div>
                    <h2 className="text-lg font-extrabold">{mode === "package" ? "Add extras (optional)" : "Pick your dishes"}</h2>
                    <p className="text-sm text-muted">Per-guest dishes start at your guest count and move in tens. Trays move one at a time.</p>
                  </div>
                  {GROUPS.map((g) => (
                    <section key={g}>
                      <h3 className="mb-3 text-sm font-extrabold uppercase tracking-wide text-muted">{g}</h3>
                      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                        {cateringItems
                          .filter((it) => it.group === g)
                          .map((it) => {
                            const qty = items[it.id] ?? 0;
                            const inPkg = mode === "package" && cateringPackages.find((p) => p.id === packageId)?.itemIds.includes(it.id);
                            return (
                              <article key={it.id} className={cn("overflow-hidden rounded-2xl bg-white shadow-card transition", qty > 0 && "ring-2 ring-red")}>
                                <div className="relative">
                                  <FoodImage id={it.photo} sizes="200px" className="aspect-[4/3]" />
                                  {inPkg && <span className="absolute left-2 top-2 rounded-full bg-green px-2 py-0.5 text-[0.7rem] font-extrabold text-cream">In package</span>}
                                  <div className="absolute bottom-2 right-2">
                                    <QtyStepper qty={qty} onChange={(n) => setItem(it, n, qty)} max={it.basis === "per_guest" ? 5000 : 200} label={it.name} size="sm" />
                                  </div>
                                </div>
                                <div className="p-3">
                                  <p className="text-sm font-extrabold leading-tight">{it.name}</p>
                                  <p className="mt-0.5 line-clamp-1 text-xs text-muted">{it.description}</p>
                                  <p className="mt-1.5 text-xs">
                                    <strong>{formatNaira(it.priceKobo)}</strong> <span className="text-muted">{it.basis === "per_guest" ? "/ guest" : `/ tray · feeds ${it.serves}`}</span>
                                  </p>
                                  {qty > 0 && <p className="mt-1 text-xs font-bold text-red">{it.basis === "per_guest" ? `${qty} portions` : `${qty} tray${qty > 1 ? "s" : ""}`}</p>}
                                </div>
                              </article>
                            );
                          })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {step === 3 && (
                <Card title="Extra services">
                  <p className="-mt-2 mb-4 text-sm text-muted">All optional. We’ll confirm what makes sense for your venue in the quote.</p>
                  <div className="grid gap-3">
                    {services.map((s) => {
                      const on = s.id in svc;
                      return (
                        <div key={s.id} className={cn("flex items-center gap-4 rounded-2xl border-2 p-4 transition", on ? "border-red bg-red-soft/50" : "border-line bg-white")}>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={on}
                            aria-label={s.label}
                            onClick={() =>
                              setSvc((cur) => {
                                const next = { ...cur };
                                if (on) delete next[s.id];
                                else next[s.id] = s.basis === "per_staff" ? suggestedStaff(guests) : 1;
                                return next;
                              })
                            }
                            className={cn("relative h-7 w-12 shrink-0 rounded-full transition", on ? "bg-red" : "bg-cream-300")}
                          >
                            <motion.span layout className={cn("absolute top-1 h-5 w-5 rounded-full bg-white shadow", on ? "right-1" : "left-1")} />
                          </button>
                          <div className="min-w-0 flex-1">
                            <p className="font-extrabold">{s.label}</p>
                            <p className="text-sm text-muted">{s.description}</p>
                          </div>
                          <div className="text-right">
                            {on && s.basis === "per_staff" ? (
                              <QtyStepper qty={svc[s.id]} onChange={(n) => setSvc((c) => ({ ...c, [s.id]: Math.max(1, n) }))} min={1} max={200} label="staff" size="sm" />
                            ) : (
                              <p className="text-sm font-bold">
                                {formatNaira(s.priceKobo)}
                                <span className="font-normal text-muted">{s.basis === "per_guest" ? " / guest" : s.basis === "per_staff" ? " / staff" : ""}</span>
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>
              )}

              {step === 4 && (
                <Card title="Your details">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Your name" htmlFor="bname">
                      <input id="bname" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className="field" />
                    </Field>
                    <Field label="Phone (WhatsApp if possible)" htmlFor="bphone">
                      <input id="bphone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" className="field" />
                    </Field>
                    <Field label="Email (for the written quote)" htmlFor="bemail" className="sm:col-span-2">
                      <input id="bemail" value={email} onChange={(e) => setEmail(e.target.value)} type="email" autoComplete="email" className="field" />
                    </Field>
                    <Field label="Anything else we should know?" htmlFor="bnotes" className="sm:col-span-2" hint="Allergies, halal needs, colour theme, VIP table…">
                      <textarea id="bnotes" value={notes} onChange={(e) => setNotes(e.target.value)} rows={4} maxLength={1000} className="field !h-auto py-3" />
                    </Field>
                  </div>
                </Card>
              )}

              {step === 5 && (
                <div className="space-y-4">
                  <Card title="Check everything">
                    <dl className="grid gap-4 text-sm sm:grid-cols-2">
                      <Item k="Occasion" v={occ?.label} onEdit={() => go(0)} />
                      <Item k="Date & time" v={`${formatDate(date, { weekday: "short" })} · ${formatTime(time)}`} onEdit={() => go(0)} />
                      <Item k="Guests" v={`${guests}`} onEdit={() => go(0)} />
                      <Item k="Venue" v={`${venue?.line ?? ""}${landmark ? ` (${landmark})` : ""} · ${venueType}`} onEdit={() => go(1)} />
                      <Item k="Menu" v={[estimate.packageLine?.name, ...estimate.lines.map((l) => `${l.name} ×${l.qty}`)].filter(Boolean).join(", ")} onEdit={() => go(2)} />
                      <Item k="Services" v={estimate.serviceLines.map((s) => s.label).join(", ") || "None"} onEdit={() => go(3)} />
                      <Item k="Contact" v={`${name} · ${phone}${email ? ` · ${email}` : ""}`} onEdit={() => go(4)} />
                    </dl>
                  </Card>
                  <p className="rounded-2xl bg-gold-soft/60 p-4 text-sm">
                    <strong>Nothing to pay yet.</strong> We’ll review your request and send a written quote within 24 hours. A {site.catering.depositPercent}% deposit secures your date once you accept it.
                  </p>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {error && (
              <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} role="alert" className="mt-4 rounded-2xl bg-red-soft px-4 py-3 text-sm font-semibold text-red-700">
                {error}
              </motion.p>
            )}
          </AnimatePresence>

          <div className="mt-6 hidden items-center justify-between lg:flex">
            <button type="button" onClick={() => go(step - 1)} disabled={step === 0} className={buttonClass("ghost", "lg", "disabled:invisible")}>
              <ArrowLeft className="h-5 w-5" /> Back
            </button>
            <NextButton step={step} pending={pending} onNext={() => go(step + 1)} onSubmit={submit} />
          </div>
        </div>

        {/* Live estimate */}
        <aside className="hidden lg:block">
          <div className="sticky top-24">
            <Estimate estimate={estimate} guests={guests} occasion={occ?.label} date={date} />
          </div>
        </aside>
      </div>

      {/* Mobile bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-cream/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl lg:hidden">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-sm text-muted">
            Estimate · {guests} guests
          </span>
          <span className="font-extrabold">
            <Money kobo={estimate.totalKobo} />
          </span>
        </div>
        <div className="flex gap-2">
          {step > 0 && (
            <button type="button" onClick={() => go(step - 1)} className={buttonClass("outline", "lg", "px-4")} aria-label="Back">
              <ArrowLeft className="h-5 w-5" />
            </button>
          )}
          <NextButton step={step} pending={pending} onNext={() => go(step + 1)} onSubmit={submit} className="flex-1" />
        </div>
      </div>
    </div>
  );
}

function NextButton({ step, pending, onNext, onSubmit, className }: { step: number; pending: boolean; onNext: () => void; onSubmit: () => void; className?: string }) {
  const last = step === STEPS.length - 1;
  return (
    <motion.button whileTap={{ scale: 0.97 }} type="button" onClick={last ? onSubmit : onNext} disabled={pending} className={buttonClass(last ? "green" : "primary", "lg", className)}>
      {pending ? (
        <LoaderCircle className="h-5 w-5 animate-spin" />
      ) : last ? (
        <>
          <Sparkles className="h-5 w-5" /> Send my request
        </>
      ) : (
        <>
          Next: {STEPS[step + 1]} <ArrowRight className="h-5 w-5" />
        </>
      )}
    </motion.button>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 text-lg font-extrabold">{title}</h2>
      {children}
    </section>
  );
}

function Item({ k, v, onEdit }: { k: string; v?: string; onEdit: () => void }) {
  return (
    <div className="rounded-2xl bg-cream-100/70 p-3.5">
      <dt className="flex items-center justify-between text-xs font-bold text-muted">
        {k}
        <button type="button" onClick={onEdit} className="font-extrabold text-red hover:underline">
          Edit
        </button>
      </dt>
      <dd className="mt-1 font-bold">{v || "–"}</dd>
    </div>
  );
}

function Estimate({ estimate, guests, occasion, date }: { estimate: ReturnType<typeof cateringEstimate>; guests: number; occasion?: string; date: string }) {
  const lines = [
    ...(estimate.packageLine ? [{ id: estimate.packageLine.id, label: `${estimate.packageLine.name} × ${guests}`, kobo: estimate.packageLine.lineKobo }] : []),
    ...estimate.lines.map((l) => ({ id: l.id, label: `${l.name} × ${l.qty}`, kobo: l.lineKobo })),
    ...estimate.serviceLines.map((l) => ({ id: l.id, label: l.qty > 1 ? `${l.label} × ${l.qty}` : l.label, kobo: l.lineKobo })),
  ];
  return (
    <div className="overflow-hidden rounded-[2rem] bg-green text-cream shadow-lift">
      <div className="p-6">
        <p className="text-sm font-bold text-gold">Live estimate</p>
        <p className="mt-1 text-4xl font-extrabold">
          <Money kobo={estimate.totalKobo} />
        </p>
        <p className="mt-1 text-sm text-cream/70">
          {guests} guests · about {formatNaira(estimate.perGuestKobo)} each
        </p>
        <div className="mt-4 flex flex-wrap gap-2 text-xs">
          {occasion && <span className="rounded-full bg-white/10 px-2.5 py-1 font-bold">{occasion}</span>}
          {date && <span className="rounded-full bg-white/10 px-2.5 py-1 font-bold">{formatDate(date)}</span>}
          <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1 font-bold">
            <Users className="h-3 w-3" /> {guests}
          </span>
        </div>
      </div>
      <ul className="max-h-[40vh] space-y-2 overflow-y-auto border-t border-white/10 px-6 py-4 text-sm">
        {lines.length === 0 && <li className="text-cream/60">Pick a package or dishes to see the price.</li>}
        <AnimatePresence initial={false}>
          {lines.map((l) => (
            <motion.li key={l.id} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="flex justify-between gap-3">
              <span className="text-cream/85">{l.label}</span>
              <span className="shrink-0 font-bold">{formatNaira(l.kobo)}</span>
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      <p className="flex items-center gap-2 border-t border-white/10 bg-black/10 px-6 py-3 text-xs text-cream/70">
        <PackageCheck className="h-4 w-4 shrink-0 text-gold" /> Final price comes in your written quote.
      </p>
    </div>
  );
}
