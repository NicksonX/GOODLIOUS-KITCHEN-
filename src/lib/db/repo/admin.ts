import "server-only";
import { requireOwner } from "@/lib/session";
import { countBookings, listBookings } from "./bookings";
import { chatBadge, listChats } from "./chats";
import { listEmails } from "./emails";
import { countOrders, listOrders } from "./orders";
import { getSettings } from "./settings";
import { countTickets, listTickets } from "./tickets";
import { listUsers } from "./users";
import { getWhatsAppState } from "./whatsapp";
import type { Database } from "../types";

/**
 * The kitchen dashboard reads orders, bookings, tickets and chats together
 * (revenue, best sellers, today's list), so one snapshot is simpler than a
 * dozen parallel queries in a page. It is only available to the owner, and
 * only ever call it behind `requireOwner`.
 */

export async function readDatabase(): Promise<Database> {
  const [users, orders, bookings, tickets, chats, whatsapp, outbox, settings] = await Promise.all([
    listUsers(),
    listOrders(),
    listBookings(),
    listTickets(),
    listChats(),
    getWhatsAppState(),
    listEmails(),
    getSettings(),
  ]);
  return { version: 5, users, orders, bookings, tickets, chats, whatsapp, outbox, settings };
}

/** Owner-only snapshot. Every admin page loads its data through this. */
export async function ownerRead(): Promise<Database> {
  await requireOwner();
  return readDatabase();
}

export type AdminCounts = { orders: number; bookings: number; tickets: number; chats: number };

/** Sidebar badges. Cheap counts, not the full snapshot. */
export async function adminCounts(): Promise<AdminCounts> {
  const [orders, bookings, tickets, chats] = await Promise.all([
    countOrders("placed"),
    countBookings(["new", "accepted"]),
    countTickets("open"),
    chatBadge("owner"),
  ]);
  return { orders, bookings, tickets, chats };
}
