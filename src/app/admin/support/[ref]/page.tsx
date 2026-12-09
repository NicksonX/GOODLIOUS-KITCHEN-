import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TicketThread } from "@/components/ticket-thread";
import { normalizeReference } from "@/lib/reference";
import { TOPICS } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import { formatDateTime } from "@/lib/utils";

export default async function AdminTicketPage({ params }: { params: Promise<{ ref: string }> }) {
  const ref = normalizeReference((await params).ref);
  const db = (await ownerRead());
  const t = db.tickets.find((x) => x.ref === ref);
  if (!t) notFound();
  const order = t.orderRef ? db.orders.find((o) => o.ref === t.orderRef) : null;
  const booking = t.orderRef ? db.bookings.find((b) => b.ref === t.orderRef) : null;
  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_20rem]">
      <div>
        <Link href="/admin/support" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Inbox
        </Link>
        <h1 className="headline mt-3 text-3xl">{t.subject}</h1>
        <p className="text-sm text-muted">
          {t.ref} · {TOPICS[t.topic]} · opened {formatDateTime(t.createdAt)}
        </p>
        <div className="mt-5">
          <TicketThread ticket={t} asOwner />
        </div>
      </div>
      <aside className="space-y-4 xl:pt-16">
        <section className="card p-5">
          <h2 className="font-extrabold">Customer</h2>
          <p className="mt-2 font-bold">{t.name}</p>
          <p className="text-sm text-muted">{t.email}</p>
          {t.phone && <p className="text-sm text-muted">{t.phone}</p>}
        </section>
        {order && (
          <Link href={`/admin/orders/${order.ref}`} className="card block p-5 transition hover:shadow-lift">
            <h2 className="font-extrabold">Order {order.ref}</h2>
            <p className="mt-1 text-sm text-muted">{order.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</p>
          </Link>
        )}
        {booking && (
          <Link href={`/admin/bookings/${booking.ref}`} className="card block p-5 transition hover:shadow-lift">
            <h2 className="font-extrabold">Event {booking.ref}</h2>
            <p className="mt-1 text-sm text-muted">{booking.guests} guests · {booking.date}</p>
          </Link>
        )}
      </aside>
    </div>
  );
}
