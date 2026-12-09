import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import { Reveal } from "@/components/motion";
import { FoodImage } from "@/components/ui";
import { TrackForm } from "./track-form";

export const metadata: Metadata = { title: "Track an order or booking" };

export default function TrackPage() {
  return (
    <div className="wrap grid gap-10 py-8 lg:grid-cols-2 lg:items-center lg:py-16">
      <Reveal>
        <span className="grid h-14 w-14 place-items-center rounded-2xl bg-red-soft text-red">
          <PackageSearch className="h-7 w-7" />
        </span>
        <h1 className="display mt-5 text-5xl sm:text-6xl">
          Where’s my <em className="text-red">food?</em>
        </h1>
        <p className="mt-3 max-w-md text-lg text-muted">Enter your reference and the phone number you used. Works for food orders (GL-), event bookings (EV-) and support requests (SP-).</p>
        <div className="mt-8 max-w-md">
          <TrackForm />
        </div>
      </Reveal>
      <div className="relative hidden aspect-square lg:block">
        <div className="absolute inset-[8%] rounded-full bg-cream-200" />
        <FoodImage id="takeaway-pack" sizes="40vw" className="absolute inset-[14%] rounded-full ring-[12px] ring-white" />
      </div>
    </div>
  );
}
