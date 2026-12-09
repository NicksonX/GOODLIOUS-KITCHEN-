import type { Metadata } from "next";
import { CalendarHeart, Plus } from "lucide-react";
import { ButtonLink, EmptyState } from "@/components/ui";
import { requireUser } from "@/lib/session";
import { bookingsFor } from "@/lib/db/repo/bookings";
import { BookingList } from "../booking-list";

export const metadata: Metadata = { title: "Events" };

export default async function BookingsPage() {
  const user = await requireUser("/account/bookings");
  const bookings = await bookingsFor(user.id);
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="display text-4xl">Your events</h1>
        <ButtonLink href="/catering/book" size="sm">
          <Plus className="h-4 w-4" /> New event
        </ButtonLink>
      </div>
      <div className="mt-6">
        {bookings.length ? <BookingList bookings={bookings} /> : <EmptyState icon={<CalendarHeart className="h-7 w-7" />} title="No events yet" body="Plan a party and your quote shows up here." action={<ButtonLink href="/catering/book">Plan an event</ButtonLink>} />}
      </div>
    </div>
  );
}
