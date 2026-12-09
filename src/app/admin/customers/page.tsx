import type { Metadata } from "next";
import { formatNaira } from "@/lib/money";
import { ownerRead } from "@/lib/db/repo/admin";
import { formatDate, initials } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

export default async function AdminCustomersPage() {
  const db = (await ownerRead());
  const rows = db.users
    .filter((u) => u.role === "customer")
    .map((u) => {
      const orders = db.orders.filter((o) => o.userId === u.id && o.status !== "cancelled");
      return { u, orders: orders.length, spent: orders.reduce((s, o) => s + o.totalKobo, 0), events: db.bookings.filter((b) => b.userId === u.id).length, last: orders[0]?.createdAt };
    })
    .sort((a, b) => b.spent - a.spent);
  const guests = db.orders.filter((o) => !o.userId).length;
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Customers</h1>
      <p className="mt-1 text-muted">
        {rows.length} with accounts · {guests} guest orders
      </p>
      <div className="card mt-6 overflow-x-auto">
        <table className="w-full min-w-[40rem] text-sm">
          <thead className="bg-cream-100/70 text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-3 font-bold">Customer</th>
              <th className="px-5 py-3 text-right font-bold">Orders</th>
              <th className="px-5 py-3 text-right font-bold">Events</th>
              <th className="px-5 py-3 text-right font-bold">Spent</th>
              <th className="px-5 py-3 font-bold">Last order</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map(({ u, orders, spent, events, last }) => (
              <tr key={u.id}>
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-red-soft text-xs font-extrabold text-red-700">{initials(u.name)}</span>
                    <div>
                      <p className="font-bold">{u.name}</p>
                      <p className="text-xs text-muted">
                        {u.email} · {u.phone}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-5 py-3 text-right tabular-nums">{orders}</td>
                <td className="px-5 py-3 text-right tabular-nums">{events}</td>
                <td className="px-5 py-3 text-right font-extrabold tabular-nums">{formatNaira(spent)}</td>
                <td className="px-5 py-3 text-muted">{last ? formatDate(last.slice(0, 10)) : "–"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
