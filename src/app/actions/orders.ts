"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { site } from "@/config/site";
import { deliveryQuote, isAvailable, missingRequired, priceLine } from "@/lib/pricing";
import { menuById } from "@/config/catalog";
import {
  cancelOrder as markOrderCancelled,
  createOrder,
  findOrderFor,
  rateOrder as saveOrderRating,
} from "@/lib/db/repo/orders";
import { verifyByPhone } from "@/lib/db/repo/lookup";
import { getSettings } from "@/lib/db/repo/settings";
import { bachsConfigured } from "@/lib/payments/bachs";
import { getUser, rememberGuestRef } from "@/lib/session";
import { normalizeReference } from "@/lib/reference";
import { emailOrder } from "@/lib/email/notify";

const lineSchema = z.object({
  itemId: z.string(),
  qty: z.number().int().min(1).max(50),
  choices: z.record(z.string(), z.record(z.string(), z.number().int().min(0).max(10))),
  note: z.string().max(200).optional(),
});

const orderSchema = z
  .object({
    lines: z.array(lineSchema).min(1, "Your cart is empty").max(40),
    fulfilment: z.enum(["delivery", "pickup"]),
    address: z
      .object({
        line: z.string().trim().min(6, "Add your delivery address"),
        landmark: z.string().trim().max(160).optional(),
        lat: z.number().nullable(),
        lng: z.number().nullable(),
        label: z.string().optional(),
      })
      .nullable(),
    when: z.enum(["asap", "later"]),
    scheduledFor: z.string().nullable(),
    name: z.string().trim().min(2, "Add your name"),
    phone: z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Add a phone number the rider can call"),
    email: z.union([z.email(), z.literal("")]).optional(),
    note: z.string().trim().max(300).optional(),
    payment: z.enum(["transfer", "cash", "pos", "bachs"]),
  })
  .refine((v) => v.fulfilment === "pickup" || v.address, {
    message: "Choose your address from the suggestions (or tap “Use my location”) so we can work out the delivery fee.",
    path: ["address"],
  });

export type PlaceOrderResult = { ok: true; ref: string } | { ok: false; message: string; field?: string };

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, message: issue.message, field: String(issue.path[0] ?? "") };
  }
  const v = parsed.data;
  const settings = await getSettings();
  if (!settings.acceptingOrders) return { ok: false, message: "The kitchen is closed for orders right now. Please try again later." };
  if (v.payment === "bachs" && !bachsConfigured()) return { ok: false, message: "Online payment isn't available right now. Choose card or cash on delivery.", field: "payment" };

  const lines = [];
  for (const l of v.lines) {
    const item = menuById[l.itemId];
    if (!item) return { ok: false, message: "Something in your cart is no longer on the menu. Remove it and try again." };
    if (!isAvailable(item.id, settings.menu)) return { ok: false, message: `${item.name} is sold out right now. Remove it to continue.` };
    const missing = missingRequired(item, l.choices);
    if (missing.length) return { ok: false, message: `Choose "${missing[0]}" for ${item.name}.` };
    const priced = priceLine(l, settings.menu);
    if (priced) lines.push(priced);
  }

  let deliveryKobo = 0;
  let distanceKm: number | null = null;
  let etaMins: number = site.prepMinutes;
  const subtotalKobo = lines.reduce((s, l) => s + l.lineKobo, 0);
  if (v.fulfilment === "delivery") {
    const a = v.address!;
    if (a.lat == null || a.lng == null) {
      return { ok: false, message: "Pick your address from the suggestions or tap “Use my location” so we can work out the delivery fee.", field: "address" };
    }
    const q = deliveryQuote({ lat: a.lat, lng: a.lng }, subtotalKobo);
    if (!q || !q.ok) return { ok: false, message: q?.reason ?? "We can't deliver there yet.", field: "address" };
    deliveryKobo = q.feeKobo;
    distanceKm = q.km;
    etaMins = q.etaMins;
  }

  let scheduledFor: string | null = null;
  if (v.when === "later") {
    const t = v.scheduledFor ? new Date(v.scheduledFor) : null;
    if (!t || Number.isNaN(t.getTime()) || t.getTime() < Date.now() + 30 * 60_000) {
      return { ok: false, message: "Pick a time at least 30 minutes from now.", field: "scheduledFor" };
    }
    scheduledFor = t.toISOString();
  }

  const user = await getUser();

  // Prices are re-read from the catalogue above; the repository inserts the
  // order and (for a signed-in customer) saves a new delivery address in one
  // transaction, retrying once if the reference clashes.
  const order = await createOrder(
    {
      userId: user?.id ?? null,
      contact: { name: v.name, phone: v.phone, email: v.email || undefined },
      lines,
      fulfilment: v.fulfilment,
      address: v.fulfilment === "delivery" ? { ...v.address!, lat: v.address!.lat, lng: v.address!.lng } : null,
      distanceKm,
      scheduledFor,
      note: v.note || undefined,
      payment: v.payment,
      paid: false,
      subtotalKobo,
      deliveryKobo,
      serviceKobo: site.delivery.serviceFeeKobo,
      totalKobo: subtotalKobo + deliveryKobo + site.delivery.serviceFeeKobo,
      etaMins,
    },
    { saveAddressFor: user?.id },
  );

  if (!user) await rememberGuestRef(order.ref);
  await emailOrder(order.ref, "placed");
  revalidatePath("/admin", "layout");
  return { ok: true, ref: order.ref };
}

export async function cancelOrder(ref: string) {
  const user = await getUser();
  const order = await findOrderFor(ref, user);
  if (!order) return { ok: false, message: "Order not found" };
  if (order.status !== "placed") return { ok: false, message: "The kitchen has started on this order. Chat with support to change it." };
  await markOrderCancelled(ref);
  await emailOrder(ref, "status");
  revalidatePath(`/orders/${ref}`);
  return { ok: true };
}

export async function rateOrder(ref: string, rating: number) {
  const user = await getUser();
  const order = await findOrderFor(ref, user);
  if (!order || order.status !== "delivered") return { ok: false };
  await saveOrderRating(ref, rating);
  revalidatePath(`/orders/${ref}`);
  return { ok: true };
}

/** For polling the tracking page. */
export async function orderStatus(ref: string) {
  const user = await getUser();
  const order = await findOrderFor(ref, user);
  return order ? { status: order.status, timeline: order.timeline } : null;
}

export async function trackLookup(_: unknown, form: FormData): Promise<{ ok: false; message: string } | { ok: true; href: string }> {
  const ref = normalizeReference(String(form.get("ref") ?? ""));
  const phone = String(form.get("phone") ?? "");
  if (!ref) return { ok: false, message: "That doesn't look like a reference. It starts with GL-, EV- or SP-." };
  const found = await verifyByPhone(ref, phone);
  if (!found) return { ok: false, message: "We couldn't match that reference and phone number." };
  await rememberGuestRef(found);
  const href = found.startsWith("EV-") ? `/catering/bookings/${found}` : found.startsWith("SP-") ? `/support/tickets/${found}` : `/orders/${found}`;
  return { ok: true, href };
}
