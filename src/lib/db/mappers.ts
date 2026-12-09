import type {
  AddressRow,
  BookingRow,
  ChatMessageRow,
  ChatRow,
  EmailRow,
  OrderRow,
  TicketMessageRow,
  TicketRow,
  UserRow,
} from "./schema";
import type {
  Address,
  Booking,
  Chat,
  ChatMessage,
  ChatStatus,
  EmailRecord,
  Order,
  OrderStatus,
  PaymentMethod,
  PublicUser,
  Settings,
  Ticket,
  TicketMessage,
  TicketStatus,
  TicketTopic,
  User,
  BookingStatus,
} from "./types";

/**
 * Postgres rows → the shapes in ./types.ts.
 *
 * Nothing outside this file (and the repositories) should see a row: pages get
 * camelCase objects with ISO timestamps, exactly like the old JSON store.
 */

const iso = (d: Date): string => d.toISOString();
const isoOrNull = (d: Date | null): string | null => (d ? d.toISOString() : null);
const isoOrUndefined = (d: Date | null): string | undefined => (d ? d.toISOString() : undefined);
const orUndefined = <T>(v: T | null): T | undefined => (v === null ? undefined : v);

export function mapAddress(row: AddressRow): Address {
  return {
    id: row.id,
    label: row.label,
    line: row.line,
    landmark: orUndefined(row.landmark),
    lat: row.lat,
    lng: row.lng,
  };
}

export function mapUser(row: UserRow, addressRows: AddressRow[]): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role as User["role"],
    passwordHash: row.passwordHash,
    googleSub: orUndefined(row.googleSub),
    avatarUrl: orUndefined(row.avatarUrl),
    addresses: addressRows.map(mapAddress),
    createdAt: iso(row.createdAt),
    demo: row.demo,
  };
}

export function toPublic(user: User): PublicUser {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { passwordHash, googleSub, ...rest } = user;
  return rest;
}

export function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    ref: row.ref,
    userId: row.userId,
    contact: {
      name: row.contactName,
      phone: row.contactPhone,
      email: orUndefined(row.contactEmail),
    },
    lines: row.lines,
    fulfilment: row.fulfilment as Order["fulfilment"],
    address: row.address ?? null,
    distanceKm: row.distanceKm,
    scheduledFor: isoOrNull(row.scheduledFor),
    note: orUndefined(row.note),
    payment: row.payment as PaymentMethod,
    paid: row.paid,
    paymentRef: orUndefined(row.paymentRef),
    subtotalKobo: row.subtotalKobo,
    deliveryKobo: row.deliveryKobo,
    serviceKobo: row.serviceKobo,
    totalKobo: row.totalKobo,
    status: row.status as OrderStatus,
    etaMins: row.etaMins,
    timeline: row.timeline,
    rating: orUndefined(row.rating),
    createdAt: iso(row.createdAt),
  };
}

export function mapBooking(row: BookingRow): Booking {
  return {
    id: row.id,
    ref: row.ref,
    userId: row.userId,
    occasion: row.occasion,
    date: row.date,
    time: row.time,
    guests: row.guests,
    venue: row.venue,
    packageId: row.packageId,
    estimate: row.estimate,
    serviceIds: row.serviceIds,
    contact: {
      name: row.contactName,
      phone: row.contactPhone,
      email: orUndefined(row.contactEmail),
    },
    notes: orUndefined(row.notes),
    status: row.status as BookingStatus,
    quote: row.quote ?? null,
    internalNotes: row.internalNotes,
    timeline: row.timeline,
    createdAt: iso(row.createdAt),
  };
}

export function mapTicketMessage(row: TicketMessageRow): TicketMessage {
  return {
    id: row.id,
    from: row.from as TicketMessage["from"],
    body: row.body,
    at: iso(row.at),
  };
}

export function mapTicket(row: TicketRow, messageRows: TicketMessageRow[]): Ticket {
  return {
    id: row.id,
    ref: row.ref,
    userId: row.userId,
    name: row.name,
    email: row.email,
    phone: orUndefined(row.phone),
    topic: row.topic as TicketTopic,
    subject: row.subject,
    orderRef: orUndefined(row.orderRef),
    status: row.status as TicketStatus,
    messages: messageRows.map(mapTicketMessage),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
  };
}

export function mapChatMessage(row: ChatMessageRow): ChatMessage {
  return {
    id: row.id,
    from: row.from as ChatMessage["from"],
    body: row.body,
    at: iso(row.at),
    via: orUndefined(row.via),
    card: orUndefined(row.card),
    relay: orUndefined(row.relay),
    audience: orUndefined(row.audience),
  };
}

export function mapChat(row: ChatRow, messageRows: ChatMessageRow[]): Chat {
  return {
    id: row.id,
    bookingRef: row.bookingRef,
    userId: row.userId,
    customerName: row.customerName,
    status: row.status as ChatStatus,
    messages: messageRows.map(mapChatMessage),
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    acceptedAt: isoOrUndefined(row.acceptedAt),
    closedAt: isoOrUndefined(row.closedAt),
    customerReadAt: isoOrUndefined(row.customerReadAt),
    ownerReadAt: isoOrUndefined(row.ownerReadAt),
  };
}

export function mapEmail(row: EmailRow): EmailRecord {
  return {
    id: row.id,
    to: row.to,
    name: orUndefined(row.name),
    template: row.template,
    subject: row.subject,
    preheader: row.preheader,
    html: row.html,
    text: row.text,
    status: row.status as EmailRecord["status"],
    ref: orUndefined(row.ref),
    providerId: orUndefined(row.providerId),
    error: orUndefined(row.error),
    createdAt: iso(row.createdAt),
    sentAt: isoOrUndefined(row.sentAt),
  };
}

export function mapSettings(
  row: { acceptingOrders: boolean; announcement: string } | undefined,
  overrides: Array<{ itemId: string; priceKobo: number | null; available: boolean | null }>,
): Settings {
  const menu: Settings["menu"] = {};
  for (const o of overrides) {
    const entry: { priceKobo?: number; available?: boolean } = {};
    if (o.priceKobo !== null) entry.priceKobo = o.priceKobo;
    if (o.available !== null) entry.available = o.available;
    menu[o.itemId] = entry;
  }
  return {
    acceptingOrders: row?.acceptingOrders ?? true,
    announcement: row?.announcement ?? "",
    menu,
  };
}
