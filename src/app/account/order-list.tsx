import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { FoodImage, StatusPill } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { ORDER_STATUS } from "@/lib/status";
import type { Order } from "@/lib/db/types";
import { cn, formatDateTime } from "@/lib/utils";

export function OrderList({ orders }: { orders: Order[] }) {
  return (
    <ul className="grid gap-3">
      {orders.map((o) => {
        const st = ORDER_STATUS[o.status];
        const live = !["delivered", "cancelled"].includes(o.status);
        return (
          <li key={o.ref}>
            <Link href={`/orders/${o.ref}`} className="card flex gap-3 p-3.5 transition hover:shadow-lift sm:items-center sm:gap-4 sm:p-4">
              {/* One photo on phones, a fanned stack on wider screens. */}
              <div className="flex shrink-0 -space-x-4">
                {o.lines.slice(0, 3).map((l, i) => (
                  <FoodImage key={i} id={l.photo} sizes="56px" className={cn("h-14 w-14 rounded-2xl ring-4 ring-white sm:rounded-full", i > 0 && "hidden sm:block")} />
                ))}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="min-w-0 truncate font-extrabold">{o.lines.map((l) => `${l.qty}× ${l.name}`).join(", ")}</p>
                  <p className="shrink-0 font-extrabold">{formatNaira(o.totalKobo)}</p>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {o.ref} · {formatDateTime(o.createdAt)}
                </p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <StatusPill tone={st.tone} pulse={live}>
                    {st.customer}
                  </StatusPill>
                  <ChevronRight className="h-5 w-5 shrink-0 text-muted" />
                </div>
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
