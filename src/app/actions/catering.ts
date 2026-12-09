"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { site } from "@/config/site";
import { cateringEstimate } from "@/lib/pricing";
import {
  acceptQuote as acceptQuoteRecord,
  cancelBooking as markBookingCancelled,
  createBooking,
  findBookingFor,
} from "@/lib/db/repo/bookings";
import { getUser, rememberGuestRef } from "@/lib/session";
import { emailBooking } from "@/lib/email/notify";

const bookingSchema = z.object({
  occasion: z.string().min(1, "Pick the occasion"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick the event date"),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a serving time"),
  guests: z.number().int().min(site.catering.minGuests, `We cater for ${site.catering.minGuests} guests or more`).max(site.catering.maxGuests),
  venue: z.object({
    line: z.string().trim().min(6, "Add the venue address"),
    landmark: z.string().trim().max(160).optional(),
    lat: z.number().nullable(),
    lng: z.number().nullable(),
    type: z.enum(["indoor", "outdoor", "both"]),
  }),
  packageId: z.string().nullable(),
  items: z.array(z.object({ itemId: z.string(), qty: z.number().int().min(0).max(5000) })).max(60),
  services: z.array(z.object({ id: z.string(), qty: z.number().int().min(0).max(500) })).max(20),
  name: z.string().trim().min(2, "Add your name"),
  phone: z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Add a phone number we can call"),
  email: z.union([z.email("Enter a valid email"), z.literal("")]).optional(),
  notes: z.string().trim().max(1000).optional(),
});

export async function submitBooking(input: unknown): Promise<{ ok: true; ref: string } | { ok: false; message: string }> {
  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;
  const earliest = new Date(Date.now() + site.catering.leadTimeDays * 86_400_000).toISOString().slice(0, 10);
  if (v.date < earliest) return { ok: false, message: `We need at least ${site.catering.leadTimeDays} days' notice. Pick ${earliest} or later, or chat with us for rush events.` };
  if (!v.packageId && !v.items.some((i) => i.qty > 0)) return { ok: false, message: "Pick a package or add at least one dish." };

  const estimate = cateringEstimate({ guests: v.guests, packageId: v.packageId, items: v.items, services: v.services });
  const user = await getUser();
  const booking = await createBooking({
    userId: user?.id ?? null,
    occasion: v.occasion,
    date: v.date,
    time: v.time,
    guests: v.guests,
    venue: v.venue,
    packageId: v.packageId,
    estimate,
    serviceIds: estimate.serviceLines.map((s) => s.id),
    contact: { name: v.name, phone: v.phone, email: v.email || undefined },
    notes: v.notes || undefined,
  });
  await rememberGuestRef(booking.ref);
  revalidatePath("/admin", "layout");
  await emailBooking(booking.ref, "received");
  return { ok: true, ref: booking.ref };
}

export async function acceptQuote(ref: string) {
  const user = await getUser();
  const b = await findBookingFor(ref, user);
  if (!b || b.status !== "quoted" || !b.quote) return { ok: false, message: "This quote can't be accepted right now." };
  if (b.quote.validUntil < new Date().toISOString().slice(0, 10)) return { ok: false, message: "This quote has expired. Ask us for a fresh one." };

  // Status, accepted stamp and timeline move together, inside a locked row.
  const result = await acceptQuoteRecord(ref, new Date().toISOString().slice(0, 10));
  if (result === "expired") return { ok: false, message: "This quote has expired. Ask us for a fresh one." };
  if (result === "unavailable") return { ok: false, message: "This quote can't be accepted right now." };
  revalidatePath(`/catering/bookings/${ref}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function cancelBooking(ref: string) {
  const user = await getUser();
  const b = await findBookingFor(ref, user);
  if (!b || !["new", "reviewing", "quoted"].includes(b.status)) return { ok: false, message: "Chat with us to change a confirmed booking." };
  await markBookingCancelled(ref);
  revalidatePath(`/catering/bookings/${ref}`);
  return { ok: true };
}
