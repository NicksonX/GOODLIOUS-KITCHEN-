import { NextResponse, type NextRequest } from "next/server";
import { findOrderByPaymentRef, markOrderPaidByRef } from "@/lib/db/repo/orders";
import { emailOrder } from "@/lib/email/notify";
import { verifyBachsSignature } from "@/lib/payments/bachs";

/**
 * Bachs webhook: payments and completed checkouts.
 *
 * Bachs signs every delivery. Verify the raw body first, then mark the order
 * paid once. The customer's return to success_url is never trusted on its own.
 *
 * Endpoint: https://<site>/api/payments/bachs/webhook
 * Events: checkout.completed, collection.succeeded (and optionally the
 * failure events, which are logged but do not change the order).
 */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  const valid = verifyBachsSignature(raw, {
    signature: req.headers.get("x-bachs-signature"),
    signatureV2: req.headers.get("x-bachs-signature-v2"),
    timestamp: req.headers.get("x-bachs-timestamp"),
  });
  if (!valid) return new NextResponse("Bad signature", { status: 401 });

  let event: { type?: string; data?: Record<string, unknown> };
  try {
    event = JSON.parse(raw);
  } catch {
    return new NextResponse("Bad JSON", { status: 400 });
  }

  const type = String(event.type ?? "");
  const data = event.data ?? {};
  const checkoutId = String(data.checkout_id ?? data.checkout_session_id ?? data.id ?? "");

  if (type === "checkout.completed" || type === "collection.succeeded") {
    const order = checkoutId ? await findOrderByPaymentRef(checkoutId) : null;
    if (order) {
      const changed = await markOrderPaidByRef(
        order.ref,
        type === "collection.succeeded" ? "Bachs: payment collected" : "Bachs: checkout completed",
      );
      if (changed) await emailOrder(order.ref, "status");
    } else {
      console.warn("Bachs webhook for an unknown checkout:", checkoutId, type);
    }
  } else if (type === "collection.failed" || type === "checkout.expired") {
    // Leave the order unpaid so the customer can try again.
    console.warn("Bachs payment did not complete:", type, checkoutId);
  }

  // Always 200 for a valid signature so Bachs doesn't keep retrying.
  return NextResponse.json({ received: true });
}
