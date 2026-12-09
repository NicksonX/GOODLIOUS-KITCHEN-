import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ReceiptPage } from "@/components/receipt";
import { formatNaira } from "@/lib/money";
import { normalizeReference } from "@/lib/reference";
import { getUser } from "@/lib/session";
import { OCCASION_LABEL } from "@/lib/status";
import { findBookingFor } from "@/lib/db/repo/bookings";

export const metadata: Metadata = { title: "Catering receipt", robots: { index: false } };

const day = (ymd: string) => new Date(`${ymd}T12:00:00+01:00`).toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });

export default async function BookingReceiptPage({ params }: { params: Promise<{ ref: string }> }) {
  const ref = normalizeReference((await params).ref);
  const b = ref ? await findBookingFor(ref, await getUser()) : null;
  if (!b) notFound();
  const q = b.quote;
  const paidDeposit = b.status === "confirmed" || b.status === "completed";
  const stamp =
    b.status === "cancelled" || b.status === "declined"
      ? ({ label: "CANCELLED", tone: "void" } as const)
      : b.status === "completed"
        ? ({ label: "COMPLETED", tone: "paid" } as const)
        : paidDeposit
          ? ({ label: "DEPOSIT PAID", tone: "paid" } as const)
          : q
            ? ({ label: "QUOTE", tone: "info" } as const)
            : ({ label: "ESTIMATE", tone: "info" } as const);
  const rows = q
    ? q.lines.map((l) => ({ qty: l.qty, name: l.label, detail: `${formatNaira(l.unitKobo)} each`, amount: formatNaira(l.qty * l.unitKobo) }))
    : [
        ...(b.estimate.packageLine ? [{ qty: b.estimate.packageLine.guests, name: `${b.estimate.packageLine.name} package`, detail: `${formatNaira(b.estimate.packageLine.unitKobo)} per guest`, amount: formatNaira(b.estimate.packageLine.lineKobo) }] : []),
        ...b.estimate.lines.map((l) => ({ qty: l.qty, name: l.name, detail: l.basis, amount: formatNaira(l.lineKobo) })),
        ...b.estimate.serviceLines.map((l) => ({ qty: l.qty, name: l.label, amount: formatNaira(l.lineKobo) })),
      ];
  const totals: Array<[string, string, boolean?]> = q
    ? [
        ["Subtotal", formatNaira(q.lines.reduce((s, l) => s + l.qty * l.unitKobo, 0))],
        ...(q.discountKobo ? [["Discount", `−${formatNaira(q.discountKobo)}`] as [string, string]] : []),
        ["Total", formatNaira(q.totalKobo), true],
        [paidDeposit ? "Deposit paid" : "Deposit to hold the date", formatNaira(q.depositKobo)],
        ["Balance before the event", formatNaira(Math.max(0, q.totalKobo - (paidDeposit ? q.depositKobo : 0)))],
      ]
    : [["Estimate", formatNaira(b.estimate.totalKobo), true]];
  return (
    <ReceiptPage
      backHref={`/catering/bookings/${b.ref}`}
      backLabel="Back to booking"
      kind="Event catering"
      stamp={stamp}
      facts={[
        ["Booking no.", b.ref],
        ["Event", OCCASION_LABEL[b.occasion] ?? b.occasion],
        ["Date", `${day(b.date)}, ${b.time}`],
        ["Guests", b.guests.toLocaleString("en-NG")],
        ...(q ? [["Quote valid until", day(q.validUntil)] as [string, string]] : []),
      ]}
      billTo={[b.contact.name, b.contact.phone, b.contact.email, `Venue: ${[b.venue.line, b.venue.landmark].filter(Boolean).join(" · ")}`]}
      rows={rows}
      totals={totals}
      note={!q ? <>This is an estimate, not a bill. Your final price is in the written quote from our events team.</> : undefined}
      footer="Thank you for letting us feed your guests!"
    />
  );
}
