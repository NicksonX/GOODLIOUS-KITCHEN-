"use server";

import { headers } from "next/headers";
import { findOrderFor, markOrderPaidByRef, setOrderPaymentRef } from "@/lib/db/repo/orders";
import { emailOrder } from "@/lib/email/notify";
import { bachsConfigured, createBachsCheckout, getBachsCheckout } from "@/lib/payments/bachs";
import { getUser } from "@/lib/session";

/**
 * "Pay now" on an order paid through Bachs. Creates a hosted checkout for the
 * order total and hands the browser the URL. The webhook (or the return visit)
 * marks the order paid; neither trusts the customer's browser.
 */

async function siteAddress(): Promise<string> {
  const configured = process.env.SITE_URL?.replace(/\/$/, "");
  if (configured) return configured;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function isPublicAddress(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return !(host === "localhost" || host === "127.0.0.1" || host === "::1" || host.endsWith(".local"));
  } catch {
    return false;
  }
}

export type StartPaymentResult = { ok: true; url: string } | { ok: false; message: string };

export async function startBachsPayment(ref: string): Promise<StartPaymentResult> {
  if (!bachsConfigured()) return { ok: false, message: "Online payment isn't connected yet." };
  const user = await getUser();
  const order = await findOrderFor(ref, user);
  if (!order) return { ok: false, message: "Order not found." };
  if (order.paid) return { ok: true, url: `/orders/${order.ref}` };
  if (order.payment !== "bachs") return { ok: false, message: "This order isn't set up for online payment." };

  const origin = await siteAddress();
  if (!isPublicAddress(origin)) {
    return {
      ok: false,
      message: "Online payments need a public address. Set SITE_URL to your domain (or a tunnel) and try again.",
    };
  }

  try {
    const checkout = await createBachsCheckout({
      amountKobo: order.totalKobo,
      email: order.contact.email,
      name: order.contact.name,
      successUrl: `${origin}/orders/${order.ref}?paid=1`,
      cancelUrl: `${origin}/orders/${order.ref}`,
      reference: order.ref,
    });
    await setOrderPaymentRef(order.ref, checkout.checkout_id);
    return { ok: true, url: checkout.checkout_url };
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : "Could not start the payment." };
  }
}

/**
 * When the customer comes back from Bachs with ?paid=1, check the checkout
 * with Bachs and mark the order paid if it completed. The webhook remains the
 * primary path; this makes the return trip work even before it is set up.
 */
export async function syncBachsPayment(ref: string): Promise<{ ok: boolean; paid: boolean }> {
  if (!bachsConfigured()) return { ok: false, paid: false };
  const user = await getUser();
  const order = await findOrderFor(ref, user);
  if (!order) return { ok: false, paid: false };
  if (order.paid) return { ok: true, paid: true };
  if (!order.paymentRef) return { ok: true, paid: false };

  try {
    const checkout = await getBachsCheckout(order.paymentRef);
    if (checkout.status === "completed") {
      const changed = await markOrderPaidByRef(order.ref, "Bachs payment received");
      if (changed) await emailOrder(order.ref, "status");
      return { ok: true, paid: true };
    }
    return { ok: true, paid: false };
  } catch {
    return { ok: false, paid: false };
  }
}
