import type { Metadata } from "next";
import { ArrowRight, Flame, HeartHandshake, Leaf } from "lucide-react";
import { ParticlePortrait } from "@/components/effects/particle-portrait";
import { Reveal } from "@/components/motion";
import { ButtonLink, FoodImage } from "@/components/ui";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "About us", description: "Goodlicious is a Port Harcourt kitchen cooking Nigerian food for delivery and events." };

const values = [
  { icon: Flame, title: "Proper fire", body: "Jollof cooked down until the bottom smokes. Suya over real coals. No shortcuts that you can taste." },
  { icon: Leaf, title: "Market-fresh", body: "Peppers, tomatoes and meat bought fresh. What we cook today, we bought this week." },
  { icon: HeartHandshake, title: "Owambe manners", body: "On time, well dressed, calm under pressure. Your guests are our guests." },
];

export default function AboutPage() {
  return (
    <>
      <section className="wrap grid items-center gap-10 pt-6 lg:grid-cols-2 lg:pt-12">
        <Reveal>
          <p className="eyebrow">About {site.name}</p>
          <h1 className="display mt-3 text-5xl sm:text-6xl lg:text-7xl">
            A Port Harcourt kitchen, <em className="text-red">cooking like home.</em>
          </h1>
          <p className="mt-5 max-w-lg text-lg text-muted">
            We started by cooking for friends’ parties. Then the friends started sending their friends. Today we cook every day for delivery across Port Harcourt, and for events from 20 guests to 2,000.
          </p>
          <p className="mt-3 max-w-lg text-muted">Move your cursor over the photo: our grill master, drawn in a few thousand points of light.</p>
        </Reveal>
        <div className="relative mx-auto aspect-[4/5] w-full max-w-md">
          <div className="absolute inset-0 rounded-[2.5rem] bg-ink" />
          <ParticlePortrait id="grill-master" className="absolute inset-0" />
        </div>
      </section>

      <section className="wrap mt-24 grid gap-4 md:grid-cols-3">
        {values.map((v, i) => (
          <Reveal key={v.title} delay={i * 0.08} className="card p-7">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-red-soft text-red">
              <v.icon className="h-6 w-6" />
            </span>
            <h2 className="mt-5 text-xl font-extrabold">{v.title}</h2>
            <p className="mt-1.5 text-muted">{v.body}</p>
          </Reveal>
        ))}
      </section>

      <section className="wrap mt-24 grid gap-6 lg:grid-cols-3">
        <FoodImage id="chef-buffet" sizes="33vw" className="aspect-[4/5] rounded-[2rem] lg:mt-12" />
        <FoodImage id="jollof-pot" sizes="33vw" className="aspect-[4/5] rounded-[2rem]" />
        <FoodImage id="clay-pot-buffet" sizes="33vw" className="aspect-[4/5] rounded-[2rem] lg:mt-24" />
      </section>

      <section className="wrap mt-24 rounded-[2.5rem] bg-green p-8 text-center text-cream sm:p-14">
        <h2 className="display text-4xl sm:text-5xl">
          Come and <em className="text-gold">taste it.</em>
        </h2>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/menu" size="lg">
            Order food <ArrowRight className="h-5 w-5" />
          </ButtonLink>
          <ButtonLink href="/catering" size="lg" variant="white" className="!bg-white/10 !text-cream !shadow-none hover:!bg-white/20">
            Event catering
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
