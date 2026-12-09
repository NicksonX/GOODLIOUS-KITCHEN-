import type { EmailContent } from "@/lib/email/templates";
import {
  bookingReceivedEmail,
  bookingStatusEmail,
  chatReplyEmail,
  orderPlacedEmail,
  orderStatusEmail,
  quoteReadyEmail,
  ticketReceivedEmail,
  ticketReplyEmail,
  welcomeEmail,
} from "@/lib/email/templates";
import type { Database, Order } from "@/lib/db/types";

type Sample = EmailContent & { label: string };

/** Every template, filled in with the latest data, for Admin → Emails. */
export function sampleEmails(db: Readonly<Database>): Sample[] {
  const out: Sample[] = [];
  const add = (label: string, c: EmailContent | null) => c && out.push({ ...c, label });
  const customer = db.users.find((u) => u.role === "customer") ?? db.users[0];
  if (customer) add("Welcome (sign up)", welcomeEmail(customer));
  const order = db.orders.find((o) => o.fulfilment === "delivery") ?? db.orders[0];
  if (order) {
    const as = (status: Order["status"], paid = order.paid): Order => ({ ...order, status, paid });
    add("Order received + receipt", orderPlacedEmail(as("placed", false)));
    add("Order confirmed", orderStatusEmail(as("confirmed", false)));
    add("Rider on the way", orderStatusEmail(as("on_the_way")));
    add("Ready for pickup", orderStatusEmail({ ...as("ready"), fulfilment: "pickup", deliveryKobo: 0 }));
    add("Delivered + rate us", orderStatusEmail(as("delivered", true)));
    add("Order cancelled", orderStatusEmail(as("cancelled", false)));
  }
  const booking = db.bookings.find((b) => b.quote) ?? db.bookings[0];
  if (booking) {
    add("Catering request received", bookingReceivedEmail(booking));
    if (booking.quote) add("Quote ready", quoteReadyEmail(booking));
    add("Booking confirmed", bookingStatusEmail({ ...booking, status: "confirmed" }));
    add("After the event", bookingStatusEmail({ ...booking, status: "completed" }));
    add("New chat message", chatReplyEmail(booking, "Good evening! We can do 60 assembly lunch packs labelled by congregation, ready by 11:30am. Should we add bottled water?"));
  }
  const ticket = db.tickets[0];
  if (ticket) {
    add("Help request received", ticketReceivedEmail(ticket));
    add("Help reply", ticketReplyEmail(ticket, "Sorry about the wait! Your rider got held up at Rumuokoro. We've added a ₦1,000 credit to your next order."));
  }
  return out;
}
