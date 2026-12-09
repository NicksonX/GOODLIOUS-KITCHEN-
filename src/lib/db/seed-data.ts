import { menuItems, optionGroups } from "@/config/catalog";
import { site } from "@/config/site";
import { cateringEstimate, deliveryQuote, priceLine, type Choices } from "@/lib/pricing";
import { hashPassword } from "@/lib/password";
import { bookingCard } from "@/lib/booking-card";
import type { Booking, Chat, Database, Order, OrderStatus, Ticket, User } from "./types";

/**
 * Demo data so every screen has something real-looking to show. Inserted by
 * scripts/seed.ts and by the "reset demo data" button in Admin -> Settings.
 * All people, phone numbers and orders here are made up.
 *
 * This module is deliberately free of `server-only` and of the database
 * client, so the seed script can import it outside Next.js.
 */

export const DEMO_PASSWORD = "demo1234";
export const DEMO_CUSTOMER_EMAIL = "ada@goodlicious.demo";
export const DEMO_OWNER_EMAIL = "owner@goodlicious.demo";

// Small seeded random generator so the demo looks the same after every reset.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}

const places = [
  { line: "15 Evo Road, GRA Phase 2, Port Harcourt", landmark: "White gate opposite the filling station", lat: 4.8197, lng: 7.0013 },
  { line: "96 Stadium Road, Rumuomasi, Port Harcourt", landmark: "Beside Paragon Clinic", lat: 4.8268, lng: 7.0152 },
  { line: "24 Peter Odili Road, Trans-Amadi, Port Harcourt", landmark: "Golf Estate gate", lat: 4.8062, lng: 7.0482 },
  { line: "Hotel Presidential, Aba Road, Port Harcourt", landmark: "Main hall, ask at reception", lat: 4.83, lng: 7.0038 },
  { line: "7 Woji Road, GRA Phase 2, Port Harcourt", landmark: "Blue gate after the church", lat: 4.8133, lng: 6.9972 },
  { line: "Trans-Amadi Industrial Layout, Port Harcourt", landmark: "Second floor, above the pharmacy", lat: 4.8161, lng: 7.0316 },
  { line: "40 Ikwerre Road, Rumukalagbor, Port Harcourt", landmark: "Yellow building", lat: 4.7937, lng: 6.9954 },
  { line: "12 Ikwerre Road, Rumuokoro, Port Harcourt", landmark: "Near First Bank", lat: 4.8673, lng: 6.9938 },
  { line: "Elelenwo, Port Harcourt", landmark: "By the junction", lat: 4.8656, lng: 7.1015 },
  { line: "5 Choba Street, Diobu, Port Harcourt", landmark: "Opposite the bank", lat: 4.8028, lng: 7.0039 },
];

const people = [
  { name: "Ada Okafor", email: DEMO_CUSTOMER_EMAIL, phone: "0803 000 0001" },
  { name: "Tamuno Briggs", email: "tamuno@example.com", phone: "0805 000 0002" },
  { name: "Chioma Eze", email: "chioma@example.com", phone: "0809 000 0003" },
  { name: "Emeka Nwosu", email: "emeka@example.com", phone: "0802 000 0004" },
  { name: "Ibiere George", email: "ibiere@example.com", phone: "0816 000 0005" },
  { name: "Ibrahim Musa", email: "ibrahim@example.com", phone: "0701 000 0006" },
  { name: "Ngozi Obi", email: "ngozi@example.com", phone: "0812 000 0007" },
  { name: "Soala Harry", email: "soala@example.com", phone: "0806 000 0008" },
];

const iso = (d: Date) => d.toISOString();
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const code = (rand: () => number) => Array.from({ length: 6 }, () => ALPHABET[Math.floor(rand() * 32)]).join("");
const minutesAgo = (now: number, m: number) => new Date(now - m * 60_000);

export function buildSeed(): Database {
  const now = Date.now();
  const rand = rng(20261209);
  const pick = <T,>(arr: readonly T[]) => arr[Math.floor(rand() * arr.length)];
  const hash = hashPassword(DEMO_PASSWORD);

  const users: User[] = [
    {
      id: "u_owner",
      name: "Ibinabo (Owner)",
      email: DEMO_OWNER_EMAIL,
      phone: "0800 000 0000",
      role: "owner",
      passwordHash: hash,
      addresses: [],
      createdAt: iso(minutesAgo(now, 60 * 24 * 90)),
      demo: true,
    },
    ...people.map((p, i) => ({
      id: i === 0 ? "u_ada" : `u_c${i}`,
      name: p.name,
      email: p.email,
      phone: p.phone,
      role: "customer" as const,
      passwordHash: hash,
      addresses:
        i === 0
          ? [
              { id: "a_home", label: "Home", ...places[0] },
              { id: "a_work", label: "Work", ...places[1] },
            ]
          : [{ id: `a_${i}`, label: "Home", ...places[i % places.length] }],
      createdAt: iso(minutesAgo(now, 60 * 24 * (80 - i * 7))),
      demo: true,
    })),
  ];

  /* ------------------------------ Orders ------------------------------ */
  const orders: Order[] = [];
  const statusFlow: OrderStatus[] = ["placed", "confirmed", "preparing", "on_the_way", "delivered"];
  let n = 0;
  for (let day = 13; day >= 0; day--) {
    const count = day === 0 ? 7 : 3 + Math.floor(rand() * 5);
    for (let k = 0; k < count; k++) {
      n++;
      const customer = users[1 + Math.floor(rand() * people.length)];
      const minutes = day * 24 * 60 + Math.floor(rand() * 10 * 60) + (day === 0 ? 5 : 60);
      const created = minutesAgo(now, minutes);
      const lineCount = 1 + Math.floor(rand() * 3);
      const lines = [];
      for (let l = 0; l < lineCount; l++) {
        const item = pick(menuItems);
        const choices: Choices = {};
        for (const gid of item.groups) {
          const g = optionGroups[gid];
          if (g.type === "single") choices[gid] = { [pick(g.choices).id]: 1 };
          else if (rand() > 0.6) choices[gid] = { [pick(g.choices).id]: 1 };
        }
        const priced = priceLine({ itemId: item.id, qty: 1 + Math.floor(rand() * 2), choices });
        if (priced) lines.push(priced);
      }
      const pickup = !(day === 0 && k < 3) && rand() > 0.82;
      const addr = customer.addresses[0];
      const q = pickup || addr.lat == null || addr.lng == null ? null : deliveryQuote({ lat: addr.lat, lng: addr.lng });
      const subtotal = lines.reduce((s, l) => s + l.lineKobo, 0);
      const delivery = q && q.ok ? q.feeKobo : 0;
      let status: OrderStatus;
      if (day > 0) status = rand() > 0.94 ? "cancelled" : "delivered";
      else {
        const stage = Math.min(4, Math.floor(minutes / 25));
        status = pickup && stage >= 3 ? (stage >= 4 ? "delivered" : "ready") : statusFlow[stage];
        if (k < 3) status = (["placed", "preparing", "on_the_way"] as OrderStatus[])[k];
      }
      const timeline = [{ status: "placed", at: iso(created), by: "customer" as const }];
      const flow = pickup ? ["confirmed", "preparing", "ready", "delivered"] : ["confirmed", "preparing", "on_the_way", "delivered"];
      if (status === "cancelled") timeline.push({ status: "cancelled", at: iso(new Date(created.getTime() + 6 * 60_000)), by: "customer" as const });
      else {
        for (const [idx, st] of flow.entries()) {
          if (flow.indexOf(status) < idx) break;
          timeline.push({ status: st, at: iso(new Date(created.getTime() + (idx + 1) * 12 * 60_000)), by: "customer" as const });
        }
      }
      orders.push({
        id: `o_${n}`,
        ref: `GL-${code(rand)}`,
        userId: customer.id,
        contact: { name: customer.name, phone: customer.phone, email: customer.email },
        lines,
        fulfilment: pickup ? "pickup" : "delivery",
        address: pickup ? null : { line: addr.line, landmark: addr.landmark, lat: addr.lat, lng: addr.lng, label: addr.label },
        distanceKm: q?.km ?? null,
        scheduledFor: null,
        payment: pick(["transfer", "cash", "pos"] as const),
        paid: status === "delivered" || rand() > 0.5,
        subtotalKobo: subtotal,
        deliveryKobo: delivery,
        serviceKobo: site.delivery.serviceFeeKobo,
        totalKobo: subtotal + delivery + site.delivery.serviceFeeKobo,
        status,
        etaMins: q && q.ok ? q.etaMins : site.prepMinutes,
        timeline: timeline.map((t) => ({ ...t, by: t.status === "placed" || t.status === "cancelled" ? "customer" : "kitchen" })),
        rating: status === "delivered" && rand() > 0.5 ? 4 + Math.round(rand()) : undefined,
        createdAt: iso(created),
      });
    }
  }
  // Make sure Ada has an order in progress for the tracking demo.
  const live = orders.filter((o) => o.createdAt > iso(minutesAgo(now, 24 * 60)));
  if (live[1]) {
    const o = live[1];
    const ada = users[1];
    o.userId = ada.id;
    o.contact = { name: ada.name, phone: ada.phone, email: ada.email };
    o.status = "on_the_way";
  }

  /* ----------------------------- Bookings ----------------------------- */
  const day = (offset: number) => new Date(now + offset * 86_400_000).toISOString().slice(0, 10);
  const mk = (
    id: string,
    ref: string,
    userIdx: number,
    occasion: string,
    offsetDays: number,
    guests: number,
    packageId: string | null,
    items: Array<[string, number]>,
    serviceIds: string[],
    status: Booking["status"],
    placeIdx: number,
    createdDaysAgo: number,
  ): Booking => {
    const u = users[userIdx];
    const estimate = cateringEstimate({
      guests,
      packageId,
      items: items.map(([itemId, qty]) => ({ itemId, qty })),
      services: serviceIds.map((sid) => ({ id: sid, qty: Math.ceil(guests / 25) })),
    });
    const created = minutesAgo(now, createdDaysAgo * 24 * 60);
    const b: Booking = {
      id,
      ref,
      userId: u.id,
      occasion,
      date: day(offsetDays),
      time: "13:00",
      guests,
      venue: { line: places[placeIdx].line, landmark: places[placeIdx].landmark, lat: places[placeIdx].lat, lng: places[placeIdx].lng, type: "outdoor" },
      packageId,
      estimate,
      serviceIds,
      contact: { name: u.name, phone: u.phone, email: u.email },
      notes: "Some guests don't eat pork. Please bring extra pepper sauce.",
      status,
      quote: null,
      internalNotes: [],
      timeline: [{ status: "new", at: iso(created), by: "customer" }],
      createdAt: iso(created),
    };
    if (["quoted", "accepted", "confirmed", "completed"].includes(status)) {
      const lines = [
        ...estimate.lines.map((l) => ({ id: l.id, label: l.name, qty: l.qty, unitKobo: l.unitKobo })),
        ...(estimate.packageLine ? [{ id: "pkg", label: estimate.packageLine.name, qty: guests, unitKobo: estimate.packageLine.unitKobo }] : []),
        ...estimate.serviceLines.map((l) => ({ id: l.id, label: l.label, qty: l.qty, unitKobo: l.unitKobo })),
        { id: "transport", label: "Transport and logistics", qty: 1, unitKobo: 3500000 },
      ];
      const total = lines.reduce((s, l) => s + l.qty * l.unitKobo, 0) - 2500000;
      b.quote = {
        lines,
        discountKobo: 2500000,
        totalKobo: total,
        depositKobo: Math.round((total * site.catering.depositPercent) / 100),
        validUntil: day(6),
        message: "Thank you for choosing Goodlicious. We've added transport and a small discount for booking early.",
        sentAt: iso(minutesAgo(now, (createdDaysAgo - 1) * 24 * 60)),
      };
      b.timeline.push({ status: "reviewing", at: iso(minutesAgo(now, (createdDaysAgo - 0.5) * 24 * 60)), by: "kitchen" });
      b.timeline.push({ status: "quoted", at: b.quote.sentAt, by: "kitchen" });
    }
    if (["accepted", "confirmed", "completed"].includes(status) && b.quote) {
      b.quote.acceptedAt = iso(minutesAgo(now, (createdDaysAgo - 2) * 24 * 60));
      b.timeline.push({ status: "accepted", at: b.quote.acceptedAt, by: "customer" });
    }
    if (["confirmed", "completed"].includes(status)) b.timeline.push({ status: "confirmed", at: iso(minutesAgo(now, (createdDaysAgo - 3) * 24 * 60)), note: "Deposit received", by: "kitchen" });
    if (status === "completed") b.timeline.push({ status: "completed", at: iso(minutesAgo(now, 2 * 24 * 60)), by: "kitchen" });
    if (status === "reviewing") b.timeline.push({ status: "reviewing", at: iso(minutesAgo(now, (createdDaysAgo - 0.3) * 24 * 60)), by: "kitchen" });
    return b;
  };

  const bookings: Booking[] = [
    mk("b_1", "EV-4KQ7M2", 1, "assembly", 18, 60, null, [["c-jollof", 60], ["c-chicken", 60], ["c-small-chops", 60], ["c-chapman", 60]], ["staff", "packs"], "quoted", 0, 3),
    mk("b_2", "EV-9TR3XD", 3, "wedding", 32, 300, "owambe", [["c-asun", 4], ["c-suya-station", 300]], ["staff", "buffet", "drinks-service", "cleanup"], "new", 3, 0.2),
    mk("b_3", "EV-2BN8PH", 4, "corporate", 9, 120, "classic", [["c-meat-pie", 120]], ["buffet", "packs"], "confirmed", 7, 12),
    mk("b_4", "EV-6WZ1KC", 5, "naming", 4, 80, null, [["c-fried-rice", 80], ["c-beef", 80], ["c-moimoi", 80], ["c-zobo", 80]], ["staff"], "accepted", 6, 8),
    mk("b_5", "EV-8HD5VQ", 2, "burial", 25, 450, "premium", [], ["staff", "buffet", "cleanup", "drinks-service"], "reviewing", 9, 1),
    mk("b_6", "EV-3MX9GA", 6, "house-party", -5, 40, null, [["c-party-tray", 2], ["c-asun", 1], ["c-small-chops", 40]], [], "completed", 2, 20),
  ];

  /* ------------------------------ Tickets ----------------------------- */
  const adaOrder = orders.find((o) => o.userId === "u_ada");
  const tickets: Ticket[] = [
    {
      id: "t_1",
      ref: "SP-7Q2K9D",
      userId: "u_ada",
      name: "Ada Okafor",
      email: DEMO_CUSTOMER_EMAIL,
      topic: "delivery",
      subject: "Rider can't find my gate",
      orderRef: adaOrder?.ref,
      status: "open",
      messages: [
        { id: "m1", from: "customer", body: "Hi, the rider called and said he can't find my gate. It's the white gate opposite the filling station on Evo Road.", at: iso(minutesAgo(now, 18)) },
        { id: "m2", from: "agent", body: "Thanks Ada, we've passed that to the rider. He's 3 minutes away now.", at: iso(minutesAgo(now, 12)) },
      ],
      createdAt: iso(minutesAgo(now, 18)),
      updatedAt: iso(minutesAgo(now, 12)),
    },
    {
      id: "t_2",
      ref: "SP-4HV8NC",
      userId: "u_c2",
      name: "Chioma Eze",
      email: "chioma@example.com",
      topic: "catering",
      subject: "Can you do a vegetarian option for 30 guests?",
      status: "open",
      messages: [{ id: "m1", from: "customer", body: "Some of my guests don't eat meat. Can you make a vegetarian jollof with plantain and beans for about 30 people?", at: iso(minutesAgo(now, 95)) }],
      createdAt: iso(minutesAgo(now, 95)),
      updatedAt: iso(minutesAgo(now, 95)),
    },
    {
      id: "t_3",
      ref: "SP-1XZ6RB",
      userId: "u_c3",
      name: "Emeka Nwosu",
      email: "emeka@example.com",
      topic: "payment",
      subject: "Transfer done, order still pending",
      status: "waiting",
      messages: [
        { id: "m1", from: "customer", body: "I paid by transfer 10 minutes ago but the order says pending.", at: iso(minutesAgo(now, 60 * 26)) },
        { id: "m2", from: "agent", body: "Hi Emeka, could you send the transfer receipt or the sender name so we can match it?", at: iso(minutesAgo(now, 60 * 25)) },
      ],
      createdAt: iso(minutesAgo(now, 60 * 26)),
      updatedAt: iso(minutesAgo(now, 60 * 25)),
    },
    {
      id: "t_4",
      ref: "SP-9PD3TW",
      userId: "u_c4",
      name: "Ibiere George",
      email: "ibiere@example.com",
      topic: "order",
      subject: "Missing dodo in my order",
      status: "resolved",
      messages: [
        { id: "m1", from: "customer", body: "My order came without the dodo I paid for.", at: iso(minutesAgo(now, 60 * 72)) },
        { id: "m2", from: "agent", body: "Sorry about that, Ibiere. We've refunded ₦800 to you and added a note for the packing team.", at: iso(minutesAgo(now, 60 * 70)) },
        { id: "m3", from: "customer", body: "Thank you!", at: iso(minutesAgo(now, 60 * 69)) },
      ],
      createdAt: iso(minutesAgo(now, 60 * 72)),
      updatedAt: iso(minutesAgo(now, 60 * 69)),
    },
  ];

  /* ------------------------------- Chats ------------------------------ */
  const at = (m: number) => iso(minutesAgo(now, m));
  const adaBooking = bookings.find((b) => b.id === "b_1")!;
  const chiomaBooking = bookings.find((b) => b.id === "b_2")!;
  const chats: Chat[] = [
    {
      id: "chat_1",
      bookingRef: adaBooking.ref,
      userId: adaBooking.userId,
      customerName: adaBooking.contact.name,
      status: "active",
      createdAt: at(52),
      updatedAt: at(6),
      acceptedAt: at(44),
      ownerReadAt: at(20),
      customerReadAt: at(6),
      messages: [
        { id: "cm1", from: "customer", body: "Hi! I just got the quote. Can we swap the Chapman for zobo? Some of the aunties prefer it.", at: at(52), via: "web", relay: "off" },
        { id: "cm2", from: "system", body: "Booking details shared with the events team", at: at(52), card: bookingCard(adaBooking) },
        { id: "cm3", from: "system", body: "Waiting for the events team to join. They’ll see everything you booked.", at: at(52), audience: "customer" },
        { id: "cm4", from: "system", body: "Ibinabo from Goodlicious joined the chat.", at: at(44) },
        { id: "cm5", from: "owner", body: "Hi Ada! Yes, we can do zobo instead. It’s a bit cheaper too, so your total comes down. I’ll update the quote today.", at: at(43), via: "web" },
        { id: "cm6", from: "customer", body: "Perfect. And can you make the jollof less spicy for the kids’ table?", at: at(6), via: "web", relay: "off" },
      ],
    },
    {
      id: "chat_2",
      bookingRef: chiomaBooking.ref,
      userId: chiomaBooking.userId,
      customerName: chiomaBooking.contact.name,
      status: "requested",
      createdAt: at(15),
      updatedAt: at(15),
      customerReadAt: at(15),
      messages: [
        { id: "cm1", from: "customer", body: "Good evening. We’re expecting about 300 guests at Hotel Presidential. Can you set up two serving points so the line moves fast?", at: at(15), via: "web", relay: "off" },
        { id: "cm2", from: "system", body: "Booking details shared with the events team", at: at(15), card: bookingCard(chiomaBooking) },
        { id: "cm3", from: "system", body: "Waiting for the events team to join. They’ll see everything you booked.", at: at(15), audience: "customer" },
      ],
    },
  ];

  return {
    version: 5,
    users,
    orders: orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    bookings: bookings.sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    tickets,
    chats,
    whatsapp: { links: [], log: [] },
    outbox: [],
    settings: {
      acceptingOrders: true,
      announcement: "",
      menu: { "catfish-pepper-soup": { available: true }, "fruit-punch": { available: false } },
    },
  };
}
