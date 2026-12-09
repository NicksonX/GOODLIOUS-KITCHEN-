import type { Metadata } from "next";
import { site } from "@/config/site";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <article className="wrap max-w-3xl py-10 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-extrabold [&_p]:mt-3 [&_p]:text-muted">
      <h1 className="display text-5xl">Privacy</h1>
      <p className="rounded-2xl bg-gold-soft/60 p-4 !text-ink">Draft. Have it checked against the Nigeria Data Protection Act 2023 before launch.</p>
      <h2>What we collect</h2>
      <p>Your name, phone number, email (optional for orders), delivery or venue addresses, and what you ordered or booked. If you tap “Use my location”, your browser shares your position once so we can fill in the address. We don’t track your location after that.</p>
      <h2>Why</h2>
      <p>To cook and deliver your order, work out the delivery fee, prepare event quotes, answer support requests and keep records the law requires.</p>
      <h2>Who sees it</h2>
      <p>Our kitchen team and riders. Address search sends what you type to an address lookup service (OpenStreetMap’s Photon by default). We don’t sell your data.</p>
      <h2>Your choices</h2>
      <p>You can update your details and delete saved addresses in your account. To get a copy of your data or delete your account, email {site.email}.</p>
    </article>
  );
}
