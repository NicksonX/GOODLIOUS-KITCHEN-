import type { Metadata } from "next";
import { ownerRead } from "@/lib/db/repo/admin";
import { todayInNigeria } from "@/lib/utils";
import { OrderBoard } from "./order-board";

export const metadata: Metadata = { title: "Orders" };

export default async function AdminOrdersPage() {
  const today = todayInNigeria();
  const day = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date(iso));
  const orders = (await ownerRead())
    .orders.filter((o) => !["delivered", "cancelled"].includes(o.status) || day(o.timeline[o.timeline.length - 1]?.at ?? o.createdAt) === today)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Orders</h1>
      <p className="mt-1 text-muted">Move each order along as it happens. Customers see every step live on their tracking page.</p>
      <div className="mt-6">
        <OrderBoard orders={orders} />
      </div>
    </div>
  );
}
