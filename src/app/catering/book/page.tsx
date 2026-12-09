import type { Metadata } from "next";
import { BookingWizard } from "./booking-wizard";

export const metadata: Metadata = { title: "Plan your event", description: "Build your catering menu with photos and live prices, then send it for a written quote." };

export default async function BookPage({ searchParams }: { searchParams: Promise<{ occasion?: string; package?: string; mode?: string }> }) {
  const sp = await searchParams;
  return <BookingWizard initialOccasion={sp.occasion} initialPackage={sp.package} custom={sp.mode === "custom"} />;
}
