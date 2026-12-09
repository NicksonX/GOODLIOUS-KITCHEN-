import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  addWhatsAppLink,
  addWhatsAppLog,
  findWhatsAppLink,
  latestWhatsAppLink,
  listWhatsAppLog,
} from "@/lib/db/repo/whatsapp";
import { formatNaira } from "@/lib/money";
import type { BookingCard, RelayStatus } from "@/lib/db/types";
import { formatDate, formatTime } from "@/lib/utils";

/**
 * Bridge between event chats on the website and the owner's own WhatsApp,
 * through the WhatsApp Business Platform (Cloud API).
 *
 * - A customer writes on the website → the owner gets it on WhatsApp from the
 *   business number, with the booking details on the first message.
 * - The owner replies on WhatsApp (swipe to reply on that message) → Meta calls
 *   /api/whatsapp/webhook → the reply appears in the customer's chat.
 *
 * Off until the WHATSAPP_* variables are set. See README, "WhatsApp for the owner".
 */

type Config = {
  token: string;
  phoneNumberId: string;
  appSecret: string;
  verifyToken: string;
  ownerNumber: string;
  template: string;
  templateLang: string;
  version: string;
  base: string;
};

export function whatsappConfig(): Config | null {
  const c: Config = {
    token: process.env.WHATSAPP_TOKEN ?? "",
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID ?? "",
    appSecret: process.env.WHATSAPP_APP_SECRET ?? "",
    verifyToken: process.env.WHATSAPP_VERIFY_TOKEN ?? "",
    ownerNumber: normaliseNumber(process.env.WHATSAPP_OWNER_NUMBER ?? ""),
    template: process.env.WHATSAPP_TEMPLATE_NAME ?? "",
    templateLang: process.env.WHATSAPP_TEMPLATE_LANG || "en",
    version: process.env.WHATSAPP_API_VERSION || "v23.0",
    base: (process.env.WHATSAPP_API_BASE || "https://graph.facebook.com").replace(/\/$/, ""),
  };
  return c.token && c.phoneNumberId && c.appSecret && c.verifyToken && c.ownerNumber ? c : null;
}

/** Nigerian numbers to international digits: 0803… → 234803…. */
export function normaliseNumber(n: string): string {
  const d = n.replace(/\D/g, "");
  if (d.startsWith("0") && d.length === 11) return `234${d.slice(1)}`;
  return d;
}

export function whatsappStatus(): { connected: boolean; number?: string } {
  const c = whatsappConfig();
  if (!c) return { connected: false };
  const n = c.ownerNumber;
  return { connected: true, number: `+${n.slice(0, 3)} ••• ••• ${n.slice(-4)}` };
}

/* ------------------------------ Message text ------------------------------ */

export function cardLines(c: BookingCard): string[] {
  const lines = [
    `${c.occasion} · ${formatDate(c.date, { weekday: "short" })}, ${formatTime(c.time)}`,
    `${c.guests} guests · ${c.venue}${c.landmark ? ` (${c.landmark})` : ""}, ${c.venueType}`,
  ];
  if (c.items.length) lines.push(`Menu: ${c.items.map((i) => `${i.label} × ${i.qty}`).join(", ")}`);
  if (c.services.length) lines.push(`Extras: ${c.services.map((s) => (s.qty > 1 ? `${s.label} × ${s.qty}` : s.label)).join(", ")}`);
  lines.push(
    c.quoteKobo != null
      ? `Quote: ${formatNaira(c.quoteKobo)}${c.depositKobo ? ` (deposit ${formatNaira(c.depositKobo)})` : ""}`
      : `Estimate: ${formatNaira(c.estimateKobo)} · quote not sent yet`,
  );
  lines.push(`Status: ${c.status}`);
  if (c.notes) lines.push(`Notes: "${c.notes}"`);
  lines.push(`Phone: ${c.contactPhone}`);
  return lines;
}

export function firstRequestText(card: BookingCard, customer: string, message: string): string {
  return [
    `New chat request · ${card.ref}`,
    `${customer} wants to talk about their event.`,
    "",
    ...cardLines(card),
    "",
    `${customer}: "${message}"`,
    "",
    "Reply to this message to accept the chat and answer on the website. Send ACCEPT to accept without a message, or END to close the chat.",
  ].join("\n");
}

export function followUpText(ref: string, customer: string, message: string): string {
  return `${customer} · ${ref}\n"${message}"\n\nSwipe to reply to this message to answer.`;
}

/* --------------------------------- Sending -------------------------------- */

export async function logWhatsApp(dir: "out" | "in", ok: boolean, detail: string): Promise<void> {
  await addWhatsAppLog(dir, ok, detail);
}

type SendResult = { ok: true; id: string } | { ok: false; code?: number; detail: string };

async function post(c: Config, payload: Record<string, unknown>): Promise<SendResult> {
  try {
    const res = await fetch(`${c.base}/${c.version}/${c.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${c.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: c.ownerNumber, ...payload }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => ({}))) as { messages?: Array<{ id: string }>; error?: { code?: number; message?: string } };
    const id = data.messages?.[0]?.id;
    if (res.ok && id) return { ok: true, id };
    return { ok: false, code: data.error?.code, detail: data.error?.message ?? `HTTP ${res.status}` };
  } catch (e) {
    return { ok: false, detail: (e as Error).message };
  }
}

/** Template parameters can't hold new lines or long runs of spaces. */
function oneLine(s: string, max = 900): string {
  return s.replace(/\s+/g, " ").trim().slice(0, max);
}

/**
 * Send a chat message to the owner's WhatsApp. Free-form text only reaches
 * her within 24 hours of her last WhatsApp message to the business number;
 * outside that window Meta needs an approved template, so we fall back to
 * WHATSAPP_TEMPLATE_NAME when it is set.
 */
export async function relayToOwner(args: { bookingRef: string; text: string; template: [customer: string, summary: string, message: string] }): Promise<RelayStatus> {
  const c = whatsappConfig();
  if (!c) return "off";
  let r = await post(c, { type: "text", text: { preview_url: false, body: args.text.slice(0, 4000) } });
  // 131047: more than 24 hours since the owner last messaged the business number.
  if (!r.ok && r.code === 131047 && c.template) {
    r = await post(c, {
      type: "template",
      template: {
        name: c.template,
        language: { code: c.templateLang },
        components: [{ type: "body", parameters: args.template.map((t) => ({ type: "text", text: oneLine(t) })) }],
      },
    });
  }
  if (r.ok) {
    await addWhatsAppLink(r.id, args.bookingRef);
    await logWhatsApp("out", true, `${args.bookingRef} → owner (${r.id})`);
    return "sent";
  }
  await logWhatsApp("out", false, `${args.bookingRef}: ${r.code ?? ""} ${r.detail}`.trim());
  return "failed";
}

/* -------------------------------- Receiving ------------------------------- */

export function verifySignature(rawBody: string, header: string | null, appSecret: string): boolean {
  if (!header?.startsWith("sha256=")) return false;
  const expected = createHmac("sha256", appSecret).update(rawBody, "utf8").digest();
  const given = Buffer.from(header.slice(7), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

export type IncomingText = { id: string; from: string; body: string; replyTo?: string };

/** Pull the owner's text messages out of a Cloud API webhook payload. */
export function parseWebhook(payload: unknown): IncomingText[] {
  const out: IncomingText[] = [];
  const entries = (payload as { entry?: Array<{ changes?: Array<{ value?: { messages?: Array<Record<string, unknown>> } }> }> })?.entry ?? [];
  for (const e of entries) {
    for (const ch of e.changes ?? []) {
      for (const m of ch.value?.messages ?? []) {
        if (m.type !== "text") continue;
        const body = (m.text as { body?: string } | undefined)?.body ?? "";
        const ctx = m.context as { id?: string } | undefined;
        out.push({ id: String(m.id ?? ""), from: normaliseNumber(String(m.from ?? "")), body, replyTo: ctx?.id });
      }
    }
  }
  return out;
}

const REF = /\bEV-[0-9A-Z]{6}\b/i;

/** Which chat an owner reply belongs to: the message she replied to, a booking reference she typed, or the last chat sent to her today. */
export async function routeReply(msg: IncomingText): Promise<{ bookingRef: string; body: string } | null> {
  const linked = msg.replyTo ? await findWhatsAppLink(msg.replyTo) : null;
  if (linked) return { bookingRef: linked.bookingRef, body: msg.body.trim() };
  const typed = msg.body.match(REF);
  if (typed) return { bookingRef: typed[0].toUpperCase(), body: msg.body.replace(REF, "").replace(/^[\s:,-]+/, "").trim() };
  const last = await latestWhatsAppLink();
  if (last && Date.now() - new Date(last.at).getTime() < 24 * 3600_000) return { bookingRef: last.bookingRef, body: msg.body.trim() };
  return null;
}

export async function tellOwner(text: string): Promise<{ ok: boolean; detail: string }> {
  const c = whatsappConfig();
  if (!c) return { ok: false, detail: "WhatsApp isn't connected yet." };
  const r = await post(c, { type: "text", text: { preview_url: false, body: text } });
  await logWhatsApp("out", r.ok, r.ok ? "notice sent" : `notice: ${r.detail}`);
  return { ok: r.ok, detail: r.ok ? "Sent" : r.detail };
}

/** Last few deliveries, newest first, for the settings page. */
export function whatsappLog(limit = 6) {
  return listWhatsAppLog(limit);
}
