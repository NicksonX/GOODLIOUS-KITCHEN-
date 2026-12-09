import type { Metadata } from "next";
import { Receipt } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { ordersFor } from "@/lib/db/repo/orders";
import { OrderList } from "../order-list";

export const metadata: Metadata = { title: "Orders" };

export default async function OrdersPage() {
  const user = await requireUser("/account/orders");
  const orders = await ordersFor(user.id);
  return (
    <div>
      <h1 className="display text-4xl">Your orders</h1>
      <div className="mt-6">
        {orders.length ? <OrderList orders={orders} /> : <EmptyState icon={<Receipt className="h-7 w-7" />} title="No orders yet" body="When you order, it shows up here with live tracking." action={<ButtonLink href="/menu">Browse the menu</ButtonLink>} />}
      </div>
    </div>
  );
}
