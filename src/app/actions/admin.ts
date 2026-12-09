"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { menuById } from "@/config/catalog";
import {
  addBookingNote as appendBookingNote,
  sendQuote as writeQuote,
  setBookingStatus as applyBookingStatus,
} from "@/lib/db/repo/bookings";
import {
  markOrderPaid as persistOrderPaid,
  setOrderStatus as applyOrderStatus,
} from "@/lib/db/repo/orders";
import { setAccepting as persistAccepting, setAnnouncement as persistAnnouncement, setMenuOverride } from "@/lib/db/repo/settings";
import type { BookingStatus, OrderStatus } from "@/lib/db/types";
import { requireOwner } from "@/lib/session";
import { emailBooking, emailOrder } from "@/lib/email/notify";

function touch() {
  revalidatePath("/admin", "layout");
  revalidatePath("/orders", "layout");
  revalidatePath("/catering/bookings", "layout");
}

export async function setOrderStatus(ref: string, status: OrderStatus) {
  await requireOwner();
  const changed = await applyOrderStatus(ref, status);
  if (changed) await emailOrder(ref, "status");
  touch();
  return { ok: true };
}

export async function markOrderPaid(ref: string, paid: boolean) {
  await requireOwner();
  await persistOrderPaid(ref, paid);
  touch();
  return { ok: true };
}

export async function setBookingStatus(ref: string, status: BookingStatus, note?: string) {
  await requireOwner();
  const changed = await applyBookingStatus(ref, status, note);
  if (changed) await emailBooking(ref, "status");
  touch();
  return { ok: true };
}

export async function addBookingNote(ref: string, body: string) {
  await requireOwner();
  const text = body.trim().slice(0, 1000);
  if (!text) return { ok: false };
  await appendBookingNote(ref, text);
  touch();
  return { ok: true };
}

const quoteSchema = z.object({
  lines: z.array(z.object({ id: z.string(), label: z.string().trim().min(1).max(120), qty: z.number().int().min(1).max(100000), unitKobo: z.number().int().min(0).max(10_000_000_00) })).min(1),
  discountKobo: z.number().int().min(0),
  depositPercent: z.number().int().min(0).max(100),
  validUntil: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  message: z.string().max(1000).optional(),
});

export async function sendQuote(ref: string, input: unknown) {
  await requireOwner();
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;
  const subtotal = v.lines.reduce((s, l) => s + l.qty * l.unitKobo, 0);
  const total = Math.max(0, subtotal - v.discountKobo);

  // Quote, status and timeline are written together by the repository.
  await writeQuote(ref, {
    lines: v.lines,
    discountKobo: v.discountKobo,
    totalKobo: total,
    depositKobo: Math.round((total * v.depositPercent) / 100),
    validUntil: v.validUntil,
    message: v.message || undefined,
  });
  await emailBooking(ref, "quoted");
  touch();
  return { ok: true };
}

export async function setItemAvailability(itemId: string, available: boolean) {
  await requireOwner();
  if (!menuById[itemId]) return { ok: false };
  await setMenuOverride(itemId, { available });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setItemPrice(itemId: string, naira: number) {
  await requireOwner();
  if (!menuById[itemId] || !Number.isFinite(naira) || naira < 100 || naira > 1_000_000) return { ok: false, message: "Enter a price between ₦100 and ₦1,000,000" };
  await setMenuOverride(itemId, { priceKobo: Math.round(naira) * 100 });
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setAccepting(accepting: boolean) {
  await requireOwner();
  await persistAccepting(accepting);
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setAnnouncement(form: FormData) {
  await requireOwner();
  const text = String(form.get("announcement") ?? "").trim().slice(0, 140);
  await persistAnnouncement(text);
  revalidatePath("/", "layout");
}


/** Settings → WhatsApp: send a test message to the owner's phone. */
export async function sendWhatsAppTest(): Promise<{ ok: boolean; message: string }> {
  await requireOwner();
  const { tellOwner } = await import("@/lib/whatsapp");
  const r = await tellOwner("✅ Goodlicious is connected. New event chats will arrive here. Swipe to reply on a customer's message to answer them on the website.");
  revalidatePath("/admin/settings");
  return r.ok ? { ok: true, message: "Sent. Check your WhatsApp." } : { ok: false, message: r.detail };
}

export async function retryEmail(id: string): Promise<{ ok: boolean }> {
  await requireOwner();
  const { resendEmail } = await import("@/lib/email/send");
  return { ok: await resendEmail(id) };
}
