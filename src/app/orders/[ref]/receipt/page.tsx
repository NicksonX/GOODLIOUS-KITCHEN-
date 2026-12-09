import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptPage } from "@/components/receipt";
import { site } from "@/config/site";
import { formatNaira } from "@/lib/money";
import { optionSummary } from "@/lib/pricing";
import { normalizeReference } from "@/lib/reference";
import { getUser } from "@/lib/session";
import { findOrderFor } from "@/lib/db/repo/orders";

export const metadata: Metadata = { title: "Receipt", robots: { index: false } };

const PAY = { transfer: "Bank transfer", cash: "Cash on delivery", pos: "Card (POS) on delivery", bachs: "Online payment (Bachs)" } as const;
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

export default async function OrderReceiptPage({ params }: { params: Promise<{ ref: string }> }) {
  const ref = normalizeReference((await params).ref);
  const order = ref ? await findOrderFor(ref, await getUser()) : null;
  if (!order) notFound();
  const delivered = order.timeline.findLast((t) => t.status === "delivered");
  const stamp =
    order.status === "cancelled"
      ? ({ label: "CANCELLED", tone: "void" } as const)
      : order.paid
        ? ({ label: "PAID", tone: "paid" } as const)
        : ({ label: "PAYMENT DUE", tone: "due" } as const);
  return (
    <ReceiptPage
      backHref={`/orders/${order.ref}`}
      backLabel="Back to order"
      kind="Food order"
      stamp={stamp}
      facts={[
        ["Order no.", order.ref],
        ["Placed", fmt(order.createdAt)],
        ...(delivered ? [["Delivered", fmt(delivered.at)] as [string, string]] : []),
        ["Payment", PAY[order.payment]],
        ["Type", order.fulfilment === "delivery" ? `Delivery${order.distanceKm ? ` · ${order.distanceKm.toFixed(1)} km` : ""}` : "Pickup"],
      ]}
      billTo={[
        order.contact.name,
        order.contact.phone,
        order.contact.email,
        order.fulfilment === "delivery" ? [order.address?.line, order.address?.landmark].filter(Boolean).join(" · ") : `Pickup: ${site.kitchen.address}`,
      ]}
      rows={order.lines.map((l) => ({
        qty: l.qty,
        name: l.name,
        detail: [optionSummary(l.options), l.note ? `“${l.note}”` : "", `${formatNaira(l.unitKobo)} each`].filter(Boolean).join(" · "),
        amount: formatNaira(l.lineKobo),
      }))}
      totals={[
        ["Subtotal", formatNaira(order.subtotalKobo)],
        ...(order.fulfilment === "delivery" ? [["Delivery fee", order.deliveryKobo ? formatNaira(order.deliveryKobo) : "Free"] as [string, string]] : []),
        ["Service fee", formatNaira(order.serviceKobo)],
        [order.paid ? "Total paid" : "Total", formatNaira(order.totalKobo), true],
      ]}
      note={
        order.status === "cancelled" ? (
          <>This order was cancelled. {order.paid ? "Your payment is being refunded in full." : "Nothing was charged."}</>
        ) : !order.paid && order.payment === "transfer" ? (
          <>
            Pay by bank transfer and use <strong>{order.ref}</strong> as the narration. The account details are on your order page once the kitchen confirms.
          </>
        ) : !order.paid && order.payment === "bachs" ? (
          <>
            This order isn’t paid yet. Open your order page and tap <strong>Pay now</strong> to pay securely with Bachs.
          </>
        ) : undefined
      }
    />
  );
}
