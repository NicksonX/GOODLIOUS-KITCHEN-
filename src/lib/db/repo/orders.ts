import "server-only";
import { and, count, desc, eq, ne, sql } from "drizzle-orm";
import { createReference } from "@/lib/reference";
import { guestRefs } from "@/lib/session";
import { db } from "../client";
import { newId } from "../ids";
import { mapOrder } from "../mappers";
import { orders } from "../schema";
import type { Order, OrderStatus, PaymentMethod, PublicUser, TimelineEntry } from "../types";
import { addAddressIfNew } from "./users";

/** Everything needed to place an order; the repository owns ids, refs and times. */
export type NewOrderInput = {
  userId: string | null;
  contact: Order["contact"];
  lines: Order["lines"];
  fulfilment: Order["fulfilment"];
  address: Order["address"];
  distanceKm: number | null;
  scheduledFor: string | null;
  note?: string;
  payment: PaymentMethod;
  paid?: boolean;
  subtotalKobo: number;
  deliveryKobo: number;
  serviceKobo: number;
  totalKobo: number;
  etaMins: number;
  status?: OrderStatus;
};

const appendTimeline = (entry: TimelineEntry) =>
  sql`${orders.timeline} || ${JSON.stringify([entry])}::jsonb`;

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

/**
 * Insert an order and, on a signed-in customer's first delivery to a new
 * address, remember that address — both in one transaction.
 *
 * The reference is unique. If two people happen to draw the same code, the
 * whole transaction is retried once with a fresh one.
 */
export async function createOrder(
  input: NewOrderInput,
  opts: { saveAddressFor?: string } = {},
): Promise<Order> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const now = new Date();
    const timeline: TimelineEntry[] = [{ status: "placed", at: now.toISOString(), by: "customer" }];
    try {
      return await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(orders)
          .values({
            id: newId("o"),
            ref: createReference("GL"),
            userId: input.userId,
            contactName: input.contact.name,
            contactPhone: input.contact.phone,
            contactEmail: input.contact.email ?? null,
            lines: input.lines,
            fulfilment: input.fulfilment,
            address: input.address,
            distanceKm: input.distanceKm,
            scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
            note: input.note ?? null,
            payment: input.payment,
            paid: input.paid ?? false,
            subtotalKobo: input.subtotalKobo,
            deliveryKobo: input.deliveryKobo,
            serviceKobo: input.serviceKobo,
            totalKobo: input.totalKobo,
            status: input.status ?? "placed",
            etaMins: input.etaMins,
            timeline,
            createdAt: now,
          })
          .returning();

        if (opts.saveAddressFor && input.address && input.address.lat != null && input.address.lng != null) {
          await addAddressIfNew(tx, opts.saveAddressFor, {
            id: newId("a"),
            label: input.address.label ?? "",
            line: input.address.line,
            landmark: input.address.landmark,
            lat: input.address.lat,
            lng: input.address.lng,
          });
        }
        return mapOrder(row);
      });
    } catch (error) {
      lastError = error;
      if (!isUniqueViolation(error) || attempt === 1) throw error;
    }
  }
  throw lastError;
}

export async function ordersFor(userId: string): Promise<Order[]> {
  const rows = await db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  return rows.map(mapOrder);
}

export async function findOrderByRef(ref: string): Promise<Order | null> {
  const [row] = await db.select().from(orders).where(eq(orders.ref, ref)).limit(1);
  return row ? mapOrder(row) : null;
}

/** The order when this visitor may see it: its owner, the kitchen, or a guest on the device that placed it. */
export async function findOrderFor(ref: string, user: PublicUser | null): Promise<Order | null> {
  const order = await findOrderByRef(ref);
  if (!order) return null;
  if (user?.role === "owner") return order;
  if (user && order.userId === user.id) return order;
  if ((await guestRefs()).includes(ref)) return order;
  return null;
}

export async function listOrders(): Promise<Order[]> {
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  return rows.map(mapOrder);
}

export async function countOrders(status?: OrderStatus): Promise<number> {
  const [row] = status
    ? await db.select({ n: count() }).from(orders).where(eq(orders.status, status))
    : await db.select({ n: count() }).from(orders);
  return Number(row?.n ?? 0);
}

/** Customer cancelled before the kitchen started. No-op if it is too late. */
export async function cancelOrder(ref: string): Promise<boolean> {
  const entry: TimelineEntry = { status: "cancelled", at: new Date().toISOString(), by: "customer" };
  const rows = await db
    .update(orders)
    .set({ status: "cancelled", timeline: appendTimeline(entry) })
    .where(and(eq(orders.ref, ref), eq(orders.status, "placed")))
    .returning({ id: orders.id });
  return rows.length > 0;
}

export async function rateOrder(ref: string, rating: number): Promise<void> {
  const value = Math.min(5, Math.max(1, Math.round(rating)));
  await db
    .update(orders)
    .set({ rating: value })
    .where(and(eq(orders.ref, ref), eq(orders.status, "delivered")));
}

/**
 * Kitchen moves an order along. The timeline is appended inside the same
 * UPDATE, so two taps can't overwrite each other's entry.
 */
export async function setOrderStatus(ref: string, status: OrderStatus): Promise<boolean> {
  const entry: TimelineEntry = { status, at: new Date().toISOString(), by: "kitchen" };
  const rows = await db
    .update(orders)
    .set({
      status,
      timeline: appendTimeline(entry),
      // Cash and card are paid on delivery; bank transfers are paid in advance.
      paid: sql`case when ${status} = 'delivered' and ${orders.payment} <> 'transfer' then true else ${orders.paid} end`,
    })
    .where(and(eq(orders.ref, ref), ne(orders.status, status)))
    .returning({ id: orders.id });
  return rows.length > 0;
}

export async function markOrderPaid(ref: string, paid: boolean): Promise<void> {
  await db.update(orders).set({ paid }).where(eq(orders.ref, ref));
}

/* ---------------------------- Online payments ---------------------------- */

/** Remember the Bachs checkout id so the webhook can find this order. */
export async function setOrderPaymentRef(ref: string, paymentRef: string): Promise<void> {
  await db.update(orders).set({ paymentRef }).where(eq(orders.ref, ref));
}

export async function findOrderByPaymentRef(paymentRef: string): Promise<Order | null> {
  const [row] = await db.select().from(orders).where(eq(orders.paymentRef, paymentRef)).limit(1);
  return row ? mapOrder(row) : null;
}

/** Mark paid once, appending a timeline note. Safe to call from the webhook twice. */
export async function markOrderPaidByRef(ref: string, note: string): Promise<boolean> {
  const entry: TimelineEntry = { status: "paid", at: new Date().toISOString(), by: "system", note };
  const rows = await db
    .update(orders)
    .set({ paid: true, timeline: appendTimeline(entry) })
    .where(and(eq(orders.ref, ref), eq(orders.paid, false)))
    .returning({ id: orders.id });
  return rows.length > 0;
}
