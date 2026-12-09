"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { newId } from "@/lib/db/ids";
import {
  createTicket as createTicketRecord,
  findTicketFor,
  replyToTicket as addTicketReply,
  setTicketStatus as persistTicketStatus,
} from "@/lib/db/repo/tickets";
import type { TicketMessage, TicketTopic } from "@/lib/db/types";
import { getUser, rememberGuestRef } from "@/lib/session";
import { emailTicket } from "@/lib/email/notify";

const ticketSchema = z.object({
  name: z.string().trim().min(2, "Add your name"),
  email: z.email("Enter a valid email so we can reply"),
  phone: z.string().trim().max(20).optional(),
  topic: z.enum(["order", "payment", "delivery", "catering", "account", "other"]),
  subject: z.string().trim().min(4, "Add a short subject").max(120),
  orderRef: z.string().trim().max(12).optional(),
  message: z.string().trim().min(10, "Tell us a little more (10 characters or more)").max(2000),
  transcript: z.string().max(6000).optional(),
});

export async function createTicket(input: unknown): Promise<{ ok: true; ref: string } | { ok: false; message: string }> {
  const parsed = ticketSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const v = parsed.data;
  const user = await getUser();
  const now = new Date().toISOString();
  const messages: TicketMessage[] = [];
  if (v.transcript) messages.push({ id: newId("m"), from: "bot", body: `Chat so far:\n${v.transcript}`, at: now });
  messages.push({ id: newId("m"), from: "customer", body: v.message, at: now });

  const ticket = await createTicketRecord({
    userId: user?.id ?? null,
    name: v.name,
    email: v.email,
    phone: v.phone || undefined,
    topic: v.topic as TicketTopic,
    subject: v.subject,
    orderRef: v.orderRef || undefined,
    messages,
  });
  await rememberGuestRef(ticket.ref);
  revalidatePath("/admin", "layout");
  await emailTicket(ticket.ref, "received");
  return { ok: true, ref: ticket.ref };
}

export async function replyToTicket(ref: string, body: string) {
  const text = body.trim();
  if (text.length < 1 || text.length > 2000) return { ok: false, message: "Write a message first." };
  const user = await getUser();
  const t = await findTicketFor(ref, user);
  if (!t) return { ok: false, message: "Ticket not found" };
  const asAgent = user?.role === "owner";
  await addTicketReply(ref, text, asAgent ? "agent" : "customer");
  if (asAgent) await emailTicket(ref, "reply", text);
  revalidatePath(`/support/tickets/${ref}`);
  revalidatePath(`/admin/support/${ref}`);
  return { ok: true };
}

export async function setTicketStatus(ref: string, status: "open" | "waiting" | "resolved") {
  const user = await getUser();
  const t = await findTicketFor(ref, user);
  if (!t) return { ok: false };
  if (user?.role !== "owner" && status !== "resolved") return { ok: false };
  await persistTicketStatus(ref, status);
  revalidatePath(`/support/tickets/${ref}`);
  revalidatePath("/admin", "layout");
  return { ok: true };
}
