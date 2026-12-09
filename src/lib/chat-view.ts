import type { ChatMessage, ChatStatus } from "@/lib/db/types";

/** What the browser gets for one chat. Safe to import from client components. */
export type ChatView = {
  bookingRef: string;
  status: ChatStatus;
  customerName: string;
  ownerName: string;
  messages: ChatMessage[];
  acceptedAt?: string;
  /** When the other side last read the chat, for "Seen" ticks. */
  otherReadAt?: string;
  /** Owner only: whether new messages also go to the owner's WhatsApp. */
  whatsapp?: { connected: boolean; number?: string };
};

export const CHAT_MAX_LENGTH = 1500;

export function firstName(name: string): string {
  return name.replace(/\(.*?\)/g, "").trim().split(/\s+/)[0] || name;
}
