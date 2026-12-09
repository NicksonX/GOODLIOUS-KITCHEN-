import "server-only";
import { and, count, desc, eq, inArray, ne, sql } from "drizzle-orm";
import type { CateringEstimate } from "@/lib/pricing";
import { createReference } from "@/lib/reference";
import { guestRefs } from "@/lib/session";
import { db } from "../client";
import { newId } from "../ids";
import { mapBooking } from "../mappers";
import { bookings } from "../schema";
import type { Booking, BookingStatus, PublicUser, Quote, TimelineEntry } from "../types";

export type NewBookingInput = {
  userId: string | null;
  occasion: string;
  date: string;
  time: string;
  guests: number;
  venue: Booking["venue"];
  packageId: string | null;
  estimate: CateringEstimate;
  serviceIds: string[];
  contact: Booking["contact"];
  notes?: string;
};

export type QuoteInput = Omit<Quote, "sentAt" | "acceptedAt">;

const appendTimeline = (entry: TimelineEntry) =>
  sql`${bookings.timeline} || ${JSON.stringify([entry])}::jsonb`;

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

/** Catering request. The reference is unique, so a clash retries once. */
export async function createBooking(input: NewBookingInput): Promise<Booking> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const now = new Date();
    try {
      const [row] = await db
        .insert(bookings)
        .values({
          id: newId("b"),
          ref: createReference("EV"),
          userId: input.userId,
          occasion: input.occasion,
          date: input.date,
          time: input.time,
          guests: input.guests,
          venue: input.venue,
          packageId: input.packageId,
          estimate: input.estimate,
          serviceIds: input.serviceIds,
          contactName: input.contact.name,
          contactPhone: input.contact.phone,
          contactEmail: input.contact.email ?? null,
          notes: input.notes ?? null,
          status: "new",
          timeline: [{ status: "new", at: now.toISOString(), by: "customer" }],
          createdAt: now,
        })
        .returning();
      return mapBooking(row);
    } catch (error) {
      lastError = error;
      if (!isUniqueViolation(error) || attempt === 1) throw error;
    }
  }
  throw lastError;
}

export async function bookingsFor(userId: string): Promise<Booking[]> {
  const rows = await db
    .select()
    .from(bookings)
    .where(eq(bookings.userId, userId))
    .orderBy(desc(bookings.createdAt));
  return rows.map(mapBooking);
}

export async function findBookingByRef(ref: string): Promise<Booking | null> {
  const [row] = await db.select().from(bookings).where(eq(bookings.ref, ref)).limit(1);
  return row ? mapBooking(row) : null;
}

/** The booking when this visitor may see it: its customer, the kitchen, or a guest on this device. */
export async function findBookingFor(ref: string, user: PublicUser | null): Promise<Booking | null> {
  const booking = await findBookingByRef(ref);
  if (!booking) return null;
  if (user?.role === "owner") return booking;
  if (user && booking.userId === user.id) return booking;
  if ((await guestRefs()).includes(ref)) return booking;
  return null;
}

export async function listBookings(): Promise<Booking[]> {
  const rows = await db.select().from(bookings).orderBy(desc(bookings.createdAt));
  return rows.map(mapBooking);
}

export async function countBookings(statuses: BookingStatus[]): Promise<number> {
  if (!statuses.length) return 0;
  const [row] = await db.select({ n: count() }).from(bookings).where(inArray(bookings.status, statuses));
  return Number(row?.n ?? 0);
}

export async function setBookingStatus(ref: string, status: BookingStatus, note?: string): Promise<boolean> {
  const entry: TimelineEntry = {
    status,
    at: new Date().toISOString(),
    by: "kitchen",
    note: note?.slice(0, 200) || undefined,
  };
  const rows = await db
    .update(bookings)
    .set({ status, timeline: appendTimeline(entry) })
    .where(and(eq(bookings.ref, ref), ne(bookings.status, status)))
    .returning({ id: bookings.id });
  return rows.length > 0;
}

export async function addBookingNote(ref: string, body: string): Promise<boolean> {
  const rows = await db
    .update(bookings)
    .set({
      internalNotes: sql`${bookings.internalNotes} || ${JSON.stringify([{ at: new Date().toISOString(), body }])}::jsonb`,
    })
    .where(eq(bookings.ref, ref))
    .returning({ id: bookings.id });
  return rows.length > 0;
}

/** Owner sends (or replaces) a quote; the booking moves to "quoted" in the same UPDATE. */
export async function sendQuote(ref: string, quote: QuoteInput): Promise<boolean> {
  const at = new Date().toISOString();
  const entry: TimelineEntry = { status: "quoted", at, by: "kitchen" };
  const rows = await db
    .update(bookings)
    .set({
      quote: { ...quote, sentAt: at },
      status: "quoted",
      timeline: appendTimeline(entry),
    })
    .where(eq(bookings.ref, ref))
    .returning({ id: bookings.id });
  return rows.length > 0;
}

/**
 * Customer accepts a quote. Locks the row, checks it is still open and in
 * date, then writes the status, the accepted stamp and the timeline together.
 */
export async function acceptQuote(
  ref: string,
  today: string,
): Promise<"accepted" | "expired" | "unavailable"> {
  return db.transaction(async (tx) => {
    const [row] = await tx.select().from(bookings).where(eq(bookings.ref, ref)).for("update");
    if (!row || row.status !== "quoted" || !row.quote) return "unavailable";
    if (row.quote.validUntil < today) return "expired";
    const at = new Date().toISOString();
    const entry: TimelineEntry = { status: "accepted", at, by: "customer" };
    await tx
      .update(bookings)
      .set({
        status: "accepted",
        quote: { ...row.quote, acceptedAt: at },
        timeline: sql`${bookings.timeline} || ${JSON.stringify([entry])}::jsonb`,
      })
      .where(eq(bookings.id, row.id));
    return "accepted";
  });
}

/** Customer cancels while the booking is still a request or a quote. */
export async function cancelBooking(ref: string): Promise<boolean> {
  const entry: TimelineEntry = { status: "cancelled", at: new Date().toISOString(), by: "customer" };
  const rows = await db
    .update(bookings)
    .set({ status: "cancelled", timeline: appendTimeline(entry) })
    .where(and(eq(bookings.ref, ref), inArray(bookings.status, ["new", "reviewing", "quoted"])))
    .returning({ id: bookings.id });
  return rows.length > 0;
}
