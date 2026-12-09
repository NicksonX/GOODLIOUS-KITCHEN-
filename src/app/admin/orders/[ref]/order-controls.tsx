"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markOrderPaid, setOrderStatus } from "@/app/actions/admin";
import { ORDER_STATUS, orderSteps } from "@/lib/status";
import type { Order, OrderStatus } from "@/lib/db/types";
import { cn } from "@/lib/utils";

export function OrderControls({ order }: { order: Order }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn();
      router.refresh();
    });
  const steps: OrderStatus[] = [...orderSteps(order.fulfilment), "cancelled"];
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="font-extrabold">Status</h2>
        {pending && <LoaderCircle className="h-4 w-4 animate-spin text-muted" />}
      </div>
      <div className="mt-3 grid gap-2">
        {steps.map((s) => (
          <button key={s} type="button" disabled={pending || order.status === s} onClick={() => (s !== "cancelled" || confirm("Cancel this order?")) && run(() => setOrderStatus(order.ref, s))} className={cn("rounded-xl px-4 py-2.5 text-left text-sm font-bold transition", order.status === s ? (s === "cancelled" ? "bg-red text-white" : "bg-green text-cream") : "bg-cream-100 hover:bg-cream-200")}>
            {ORDER_STATUS[s].label}
          </button>
        ))}
      </div>
      <button type="button" disabled={pending} onClick={() => run(() => markOrderPaid(order.ref, !order.paid))} className={cn("mt-4 w-full rounded-full py-3 text-sm font-extrabold transition", order.paid ? "bg-cream-100 hover:bg-cream-200" : "bg-ink text-cream hover:bg-ink/85")}>
        {order.paid ? "Mark as not paid" : "Mark as paid"}
      </button>
    </div>
  );
}
