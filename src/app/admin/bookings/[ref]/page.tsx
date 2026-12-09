import { ArrowLeft, CalendarDays, Clock, ExternalLink, MapPin, MessageCircle, Phone, Users } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { StatusPill } from "@/components/ui";
import { normalizeReference } from "@/lib/reference";
import { BOOKING_STATUS, OCCASION_LABEL } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import { formatDate, formatDateTime, formatTime, whatsappLink } from "@/lib/utils";
import { BookingStatusControls, QuoteBuilder } from "./quote-builder";

export default async function AdminBookingPage({ params }: { params: Promise<{ ref: string }> }) {
  const ref = normalizeReference((await params).ref);
  const b = (await ownerRead()).bookings.find((x) => x.ref === ref);
  if (!b) notFound();
  const wa = b.contact.phone.replace(/\D/g, "").replace(/^0/, "234");
  return (
    <div>
      <Link href="/admin/bookings" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Events
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="display text-4xl">{OCCASION_LABEL[b.occasion] ?? b.occasion}</h1>
        <StatusPill tone={BOOKING_STATUS[b.status].tone} pulse={b.status === "new"}>
          {BOOKING_STATUS[b.status].label}
        </StatusPill>
        <Link href={`/catering/bookings/${b.ref}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-red hover:underline">
          Customer view <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
      <p className="text-sm text-muted">
        {b.ref} · requested {formatDateTime(b.createdAt)}
      </p>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="card grid gap-4 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            {[
              [CalendarDays, "Date", formatDate(b.date, { weekday: "long" })],
              [Clock, "Serving", formatTime(b.time)],
              [Users, "Guests", String(b.guests)],
              [MapPin, "Venue", `${b.venue.line}${b.venue.landmark ? ` (${b.venue.landmark})` : ""} · ${b.venue.type}`],
            ].map(([Icon, k, v]) => {
              const I = Icon as typeof MapPin;
              return (
                <div key={k as string}>
                  <p className="flex items-center gap-1.5 text-xs font-bold text-muted">
                    <I className="h-4 w-4" /> {k as string}
                  </p>
                  <p className="mt-1 font-bold">{v as string}</p>
                </div>
              );
            })}
            {b.notes && <p className="rounded-xl bg-gold-soft/60 p-3 text-sm sm:col-span-2 lg:col-span-4">“{b.notes}”</p>}
          </section>
          <QuoteBuilder booking={b} />
        </div>
        <aside className="space-y-4">
          <section className="card p-5">
            <h2 className="font-extrabold">Customer</h2>
            <p className="mt-2 font-bold">{b.contact.name}</p>
            <p className="text-sm text-muted">{b.contact.phone}{b.contact.email ? ` · ${b.contact.email}` : ""}</p>
            <div className="mt-3 flex gap-2">
              <a href={`tel:${b.contact.phone.replace(/\s/g, "")}`} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-cream-100 py-2 text-sm font-bold hover:bg-cream-200">
                <Phone className="h-4 w-4" /> Call
              </a>
              <a href={whatsappLink(wa, `Hi ${b.contact.name.split(" ")[0]}, it's Goodlicious about your event ${b.ref}`)} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-green-soft py-2 text-sm font-bold text-green hover:bg-green hover:text-cream">
                <MessageCircle className="h-4 w-4" /> WhatsApp
              </a>
            </div>
          </section>
          <BookingStatusControls booking={b} />
        </aside>
      </div>
    </div>
  );
}
