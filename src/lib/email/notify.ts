import "server-only";
import { findBookingByRef } from "@/lib/db/repo/bookings";
import { clearEmails, latestEmailFor } from "@/lib/db/repo/emails";
import { findOrderByRef } from "@/lib/db/repo/orders";
import { findTicketByRef } from "@/lib/db/repo/tickets";
import { findUserById } from "@/lib/db/repo/users";
import { queueEmail } from "./send";
import {
  bookingReceivedEmail,
  bookingStatusEmail,
  chatReplyEmail,
  orderPlacedEmail,
  orderStatusEmail,
  quoteReadyEmail,
  ticketReceivedEmail,
  ticketReplyEmail,
  welcomeEmail,
} from "./templates";

/** One-line hooks for the actions. Each looks up fresh data and never throws. */

async function userEmail(userId: string | null): Promise<string | undefined> {
  if (!userId) return undefined;
  const user = await findUserById(userId);
  return user?.email;
}

async function safely(fn: () => Promise<void>) {
  try {
    await fn();
  } catch (e) {
    console.error("Email not queued:", (e as Error).message);
  }
}

export async function emailWelcome(userId: string): Promise<void> {
  await safely(async () => {
    const u = await findUserById(userId);
    if (u) await queueEmail(u.email, welcomeEmail(u), { name: u.name });
  });
}

export async function emailOrder(ref: string, kind: "placed" | "status"): Promise<void> {
  await safely(async () => {
    const o = await findOrderByRef(ref);
    if (!o) return;
    const content = kind === "placed" ? orderPlacedEmail(o) : orderStatusEmail(o);
    await queueEmail(o.contact.email || (await userEmail(o.userId)), content, { name: o.contact.name, ref });
  });
}

export async function emailBooking(ref: string, kind: "received" | "quoted" | "status"): Promise<void> {
  await safely(async () => {
    const b = await findBookingByRef(ref);
    if (!b) return;
    const content = kind === "received" ? bookingReceivedEmail(b) : kind === "quoted" ? quoteReadyEmail(b) : bookingStatusEmail(b);
    await queueEmail(b.contact.email || (await userEmail(b.userId)), content, { name: b.contact.name, ref });
  });
}

const CHAT_EMAIL_GAP = 30 * 60_000;

/**
 * Tell the customer about a reply in the event chat, unless they've looked at
 * the chat since, or we already emailed about this chat in the last 30 minutes.
 */
export async function emailChatReply(bookingRef: string, message: string): Promise<void> {
  await safely(async () => {
    const b = await findBookingByRef(bookingRef);
    if (!b) return;
    const recent = await latestEmailFor("chat-reply", bookingRef);
    if (recent && Date.now() - new Date(recent.createdAt).getTime() < CHAT_EMAIL_GAP) return;
    await queueEmail(b.contact.email || (await userEmail(b.userId)), chatReplyEmail(b, message), { name: b.contact.name, ref: bookingRef });
  });
}

export async function emailTicket(ref: string, kind: "received" | "reply", reply?: string): Promise<void> {
  await safely(async () => {
    const t = await findTicketByRef(ref);
    if (!t) return;
    await queueEmail(t.email, kind === "received" ? ticketReceivedEmail(t) : ticketReplyEmail(t, reply ?? ""), { name: t.name, ref });
  });
}

/** Admin → Emails: clear the outbox. */
export async function clearOutbox(): Promise<void> {
  await clearEmails();
}
