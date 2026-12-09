import type { Metadata } from "next";
import { ArrowRight, CalendarCheck, Check, ChefHat, ClipboardList, HandCoins, MessageSquareQuote, Utensils } from "lucide-react";
import Link from "next/link";
import { ImageAccordion } from "@/components/effects/image-accordion";
import { SpiralGallery } from "@/components/effects/spiral-gallery";
import { VenomButton } from "@/components/effects/venom-button";
import { Reveal, TiltCard } from "@/components/motion";
import { ButtonLink, FoodImage, SectionHeading } from "@/components/ui";
import { cateringItems, cateringPackages, services } from "@/config/catalog";
import { site } from "@/config/site";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Event catering",
  description: "Nigerian catering for weddings, JW assemblies and conventions, office events and burials in Port Harcourt. Build your menu with live prices and get a written quote in 24 hours.",
};

const steps = [
  { icon: ClipboardList, title: "Tell us about the event", body: "Date, guests, venue. Use your location or search the address." },
  { icon: Utensils, title: "Build your menu", body: "Pick a package or choose dishes with photos. The price updates as you go." },
  { icon: MessageSquareQuote, title: "Get your quote", body: "We confirm the menu and send a written quote within 24 hours." },
  { icon: HandCoins, title: "Pay the deposit", body: `${site.catering.depositPercent}% secures your date. The rest is due before the event.` },
];

const faqs = [
  { q: "How far ahead should I book?", a: `At least ${site.catering.leadTimeDays} days for most events, and 3 – 4 weeks for weddings over 300 guests. For rush jobs, chat with us and we'll see what we can do.` },
  { q: "Is the price on the site final?", a: "It's an estimate built from our current prices. We send a written quote after checking the menu, venue and date. Quotes are valid for 7 days." },
  { q: "Do you bring plates and chafing dishes?", a: "Yes, with the buffet setup service. We can also supply takeaway packs, serving staff, ice and drinks service." },
  { q: "Can we do a tasting?", a: "For weddings and events over 150 guests we offer a tasting for two at our kitchen in GRA, booked after you accept the quote." },
  { q: "Which areas do you cover?", a: "Anywhere in Port Harcourt and Obio/Akpor. Events in Eleme, Oyigbo, Onne, Bonny, Owerri or Yenagoa are possible with a transport fee in the quote." },
];

export default function CateringPage() {
  const preview = ["c-jollof", "c-small-chops", "c-asun", "c-egusi", "c-suya-station", "c-chapman", "c-fish", "c-puff-puff"].map((id) => cateringItems.find((i) => i.id === id)!);
  return (
    <>
      <section className="relative bg-cream-100">
        <SpiralGallery>
          <p className="eyebrow">Event catering in {site.city}</p>
          <h1 className="display mt-3 text-5xl sm:text-6xl lg:text-7xl">
            Owambe? <em className="text-red">We go cook.</em>
          </h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-muted">
            From {site.catering.minGuests} to {site.catering.maxGuests.toLocaleString()} guests. Pick dishes with photos, see your price live, and get a written quote in a day.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <ButtonLink href="/catering/book" size="lg">
              Plan my event <ArrowRight className="h-5 w-5" />
            </ButtonLink>
            <ButtonLink href="#packages" size="lg" variant="outline">
              See packages
            </ButtonLink>
          </div>
        </SpiralGallery>
      </section>

      <section className="wrap mt-20">
        <SectionHeading eyebrow="Occasions" title="Whatever you're celebrating" body="Hover or tap an occasion to see what we usually cook for it." />
        <Reveal className="mt-8">
          <ImageAccordion />
        </Reveal>
      </section>

      <section id="packages" className="wrap mt-24 scroll-mt-24">
        <SectionHeading eyebrow="Packages" title="Simple per-guest pricing" body="Pick a package to start. You can add dishes, trays and services on top when you book." center />
        <div className="mt-10 grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {cateringPackages.map((p, i) => (
            <Reveal key={p.id} delay={i * 0.08}>
              <TiltCard max={5} className="h-full">
                <article className={cn("relative flex h-full flex-col overflow-hidden rounded-[2rem]", p.highlight ? "bg-green text-cream shadow-lift" : "card")}>
                  {p.highlight && <span className="absolute right-4 top-4 z-10 rounded-full bg-gold px-3 py-1 text-xs font-extrabold text-ink">Most booked</span>}
                  <FoodImage id={p.photo} sizes="(min-width:1024px) 33vw, 100vw" className="aspect-[16/10]" />
                  <div className="flex flex-1 flex-col p-6">
                    <h3 className="display text-3xl">{p.name}</h3>
                    <p className="mt-1">
                      <span className="text-3xl font-extrabold">{formatNaira(p.perGuestKobo)}</span>
                      <span className={cn("text-sm", p.highlight ? "text-cream/70" : "text-muted")}> per guest</span>
                    </p>
                    <ul className="mt-5 space-y-2 text-sm">
                      {p.includes.map((x) => (
                        <li key={x} className="flex gap-2">
                          <Check className={cn("mt-0.5 h-4 w-4 shrink-0", p.highlight ? "text-gold" : "text-green-500")} /> {x}
                        </li>
                      ))}
                    </ul>
                    <p className={cn("mt-5 text-sm", p.highlight ? "text-cream/70" : "text-muted")}>100 guests ≈ {formatNaira(p.perGuestKobo * 100)}</p>
                    <Link
                      href={`/catering/book?package=${p.id}`}
                      className={cn("mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full font-extrabold transition", p.highlight ? "bg-red text-white hover:bg-red-700" : "bg-ink text-cream hover:bg-ink/85")}
                    >
                      Start with {p.name} <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              </TiltCard>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="wrap mt-24">
        <SectionHeading
          eyebrow="Or build your own"
          title="Pick dish by dish"
          body="Every dish has a photo and a price per guest or per tray. Add as many as you like."
          action={
            <ButtonLink href="/catering/book?mode=custom" variant="outline">
              Build my menu <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          }
        />
        <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {preview.map((it, i) => (
            <Reveal key={it.id} delay={(i % 4) * 0.05} className="group">
              <div className="relative overflow-hidden rounded-[1.5rem]">
                <FoodImage id={it.photo} sizes="25vw" className="aspect-square" imgClassName="transition-transform duration-700 group-hover:scale-110" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/85 to-transparent p-3 pt-10 text-cream">
                  <p className="font-extrabold leading-tight">{it.name}</p>
                  <p className="text-sm text-cream/80">
                    {formatNaira(it.priceKobo)} {it.basis === "per_guest" ? "/ guest" : `/ tray (${it.serves})`}
                  </p>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="mt-24 bg-green py-20 text-cream wave-top">
        <div className="wrap">
          <SectionHeading eyebrow="How it works" title="From first click to last plate" className="[&_h2]:text-cream [&_p]:text-cream/75" />
          <ol className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <Reveal key={s.title} as="li" delay={i * 0.08} className="rounded-[1.75rem] bg-white/8 p-6">
                <span className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gold text-ink">
                    <s.icon className="h-6 w-6" />
                  </span>
                  <span className="display text-5xl text-white/15">{i + 1}</span>
                </span>
                <h3 className="mt-5 text-lg font-extrabold">{s.title}</h3>
                <p className="mt-1 text-sm text-cream/75">{s.body}</p>
              </Reveal>
            ))}
          </ol>
          <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {services.map((s) => (
              <div key={s.id} className="rounded-2xl border border-white/10 p-4">
                <p className="font-extrabold">{s.label}</p>
                <p className="mt-1 text-sm text-cream/70">{s.description}</p>
                <p className="mt-2 text-sm font-bold text-gold">
                  {formatNaira(s.priceKobo)} {s.basis === "flat" ? "" : s.basis === "per_guest" ? "/ guest" : "/ staff"}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wrap mt-24 grid gap-10 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <SectionHeading eyebrow="Questions" title="Good to know" />
          <div className="mt-6 flex items-center gap-3 rounded-2xl bg-cream-100 p-4">
            <ChefHat className="h-6 w-6 text-red" />
            <p className="text-sm">
              Still unsure?{" "}
              <Link href="/support/new?topic=catering" className="font-bold text-red underline">
                Ask the events team
              </Link>
            </p>
          </div>
        </div>
        <div className="divide-y divide-line rounded-[2rem] border border-line bg-white">
          {faqs.map((f) => (
            <details key={f.q} className="group px-6 py-5 [&_summary::-webkit-details-marker]:hidden">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-extrabold">
                {f.q}
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream-100 text-lg transition group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section
        className="relative mt-24 overflow-hidden py-20 text-center"
        style={{ backgroundImage: "radial-gradient(600px circle at var(--vx, 50%) var(--vy, 50%), rgb(212 42 30 / calc(var(--venom, 0) * 0.16)), transparent 70%)" }}
      >
        <CalendarCheck className="mx-auto h-10 w-10 text-red" />
        <h2 className="display mx-auto mt-4 max-w-2xl text-5xl sm:text-6xl">
          Lock in your date <em className="text-red">today.</em>
        </h2>
        <p className="mx-auto mt-3 max-w-md text-muted">It takes about three minutes. No payment until you’ve seen and accepted your quote.</p>
        <div className="mt-10">
          <VenomButton href="/catering/book">
            Plan my event <ArrowRight className="h-5 w-5" />
          </VenomButton>
        </div>
      </section>
    </>
  );
}
