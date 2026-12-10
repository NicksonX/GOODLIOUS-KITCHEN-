import type { Metadata } from "next";
import { Phone, SearchX } from "lucide-react";
import { EventChat } from "@/components/chat/event-chat";
import { ChatsShell } from "@/components/chat/chats-shell";
import { ButtonLink, EmptyState } from "@/components/ui";
import { ownerChatList, toView } from "@/lib/chat";
import { normalizeReference } from "@/lib/reference";
import { OCCASION_LABEL } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import { ADMIN_CHAT_HEIGHT } from "../sizes";
import { WhatsAppChip } from "../whatsapp-chip";
import { whatsappStatus } from "@/lib/whatsapp";

export const metadata: Metadata = { title: "Chat" };

export default async function AdminChatPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const db = await ownerRead();
  const ref = normalizeReference((await params).ref);
  const chat = ref ? db.chats.find((c) => c.bookingRef === ref) : undefined;
  const booking = ref ? db.bookings.find((b) => b.ref === ref) : undefined;
  if (!chat || !booking) {
    return (
      <EmptyState
        icon={<SearchX className="h-7 w-7" />}
        title="No chat for that booking"
        action={<ButtonLink href="/admin/chats">All chats</ButtonLink>}
      />
    );
  }
  return (
    <ChatsShell
      title="Chats"
      items={await ownerChatList((r) => `/admin/chats/${r}`)}
      activeRef={chat.bookingRef}
      emptyText=""
      heightClass={ADMIN_CHAT_HEIGHT}
      aside={<WhatsAppChip />}
      pickText="Pick a customer to see their booking and reply."
      thread={
        <EventChat
          key={chat.bookingRef}
          bookingRef={chat.bookingRef}
          side="owner"
          initial={await toView(chat, "owner")}
          occasion={OCCASION_LABEL[booking.occasion]}
          backHref="/admin/chats"
          bookingHref={`/admin/bookings/${booking.ref}`}
          whatsappOn={whatsappStatus().connected}
          headerActions={
            <a
              href={`tel:${booking.contact.phone.replace(/\s/g, "")}`}
              aria-label={`Call ${booking.contact.name}`}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-green-soft text-green transition hover:bg-green hover:text-cream"
            >
              <Phone className="h-4 w-4" />
            </a>
          }
          className="h-full"
        />
      }
    />
  );
}
