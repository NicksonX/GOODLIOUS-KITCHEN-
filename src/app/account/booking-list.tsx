import Link from "next/link";
import { FoodImage, StatusPill } from "@/components/ui";
import { occasions } from "@/config/catalog";
import { formatNaira } from "@/lib/money";
import { BOOKING_STATUS, OCCASION_LABEL } from "@/lib/status";
import type { Booking } from "@/lib/db/types";
import { formatDate } from "@/lib/utils";

export function BookingList({ bookings }: { bookings: Booking[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2">
      {bookings.map((b) => {
        const st = BOOKING_STATUS[b.status];
        return (
          <li key={b.ref}>
            <Link href={`/catering/bookings/${b.ref}`} className="card group block overflow-hidden transition hover:shadow-lift">
              <div className="relative">
                <FoodImage id={occasions.find((o) => o.id === b.occasion)?.photo ?? "buffet-service"} sizes="400px" className="aspect-[16/7]" imgClassName="transition-transform duration-700 group-hover:scale-105" />
                <div className="absolute left-3 top-3">
                  <StatusPill tone={st.tone} pulse={st.tone === "action"} className="bg-white">
                    {st.customer}
                  </StatusPill>
                </div>
              </div>
              <div className="p-4">
                <p className="font-extrabold">{OCCASION_LABEL[b.occasion] ?? b.occasion} · {b.guests} guests</p>
                <p className="text-sm text-muted">
                  {formatDate(b.date, { weekday: "short" })} · {b.ref}
                </p>
                <p className="mt-2 text-sm font-bold">{b.quote ? `Quote ${formatNaira(b.quote.totalKobo)}` : `Estimate ${formatNaira(b.estimate.totalKobo)}`}</p>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
