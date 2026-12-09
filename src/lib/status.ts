import type { BookingStatus, OrderStatus, TicketStatus } from "@/lib/db/types";

export type Tone = "neutral" | "waiting" | "action" | "good" | "stopped";

export const ORDER_STATUS: Record<OrderStatus, { label: string; customer: string; tone: Tone }> = {
  placed: { label: "New", customer: "Order received", tone: "action" },
  confirmed: { label: "Confirmed", customer: "Order confirmed", tone: "waiting" },
  preparing: { label: "Cooking", customer: "Preparing your order", tone: "waiting" },
  on_the_way: { label: "On the way", customer: "Rider on the way", tone: "good" },
  ready: { label: "Ready for pickup", customer: "Ready for pickup", tone: "good" },
  delivered: { label: "Delivered", customer: "Order delivered", tone: "neutral" },
  cancelled: { label: "Cancelled", customer: "Order cancelled", tone: "stopped" },
};

/** The next step the kitchen can move an order to. */
export function nextOrderStatus(status: OrderStatus, fulfilment: "delivery" | "pickup"): OrderStatus | null {
  const flow: OrderStatus[] =
    fulfilment === "pickup" ? ["placed", "confirmed", "preparing", "ready", "delivered"] : ["placed", "confirmed", "preparing", "on_the_way", "delivered"];
  const i = flow.indexOf(status);
  return i >= 0 && i < flow.length - 1 ? flow[i + 1] : null;
}

export function orderSteps(fulfilment: "delivery" | "pickup"): OrderStatus[] {
  return fulfilment === "pickup" ? ["placed", "confirmed", "preparing", "ready", "delivered"] : ["placed", "confirmed", "preparing", "on_the_way", "delivered"];
}

export const BOOKING_STATUS: Record<BookingStatus, { label: string; customer: string; tone: Tone }> = {
  new: { label: "New request", customer: "Request received", tone: "action" },
  reviewing: { label: "Reviewing", customer: "We're planning your menu", tone: "waiting" },
  quoted: { label: "Quote sent", customer: "Your quote is ready", tone: "action" },
  accepted: { label: "Quote accepted", customer: "Quote accepted, awaiting deposit", tone: "waiting" },
  confirmed: { label: "Confirmed", customer: "Booking confirmed", tone: "good" },
  completed: { label: "Completed", customer: "Event done", tone: "neutral" },
  declined: { label: "Declined", customer: "We can't take this one", tone: "stopped" },
  cancelled: { label: "Cancelled", customer: "Cancelled", tone: "stopped" },
};

export const bookingSteps: BookingStatus[] = ["new", "reviewing", "quoted", "accepted", "confirmed", "completed"];

export const TICKET_STATUS: Record<TicketStatus, { label: string; tone: Tone }> = {
  open: { label: "Open", tone: "action" },
  waiting: { label: "Waiting on customer", tone: "waiting" },
  resolved: { label: "Resolved", tone: "neutral" },
};

export const TOPICS = {
  order: "An order",
  payment: "Payments & refunds",
  delivery: "Delivery",
  catering: "Catering & events",
  account: "My account",
  other: "Something else",
} as const;

export const OCCASION_LABEL: Record<string, string> = {
  wedding: "Wedding",
  assembly: "Assembly / convention",
  corporate: "Office / corporate",
  naming: "Naming ceremony",
  burial: "Burial / remembrance",
  "house-party": "House party",
  other: "Other event",
};
