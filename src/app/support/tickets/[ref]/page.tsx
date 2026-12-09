import type { Metadata } from "next";
import { ArrowLeft, SearchX } from "lucide-react";
import Link from "next/link";
import { TicketThread } from "@/components/ticket-thread";
import { ButtonLink, EmptyState } from "@/components/ui";
import { normalizeReference } from "@/lib/reference";
import { getUser } from "@/lib/session";
import { TOPICS } from "@/lib/status";
import { findTicketFor } from "@/lib/db/repo/tickets";
import { formatDateTime } from "@/lib/utils";

export const metadata: Metadata = { title: "Support request", robots: { index: false } };

export default async function TicketPage({ params }: { params: Promise<{ ref: string }> }) {
  const { ref: raw } = await params;
  const ref = normalizeReference(raw);
  const user = await getUser();
  const t = ref ? await findTicketFor(ref, user) : null;
  if (!t) {
    return (
      <div className="wrap py-16">
        <EmptyState icon={<SearchX className="h-7 w-7" />} title="We can't show that request here" body="Look it up with the reference and phone number, or open a new request." action={<ButtonLink href="/support">Help centre</ButtonLink>} />
      </div>
    );
  }
  const orderHref = t.orderRef?.startsWith("EV-") ? `/catering/bookings/${t.orderRef}` : t.orderRef ? `/orders/${t.orderRef}` : null;
  return (
    <div className="wrap max-w-3xl pb-20 pt-4 lg:pt-8">
      <Link href={user ? "/account/support" : "/support"} className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {user ? "My requests" : "Help centre"}
      </Link>
      <p className="mt-4 text-sm font-bold text-muted">
        {t.ref} · {TOPICS[t.topic]} · opened {formatDateTime(t.createdAt)}
      </p>
      <h1 className="headline mt-1 text-3xl sm:text-4xl">{t.subject}</h1>
      {orderHref && (
        <Link href={orderHref} className="mt-2 inline-block text-sm font-bold text-red hover:underline">
          About {t.orderRef} →
        </Link>
      )}
      <div className="mt-6">
        <TicketThread ticket={t} />
      </div>
    </div>
  );
}
