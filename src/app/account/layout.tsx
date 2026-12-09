import type { Metadata } from "next";
import type { ReactNode } from "react";
import { chatBadge } from "@/lib/chat";
import { requireUser } from "@/lib/session";
import { initials } from "@/lib/utils";
import { AccountNav } from "./account-nav";

export const metadata: Metadata = { title: { default: "My account", template: "%s · My account" }, robots: { index: false } };

export default async function AccountLayout({ children }: { children: ReactNode }) {
  const user = await requireUser("/account");
  return (
    // minmax(0,1fr): without it a wide child (a table, a long reference) stretches the page past the phone's edge.
    <div className="group/acct wrap grid grid-cols-[minmax(0,1fr)] gap-5 pb-20 pt-3 lg:grid-cols-[15rem_minmax(0,1fr)] lg:gap-10 lg:pt-8">
      {/* On phones an open conversation takes the whole screen, like a messaging app. */}
      <aside className="min-w-0 max-lg:group-has-[[data-chat-thread]]/acct:hidden lg:sticky lg:top-24 lg:self-start">
        <AccountNav chatUnread={await chatBadge("customer", user.id)} name={user.name} email={user.email} initials={initials(user.name)} />
      </aside>
      <div className="min-w-0 [&_.grid>*]:min-w-0">{children}</div>
    </div>
  );
}
