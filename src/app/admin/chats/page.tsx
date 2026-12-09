import type { Metadata } from "next";
import { ChatsShell } from "@/components/chat/chats-shell";
import { ownerChatList } from "@/lib/chat";
import { ownerRead } from "@/lib/db/repo/admin";
import { ADMIN_CHAT_HEIGHT } from "./sizes";
import { WhatsAppChip } from "./whatsapp-chip";

export const metadata: Metadata = { title: "Chats" };

export default async function AdminChatsPage() {
  await ownerRead();
  return (
    <ChatsShell
      title="Chats"
      items={await ownerChatList((ref) => `/admin/chats/${ref}`)}
      emptyText="When a customer asks about their event booking, the chat shows up here."
      heightClass={ADMIN_CHAT_HEIGHT}
      aside={<WhatsAppChip />}
      pickText="Pick a customer to see their booking and reply."
    />
  );
}
