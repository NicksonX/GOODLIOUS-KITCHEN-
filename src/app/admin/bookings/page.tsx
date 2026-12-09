import type { Metadata } from "next";
import { CalendarDays, ChevronRight, MessagesSquare, Users } from "lucide-react";
import Link from "next/link";
import { StatusPill } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { BOOKING_STATUS, OCCASION_LABEL } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import type { BookingStatus } from "@/lib/db/types";
import { cn, formatDate, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Events" };

const tabs: Array<{ id: string; label: string; statuses: BookingStatus[] | null }> = [
  { id: "action", label: "Needs action", statuses: ["new", "reviewing", "accepted"] },
  { id: "quoted", label: "Quoted", statuses: ["quoted"] },
  { id: "confirmed", label: "Confirmed", statuses: ["confirmed"] },
  { id: "past", label: "Past & closed", statuses: ["completed", "declined", "cancelled"] },
  { id: "all", label: "All", statuses: null },
];

export default async function AdminBookingsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "action" } = await searchParams;
  const active = tabs.find((t) => t.id === tab) ?? tabs[0];
  const db = await ownerRead();
  const all = db.bookings;
  const chatFor = (ref: string) => db.chats.find((c) => c.bookingRef === ref);
  const list = all.filter((b) => !active.statuses || active.statuses.includes(b.status)).sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Events</h1>
      <p className="mt-1 text-muted">Review requests, send quotes and confirm deposits.</p>
      <nav className="no-scrollbar mt-6 flex gap-2 overflow-x-auto">
        {tabs.map((t) => {
          const n = all.filter((b) => !t.statuses || t.statuses.includes(b.status)).length;
          return (
            <Link key={t.id} href={`/admin/bookings?tab=${t.id}`} className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-bold transition", t.id === active.id ? "bg-ink text-cream" : "bg-white shadow-card hover:shadow-lift")}>
              {t.label} <span className="ml-1 opacity-60">{n}</span>
            </Link>
          );
        })}
      </nav>
      {/* Phones: one card per event. */}
      <ul className="mt-4 grid gap-3 md:hidden">
        {list.map((b) => {
          const chat = chatFor(b.ref);
          return (
            <li key={b.ref}>
              <Link href={`/admin/bookings/${b.ref}`} className="card block p-4 active:bg-cream-100">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-extrabold">{OCCASION_LABEL[b.occasion] ?? b.occasion}</p>
                    <p className="truncate text-sm text-muted">{b.contact.name}</p>
                  </div>
                  <p className="shrink-0 text-right font-extrabold tabular-nums">
                    {formatNaira(b.quote?.totalKobo ?? b.estimate.totalKobo)}
                    <span className="block text-xs font-normal text-muted">{b.quote ? "quote" : "estimate"}</span>
                  </p>
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm font-bold">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-4 w-4 text-muted" /> {formatDate(b.date, { weekday: "short" })}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="h-4 w-4 text-muted" /> {b.guests} guests
                  </span>
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="flex flex-wrap items-center gap-2">
                    <StatusPill tone={BOOKING_STATUS[b.status].tone} pulse={b.status === "new"}>
                      {BOOKING_STATUS[b.status].label}
                    </StatusPill>
                    {chat && chat.status !== "closed" && (
                      <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-extrabold", chat.status === "requested" ? "bg-gold text-ink" : "bg-green-soft text-green")}>
                        <MessagesSquare className="h-3.5 w-3.5" /> {chat.status === "requested" ? "Wants to chat" : "Chatting"}
                      </span>
                    )}
                  </span>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                </div>
                <p className="mt-2 text-xs text-muted">
                  {b.ref} · requested {timeAgo(b.createdAt)}
                </p>
              </Link>
            </li>
          );
        })}
        {list.length === 0 && <li className="card px-5 py-10 text-center text-muted">Nothing here.</li>}
      </ul>

      <div className="card mt-4 hidden overflow-x-auto md:block">
        <table className="w-full min-w-[44rem] text-sm">
          <thead className="bg-cream-100/70 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-3 font-bold">Event</th>
              <th className="px-5 py-3 font-bold">Date</th>
              <th className="px-5 py-3 font-bold">Customer</th>
              <th className="px-5 py-3 text-right font-bold">Value</th>
              <th className="px-5 py-3 font-bold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.map((b) => (
              <tr key={b.ref} className="transition hover:bg-cream-100/50">
                <td className="px-5 py-3.5">
                  <Link href={`/admin/bookings/${b.ref}`} className="font-extrabold hover:text-red">
                    {OCCASION_LABEL[b.occasion] ?? b.occasion} · {b.guests}
                  </Link>
                  <p className="text-xs text-muted">{b.ref} · requested {timeAgo(b.createdAt)}</p>
                </td>
                <td className="px-5 py-3.5 font-bold">{formatDate(b.date, { weekday: "short" })}</td>
                <td className="px-5 py-3.5">
                  {b.contact.name}
                  <p className="text-xs text-muted">{b.contact.phone}</p>
                </td>
                <td className="px-5 py-3.5 text-right font-extrabold tabular-nums">{formatNaira(b.quote?.totalKobo ?? b.estimate.totalKobo)}<p className="text-xs font-normal text-muted">{b.quote ? "quote" : "estimate"}</p></td>
                <td className="px-5 py-3.5">
                  <StatusPill tone={BOOKING_STATUS[b.status].tone} pulse={b.status === "new"}>
                    {BOOKING_STATUS[b.status].label}
                  </StatusPill>
                </td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr>
                <td colSpan={5} className="px-5 py-10 text-center text-muted">
                  Nothing here.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
