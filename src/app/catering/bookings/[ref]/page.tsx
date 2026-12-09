import type { Metadata } from "next";
import {
  CalendarDays,
  Clock,
  MapPin,
  MessageCircle,
  ReceiptText,
  SearchX,
  Users,
} from "lucide-react";
import Link from "next/link";
import { ButtonLink, EmptyState, FoodImage, StatusPill } from "@/components/ui";
import { occasions } from "@/config/catalog";
import { site } from "@/config/site";
import { formatNaira } from "@/lib/money";
import { normalizeReference } from "@/lib/reference";
import { getUser } from "@/lib/session";
import { BOOKING_STATUS, bookingSteps, OCCASION_LABEL } from "@/lib/status";
import { findBookingFor } from "@/lib/db/repo/bookings";
import { cn, formatDate, formatDateTime, formatTime } from "@/lib/utils";
import { EventChat } from "@/components/chat/event-chat";
import { chatForBooking, toView } from "@/lib/chat";
import { BookingActions } from "./booking-actions";

export const metadata: Metadata = {
  title: "Your event booking",
  robots: { index: false },
};

export default async function BookingPage({
  params,
  searchParams,
}: {
  params: Promise<{ ref: string }>;
  searchParams: Promise<{ new?: string }>;
}) {
  const [{ ref: raw }, sp] = await Promise.all([params, searchParams]);
  const ref = normalizeReference(raw);
  const user = await getUser();
  const b = ref ? await findBookingFor(ref, user) : null;
  if (!b) {
    return (
      <div className="wrap py-16">
        <EmptyState
          icon={<SearchX className="h-7 w-7" />}
          title="We can't show that booking here"
          body="Look it up with the reference and the phone number you used."
          action={<ButtonLink href="/track">Find my booking</ButtonLink>}
        />
      </div>
    );
  }
  const st = BOOKING_STATUS[b.status];
  const idx = bookingSteps.indexOf(b.status);
  const photo =
    occasions.find((o) => o.id === b.occasion)?.photo ?? "buffet-service";
  const e = b.estimate;
  const chat = await chatForBooking(b.ref);

  return (
    <div className="wrap max-w-5xl pb-20 pt-4 lg:pt-8">
      {sp.new === "1" && (
        <div className="mb-6 rounded-[2rem] bg-green p-5 text-cream">
          <p className="text-xl font-extrabold">
            Request sent. Your quote lands here within 24 hours.
          </p>
          <p className="text-cream/80">
            Your reference is <strong className="text-gold">{b.ref}</strong>.
            Got questions in the meantime?{" "}
            <a
              href="#chat"
              className="font-extrabold text-gold underline underline-offset-4"
            >
              Chat with our events team
            </a>
            . They’ll see everything you just booked.
          </p>
        </div>
      )}

      <section className="relative overflow-hidden rounded-[2rem] bg-ink text-cream">
        <FoodImage
          id={photo}
          sizes="(min-width: 1280px) 1280px, 100vw"
          priority
          className="absolute inset-0 opacity-50"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/70 to-transparent" />
        <div className="relative p-6 sm:p-10">
          <StatusPill tone={st.tone} pulse={st.tone === "action"}>
            {st.customer}
          </StatusPill>
          <h1 className="display mt-4 text-4xl sm:text-5xl">
            {OCCASION_LABEL[b.occasion] ?? b.occasion}
          </h1>
          <p className="mt-1 font-bold text-cream/70">Booking {b.ref}</p>
          <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm">
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-gold" />{" "}
              {formatDate(b.date, { weekday: "long" })}
            </span>
            <span className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gold" /> {formatTime(b.time)}
            </span>
            <span className="flex items-center gap-2">
              <Users className="h-4 w-4 text-gold" /> {b.guests} guests
            </span>
            <span className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold" /> {b.venue.line}
            </span>
          </div>
        </div>
      </section>

      {idx >= 0 && (
        <ol className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
          {bookingSteps.map((s, i) => (
            <li
              key={s}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-xs font-extrabold",
                i < idx
                  ? "bg-green-soft text-green"
                  : i === idx
                    ? "bg-red text-white"
                    : "bg-cream-100 text-muted",
              )}
            >
              {i + 1}. {BOOKING_STATUS[s].label}
            </li>
          ))}
        </ol>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.3fr_1fr]">
        <div className="space-y-6">
          {b.quote ? (
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between bg-gold-soft/60 px-6 py-4">
                <h2 className="text-lg font-extrabold">Your quote</h2>
                <span className="text-sm text-muted">
                  Valid until {formatDate(b.quote.validUntil)}
                </span>
              </div>
              {b.quote.message && (
                <p className="border-b border-line px-6 py-4 text-muted">
                  “{b.quote.message}”
                </p>
              )}
              <table className="w-full text-sm">
                <tbody className="divide-y divide-line">
                  {b.quote.lines.map((l) => (
                    <tr key={l.id}>
                      <td className="px-6 py-3">
                        {l.label} <span className="text-muted">× {l.qty}</span>
                      </td>
                      <td className="px-6 py-3 text-right font-bold">
                        {formatNaira(l.unitKobo * l.qty)}
                      </td>
                    </tr>
                  ))}
                  {b.quote.discountKobo > 0 && (
                    <tr>
                      <td className="px-6 py-3 text-green-600">Discount</td>
                      <td className="px-6 py-3 text-right font-bold text-green-600">
                        − {formatNaira(b.quote.discountKobo)}
                      </td>
                    </tr>
                  )}
                </tbody>
                <tfoot>
                  <tr className="bg-cream-100/60 text-base">
                    <td className="px-6 py-4 font-extrabold">Total</td>
                    <td className="px-6 py-4 text-right text-xl font-extrabold">
                      {formatNaira(b.quote.totalKobo)}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-6 py-3 text-muted">
                      Deposit to secure your date
                    </td>
                    <td className="px-6 py-3 text-right font-extrabold text-red">
                      {formatNaira(b.quote.depositKobo)}
                    </td>
                  </tr>
                </tfoot>
              </table>
              {b.quote.acceptedAt && (
                <p className="border-t border-line px-6 py-3 text-sm text-green-600">
                  Accepted {formatDateTime(b.quote.acceptedAt)}. We’ll send
                  deposit details to {b.contact.phone}.
                </p>
              )}
            </section>
          ) : (
            <section className="card p-6">
              <h2 className="text-lg font-extrabold">
                Your quote is on its way
              </h2>
              <p className="mt-1 text-muted">
                Our events team checks your menu, venue and date, then sends a
                written quote here, usually within 24 hours.
              </p>
            </section>
          )}

          <BookingActions
            refCode={b.ref}
            status={b.status}
            canAccept={b.status === "quoted" && !!b.quote}
          />
        </div>

        <aside className="space-y-4">
          <section className="card p-6">
            <h2 className="font-extrabold">What you asked for</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {e.packageLine && (
                <li className="flex justify-between gap-3">
                  <span>
                    {e.packageLine.name} × {e.packageLine.guests}
                  </span>
                  <span className="font-bold">
                    {formatNaira(e.packageLine.lineKobo)}
                  </span>
                </li>
              )}
              {e.lines.map((l) => (
                <li key={l.id} className="flex justify-between gap-3">
                  <span>
                    {l.name} × {l.qty}
                  </span>
                  <span className="font-bold">{formatNaira(l.lineKobo)}</span>
                </li>
              ))}
              {e.serviceLines.map((l) => (
                <li
                  key={l.id}
                  className="flex justify-between gap-3 text-muted"
                >
                  <span>
                    {l.label}
                    {l.qty > 1 ? ` × ${l.qty}` : ""}
                  </span>
                  <span className="font-bold">{formatNaira(l.lineKobo)}</span>
                </li>
              ))}
            </ul>
            <p className="mt-4 flex justify-between border-t border-dashed border-line pt-3 font-extrabold">
              <span>Estimate</span> <span>{formatNaira(e.totalKobo)}</span>
            </p>
            {b.notes && (
              <p className="mt-4 rounded-xl bg-cream-100 p-3 text-sm">
                “{b.notes}”
              </p>
            )}
          </section>
          <a
            href="#chat"
            className="flex items-center justify-center gap-2 rounded-full bg-green px-5 py-3 font-extrabold text-cream transition hover:bg-green-600"
          >
            <MessageCircle className="h-4 w-4" /> Chat with the events team
          </a>
          <Link
            href={`/catering/bookings/${b.ref}/receipt`}
            className="flex items-center justify-center gap-2 rounded-full bg-white px-5 py-3 font-extrabold shadow-card transition hover:bg-cream-100"
          >
            <ReceiptText className="h-4 w-4 text-red" /> {b.quote ? "Quote & receipt" : "Download estimate"}
          </Link>
          <Link
            href={`/support/new?topic=catering&ref=${b.ref}`}
            className="block text-center text-sm font-bold text-muted hover:text-ink"
          >
            Or open a support request
          </Link>
        </aside>
      </div>

      <section id="chat" className="mt-8 scroll-mt-24">
        <h2 className="mb-1 text-2xl font-extrabold">
          Chat with the events team
        </h2>
        <p className="mb-4 text-muted">
          Menu changes, tasting, payment, anything. Your booking details go with
          your first message.
        </p>
        {user?.role === "owner" ? (
          <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
            <p className="text-sm text-muted">
              You’re signed in as the kitchen. Reply to this customer from your
              dashboard.
            </p>
            <Link
              href={chat ? `/admin/chats/${b.ref}` : `/admin/bookings/${b.ref}`}
              className="inline-flex h-11 items-center rounded-full bg-green px-5 font-extrabold text-cream"
            >
              {chat ? "Open chat in dashboard" : "Open booking in dashboard"}
            </Link>
          </div>
        ) : (
          <EventChat
            bookingRef={b.ref}
            side="customer"
            initial={chat ? await toView(chat, "customer") : null}
            occasion={OCCASION_LABEL[b.occasion]}
            hours={`Replies ${site.hours.split("·")[0].trim()}`}
            className="h-[min(78dvh,42rem)]"
          />
        )}
        {user && b.userId === user.id && (
          <p className="mt-3 text-center text-sm text-muted">
            This chat is also in your account under{" "}
            <Link
              href="/account/chats"
              className="font-bold text-ink underline underline-offset-4"
            >
              Chats
            </Link>
            .
          </p>
        )}
      </section>
    </div>
  );
}
