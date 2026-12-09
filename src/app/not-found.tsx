import { ArrowRight } from "lucide-react";
import { AsciiAnimation } from "@/components/effects/ascii-animation";
import { ButtonLink } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="wrap grid items-center gap-10 py-12 lg:grid-cols-[1fr_1.2fr] lg:py-20">
      <div>
        <p className="display text-8xl text-red">404</p>
        <h1 className="display mt-2 text-4xl sm:text-5xl">This pot is empty.</h1>
        <p className="mt-3 max-w-md text-lg text-muted">The page you wanted isn’t here. It may have moved, or the link has a typo.</p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/menu" size="lg">
            See the menu <ArrowRight className="h-5 w-5" />
          </ButtonLink>
          <ButtonLink href="/" size="lg" variant="outline">
            Home
          </ButtonLink>
        </div>
      </div>
      <div className="overflow-hidden rounded-[2rem] bg-ink p-4 sm:p-6">
        <AsciiAnimation id="jollof-pot" cols={88} className="text-[0.42rem] text-gold sm:text-[0.55rem] lg:text-[0.6rem]" />
      </div>
    </div>
  );
}
