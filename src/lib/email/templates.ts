import { site } from "@/config/site";
import { formatNaira } from "@/lib/money";
import { optionSummary } from "@/lib/pricing";
import { OCCASION_LABEL } from "@/lib/status";
import type { Booking, Order, PublicUser, Ticket } from "@/lib/db/types";
import { button, C, callout, esc, facts, heading, layout, p, progress, receipt, siteUrl, small } from "./layout";

export type EmailContent = { template: string; subject: string; preheader: string; html: string; text: string };

const first = (name: string) => name.trim().split(/\s+/)[0] || "there";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-NG", { timeZone: "Africa/Lagos", weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });
const day = (ymd: string) => new Date(`${ymd}T12:00:00+01:00`).toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
const PAY: Record<Order["payment"], string> = { transfer: "Bank transfer", cash: "Cash on delivery", pos: "Card (POS) on delivery", bachs: "Online payment (Bachs)" };

function text(lines: Array<string | null | undefined | false>): string {
  return lines.filter((l) => l !== null && l !== undefined && l !== false).join("\n");
}

/* --------------------------------- Account -------------------------------- */

export function welcomeEmail(u: Pick<PublicUser, "name" | "email">): EmailContent {
  const name = first(u.name);
  const subject = `Welcome to ${site.name}, ${name}!`;
  const preheader = "Your account is ready. Hot jollof is a few taps away.";
  const body = [
    p(`Hi ${esc(name)},`),
    p(`Thanks for joining ${esc(site.name)}. We cook proper Nigerian food in ${esc(site.city)} and bring it to your door, hot. We also cater weddings, JW assemblies and conventions, office lunches and more.`),
    heading("What you can do now"),
    facts([
      ["Order food", "Jollof, fried rice, soups, grills and small chops"],
      ["Save addresses", "Home, work, anywhere in Port Harcourt"],
      ["Track every order", "From the kitchen to your door"],
      ["Plan an event", "Build your menu, see the price, chat with our events team"],
    ]),
    button("Start an order", siteUrl("/menu")),
    small(`Signed up with ${esc(u.email)}. If this wasn't you, reply to this email and we'll sort it out.`),
  ].join("");
  return {
    template: "welcome",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: "Welcome", title: `You don join! Welcome, ${name}.`, intro: "Your account is ready.", hero: "green", body, why: `You're getting this because you created a ${site.name} account.` }),
    text: text([`Hi ${name},`, "", `Thanks for joining ${site.name}. Your account is ready.`, "", `Start an order: ${siteUrl("/menu")}`, `Plan an event: ${siteUrl("/catering")}`, "", `If this wasn't you, reply to this email.`]),
  };
}

/* ---------------------------------- Orders --------------------------------- */

function orderReceipt(o: Order): string {
  return receipt(
    o.lines.map((l) => ({ qty: l.qty, name: l.name, detail: [optionSummary(l.options), l.note ? `“${l.note}”` : ""].filter(Boolean).join(" · ") || undefined, amount: formatNaira(l.lineKobo) })),
    [
      ["Subtotal", formatNaira(o.subtotalKobo)],
      ...(o.fulfilment === "delivery" ? [["Delivery fee", o.deliveryKobo ? formatNaira(o.deliveryKobo) : "Free"] as [string, string]] : []),
      ["Service fee", formatNaira(o.serviceKobo)],
      [o.paid ? "Total paid" : "Total", formatNaira(o.totalKobo), true],
    ],
  );
}

function orderFacts(o: Order): string {
  return facts([
    ["Order number", esc(o.ref)],
    ["Placed", esc(when(o.createdAt))],
    [o.fulfilment === "delivery" ? "Deliver to" : "Pick up from", esc(o.fulfilment === "delivery" ? [o.address?.line, o.address?.landmark].filter(Boolean).join(" · ") : site.kitchen.address)],
    ["When", esc(o.scheduledFor ? when(o.scheduledFor) : `As soon as possible (about ${o.etaMins} min)`)],
    ["Payment", `${esc(PAY[o.payment])} · ${o.paid ? `<span style="color:${C.green}">Paid</span>` : "Not paid yet"}`],
    ["Note to kitchen", o.note ? esc(o.note) : null],
  ]);
}

const ORDER_STEPS = ["Received", "Preparing", "On the way", "Delivered"];
const PICKUP_STEPS = ["Received", "Preparing", "Ready", "Collected"];
const stepIndex: Record<Order["status"], number> = { placed: 0, confirmed: 0, preparing: 1, on_the_way: 2, ready: 2, delivered: 3, cancelled: 0 };

function orderTextLines(o: Order): string[] {
  return [
    ...o.lines.map((l) => `${l.qty} × ${l.name}${l.options.length ? ` (${optionSummary(l.options)})` : ""}  ${formatNaira(l.lineKobo)}`),
    `Subtotal ${formatNaira(o.subtotalKobo)}`,
    o.fulfilment === "delivery" ? `Delivery ${o.deliveryKobo ? formatNaira(o.deliveryKobo) : "Free"}` : "",
    `Service fee ${formatNaira(o.serviceKobo)}`,
    `Total ${formatNaira(o.totalKobo)}`,
  ].filter(Boolean);
}

export function orderPlacedEmail(o: Order): EmailContent {
  const name = first(o.contact.name);
  const subject = `Order received · ${o.ref}`;
  const preheader = `Thanks, ${name}! ${formatNaira(o.totalKobo)} · ${o.lines.reduce((n, l) => n + l.qty, 0)} item(s). We'll let you know once the kitchen confirms.`;
  const pay =
    o.payment === "bachs"
      ? callout(`<strong>Pay ${formatNaira(o.totalKobo)} online.</strong> Open your order page and tap “Pay now” to pay securely with Bachs (card, bank transfer or USSD).`, "green")
      : o.payment === "transfer"
        ? callout(`<strong>Paying by bank transfer?</strong> We'll send the account details as soon as the kitchen confirms your order. Use <strong>${esc(o.ref)}</strong> as the transfer narration.`)
        : callout(`<strong>Pay ${formatNaira(o.totalKobo)} ${o.payment === "cash" ? "in cash" : "by card"} when your food arrives.</strong> ${o.payment === "cash" ? "Exact change helps our riders." : "Our rider brings a POS."}`, "green");
  const body = [
    p(`Hi ${esc(name)}, thanks for ordering! Your order is in, and the kitchen will confirm it shortly.`),
    progress(o.fulfilment === "delivery" ? ORDER_STEPS : PICKUP_STEPS, 0),
    button("Track your order", siteUrl(`/orders/${o.ref}`)),
    pay,
    heading("Your receipt"),
    orderReceipt(o),
    heading("Order details"),
    orderFacts(o),
    p(`<a href="${siteUrl(`/orders/${o.ref}/receipt`)}" style="color:${C.red};font-weight:700">View or print your receipt</a>`, "margin-top:18px;font-size:14px"),
  ].join("");
  return {
    template: "order-placed",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Order ${o.ref}`, title: "We've got your order!", intro: `${formatNaira(o.totalKobo)} · ${o.fulfilment === "delivery" ? "Delivery" : "Pickup"}`, hero: "green", body, why: `You're getting this because you placed an order with ${site.name}.` }),
    text: text([`Hi ${name}, thanks for ordering!`, `Order ${o.ref} · ${when(o.createdAt)}`, "", ...orderTextLines(o), "", `Payment: ${PAY[o.payment]}`, `Track it: ${siteUrl(`/orders/${o.ref}`)}`, `Receipt: ${siteUrl(`/orders/${o.ref}/receipt`)}`]),
  };
}

const STATUS_COPY: Partial<Record<Order["status"], { subject: (o: Order) => string; title: string; intro: (o: Order) => string; hero: "green" | "red" | "cream"; cta?: [string, (o: Order) => string] }>> = {
  confirmed: {
    subject: (o) => `Order confirmed · ${o.ref}`,
    title: "The kitchen has your order",
    intro: (o) => `We're starting on it now. Ready in about ${o.etaMins} min.`,
    hero: "green",
    cta: ["Track your order", (o) => siteUrl(`/orders/${o.ref}`)],
  },
  on_the_way: {
    subject: (o) => `Your rider is on the way · ${o.ref}`,
    title: "Your food is on the way!",
    intro: () => "Hot and sealed. Please keep your phone close so the rider can reach you.",
    hero: "red",
    cta: ["Track your rider", (o) => siteUrl(`/orders/${o.ref}`)],
  },
  ready: {
    subject: (o) => `Ready for pickup · ${o.ref}`,
    title: "Your order is ready",
    intro: () => `Come and get it while it's hot: ${site.kitchen.address}.`,
    hero: "red",
    cta: ["Show pickup details", (o) => siteUrl(`/orders/${o.ref}`)],
  },
  delivered: {
    subject: (o) => `Delivered · Enjoy your meal! (${o.ref})`,
    title: "Order delivered. Enjoy!",
    intro: () => "We hope it tastes as good as it smells. How did we do?",
    hero: "green",
    cta: ["Rate your order", (o) => siteUrl(`/orders/${o.ref}#rate`)],
  },
  cancelled: {
    subject: (o) => `Order cancelled · ${o.ref}`,
    title: "Your order was cancelled",
    intro: () => "Sorry about this. If you already paid, we'll refund you in full.",
    hero: "cream",
    cta: ["Order again", () => siteUrl("/menu")],
  },
};

export function orderStatusEmail(o: Order): EmailContent | null {
  const c = STATUS_COPY[o.status];
  if (!c) return null;
  const name = first(o.contact.name);
  const subject = c.subject(o);
  const preheader = c.intro(o);
  const steps = o.fulfilment === "delivery" ? ORDER_STEPS : PICKUP_STEPS;
  const body = [
    p(`Hi ${esc(name)},`),
    o.status !== "cancelled" ? progress(steps, stepIndex[o.status]) : "",
    o.status === "confirmed" && o.payment === "transfer" && !o.paid
      ? callout(`<strong>Pay by transfer:</strong> the account details are on your order page. Use <strong>${esc(o.ref)}</strong> as the narration so we match it fast.`)
      : o.status === "confirmed" && o.payment === "bachs" && !o.paid
        ? callout(`<strong>Your order is confirmed.</strong> Pay ${formatNaira(o.totalKobo)} online from your order page whenever you’re ready.`, "green")
        : "",
    o.status === "cancelled" && o.paid ? callout("You paid for this order, so we're refunding it in full. Refunds land in 1 to 3 working days.", "gold") : "",
    c.cta ? button(c.cta[0], c.cta[1](o), o.status === "cancelled" ? "green" : "red") : "",
    heading(o.status === "delivered" ? "Your receipt" : "Your order"),
    orderReceipt(o),
    heading("Order details"),
    orderFacts(o),
    o.status === "delivered" ? p(`<a href="${siteUrl(`/orders/${o.ref}/receipt`)}" style="color:${C.red};font-weight:700">Download your receipt</a>`, "margin-top:18px;font-size:14px") : "",
  ].join("");
  return {
    template: `order-${o.status}`,
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Order ${o.ref}`, title: c.title, intro: esc(c.intro(o)), hero: c.hero, body, why: `You're getting this because you placed an order with ${site.name}.` }),
    text: text([`Hi ${name},`, c.title, c.intro(o), "", ...orderTextLines(o), "", c.cta ? `${c.cta[0]}: ${c.cta[1](o)}` : null]),
  };
}

/* --------------------------------- Catering -------------------------------- */

function bookingFacts(b: Booking): string {
  return facts([
    ["Reference", esc(b.ref)],
    ["Event", esc(OCCASION_LABEL[b.occasion] ?? b.occasion)],
    ["Date", `${esc(day(b.date))}, ${esc(b.time)}`],
    ["Guests", esc(b.guests.toLocaleString("en-NG"))],
    ["Venue", esc([b.venue.line, b.venue.landmark].filter(Boolean).join(" · "))],
  ]);
}

export function bookingReceivedEmail(b: Booking): EmailContent {
  const name = first(b.contact.name);
  const occ = OCCASION_LABEL[b.occasion] ?? "event";
  const subject = `We've got your catering request · ${b.ref}`;
  const preheader = `Your written quote is coming within 24 hours. Estimate: ${formatNaira(b.estimate.totalKobo)}.`;
  const body = [
    p(`Hi ${esc(name)}, thank you for thinking of us for your ${esc(occ.toLowerCase())}. Our events team is looking at your menu now.`),
    progress(["Request sent", "Quote", "Deposit", "Confirmed"], 0),
    callout(`<strong>What happens next:</strong> we'll send a written quote within 24 hours. Any questions about the menu, venue or timing? Chat with the events team right from your booking.`),
    button("Chat with the events team", siteUrl(`/catering/bookings/${b.ref}#chat`)),
    heading("Your event"),
    bookingFacts(b),
    heading("Your estimate"),
    receipt(
      [
        ...(b.estimate.packageLine ? [{ qty: b.estimate.packageLine.guests, name: `${b.estimate.packageLine.name} package`, detail: `${formatNaira(b.estimate.packageLine.unitKobo)} per guest`, amount: formatNaira(b.estimate.packageLine.lineKobo) }] : []),
        ...b.estimate.lines.map((l) => ({ qty: l.qty, name: l.name, detail: l.basis, amount: formatNaira(l.lineKobo) })),
        ...b.estimate.serviceLines.map((l) => ({ qty: l.qty, name: l.label, amount: formatNaira(l.lineKobo) })),
      ],
      [["Estimate", formatNaira(b.estimate.totalKobo), true]],
    ),
    small("This is an estimate, not a bill. Your final price is in the written quote."),
  ].join("");
  return {
    template: "booking-received",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Catering · ${b.ref}`, title: "Your request is in!", intro: `${esc(occ)} · ${b.guests.toLocaleString("en-NG")} guests · ${esc(day(b.date))}`, hero: "green", body, why: `You're getting this because you asked ${site.name} to cater an event.` }),
    text: text([`Hi ${name}, we've got your catering request ${b.ref}.`, `${occ} · ${b.guests} guests · ${day(b.date)} ${b.time}`, `Estimate: ${formatNaira(b.estimate.totalKobo)}`, "We'll send a written quote within 24 hours.", `Chat with us: ${siteUrl(`/catering/bookings/${b.ref}#chat`)}`]),
  };
}

export function quoteReadyEmail(b: Booking): EmailContent | null {
  const q = b.quote;
  if (!q) return null;
  const name = first(b.contact.name);
  const subject = `Your quote is ready · ${formatNaira(q.totalKobo)} (${b.ref})`;
  const preheader = `Accept it by ${day(q.validUntil)} to hold your date. Deposit: ${formatNaira(q.depositKobo)}.`;
  const body = [
    p(`Hi ${esc(name)}, your quote is ready.`),
    q.message ? callout(`<strong>From our events team:</strong><br>${esc(q.message).replace(/\n/g, "<br>")}`, "green") : "",
    progress(["Request sent", "Quote", "Deposit", "Confirmed"], 1),
    receipt(
      q.lines.map((l) => ({ qty: l.qty, name: l.label, detail: `${formatNaira(l.unitKobo)} each`, amount: formatNaira(l.qty * l.unitKobo) })),
      [
        ...(q.discountKobo ? [["Discount", `−${formatNaira(q.discountKobo)}`] as [string, string]] : []),
        ["Total", formatNaira(q.totalKobo), true],
      ],
    ),
    callout(`<strong>Deposit to hold your date: ${formatNaira(q.depositKobo)}</strong><br>Valid until ${esc(day(q.validUntil))}. The balance is due before the event.`),
    button("Review & accept quote", siteUrl(`/catering/bookings/${b.ref}`)),
    heading("Your event"),
    bookingFacts(b),
  ].join("");
  return {
    template: "booking-quoted",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Catering · ${b.ref}`, title: "Your quote is ready", intro: `${formatNaira(q.totalKobo)} for ${b.guests.toLocaleString("en-NG")} guests`, hero: "red", body, why: `You're getting this because you asked ${site.name} to cater an event.` }),
    text: text([`Hi ${name}, your quote for ${b.ref} is ready.`, ...q.lines.map((l) => `${l.qty} × ${l.label}  ${formatNaira(l.qty * l.unitKobo)}`), `Total ${formatNaira(q.totalKobo)}`, `Deposit ${formatNaira(q.depositKobo)} · valid until ${day(q.validUntil)}`, `Accept: ${siteUrl(`/catering/bookings/${b.ref}`)}`]),
  };
}

const BOOKING_COPY: Partial<Record<Booking["status"], { title: string; intro: string; hero: "green" | "red" | "cream"; step: number }>> = {
  confirmed: { title: "Your event is booked!", intro: "Your date is locked in. We'll be there, pots and all.", hero: "green", step: 3 },
  declined: { title: "We can't cater this one", intro: "Sorry, we can't take this booking. Our events team has left you a note.", hero: "cream", step: -1 },
  cancelled: { title: "Your booking was cancelled", intro: "If you paid a deposit, we'll be in touch about your refund.", hero: "cream", step: -1 },
  completed: { title: "Thank you for having us!", intro: "We hope your guests ate well. Tell us how it went.", hero: "green", step: 3 },
};

export function bookingStatusEmail(b: Booking): EmailContent | null {
  const c = BOOKING_COPY[b.status];
  if (!c) return null;
  const name = first(b.contact.name);
  const subject = `${c.title} · ${b.ref}`;
  const body = [
    p(`Hi ${esc(name)},`),
    c.step >= 0 ? progress(["Request sent", "Quote", "Deposit", "Confirmed"], c.step) : "",
    b.status === "confirmed" && b.quote ? callout(`<strong>Total ${formatNaira(b.quote.totalKobo)}</strong> · deposit ${formatNaira(b.quote.depositKobo)} received. The balance is due before the event.`, "green") : "",
    button(b.status === "completed" ? "Book us again" : "Open your booking", siteUrl(b.status === "completed" ? "/catering/book" : `/catering/bookings/${b.ref}`)),
    heading("Your event"),
    bookingFacts(b),
  ].join("");
  return {
    template: `booking-${b.status}`,
    subject,
    preheader: c.intro,
    html: layout({ preheader: c.intro, eyebrow: `Catering · ${b.ref}`, title: c.title, intro: esc(c.intro), hero: c.hero, body, why: `You're getting this because you asked ${site.name} to cater an event.` }),
    text: text([`Hi ${name},`, c.title, c.intro, `Booking: ${siteUrl(`/catering/bookings/${b.ref}`)}`]),
  };
}

export function chatReplyEmail(b: Booking, message: string): EmailContent {
  const name = first(b.contact.name);
  const subject = `New message from the ${site.name} events team · ${b.ref}`;
  const preheader = message.slice(0, 110);
  const body = [
    p(`Hi ${esc(name)}, you have a new message about your ${esc((OCCASION_LABEL[b.occasion] ?? "event").toLowerCase())}:`),
    callout(esc(message).replace(/\n/g, "<br>"), "green"),
    button("Reply in chat", siteUrl(`/account/chats/${b.ref}`)),
    small("Replies to this email aren't added to the chat. Please answer in the chat so the whole team sees it."),
  ].join("");
  return {
    template: "chat-reply",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Event chat · ${b.ref}`, title: "You have a new message", hero: "cream", body, why: `You're getting this because you're chatting with ${site.name} about an event.` }),
    text: text([`Hi ${name}, new message from the events team about ${b.ref}:`, "", message, "", `Reply: ${siteUrl(`/account/chats/${b.ref}`)}`]),
  };
}

/* ---------------------------------- Support -------------------------------- */

export function ticketReceivedEmail(t: Ticket): EmailContent {
  const name = first(t.name);
  const subject = `We've got your message · ${t.ref}`;
  const preheader = "A real person will reply within a few hours.";
  const body = [
    p(`Hi ${esc(name)}, thanks for reaching out. A member of our team will reply within a few hours (we're open ${esc(site.hours)}).`),
    facts([["Ticket", esc(t.ref)], ["Subject", esc(t.subject)], ["Order", t.orderRef ? esc(t.orderRef) : null]]),
    button("View your request", siteUrl(`/support/tickets/${t.ref}`), "green"),
  ].join("");
  return {
    template: "ticket-received",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Help · ${t.ref}`, title: "We're on it", hero: "cream", body, why: `You're getting this because you contacted ${site.name} support.` }),
    text: text([`Hi ${name}, we've got your message (${t.ref}): ${t.subject}`, `View it: ${siteUrl(`/support/tickets/${t.ref}`)}`]),
  };
}

export function ticketReplyEmail(t: Ticket, reply: string): EmailContent {
  const name = first(t.name);
  const subject = `Re: ${t.subject} · ${t.ref}`;
  const preheader = reply.slice(0, 110);
  const body = [
    p(`Hi ${esc(name)}, we've replied to your request:`),
    callout(esc(reply).replace(/\n/g, "<br>"), "green"),
    button("Reply", siteUrl(`/support/tickets/${t.ref}`), "green"),
  ].join("");
  return {
    template: "ticket-reply",
    subject,
    preheader,
    html: layout({ preheader, eyebrow: `Help · ${t.ref}`, title: "We've replied", hero: "cream", body, why: `You're getting this because you contacted ${site.name} support.` }),
    text: text([`Hi ${name}, we've replied to ${t.ref}:`, "", reply, "", `Reply: ${siteUrl(`/support/tickets/${t.ref}`)}`]),
  };
}
