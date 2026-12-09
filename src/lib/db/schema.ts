import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  serial,
  smallint,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { CateringEstimate, PricedLine } from "@/lib/pricing";
import type {
  Address,
  BookingCard,
  ChatMessage,
  TicketMessage,
  Quote,
  RelayStatus,
  TimelineEntry,
} from "./types";

/**
 * Postgres schema. The TypeScript shapes these rows are turned back into live
 * in ./types.ts; ./mappers.ts does the snake_case → camelCase conversion.
 *
 * Money is always an integer number of kobo, never a float. Times are
 * timestamptz and reach the app as ISO strings. Snapshots (order lines, a
 * quote, a booking card) are jsonb so history keeps the prices it was made with.
 */

const timestamptz = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });

export const users = pgTable(
  "users",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    phone: text("phone").notNull().default(""),
    role: text("role").notNull().default("customer"),
    /** Empty for Google-only accounts. */
    passwordHash: text("password_hash").notNull().default(""),
    googleSub: text("google_sub").unique(),
    avatarUrl: text("avatar_url"),
    demo: boolean("demo").notNull().default(false),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [check("users_role_check", sql`${t.role} in ('customer', 'owner')`)],
);

export const addresses = pgTable(
  "addresses",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    label: text("label").notNull(),
    line: text("line").notNull(),
    landmark: text("landmark"),
    lat: doublePrecision("lat"),
    lng: doublePrecision("lng"),
    position: integer("position").notNull().default(0),
  },
  (t) => [index("addresses_user_id_idx").on(t.userId)],
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull().unique(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    contactEmail: text("contact_email"),
    lines: jsonb("lines").$type<PricedLine[]>().notNull().default(sql`'[]'::jsonb`),
    fulfilment: text("fulfilment").notNull(),
    address: jsonb("address").$type<(Omit<Address, "id" | "label"> & { label?: string }) | null>(),
    distanceKm: real("distance_km"),
    scheduledFor: timestamptz("scheduled_for"),
    note: text("note"),
    payment: text("payment").notNull(),
    paid: boolean("paid").notNull().default(false),
    paymentRef: text("payment_ref"),
    subtotalKobo: integer("subtotal_kobo").notNull().default(0),
    deliveryKobo: integer("delivery_kobo").notNull().default(0),
    serviceKobo: integer("service_kobo").notNull().default(0),
    totalKobo: integer("total_kobo").notNull().default(0),
    status: text("status").notNull().default("placed"),
    etaMins: integer("eta_mins").notNull().default(0),
    timeline: jsonb("timeline").$type<TimelineEntry[]>().notNull().default(sql`'[]'::jsonb`),
    rating: smallint("rating"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("orders_user_id_idx").on(t.userId),
    index("orders_status_idx").on(t.status),
    index("orders_created_at_idx").on(t.createdAt.desc()),
    check("orders_status_check", sql`${t.status} in ('placed', 'confirmed', 'preparing', 'on_the_way', 'ready', 'delivered', 'cancelled')`),
    check("orders_fulfilment_check", sql`${t.fulfilment} in ('delivery', 'pickup')`),
    check("orders_payment_check", sql`${t.payment} in ('transfer', 'cash', 'pos', 'bachs')`),
  ],
);

export const bookings = pgTable(
  "bookings",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull().unique(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    occasion: text("occasion").notNull(),
    date: date("date", { mode: "string" }).notNull(),
    time: text("time").notNull(),
    guests: integer("guests").notNull(),
    venue: jsonb("venue")
      .$type<{
        line: string;
        landmark?: string;
        lat: number | null;
        lng: number | null;
        type: "indoor" | "outdoor" | "both";
      }>()
      .notNull(),
    packageId: text("package_id"),
    estimate: jsonb("estimate").$type<CateringEstimate>().notNull(),
    serviceIds: text("service_ids").array().notNull().default(sql`'{}'::text[]`),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    contactEmail: text("contact_email"),
    notes: text("notes"),
    status: text("status").notNull().default("new"),
    quote: jsonb("quote").$type<Quote | null>(),
    internalNotes: jsonb("internal_notes").$type<Array<{ at: string; body: string }>>().notNull().default(sql`'[]'::jsonb`),
    timeline: jsonb("timeline").$type<TimelineEntry[]>().notNull().default(sql`'[]'::jsonb`),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
  },
  (t) => [
    index("bookings_user_id_idx").on(t.userId),
    index("bookings_status_idx").on(t.status),
    index("bookings_date_idx").on(t.date),
    check("bookings_status_check", sql`${t.status} in ('new', 'reviewing', 'quoted', 'accepted', 'confirmed', 'completed', 'declined', 'cancelled')`),
  ],
);

export const tickets = pgTable(
  "tickets",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull().unique(),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone"),
    topic: text("topic").notNull(),
    subject: text("subject").notNull(),
    orderRef: text("order_ref"),
    status: text("status").notNull().default("open"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at").notNull().defaultNow(),
  },
  (t) => [
    index("tickets_user_id_idx").on(t.userId),
    index("tickets_status_idx").on(t.status),
    check("tickets_status_check", sql`${t.status} in ('open', 'waiting', 'resolved')`),
    check("tickets_topic_check", sql`${t.topic} in ('order', 'payment', 'delivery', 'catering', 'account', 'other')`),
  ],
);

export const ticketMessages = pgTable(
  "ticket_messages",
  {
    id: text("id").notNull(),
    ticketId: text("ticket_id")
      .notNull()
      .references(() => tickets.id, { onDelete: "cascade" }),
    from: text("from").$type<TicketMessage["from"]>().notNull(),
    body: text("body").notNull(),
    at: timestamptz("at").notNull().defaultNow(),
  },
  // Ids are only unique inside a ticket ("m1", "m2"…), so the key is composite.
  (t) => [
    primaryKey({ columns: [t.ticketId, t.id] }),
    index("ticket_messages_ticket_at_idx").on(t.ticketId, t.at),
    check("ticket_messages_from_check", sql`${t.from} in ('customer', 'agent', 'bot')`),
  ],
);

export const chats = pgTable(
  "chats",
  {
    id: text("id").primaryKey(),
    bookingRef: text("booking_ref")
      .notNull()
      .unique()
      .references(() => bookings.ref, { onDelete: "cascade" }),
    userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
    customerName: text("customer_name").notNull(),
    status: text("status").notNull().default("requested"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    updatedAt: timestamptz("updated_at").notNull().defaultNow(),
    acceptedAt: timestamptz("accepted_at"),
    closedAt: timestamptz("closed_at"),
    customerReadAt: timestamptz("customer_read_at"),
    ownerReadAt: timestamptz("owner_read_at"),
  },
  (t) => [
    index("chats_status_idx").on(t.status),
    check("chats_status_check", sql`${t.status} in ('requested', 'active', 'closed')`),
  ],
);

export const chatMessages = pgTable(
  "chat_messages",
  {
    id: text("id").notNull(),
    chatId: text("chat_id")
      .notNull()
      .references(() => chats.id, { onDelete: "cascade" }),
    from: text("from").$type<ChatMessage["from"]>().notNull(),
    body: text("body").notNull(),
    at: timestamptz("at").notNull().defaultNow(),
    via: text("via").$type<NonNullable<ChatMessage["via"]>>(),
    card: jsonb("card").$type<BookingCard>(),
    relay: text("relay").$type<RelayStatus>(),
    audience: text("audience").$type<"customer" | "owner">(),
  },
  (t) => [
    primaryKey({ columns: [t.chatId, t.id] }),
    index("chat_messages_chat_at_idx").on(t.chatId, t.at),
    check("chat_messages_from_check", sql`${t.from} in ('customer', 'owner', 'system')`),
    check("chat_messages_via_check", sql`${t.via} in ('web', 'whatsapp')`),
    check("chat_messages_relay_check", sql`${t.relay} in ('sent', 'failed', 'off')`),
    check("chat_messages_audience_check", sql`${t.audience} in ('customer', 'owner')`),
  ],
);

export const whatsappLinks = pgTable("whatsapp_links", {
  waId: text("wa_id").primaryKey(),
  bookingRef: text("booking_ref").notNull(),
  at: timestamptz("at").notNull().defaultNow(),
});

export const whatsappLog = pgTable(
  "whatsapp_log",
  {
    id: serial("id").primaryKey(),
    at: timestamptz("at").notNull().defaultNow(),
    dir: text("dir").notNull(),
    ok: boolean("ok").notNull(),
    detail: text("detail").notNull(),
  },
  (t) => [
    index("whatsapp_log_at_idx").on(t.at.desc()),
    check("whatsapp_log_dir_check", sql`${t.dir} in ('out', 'in')`),
  ],
);

export type WhatsAppLogRow = typeof whatsappLog.$inferSelect;
export type WhatsAppLinkRow = typeof whatsappLinks.$inferSelect;

export const settings = pgTable(
  "settings",
  {
    id: integer("id").primaryKey().default(1),
    acceptingOrders: boolean("accepting_orders").notNull().default(true),
    announcement: text("announcement").notNull().default(""),
  },
  (t) => [check("settings_single_row_check", sql`${t.id} = 1`)],
);

export const menuOverrides = pgTable("menu_overrides", {
  itemId: text("item_id").primaryKey(),
  priceKobo: integer("price_kobo"),
  available: boolean("available"),
});

export const emails = pgTable(
  "emails",
  {
    id: text("id").primaryKey(),
    to: text("to").notNull(),
    name: text("name"),
    template: text("template").notNull(),
    subject: text("subject").notNull(),
    preheader: text("preheader").notNull().default(""),
    html: text("html").notNull(),
    text: text("text").notNull(),
    status: text("status").notNull().default("queued"),
    ref: text("ref"),
    providerId: text("provider_id"),
    error: text("error"),
    createdAt: timestamptz("created_at").notNull().defaultNow(),
    sentAt: timestamptz("sent_at"),
  },
  (t) => [
    index("emails_created_at_idx").on(t.createdAt.desc()),
    index("emails_template_idx").on(t.template),
    check("emails_status_check", sql`${t.status} in ('queued', 'sent', 'failed', 'logged')`),
  ],
);

export type UserRow = typeof users.$inferSelect;
export type AddressRow = typeof addresses.$inferSelect;
export type OrderRow = typeof orders.$inferSelect;
export type BookingRow = typeof bookings.$inferSelect;
export type TicketRow = typeof tickets.$inferSelect;
export type TicketMessageRow = typeof ticketMessages.$inferSelect;
export type ChatRow = typeof chats.$inferSelect;
export type ChatMessageRow = typeof chatMessages.$inferSelect;
export type EmailRow = typeof emails.$inferSelect;
