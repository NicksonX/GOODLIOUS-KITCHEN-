import type { CateringEstimate, PricedLine } from "@/lib/pricing";

/**
 * The application's data types. They are the source of truth for the schema in
 * ./schema.ts, and every repository function returns objects shaped like this.
 * Rows are converted in ./mappers.ts, so pages and components never see a
 * snake_case column.
 */

export type Role = "customer" | "owner";

export type Address = {
  id: string;
  label: string; // Home, Work…
  line: string;
  landmark?: string;
  lat: number | null;
  lng: number | null;
};

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  /** Empty for accounts created with Google and no password. */
  passwordHash: string;
  googleSub?: string;
  avatarUrl?: string;
  addresses: Address[];
  createdAt: string;
  demo?: boolean;
};

export type PublicUser = Omit<User, "passwordHash" | "googleSub">;

export type OrderStatus = "placed" | "confirmed" | "preparing" | "on_the_way" | "ready" | "delivered" | "cancelled";
export type PaymentMethod = "transfer" | "cash" | "pos" | "bachs";

export type TimelineEntry = { status: string; at: string; note?: string; by?: "customer" | "kitchen" | "system" };

export type Order = {
  id: string;
  ref: string;
  userId: string | null;
  contact: { name: string; phone: string; email?: string };
  lines: PricedLine[];
  fulfilment: "delivery" | "pickup";
  address: (Omit<Address, "id" | "label"> & { label?: string }) | null;
  distanceKm: number | null;
  scheduledFor: string | null; // ISO, null = as soon as possible
  note?: string;
  payment: PaymentMethod;
  paid: boolean;
  /** Bachs checkout id, once the customer starts an online payment. */
  paymentRef?: string;
  subtotalKobo: number;
  deliveryKobo: number;
  serviceKobo: number;
  totalKobo: number;
  status: OrderStatus;
  etaMins: number;
  timeline: TimelineEntry[];
  rating?: number;
  createdAt: string;
};

export type BookingStatus = "new" | "reviewing" | "quoted" | "accepted" | "confirmed" | "completed" | "declined" | "cancelled";

export type QuoteLine = { id: string; label: string; qty: number; unitKobo: number };

export type Quote = {
  lines: QuoteLine[];
  discountKobo: number;
  totalKobo: number;
  depositKobo: number;
  validUntil: string; // YYYY-MM-DD
  message?: string;
  sentAt: string;
  acceptedAt?: string;
};

export type Booking = {
  id: string;
  ref: string;
  userId: string | null;
  occasion: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  guests: number;
  venue: { line: string; landmark?: string; lat: number | null; lng: number | null; type: "indoor" | "outdoor" | "both" };
  packageId: string | null;
  estimate: CateringEstimate;
  serviceIds: string[];
  contact: { name: string; phone: string; email?: string };
  notes?: string;
  status: BookingStatus;
  quote: Quote | null;
  internalNotes: Array<{ at: string; body: string }>;
  timeline: TimelineEntry[];
  createdAt: string;
};

export type TicketStatus = "open" | "waiting" | "resolved";
export type TicketTopic = "order" | "payment" | "delivery" | "catering" | "account" | "other";

export type TicketMessage = { id: string; from: "customer" | "agent" | "bot"; body: string; at: string };

export type Ticket = {
  id: string;
  ref: string;
  userId: string | null;
  name: string;
  email: string;
  phone?: string;
  topic: TicketTopic;
  subject: string;
  orderRef?: string;
  status: TicketStatus;
  messages: TicketMessage[];
  createdAt: string;
  updatedAt: string;
};

/* ------------------------------ Event chats ----------------------------- */

export type ChatStatus = "requested" | "active" | "closed";

/** Snapshot of a booking, posted into the chat so the kitchen sees the full picture. */
export type BookingCard = {
  ref: string;
  occasion: string;
  date: string;
  time: string;
  guests: number;
  venue: string;
  venueType: string;
  landmark?: string;
  items: Array<{ label: string; qty: number }>;
  services: Array<{ label: string; qty: number }>;
  estimateKobo: number;
  quoteKobo: number | null;
  depositKobo: number | null;
  status: string;
  notes?: string;
  contactName: string;
  contactPhone: string;
};

/** "sent": delivered to the owner's WhatsApp. "failed": tried and failed. "off": WhatsApp not connected. */
export type RelayStatus = "sent" | "failed" | "off";

export type ChatMessage = {
  id: string;
  from: "customer" | "owner" | "system";
  body: string;
  at: string;
  via?: "web" | "whatsapp";
  card?: BookingCard;
  relay?: RelayStatus;
  /** System notes meant for one side only. */
  audience?: "customer" | "owner";
};

export type Chat = {
  id: string;
  bookingRef: string;
  userId: string | null;
  customerName: string;
  status: ChatStatus;
  messages: ChatMessage[];
  createdAt: string;
  updatedAt: string;
  acceptedAt?: string;
  closedAt?: string;
  customerReadAt?: string;
  ownerReadAt?: string;
};

export type WhatsAppState = {
  /** WhatsApp message ids we sent to the owner, so a reply can be matched to its chat. */
  links: Array<{ waId: string; bookingRef: string; at: string }>;
  log: Array<{ at: string; dir: "out" | "in"; ok: boolean; detail: string }>;
};

/** Every email the site sends is kept here (newest first), sent or not. */
export type EmailRecord = {
  id: string;
  to: string;
  name?: string;
  template: string;
  subject: string;
  preheader: string;
  html: string;
  text: string;
  /** "logged": no email service connected, kept here only. */
  status: "queued" | "sent" | "failed" | "logged";
  ref?: string;
  providerId?: string;
  error?: string;
  createdAt: string;
  sentAt?: string;
};

export type Settings = {
  acceptingOrders: boolean;
  announcement: string;
  menu: Record<string, { priceKobo?: number; available?: boolean }>;
};

/** Everything the admin dashboard needs, loaded in one go. */
export type Database = {
  version: number;
  users: User[];
  orders: Order[];
  bookings: Booking[];
  tickets: Ticket[];
  chats: Chat[];
  whatsapp: WhatsAppState;
  outbox: EmailRecord[];
  settings: Settings;
};
