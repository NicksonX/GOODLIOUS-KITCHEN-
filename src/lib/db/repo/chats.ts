import "server-only";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import type { ChatListItem } from "@/components/chat/chat-list";
import { bookingCard } from "@/lib/booking-card";
import { CHAT_MAX_LENGTH, firstName } from "@/lib/chat-view";
import { emailChatReply } from "@/lib/email/notify";
import { formatNaira } from "@/lib/money";
import { OCCASION_LABEL } from "@/lib/status";
import { formatDate } from "@/lib/utils";
import { firstRequestText, followUpText, relayToOwner } from "@/lib/whatsapp";
import { db } from "../client";
import { newId } from "../ids";
import { mapChat } from "../mappers";
import { chatMessages, chats, users } from "../schema";
import type { Booking, Chat, ChatMessage } from "../types";
import { bookingsFor, listBookings } from "./bookings";

/**
 * Event chats: the customer and the kitchen talking about one booking.
 *
 * Chats, messages and read stamps are separate rows; these functions put them
 * back together as the `Chat` objects the pages use, and keep the multi-step
 * changes (open a chat, accept it, close it) inside a transaction.
 *
 * Messages written together (a request, its booking card and the "waiting"
 * note) get timestamps a millisecond apart so their order is exact.
 */

const messageOrder = [asc(chatMessages.at), asc(chatMessages.id)];

export async function ownerName(): Promise<string> {
  const [owner] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.role, "owner"))
    .orderBy(asc(users.createdAt))
    .limit(1);
  return owner ? firstName(owner.name) : "Goodlicious";
}

async function chatById(id: string): Promise<Chat | null> {
  const [row] = await db.select().from(chats).where(eq(chats.id, id)).limit(1);
  if (!row) return null;
  const messages = await db.select().from(chatMessages).where(eq(chatMessages.chatId, row.id)).orderBy(...messageOrder);
  return mapChat(row, messages);
}

export async function chatForBooking(bookingRef: string): Promise<Chat | null> {
  const [row] = await db.select().from(chats).where(eq(chats.bookingRef, bookingRef)).limit(1);
  if (!row) return null;
  const messages = await db.select().from(chatMessages).where(eq(chatMessages.chatId, row.id)).orderBy(...messageOrder);
  return mapChat(row, messages);
}

/** Every chat with its messages, newest first. Used by the lists and the admin snapshot. */
export async function listChats(): Promise<Chat[]> {
  const rows = await db.select().from(chats).orderBy(desc(chats.updatedAt));
  if (!rows.length) return [];
  const messages = await db
    .select()
    .from(chatMessages)
    .where(inArray(chatMessages.chatId, rows.map((r) => r.id)))
    .orderBy(...messageOrder);
  const byChat = new Map<string, typeof messages>();
  for (const m of messages) {
    const list = byChat.get(m.chatId);
    if (list) list.push(m);
    else byChat.set(m.chatId, [m]);
  }
  return rows.map((r) => mapChat(r, byChat.get(r.id) ?? []));
}

export function unreadCount(chat: Chat, side: "customer" | "owner"): number {
  const since = side === "owner" ? chat.ownerReadAt : chat.customerReadAt;
  const from = side === "owner" ? "customer" : "owner";
  return chat.messages.filter((m) => m.from === from && (!since || m.at > since)).length;
}

/* ------------------------------ Chat lists ------------------------------ */

function visible(chat: Chat, side: "customer" | "owner"): ChatMessage[] {
  return chat.messages.filter((m) => !m.audience || m.audience === side);
}

function preview(chat: Chat, side: "customer" | "owner"): string {
  const shown = visible(chat, side).filter((x) => !x.card);
  // Prefer what a person said; fall back to the latest note (e.g. "chat closed").
  const m = [...shown].reverse().find((x) => x.from !== "system") ?? shown.at(-1);
  if (!m) return "";
  const mine = m.from === (side === "owner" ? "owner" : "customer");
  return `${mine ? "You: " : ""}${m.body}`;
}

function bookingLine(b: Booking): string {
  return `${formatDate(b.date, { weekday: "short" })} · ${b.guests} guests · ${b.ref}`;
}

export async function customerChatList(
  userId: string,
  hrefFor: (ref: string) => string,
): Promise<ChatListItem[]> {
  const [mine, allChats] = await Promise.all([bookingsFor(userId), listChats()]);
  const byRef = new Map(allChats.map((c) => [c.bookingRef, c]));
  const withChat: ChatListItem[] = [];
  const without: ChatListItem[] = [];
  for (const b of mine) {
    const chat = byRef.get(b.ref);
    const base = {
      bookingRef: b.ref,
      href: hrefFor(b.ref),
      title: OCCASION_LABEL[b.occasion] ?? b.occasion,
      subtitle: bookingLine(b),
      avatar: "team" as const,
    };
    if (chat)
      withChat.push({
        ...base,
        preview: preview(chat, "customer"),
        at: chat.updatedAt,
        unread: unreadCount(chat, "customer"),
        status: chat.status,
      });
    else if (!["cancelled", "declined", "completed"].includes(b.status))
      without.push({
        ...base,
        preview: "",
        at: b.createdAt,
        unread: 0,
        status: "none",
      });
  }
  return [...withChat.sort((a, b) => b.at.localeCompare(a.at)), ...without];
}

export async function ownerChatList(hrefFor: (ref: string) => string): Promise<ChatListItem[]> {
  const [allChats, allBookings] = await Promise.all([listChats(), listBookings()]);
  const rank = { requested: 0, active: 1, closed: 2 } as const;
  const byRef = new Map(allBookings.map((b) => [b.ref, b]));
  return [...allChats]
    .sort((a, b) => rank[a.status] - rank[b.status] || b.updatedAt.localeCompare(a.updatedAt))
    .map((c) => {
      const b = byRef.get(c.bookingRef);
      const item: ChatListItem = {
        bookingRef: c.bookingRef,
        href: hrefFor(c.bookingRef),
        title: c.customerName,
        subtitle: b ? `${OCCASION_LABEL[b.occasion] ?? b.occasion} · ${bookingLine(b)}` : c.bookingRef,
        preview: preview(c, "owner"),
        at: c.updatedAt,
        unread: unreadCount(c, "owner"),
        status: c.status,
        avatar: c.customerName,
      };
      return item;
    });
}

/** For nav badges. */
export async function chatBadge(side: "owner"): Promise<number>;
export async function chatBadge(side: "customer", userId: string): Promise<number>;
export async function chatBadge(side: "customer" | "owner", userId?: string): Promise<number> {
  if (side === "owner") {
    const [row] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(chats)
      .where(
        or(
          eq(chats.status, "requested"),
          sql`exists (
            select 1 from ${chatMessages} cm
            where cm.chat_id = ${chats.id}
              and cm."from" = 'customer'
              and (${chats.ownerReadAt} is null or cm.at > ${chats.ownerReadAt})
          )`,
        ),
      );
    return Number(row?.n ?? 0);
  }
  if (!userId) return 0;
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(chats)
    .where(
      and(
        eq(chats.userId, userId),
        sql`exists (
          select 1 from ${chatMessages} cm
          where cm.chat_id = ${chats.id}
            and cm."from" = 'owner'
            and (${chats.customerReadAt} is null or cm.at > ${chats.customerReadAt})
        )`,
      ),
    );
  return Number(row?.n ?? 0);
}

/* ------------------------------- Mutations ------------------------------- */

function now() {
  return new Date();
}

/** Messages written in one go (request, card, notes) need an exact order. */
function ticker(start: Date) {
  let ms = start.getTime();
  return () => {
    ms += 1;
    return new Date(ms);
  };
}

/**
 * The customer writes. The first message opens a chat request and is followed
 * straight away by a card with everything they booked, so the kitchen has the
 * full picture before accepting. The WhatsApp relay happens after the write,
 * then its result is stamped on the message.
 */
export async function customerSays(booking: Booking, userId: string | null, text: string): Promise<Chat> {
  const card = bookingCard(booking);
  const customer = firstName(booking.contact.name);
  const started = now();
  const nextAt = ticker(started);
  const messageId = newId("m");
  const cardId = newId("m");
  const waitingId = newId("m");
  const reopenId = newId("m");
  let isNew = false;
  let chatId = "";

  await db.transaction(async (tx) => {
    const [existing] = await tx.select().from(chats).where(eq(chats.bookingRef, booking.ref)).for("update");
    if (!existing) {
      isNew = true;
      const [created] = await tx
        .insert(chats)
        .values({
          id: newId("chat"),
          bookingRef: booking.ref,
          userId: userId ?? booking.userId,
          customerName: booking.contact.name,
          status: "requested",
          createdAt: started,
          updatedAt: started,
          customerReadAt: started,
        })
        .onConflictDoNothing({ target: chats.bookingRef })
        .returning();
      if (created) chatId = created.id;
      else {
        const [again] = await tx.select().from(chats).where(eq(chats.bookingRef, booking.ref)).for("update");
        if (!again) throw new Error("Could not open the chat");
        chatId = again.id;
        isNew = false;
      }
    } else {
      chatId = existing.id;
      isNew = existing.status === "closed";
      if (isNew) await tx.update(chats).set({ status: "requested", acceptedAt: null, closedAt: null }).where(eq(chats.id, chatId));
    }

    if (existing?.status === "closed") {
      await tx.insert(chatMessages).values({
        id: reopenId,
        chatId,
        from: "system",
        body: `${customer} reopened the chat.`,
        at: nextAt(),
      });
    }

    await tx.insert(chatMessages).values({
      id: messageId,
      chatId,
      from: "customer",
      body: text,
      at: nextAt(),
      via: "web",
    });

    if (isNew) {
      await tx.insert(chatMessages).values([
        { id: cardId, chatId, from: "system", body: "Booking details shared with the events team", at: nextAt(), card },
        {
          id: waitingId,
          chatId,
          from: "system",
          body: "Waiting for the events team to join. They’ll see everything you booked.",
          at: nextAt(),
          audience: "customer",
        },
      ]);
    }

    await tx.update(chats).set({ customerReadAt: started, updatedAt: started }).where(eq(chats.id, chatId));
  });

  const summary = `${card.occasion}, ${card.guests} guests, ${
    card.quoteKobo != null ? `quote ${formatNaira(card.quoteKobo)}` : `estimate ${formatNaira(card.estimateKobo)}`
  }`;
  const relay = await relayToOwner({
    bookingRef: booking.ref,
    text: isNew
      ? firstRequestText(card, booking.contact.name, text)
      : followUpText(booking.ref, booking.contact.name, text),
    template: [booking.contact.name, `${booking.ref}: ${summary}`, text],
  });

  await db
    .update(chatMessages)
    .set({ relay })
    .where(and(eq(chatMessages.chatId, chatId), eq(chatMessages.id, messageId)));

  const chat = await chatById(chatId);
  if (!chat) throw new Error("Chat disappeared");
  return chat;
}

export async function acceptChat(bookingRef: string): Promise<Chat | null> {
  const joined = await ownerName();
  const chatId = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(chats).where(eq(chats.bookingRef, bookingRef)).for("update");
    if (!row) return null;
    if (row.status === "active") return row.id;
    const at = now();
    await tx.update(chats).set({ status: "active", acceptedAt: at, closedAt: null, updatedAt: at }).where(eq(chats.id, row.id));
    await tx.insert(chatMessages).values({
      id: newId("m"),
      chatId: row.id,
      from: "system",
      body: `${joined} from Goodlicious joined the chat.`,
      at,
    });
    return row.id;
  });
  return chatId ? chatById(chatId) : null;
}

export async function ownerSays(
  bookingRef: string,
  text: string,
  via: "web" | "whatsapp",
): Promise<Chat | null> {
  const joined = await ownerName();
  const chatId = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(chats).where(eq(chats.bookingRef, bookingRef)).for("update");
    if (!row) return null;
    const nextAt = ticker(now());
    if (row.status !== "active") {
      await tx
        .update(chats)
        .set({ status: "active", acceptedAt: row.acceptedAt ?? now(), closedAt: null })
        .where(eq(chats.id, row.id));
      await tx.insert(chatMessages).values({
        id: newId("m"),
        chatId: row.id,
        from: "system",
        body: `${joined} from Goodlicious joined the chat.`,
        at: nextAt(),
      });
    }
    const at = nextAt();
    await tx.insert(chatMessages).values({
      id: newId("m"),
      chatId: row.id,
      from: "owner",
      body: text,
      at,
      via,
    });
    await tx.update(chats).set({ ownerReadAt: at, updatedAt: at }).where(eq(chats.id, row.id));
    return row.id;
  });
  if (!chatId) return null;
  const chat = await chatById(chatId);
  if (chat) await emailChatReply(bookingRef, text);
  return chat;
}

export async function closeChat(bookingRef: string): Promise<Chat | null> {
  const chatId = await db.transaction(async (tx) => {
    const [row] = await tx.select().from(chats).where(eq(chats.bookingRef, bookingRef)).for("update");
    if (!row) return null;
    if (row.status === "closed") return row.id;
    const nextAt = ticker(now());
    await tx.update(chats).set({ status: "closed", closedAt: now(), updatedAt: now() }).where(eq(chats.id, row.id));
    await tx.insert(chatMessages).values([
      {
        id: newId("m"),
        chatId: row.id,
        from: "system",
        body: "The events team closed this chat. Send a message any time to open it again.",
        at: nextAt(),
        audience: "customer",
      },
      {
        id: newId("m"),
        chatId: row.id,
        from: "system",
        body: `You ended the chat. ${firstName(row.customerName)} can write again any time to reopen it.`,
        at: nextAt(),
        audience: "owner",
      },
    ]);
    return row.id;
  });
  return chatId ? chatById(chatId) : null;
}

export async function markRead(bookingRef: string, side: "customer" | "owner"): Promise<void> {
  await db
    .update(chats)
    .set(side === "owner" ? { ownerReadAt: now() } : { customerReadAt: now() })
    .where(eq(chats.bookingRef, bookingRef));
}

export function cleanBody(body: string): string | null {
  const t = body
    .replace(/\r\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return t ? t.slice(0, CHAT_MAX_LENGTH) : null;
}
