import type { Metadata } from "next";
import { LifeBuoy, Plus } from "lucide-react";
import Link from "next/link";
import { ButtonLink, EmptyState, StatusPill } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { TICKET_STATUS, TOPICS } from "@/lib/status";
import { ticketsFor } from "@/lib/db/repo/tickets";
import { timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Support" };

export default async function AccountSupportPage() {
  const user = await requireUser("/account/support");
  const tickets = await ticketsFor(user.id);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="display text-4xl">Support requests</h1>
        <ButtonLink href="/support/new" size="sm">
          <Plus className="h-4 w-4" /> New request
        </ButtonLink>
      </div>
      <div className="mt-6">
        {tickets.length ? (
          <ul className="grid gap-3">
            {tickets.map((t) => {
              const last = t.messages[t.messages.length - 1];
              return (
                <li key={t.ref}>
                  <Link href={`/support/tickets/${t.ref}`} className="card block p-4 transition hover:shadow-lift">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-extrabold">{t.subject}</p>
                      <StatusPill tone={TICKET_STATUS[t.status].tone} pulse={t.status === "waiting"}>
                        {t.status === "waiting" ? "We replied" : TICKET_STATUS[t.status].label}
                      </StatusPill>
                    </div>
                    <p className="mt-1 line-clamp-1 text-sm text-muted">
                      {last.from === "agent" ? "Goodlicious: " : "You: "}
                      {last.body}
                    </p>
                    <p className="mt-1 text-xs text-muted">
                      {t.ref} · {TOPICS[t.topic]} · {timeAgo(t.updatedAt)}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <EmptyState icon={<LifeBuoy className="h-7 w-7" />} title="No requests" body="If something goes wrong with an order, we're here." action={<ButtonLink href="/support">Help centre</ButtonLink>} />
        )}
      </div>
    </div>
  );
}
