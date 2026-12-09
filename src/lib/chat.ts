import "server-only";
import type { ChatView } from "@/lib/chat-view";
import { findBookingFor } from "@/lib/db/repo/bookings";
import { chatForBooking, ownerName } from "@/lib/db/repo/chats";
import type { Booking, Chat, ChatMessage, PublicUser } from "@/lib/db/types";
import { whatsappStatus } from "@/lib/whatsapp";

/**
 * Read helpers around the chat repository: who may see a chat, and how it
 * looks to one side (system notes for the other side are filtered out).
 */

export { bookingCard } from "@/lib/booking-card";
export {
  chatBadge,
  chatForBooking,
  customerChatList,
  ownerChatList,
  unreadCount,
} from "@/lib/db/repo/chats";

/** The booking (and its chat, if any) when this visitor may see it: the customer who booked, a guest on the same device, or the owner. */
export async function chatAccess(
  bookingRef: string,
  user: PublicUser | null,
): Promise<{ booking: Booking; chat: Chat | null } | null> {
  const booking = await findBookingFor(bookingRef, user);
  if (!booking) return null;
  return { booking, chat: await chatForBooking(booking.ref) };
}

export async function toView(chat: Chat, side: "customer" | "owner"): Promise<ChatView> {
  const view: ChatView = {
    bookingRef: chat.bookingRef,
    status: chat.status,
    customerName: chat.customerName,
    ownerName: await ownerName(),
    messages: visible(chat, side).map((m) => (side === "owner" ? m : withoutRelay(m))),
    acceptedAt: chat.acceptedAt,
    otherReadAt: side === "owner" ? chat.customerReadAt : chat.ownerReadAt,
  };
  if (side === "owner") view.whatsapp = whatsappStatus();
  return view;
}

/** Customers don't need to know how a message reached the kitchen. */
function withoutRelay({ relay: _relay, ...m }: ChatMessage): ChatMessage {
  void _relay;
  return m;
}

function visible(chat: Chat, side: "customer" | "owner"): ChatMessage[] {
  return chat.messages.filter((m) => !m.audience || m.audience === side);
}
