import type { Metadata } from "next";
import { ChatsShell } from "@/components/chat/chats-shell";
import { customerChatList } from "@/lib/chat";
import { requireUser } from "@/lib/session";

export const metadata: Metadata = { title: "Chats" };

export default async function AccountChatsPage() {
  const user = await requireUser("/account/chats");
  const items = await customerChatList(user.id, (ref) => `/account/chats/${ref}`);
  return (
    <ChatsShell
      title="Chats"
      items={items}
      emptyText="Book an event and you can chat with our events team about it here."
      heightClass="h-[calc(100dvh-var(--header-h)-14rem)] min-h-[26rem] lg:h-[calc(100dvh-var(--header-h)-4rem)]"
    />
  );
}
