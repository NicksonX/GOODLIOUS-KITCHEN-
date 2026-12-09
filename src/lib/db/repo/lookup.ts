import "server-only";
import { findBookingByRef } from "./bookings";
import { findOrderByRef } from "./orders";
import { findTicketByRef } from "./tickets";

/**
 * Look up a reference plus the phone number that was used, for a guest on a
 * different device (the "Find my order" form).
 */
export async function verifyByPhone(ref: string, phone: string): Promise<string | null> {
  const digits = (s: string) => s.replace(/\D/g, "").slice(-10);
  const [order, booking, ticket] = await Promise.all([
    findOrderByRef(ref),
    findBookingByRef(ref),
    findTicketByRef(ref),
  ]);
  const hit = order ?? booking ?? ticket;
  if (!hit) return null;
  const stored = order ? order.contact.phone : booking ? booking.contact.phone : (ticket?.phone ?? "");
  return digits(stored) && digits(stored) === digits(phone) ? hit.ref : null;
}
