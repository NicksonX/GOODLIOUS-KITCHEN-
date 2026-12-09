import { ArrowRight, BadgeCheck, Leaf, ShieldCheck, Timer } from "lucide-react";
import Link from "next/link";
import { BeforeAfterHero } from "@/components/effects/before-after-hero";
import { DitherBurst } from "@/components/effects/dither-burst";
import { ExplodedPlate } from "@/components/effects/exploded-plate";
import { ImageAccordion } from "@/components/effects/image-accordion";
import { LiquidImage } from "@/components/effects/liquid-image";
import { VenomButton } from "@/components/effects/venom-button";
import { Reveal } from "@/components/motion";
import { ButtonLink, SectionHeading } from "@/components/ui";
import { CateringTeaserStats, CategoryBubbles, ChefBadge, HowItWorks, MobileHero, PopularRow, PromoBanners } from "./home-sections";

const promises = [
  { icon: Leaf, title: "Cooked the same day", body: "Fresh peppers, fresh meat, fresh oil. We don't reheat yesterday's pot." },
  { icon: Timer, title: "Honest times", body: "You see the delivery time and fee before you pay, worked out from your address." },
  { icon: ShieldCheck, title: "Sealed and safe", body: "Every pack is sealed in the kitchen, so it reaches you the way it left us." },
  { icon: BadgeCheck, title: "Sorted if it's wrong", body: "Missing or wrong item? Tell support and we refund or replace it." },
];

export default function HomePage() {
  return (
    <>
      <section className="wrap pt-3 lg:pt-6">
        <div className="hidden lg:block">
          <BeforeAfterHero />
        </div>
        <MobileHero />
      </section>

      <section className="wrap mt-14 lg:mt-20" aria-labelledby="cats">
        <h2 id="cats" className="sr-only">
          Food categories
        </h2>
        <CategoryBubbles />
      </section>

      <section className="wrap mt-14 lg:mt-20">
        <PromoBanners />
      </section>

      <section className="wrap mt-20 lg:mt-28">
        <SectionHeading
          eyebrow="Popular right now"
          title="What PH is ordering"
          body="Tap + to add straight to your cart, or open a dish to pick your protein and extras."
          action={
            <ButtonLink href="/menu" variant="outline">
              Full menu <ArrowRight className="h-4 w-4" />
            </ButtonLink>
          }
        />
        <div className="mt-8">
          <PopularRow />
        </div>
      </section>

      <div className="mt-16">
        <ExplodedPlate />
      </div>

      <LiquidImage id="suya-vendor" className="mt-10 min-h-[34rem] text-cream lg:min-h-[40rem]">
        <div className="wrap flex min-h-[34rem] flex-col justify-center py-20 lg:min-h-[40rem]">
          <Reveal>
            <p className="font-bold text-gold">Grills & suya</p>
            <h2 className="display mt-3 max-w-xl text-5xl sm:text-6xl lg:text-7xl">
              Fresh off <em>the coals.</em>
            </h2>
            <p className="mt-4 max-w-md text-lg text-cream/85">Yaji-rubbed beef suya, smoky asun and peppered chicken, grilled when you order, not before.</p>
            <ButtonLink href="/menu#grills" size="lg" className="mt-7">
              Order grills <ArrowRight className="h-5 w-5" />
            </ButtonLink>
          </Reveal>
        </div>
      </LiquidImage>

      <section className="wrap mt-10">
        <SectionHeading eyebrow="How it works" title="Three taps to a hot plate" center />
        <div className="mt-10">
          <HowItWorks />
        </div>
      </section>

      <section className="mt-28 bg-green py-20 text-cream wave-top lg:py-28">
        <div className="wrap">
          <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:items-end">
            <Reveal>
              <ChefBadge />
              <h2 className="display mt-4 text-5xl sm:text-6xl">
                Catering for every <em className="text-gold">kind of party.</em>
              </h2>
              <p className="mt-4 max-w-lg text-lg text-cream/80">Pick your occasion, build the menu with photos and live prices, and we’ll send a written quote within a day.</p>
            </Reveal>
            <Reveal delay={0.1}>
              <CateringTeaserStats />
            </Reveal>
          </div>
          <Reveal className="mt-12">
            <ImageAccordion />
          </Reveal>
          <div className="mt-10 flex flex-wrap gap-3">
            <ButtonLink href="/catering/book" size="lg">
              Plan my event <ArrowRight className="h-5 w-5" />
            </ButtonLink>
            <ButtonLink href="/catering" size="lg" variant="white" className="!bg-white/10 !text-cream !shadow-none hover:!bg-white/20">
              Packages & prices
            </ButtonLink>
          </div>
        </div>
      </section>

      <section className="wrap mt-24">
        <SectionHeading eyebrow="Our promise" title="Food you can count on" center />
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {promises.map((p, i) => (
            <Reveal key={p.title} delay={i * 0.06} className="rounded-[2rem] border border-line bg-cream-100/60 p-6">
              <p.icon className="h-7 w-7 text-green-500" />
              <h3 className="mt-4 text-lg font-extrabold">{p.title}</h3>
              <p className="mt-1.5 text-sm text-muted">{p.body}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section
        className="relative mt-24 overflow-hidden"
        style={{ backgroundImage: "radial-gradient(600px circle at var(--vx, 50%) var(--vy, 50%), rgb(212 42 30 / calc(var(--venom, 0) * 0.14)), transparent 70%)" }}
      >
        <div className="wrap relative grid min-h-[34rem] items-center gap-10 py-16 lg:grid-cols-2">
          <Reveal className="relative z-10">
            <h2 className="display text-6xl sm:text-7xl lg:text-8xl">
              Hungry <em className="text-red">yet?</em>
            </h2>
            <p className="mt-4 max-w-md text-lg text-muted">Your next plate of jollof is a few taps away. Or start planning that party you keep talking about.</p>
            <div className="mt-10 flex flex-wrap items-center gap-6">
              <VenomButton href="/menu">
                Start my order <ArrowRight className="h-5 w-5" />
              </VenomButton>
              <Link href="/catering/book" className="font-extrabold text-green underline-offset-4 hover:underline">
                Plan an event instead
              </Link>
            </div>
          </Reveal>
          <DitherBurst id="jollof-grilled-chicken" className="aspect-square w-full max-w-xl justify-self-center" />
        </div>
      </section>
    </>
  );
}
