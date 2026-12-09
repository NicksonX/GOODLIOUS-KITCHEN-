import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <article className="wrap max-w-3xl py-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold [&_p]:mt-3 [&_p]:text-muted">
      <h1 className="display text-5xl">Terms</h1>
      <p className="rounded-2xl bg-gold-soft/60 p-4 !text-ink">Draft. Replace with your own terms before launch.</p>
      <h2>Orders</h2>
      <p>Prices include VAT where it applies. Delivery fees depend on distance and are shown before you order. You can cancel until the kitchen confirms your order.</p>
      <h2>Payment</h2>
      <p>Pay by bank transfer, card on delivery or cash on delivery. For transfers, the kitchen sends account details when it confirms.</p>
      <h2>Problems with an order</h2>
      <p>If something is missing or wrong, contact support within 24 hours with your reference and we’ll refund or replace it.</p>
      <h2>Catering</h2>
      <p>Online prices are estimates. Your written quote is final for {site.catering.quoteValidityDays} days. A {site.catering.depositPercent}% deposit secures the date; the balance is due before the event. Cancellations within 7 days of the event may lose the deposit.</p>
    </article>
  );
}
