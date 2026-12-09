import { ArrowRight, CalendarHeart, LifeBuoy, Receipt, ShieldAlert, UtensilsCrossed, Wallet } from "lucide-react";
import Link from "next/link";
import { ButtonLink, EmptyState, FoodImage } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { requireUser } from "@/lib/session";
import { bookingsFor } from "@/lib/db/repo/bookings";
import { ordersFor } from "@/lib/db/repo/orders";
import { ticketsFor } from "@/lib/db/repo/tickets";
import { BookingList } from "./booking-list";
import { OrderList } from "./order-list";

export default async function AccountHome({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const [{ denied }, user] = await Promise.all([searchParams, requireUser()]);
  const [orders, bookings, tickets] = await Promise.all([ordersFor(user.id), bookingsFor(user.id), ticketsFor(user.id)]);
  const live = orders.filter((o) => !["delivered", "cancelled"].includes(o.status));
  const spent = orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.totalKobo, 0);
  const upcoming = bookings.filter((b) => !["completed", "declined", "cancelled"].includes(b.status));
  const first = user.name.split(" ")[0];

  return (
    <div className="space-y-8">
      {denied === "admin" && (
        <p className="flex items-center gap-3 rounded-2xl bg-gold-soft/70 p-4 text-sm">
          <ShieldAlert className="h-5 w-5 shrink-0" /> The kitchen dashboard is for the owner account. Sign out and sign in with the owner email to see it.
        </p>
      )}

      <section className="relative overflow-hidden rounded-[2rem] bg-cream-100 p-6 sm:p-8">
        <div className="relative z-10 max-w-md">
          <h1 className="display text-4xl sm:text-5xl">
            Hey {first}, <em className="text-red">hungry?</em>
          </h1>
          <p className="mt-2 text-muted">Reorder a favourite, track what’s cooking, or plan your next event.</p>
          <div className="mt-5 flex flex-wrap gap-2">
            <ButtonLink href="/menu">
              <UtensilsCrossed className="h-4 w-4" /> Order food
            </ButtonLink>
            <ButtonLink href="/catering/book" variant="outline">
              Plan an event
            </ButtonLink>
          </div>
        </div>
        <FoodImage id="fried-rice-chicken" sizes="300px" className="absolute -bottom-16 -right-12 hidden h-72 w-72 rounded-full ring-[10px] ring-white sm:block" />
      </section>

      <section className="grid grid-cols-3 gap-3">
        {[
          { icon: Receipt, label: "Orders", value: String(orders.length), href: "/account/orders" },
          { icon: CalendarHeart, label: "Events", value: String(bookings.length), href: "/account/bookings" },
          { icon: Wallet, label: "Spent", value: formatNaira(spent), href: "/account/orders" },
        ].map((s) => (
          <Link key={s.label} href={s.href} className="card p-4 transition hover:shadow-lift">
            <s.icon className="h-5 w-5 text-red" />
            <p className="mt-3 truncate text-xl font-extrabold sm:text-2xl">{s.value}</p>
            <p className="text-sm text-muted">{s.label}</p>
          </Link>
        ))}
      </section>

      {live.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">On its way</h2>
          <OrderList orders={live} />
        </section>
      )}

      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-lg font-extrabold">Recent orders</h2>
          <Link href="/account/orders" className="inline-flex items-center gap-1 text-sm font-bold text-red hover:underline">
            All orders <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {orders.length ? (
          <OrderList orders={orders.filter((o) => !live.includes(o)).slice(0, 3)} />
        ) : (
          <EmptyState icon={<Receipt className="h-7 w-7" />} title="No orders yet" body="Your first plate of jollof is waiting." action={<ButtonLink href="/menu">Browse the menu</ButtonLink>} />
        )}
      </section>

      {upcoming.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg font-extrabold">Your events</h2>
          <BookingList bookings={upcoming.slice(0, 2)} />
        </section>
      )}

      {tickets.some((t) => t.status !== "resolved") && (
        <Link href="/account/support" className="flex items-center gap-3 rounded-2xl bg-green-soft p-4 font-bold text-green">
          <LifeBuoy className="h-5 w-5" /> You have an open support request. View it <ArrowRight className="ml-auto h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
