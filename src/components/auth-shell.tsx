import type { ReactNode } from "react";
import { Reveal } from "./motion";
import { FoodImage } from "./ui";

export function AuthShell({ title, body, children, photo = "fried-rice-grilled-chicken" }: { title: ReactNode; body: string; children: ReactNode; photo?: string }) {
  return (
    <div className="wrap grid gap-10 py-8 lg:grid-cols-[1fr_1.05fr] lg:items-stretch lg:py-12">
      <div className="relative hidden overflow-hidden rounded-[2.5rem] bg-green lg:block">
        <FoodImage id={photo} sizes="50vw" priority className="absolute inset-0" />
        <div className="absolute inset-0 bg-gradient-to-t from-green via-green/30 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 p-10 text-cream">
          <p className="display text-5xl leading-[0.95]">
            Good food, <em className="text-gold">goodlicious.</em>
          </p>
          <p className="mt-3 max-w-sm text-cream/80">Save your addresses, reorder in two taps, track every order and manage your event bookings.</p>
        </div>
      </div>
      <Reveal className="mx-auto w-full max-w-md self-center">
        <h1 className="display text-5xl">{title}</h1>
        <p className="mt-2 text-muted">{body}</p>
        <div className="mt-8">{children}</div>
      </Reveal>
    </div>
  );
}
