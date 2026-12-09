import { ArrowRight, CalendarHeart, CircleAlert, LifeBuoy, Receipt, TrendingUp, Wallet } from "lucide-react";
import Link from "next/link";
import { FoodImage, StatusPill } from "@/components/ui";
import { menuById } from "@/config/catalog";
import { formatNaira } from "@/lib/money";
import { BOOKING_STATUS, OCCASION_LABEL, ORDER_STATUS } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import type { Order } from "@/lib/db/types";
import { formatClock, formatDate, timeAgo, todayInNigeria } from "@/lib/utils";
import { RevenueChart } from "./revenue-chart";

function nigeriaDay(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(iso));
}

function lastDays(n: number, orders: Order[]) {
  const now = Date.now();
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now - (n - 1 - i) * 86_400_000);
    const key = nigeriaDay(d.toISOString());
    const list = orders.filter((o) => nigeriaDay(o.createdAt) === key);
    return { date: key, label: new Intl.DateTimeFormat("en-NG", { timeZone: "Africa/Lagos", weekday: "short", day: "numeric", month: "short" }).format(d), kobo: list.reduce((s, o) => s + o.totalKobo, 0), orders: list.length };
  });
}

export default async function AdminHome() {
  const db = (await ownerRead());
  const today = todayInNigeria();
  const valid = db.orders.filter((o) => o.status !== "cancelled");
  const todays = valid.filter((o) => nigeriaDay(o.createdAt) === today);
  const revenueToday = todays.reduce((s, o) => s + o.totalKobo, 0);
  const live = db.orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const fresh = db.orders.filter((o) => o.status === "placed");
  const openTickets = db.tickets.filter((t) => t.status === "open");
  const upcoming = db.bookings.filter((b) => b.date >= today && !["declined", "cancelled", "completed"].includes(b.status)).sort((a, b) => a.date.localeCompare(b.date));
  const needsAction = db.bookings.filter((b) => b.status === "new" || b.status === "accepted");

  const days = lastDays(14, valid);
  const twoWeeks = days.reduce((s, d) => s + d.kobo, 0);
  const twoWeekOrders = days.reduce((s, d) => s + d.orders, 0);

  const itemCounts = new Map<string, number>();
  for (const o of valid) for (const l of o.lines) itemCounts.set(l.itemId, (itemCounts.get(l.itemId) ?? 0) + l.qty);
  const top = [...itemCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const topMax = top[0]?.[1] ?? 1;

  const kpis = [
    { icon: Wallet, label: "Sales today", value: formatNaira(revenueToday), sub: `${todays.length} orders` },
    { icon: Receipt, label: "Live orders", value: String(live.length), sub: `${fresh.length} waiting to confirm`, alert: fresh.length > 0, href: "/admin/orders" },
    { icon: TrendingUp, label: "Average order", value: formatNaira(twoWeekOrders ? twoWeeks / twoWeekOrders : 0), sub: "last 14 days" },
    { icon: CalendarHeart, label: "Events to action", value: String(needsAction.length), sub: `${upcoming.length} upcoming`, alert: needsAction.length > 0, href: "/admin/bookings" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-muted">{formatDate(today, { weekday: "long" })}</p>
          <h1 className="display text-4xl sm:text-5xl">Kitchen overview</h1>
        </div>
        {fresh.length > 0 && (
          <Link href="/admin/orders" className="inline-flex items-center gap-2 rounded-full bg-red px-4 py-2.5 text-sm font-extrabold text-white shadow-pop">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-white" />
              <span className="relative h-2.5 w-2.5 rounded-full bg-white" />
            </span>
            {fresh.length} new order{fresh.length > 1 ? "s" : ""} to confirm
          </Link>
        )}
      </div>

      <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {kpis.map((k) => {
          const inner = (
            <>
              <div className="flex items-center justify-between">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-cream-100 text-ink">
                  <k.icon className="h-5 w-5" />
                </span>
                {k.alert && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700">
                    <CircleAlert className="h-4 w-4" /> Needs you
                  </span>
                )}
              </div>
              <p className="mt-4 text-2xl font-extrabold sm:text-3xl">{k.value}</p>
              <p className="text-sm font-bold">{k.label}</p>
              <p className="text-xs text-muted">{k.sub}</p>
            </>
          );
          return k.href ? (
            <Link key={k.label} href={k.href} className="card p-4 transition hover:shadow-lift sm:p-5">
              {inner}
            </Link>
          ) : (
            <div key={k.label} className="card p-4 sm:p-5">
              {inner}
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <RevenueChart days={days} />
        <section className="card p-5 sm:p-6">
          <h2 className="font-extrabold">Best sellers</h2>
          <p className="text-sm text-muted">Portions sold, all time</p>
          <ol className="mt-4 space-y-3">
            {top.map(([id, n], i) => {
              const item = menuById[id];
              if (!item) return null;
              return (
                <li key={id} className="flex items-center gap-3">
                  <span className="w-4 text-sm font-extrabold text-muted">{i + 1}</span>
                  <FoodImage id={item.photo} sizes="40px" className="h-10 w-10 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="truncate font-bold">{item.name}</span>
                      <span className="font-extrabold tabular-nums">{n}</span>
                    </div>
                    <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream-100">
                      <div className="h-full rounded-full" style={{ width: `${(n / topMax) * 100}%`, background: "#178a56" }} />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <section className="card p-5 sm:p-6 xl:col-span-1">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold">Live orders</h2>
            <Link href="/admin/orders" className="text-sm font-bold text-red hover:underline">
              Board →
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {live.slice(0, 6).map((o) => (
              <li key={o.ref}>
                <Link href={`/admin/orders/${o.ref}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold">
                      {o.ref} · {o.contact.name}
                    </p>
                    <p className="truncate text-xs text-muted">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</p>
                  </div>
                  <StatusPill tone={ORDER_STATUS[o.status].tone} pulse={o.status === "placed"}>
                    {ORDER_STATUS[o.status].label}
                  </StatusPill>
                </Link>
              </li>
            ))}
            {live.length === 0 && <li className="py-6 text-center text-sm text-muted">No live orders right now.</li>}
          </ul>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold">Upcoming events</h2>
            <Link href="/admin/bookings" className="text-sm font-bold text-red hover:underline">
              All →
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {upcoming.slice(0, 5).map((b) => (
              <li key={b.ref}>
                <Link href={`/admin/bookings/${b.ref}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-cream-100 text-center leading-none">
                    <span>
                      <span className="block text-sm font-extrabold">{new Date(b.date).getDate()}</span>
                      <span className="text-[0.6rem] font-bold uppercase text-muted">{new Date(b.date).toLocaleString("en", { month: "short" })}</span>
                    </span>
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">
                      {OCCASION_LABEL[b.occasion] ?? b.occasion} · {b.guests} guests
                    </p>
                    <p className="truncate text-xs text-muted">{b.contact.name}</p>
                  </div>
                  <StatusPill tone={BOOKING_STATUS[b.status].tone}>{BOOKING_STATUS[b.status].label}</StatusPill>
                </Link>
              </li>
            ))}
            {upcoming.length === 0 && <li className="py-6 text-center text-sm text-muted">No events booked yet.</li>}
          </ul>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold">Open support</h2>
            <Link href="/admin/support" className="text-sm font-bold text-red hover:underline">
              Inbox →
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {openTickets.slice(0, 5).map((t) => (
              <li key={t.ref}>
                <Link href={`/admin/support/${t.ref}`} className="flex items-center gap-3 py-3 hover:opacity-80">
                  <LifeBuoy className="h-5 w-5 shrink-0 text-red" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold">{t.subject}</p>
                    <p className="text-xs text-muted">
                      {t.name} · {timeAgo(t.updatedAt)}
                    </p>
                  </div>
                  <ArrowRight className="h-4 w-4 text-muted" />
                </Link>
              </li>
            ))}
            {openTickets.length === 0 && <li className="py-6 text-center text-sm text-muted">Inbox zero. Nice.</li>}
          </ul>
        </section>
      </div>
      <p className="text-xs text-muted">Last refreshed {formatClock(new Date().toISOString())}.</p>
    </div>
  );
}
