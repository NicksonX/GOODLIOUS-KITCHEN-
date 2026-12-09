import type { Tx } from "./client";
import {
  addresses,
  bookings,
  chatMessages,
  chats,
  emails,
  menuOverrides,
  orders,
  settings,
  ticketMessages,
  tickets,
  users,
  whatsappLinks,
  whatsappLog,
} from "./schema";
import type { Database } from "./types";

/**
 * Writes a whole `Database` object into Postgres.
 *
 * Used by scripts/seed.ts and scripts/import-json.ts. Everything runs inside the
 * caller's transaction, so a half-written seed can never be left behind.
 *
 * No `server-only` and no client import here: the scripts run outside Next.js.
 */

export async function wipeDatabase(tx: Tx): Promise<void> {
  // Foreign keys first, then their parents.
  await tx.delete(chatMessages);
  await tx.delete(chats);
  await tx.delete(ticketMessages);
  await tx.delete(tickets);
  await tx.delete(addresses);
  await tx.delete(orders);
  await tx.delete(bookings);
  await tx.delete(whatsappLinks);
  await tx.delete(whatsappLog);
  await tx.delete(emails);
  await tx.delete(menuOverrides);
  await tx.delete(settings);
  await tx.delete(users);
}

export async function insertDatabase(tx: Tx, data: Database): Promise<void> {
  const userRows = data.users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email.toLowerCase(),
    phone: u.phone,
    role: u.role,
    passwordHash: u.passwordHash,
    googleSub: u.googleSub ?? null,
    avatarUrl: u.avatarUrl ?? null,
    demo: u.demo ?? false,
    createdAt: new Date(u.createdAt),
  }));
  if (userRows.length) await tx.insert(users).values(userRows);

  const addressRows = data.users.flatMap((u) =>
    u.addresses.slice(0, 6).map((a, position) => ({
      id: a.id,
      userId: u.id,
      label: a.label,
      line: a.line,
      landmark: a.landmark ?? null,
      lat: a.lat,
      lng: a.lng,
      position,
    })),
  );
  if (addressRows.length) await tx.insert(addresses).values(addressRows);

  const orderRows = data.orders.map((o) => ({
    id: o.id,
    ref: o.ref,
    userId: o.userId,
    contactName: o.contact.name,
    contactPhone: o.contact.phone,
    contactEmail: o.contact.email ?? null,
    lines: o.lines,
    fulfilment: o.fulfilment,
    address: o.address,
    distanceKm: o.distanceKm,
    scheduledFor: o.scheduledFor ? new Date(o.scheduledFor) : null,
    note: o.note ?? null,
    payment: o.payment,
    paid: o.paid,
    paymentRef: o.paymentRef ?? null,
    subtotalKobo: o.subtotalKobo,
    deliveryKobo: o.deliveryKobo,
    serviceKobo: o.serviceKobo,
    totalKobo: o.totalKobo,
    status: o.status,
    etaMins: o.etaMins,
    timeline: o.timeline,
    rating: o.rating ?? null,
    createdAt: new Date(o.createdAt),
  }));
  if (orderRows.length) await tx.insert(orders).values(orderRows);

  const bookingRows = data.bookings.map((b) => ({
    id: b.id,
    ref: b.ref,
    userId: b.userId,
    occasion: b.occasion,
    date: b.date,
    time: b.time,
    guests: b.guests,
    venue: b.venue,
    packageId: b.packageId,
    estimate: b.estimate,
    serviceIds: b.serviceIds,
    contactName: b.contact.name,
    contactPhone: b.contact.phone,
    contactEmail: b.contact.email ?? null,
    notes: b.notes ?? null,
    status: b.status,
    quote: b.quote,
    internalNotes: b.internalNotes,
    timeline: b.timeline,
    createdAt: new Date(b.createdAt),
  }));
  if (bookingRows.length) await tx.insert(bookings).values(bookingRows);

  const ticketRows = data.tickets.map((t) => ({
    id: t.id,
    ref: t.ref,
    userId: t.userId,
    name: t.name,
    email: t.email,
    phone: t.phone ?? null,
    topic: t.topic,
    subject: t.subject,
    orderRef: t.orderRef ?? null,
    status: t.status,
    createdAt: new Date(t.createdAt),
    updatedAt: new Date(t.updatedAt),
  }));
  if (ticketRows.length) await tx.insert(tickets).values(ticketRows);

  const ticketMessageRows = data.tickets.flatMap((t) =>
    t.messages.map((m) => ({
      id: m.id,
      ticketId: t.id,
      from: m.from,
      body: m.body,
      at: new Date(m.at),
    })),
  );
  if (ticketMessageRows.length) await tx.insert(ticketMessages).values(ticketMessageRows);

  const chatRows = data.chats.map((c) => ({
    id: c.id,
    bookingRef: c.bookingRef,
    userId: c.userId,
    customerName: c.customerName,
    status: c.status,
    createdAt: new Date(c.createdAt),
    updatedAt: new Date(c.updatedAt),
    acceptedAt: c.acceptedAt ? new Date(c.acceptedAt) : null,
    closedAt: c.closedAt ? new Date(c.closedAt) : null,
    customerReadAt: c.customerReadAt ? new Date(c.customerReadAt) : null,
    ownerReadAt: c.ownerReadAt ? new Date(c.ownerReadAt) : null,
  }));
  if (chatRows.length) await tx.insert(chats).values(chatRows);

  const chatMessageRows = data.chats.flatMap((c) =>
    c.messages.map((m) => ({
      id: m.id,
      chatId: c.id,
      from: m.from,
      body: m.body,
      at: new Date(m.at),
      via: m.via ?? null,
      card: m.card,
      relay: m.relay ?? null,
      audience: m.audience ?? null,
    })),
  );
  if (chatMessageRows.length) await tx.insert(chatMessages).values(chatMessageRows);

  const linkRows = data.whatsapp.links.map((l) => ({
    waId: l.waId,
    bookingRef: l.bookingRef,
    at: new Date(l.at),
  }));
  if (linkRows.length) await tx.insert(whatsappLinks).values(linkRows);

  const logRows = data.whatsapp.log.map((l) => ({
    at: new Date(l.at),
    dir: l.dir,
    ok: l.ok,
    detail: l.detail,
  }));
  if (logRows.length) await tx.insert(whatsappLog).values(logRows);

  await tx.insert(settings).values({
    id: 1,
    acceptingOrders: data.settings.acceptingOrders,
    announcement: data.settings.announcement,
  });

  const overrideRows = Object.entries(data.settings.menu).map(([itemId, o]) => ({
    itemId,
    priceKobo: o.priceKobo ?? null,
    available: o.available ?? null,
  }));
  if (overrideRows.length) await tx.insert(menuOverrides).values(overrideRows);

  const emailRows = data.outbox.map((e) => ({
    id: e.id,
    to: e.to,
    name: e.name ?? null,
    template: e.template,
    subject: e.subject,
    preheader: e.preheader,
    html: e.html,
    text: e.text,
    status: e.status,
    ref: e.ref ?? null,
    providerId: e.providerId ?? null,
    error: e.error ?? null,
    createdAt: new Date(e.createdAt),
    sentAt: e.sentAt ? new Date(e.sentAt) : null,
  }));
  if (emailRows.length) await tx.insert(emails).values(emailRows);
}
