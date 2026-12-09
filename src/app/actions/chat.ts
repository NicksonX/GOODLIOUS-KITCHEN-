"use server";

import { chatAccess, toView } from "@/lib/chat";
import { acceptChat, cleanBody, closeChat, customerSays, markRead, ownerSays } from "@/lib/db/repo/chats";
import type { ChatView } from "@/lib/chat-view";
import { normalizeReference } from "@/lib/reference";
import { getUser, requireOwner } from "@/lib/session";

type Result = { ok: true; chat: ChatView } | { ok: false; message: string };

const NOT_FOUND: Result = { ok: false, message: "We couldn't find that booking. Refresh the page and try again." };

/** Customer (signed in, or a guest on the device they booked from) sends a message about their booking. */
export async function sendChatMessage(bookingRef: string, body: string): Promise<Result> {
  const ref = normalizeReference(bookingRef);
  const text = cleanBody(String(body ?? ""));
  if (!ref) return NOT_FOUND;
  if (!text) return { ok: false, message: "Type a message first." };
  const user = await getUser();
  if (user?.role === "owner") return { ok: false, message: "You're signed in as the kitchen. Reply from Chats in the dashboard." };
  const access = await chatAccess(ref, user);
  if (!access) return NOT_FOUND;
  const chat = await customerSays(access.booking, user?.id ?? access.booking.userId, text);
  return { ok: true, chat: await toView(chat, "customer") };
}

export async function markChatRead(bookingRef: string): Promise<void> {
  const ref = normalizeReference(bookingRef);
  if (!ref) return;
  const access = await chatAccess(ref, await getUser());
  if (access?.chat) await markRead(ref, "customer");
}

/* -------------------------------- Owner -------------------------------- */

export async function ownerAcceptChat(bookingRef: string): Promise<Result> {
  await requireOwner();
  const chat = await acceptChat(bookingRef);
  return chat ? { ok: true, chat: await toView(chat, "owner") } : NOT_FOUND;
}

export async function ownerSendChatMessage(bookingRef: string, body: string): Promise<Result> {
  await requireOwner();
  const text = cleanBody(String(body ?? ""));
  if (!text) return { ok: false, message: "Type a message first." };
  const chat = await ownerSays(bookingRef, text, "web");
  return chat ? { ok: true, chat: await toView(chat, "owner") } : NOT_FOUND;
}

export async function ownerCloseChat(bookingRef: string): Promise<Result> {
  await requireOwner();
  const chat = await closeChat(bookingRef);
  return chat ? { ok: true, chat: await toView(chat, "owner") } : NOT_FOUND;
}

export async function ownerMarkChatRead(bookingRef: string): Promise<void> {
  await requireOwner();
  await markRead(bookingRef, "owner");
}
