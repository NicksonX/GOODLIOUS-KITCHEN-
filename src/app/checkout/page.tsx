import type { Metadata } from "next";
import { bachsConfigured } from "@/lib/payments/bachs";
import { CheckoutView } from "./checkout-view";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  // Only offer online payment when the payment provider is actually connected.
  return <CheckoutView onlinePay={bachsConfigured()} />;
}
