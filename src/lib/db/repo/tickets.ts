import "server-only";
import { and, asc, count, desc, eq, inArray, ne } from "drizzle-orm";
import { createReference } from "@/lib/reference";
import { guestRefs } from "@/lib/session";
import { db } from "../client";
import { newId } from "../ids";
import { mapTicket } from "../mappers";
import { ticketMessages, tickets } from "../schema";
import type { PublicUser, Ticket, TicketMessage, TicketStatus, TicketTopic } from "../types";

export type NewTicketInput = {
  userId: string | null;
  name: string;
  email: string;
  phone?: string;
  topic: TicketTopic;
  subject: string;
  orderRef?: string;
  messages: TicketMessage[];
};

const messageOrder = [asc(ticketMessages.at), asc(ticketMessages.id)];

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: string }).code === "23505";
}

/** Open a support request and write its first messages in one transaction. */
export async function createTicket(input: NewTicketInput): Promise<Ticket> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    const now = new Date();
    try {
      return await db.transaction(async (tx) => {
        const [row] = await tx
          .insert(tickets)
          .values({
            id: newId("t"),
            ref: createReference("SP"),
            userId: input.userId,
            name: input.name,
            email: input.email,
            phone: input.phone ?? null,
            topic: input.topic,
            subject: input.subject,
            orderRef: input.orderRef ?? null,
            status: "open",
            createdAt: now,
            updatedAt: now,
          })
          .returning();

        if (input.messages.length) {
          await tx.insert(ticketMessages).values(
            input.messages.map((m) => ({
              id: m.id,
              ticketId: row.id,
              from: m.from,
              body: m.body,
              at: new Date(m.at),
            })),
          );
        }
        const messages = await tx.select().from(ticketMessages).where(eq(ticketMessages.ticketId, row.id)).orderBy(...messageOrder);
        return mapTicket(row, messages);
      });
    } catch (error) {
      lastError = error;
      if (!isUniqueViolation(error) || attempt === 1) throw error;
    }
  }
  throw lastError;
}

export async function ticketsFor(userId: string): Promise<Ticket[]> {
  const rows = await db.select().from(tickets).where(eq(tickets.userId, userId)).orderBy(desc(tickets.updatedAt));
  if (!rows.length) return [];
  const messages = await db
    .select()
    .from(ticketMessages)
    .where(inArray(ticketMessages.ticketId, rows.map((r) => r.id)))
    .orderBy(...messageOrder);
  const byTicket = new Map<string, typeof messages>();
  for (const m of messages) {
    const list = byTicket.get(m.ticketId);
    if (list) list.push(m);
    else byTicket.set(m.ticketId, [m]);
  }
  return rows.map((r) => mapTicket(r, byTicket.get(r.id) ?? []));
}

export async function findTicketByRef(ref: string): Promise<Ticket | null> {
  const [row] = await db.select().from(tickets).where(eq(tickets.ref, ref)).limit(1);
  if (!row) return null;
  const messages = await db.select().from(ticketMessages).where(eq(ticketMessages.ticketId, row.id)).orderBy(...messageOrder);
  return mapTicket(row, messages);
}

/** The ticket when this visitor may see it: its customer, the kitchen, or a guest on this device. */
export async function findTicketFor(ref: string, user: PublicUser | null): Promise<Ticket | null> {
  const ticket = await findTicketByRef(ref);
  if (!ticket) return null;
  if (user?.role === "owner") return ticket;
  if (user && ticket.userId === user.id) return ticket;
  if ((await guestRefs()).includes(ref)) return ticket;
  return null;
}

export async function listTickets(): Promise<Ticket[]> {
  const rows = await db.select().from(tickets).orderBy(desc(tickets.updatedAt));
  if (!rows.length) return [];
  const messages = await db
    .select()
    .from(ticketMessages)
    .where(inArray(ticketMessages.ticketId, rows.map((r) => r.id)))
    .orderBy(...messageOrder);
  const byTicket = new Map<string, typeof messages>();
  for (const m of messages) {
    const list = byTicket.get(m.ticketId);
    if (list) list.push(m);
    else byTicket.set(m.ticketId, [m]);
  }
  return rows.map((r) => mapTicket(r, byTicket.get(r.id) ?? []));
}

export async function countTickets(status: TicketStatus): Promise<number> {
  const [row] = await db.select({ n: count() }).from(tickets).where(eq(tickets.status, status));
  return Number(row?.n ?? 0);
}

/** A reply from the customer or the kitchen. Locks the ticket so replies queue up cleanly. */
export async function replyToTicket(ref: string, body: string, from: "customer" | "agent"): Promise<Ticket | null> {
  return db.transaction(async (tx) => {
    const [ticket] = await tx.select().from(tickets).where(eq(tickets.ref, ref)).for("update");
    if (!ticket) return null;
    const at = new Date();
    await tx.insert(ticketMessages).values({ id: newId("m"), ticketId: ticket.id, from, body, at });
    const [row] = await tx
      .update(tickets)
      .set({ updatedAt: at, status: from === "agent" ? "waiting" : "open" })
      .where(eq(tickets.id, ticket.id))
      .returning();
    const messages = await tx.select().from(ticketMessages).where(eq(ticketMessages.ticketId, ticket.id)).orderBy(...messageOrder);
    return mapTicket(row, messages);
  });
}

export async function setTicketStatus(ref: string, status: TicketStatus): Promise<boolean> {
  const rows = await db
    .update(tickets)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(tickets.ref, ref), ne(tickets.status, status)))
    .returning({ id: tickets.id });
  return rows.length > 0;
}
