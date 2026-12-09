import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import { EventChat } from "@/components/chat/event-chat";
import { ChatsShell } from "@/components/chat/chats-shell";
import { ButtonLink, EmptyState } from "@/components/ui";
import { site } from "@/config/site";
import { chatAccess, customerChatList, toView } from "@/lib/chat";
import { normalizeReference } from "@/lib/reference";
import { requireUser } from "@/lib/session";
import { OCCASION_LABEL } from "@/lib/status";

export const metadata: Metadata = { title: "Chat" };

export default async function AccountChatPage({
  params,
}: {
  params: Promise<{ ref: string }>;
}) {
  const ref = normalizeReference((await params).ref);
  const user = await requireUser(`/account/chats`);
  const access = ref ? await chatAccess(ref, user) : null;
  if (!access || access.booking.userId !== user.id) {
    return (
      <EmptyState
        icon={<SearchX className="h-7 w-7" />}
        title="We can't find that chat"
        body="It may belong to another account."
        action={<ButtonLink href="/account/chats">All chats</ButtonLink>}
      />
    );
  }
  const items = await customerChatList(user.id, (r) => `/account/chats/${r}`);
  return (
    <ChatsShell
      title="Chats"
      items={items}
      activeRef={access.booking.ref}
      emptyText=""
      heightClass="h-[calc(100dvh-var(--header-h)-1.75rem)] min-h-[26rem] lg:h-[calc(100dvh-var(--header-h)-4rem)]"
      thread={
        <EventChat
          key={access.booking.ref}
          bookingRef={access.booking.ref}
          side="customer"
          initial={access.chat ? await toView(access.chat, "customer") : null}
          occasion={OCCASION_LABEL[access.booking.occasion]}
          hours={`Replies ${site.hours.split("·")[0].trim()}`}
          backHref="/account/chats"
          bookingHref={`/catering/bookings/${access.booking.ref}`}
          className="h-full"
        />
      }
    />
  );
}
