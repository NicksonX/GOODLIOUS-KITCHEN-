import { BOOKING_STATUS, OCCASION_LABEL } from "@/lib/status";
import type { Booking, BookingCard } from "@/lib/db/types";

/** Everything the customer filled in, frozen at the moment the chat starts. */
export function bookingCard(b: Booking): BookingCard {
  const e = b.estimate;
  return {
    ref: b.ref,
    occasion: OCCASION_LABEL[b.occasion] ?? b.occasion,
    date: b.date,
    time: b.time,
    guests: b.guests,
    venue: b.venue.line,
    venueType: b.venue.type,
    landmark: b.venue.landmark || undefined,
    items: [
      ...(e.packageLine ? [{ label: e.packageLine.name, qty: e.packageLine.guests }] : []),
      ...e.lines.map((l) => ({ label: l.name, qty: l.qty })),
    ],
    services: e.serviceLines.map((l) => ({ label: l.label, qty: l.qty })),
    estimateKobo: e.totalKobo,
    quoteKobo: b.quote?.totalKobo ?? null,
    depositKobo: b.quote?.depositKobo ?? null,
    status: BOOKING_STATUS[b.status].customer,
    notes: b.notes || undefined,
    contactName: b.contact.name,
    contactPhone: b.contact.phone,
  };
}
