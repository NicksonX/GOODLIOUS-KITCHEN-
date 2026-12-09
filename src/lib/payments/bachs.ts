import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Bachs (bachs.io) hosted checkout and webhook verification.
 *
 * A customer taps "Pay now" on their order, we create a checkout session for
 * the order total and send them to Bachs' hosted page (card, bank transfer,
 * USSD). Bachs then calls our webhook; we verify the signature and mark the
 * order paid. The redirect back is only a nicety — the webhook is the truth.
 *
 * Keys: BACHS_API_KEY (sk_live_… or sk_sandbox_…) and BACHS_WEBHOOK_SECRET,
 * from the Bachs dashboard → Developer Portal → API keys / Webhooks.
 */

const LIVE = "https://api.bachs.io";
const SANDBOX = "https://sandbox-api.bachs.io";

export function bachsApiKey(): string | null {
  const key = process.env.BACHS_API_KEY?.trim();
  return key || null;
}

export function bachsConfigured(): boolean {
  return Boolean(bachsApiKey());
}

function baseUrl(): string {
  const explicit = process.env.BACHS_API_BASE?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  return bachsApiKey()?.startsWith("sk_sandbox_") ? SANDBOX : LIVE;
}

export type BachsCheckout = {
  checkout_id: string;
  checkout_url: string;
  status: "open" | "completed" | "expired" | "cancelled" | string;
  expires_at?: string;
  created_at?: string;
};

export type CreateCheckoutInput = {
  amountKobo: number;
  email?: string;
  name?: string;
  successUrl: string;
  cancelUrl: string;
  reference: string;
};

type BachsError = { message?: string; error?: string; detail?: string; code?: string };

/** Bachs takes a decimal string in the currency's major unit, never minor units. */
export function nairaAmount(amountKobo: number): string {
  return (amountKobo / 100).toFixed(2);
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const key = bachsApiKey();
  if (!key) throw new Error("Bachs isn't connected (BACHS_API_KEY is missing).");
  const res = await fetch(`${baseUrl()}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...(init.headers ?? {}),
    },
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as T & BachsError;
  if (!res.ok) {
    const message = data.detail || data.message || data.error || `Bachs answered ${res.status}`;
    console.error("Bachs request failed:", res.status, message);
    throw new Error(message);
  }
  return data;
}

export async function createBachsCheckout(input: CreateCheckoutInput): Promise<BachsCheckout> {
  return request<BachsCheckout>("/v1/checkout-sessions", {
    method: "POST",
    body: JSON.stringify({
      pricing: { currency: "NGN", amount: nairaAmount(input.amountKobo) },
      ...(input.email ? { customer: { email: input.email, name: input.name || undefined } } : {}),
      success_url: input.successUrl,
      cancel_url: input.cancelUrl,
    }),
  });
}

export async function getBachsCheckout(checkoutId: string): Promise<BachsCheckout> {
  return request<BachsCheckout>(`/v1/checkout-sessions/${encodeURIComponent(checkoutId)}`);
}

/**
 * Verify X-Bachs-Signature-V2 (`t=…,v1=…`) or X-Bachs-Signature (hex, with
 * X-Bachs-Timestamp). The signed message is "{timestamp}.{raw body}".
 */
export function verifyBachsSignature(
  rawBody: string,
  headers: { signature?: string | null; signatureV2?: string | null; timestamp?: string | null },
): boolean {
  const secret = process.env.BACHS_WEBHOOK_SECRET?.trim();
  if (!secret) {
    console.error("BACHS_WEBHOOK_SECRET is not set; refusing the webhook.");
    return false;
  }

  const candidates: Array<{ timestamp: string; signature: string }> = [];
  if (headers.signatureV2) {
    let timestamp = "";
    const signatures: string[] = [];
    for (const part of headers.signatureV2.split(",")) {
      const [name, value] = part.split("=");
      if (name?.trim() === "t" && value) timestamp = value.trim();
      if (name?.trim() === "v1" && value) signatures.push(value.trim());
    }
    for (const signature of signatures) candidates.push({ timestamp, signature });
  }
  if (headers.signature) candidates.push({ timestamp: headers.timestamp ?? "", signature: headers.signature.trim() });
  if (!candidates.length) return false;

  const now = Math.floor(Date.now() / 1000);
  for (const { timestamp, signature } of candidates) {
    // Reject stale deliveries (Bachs sends the unix timestamp in seconds).
    if (timestamp && Math.abs(now - Number(timestamp)) > 300) continue;
    const digest = createHmac("sha256", secret)
      .update(`${timestamp}.${rawBody}`, "utf8")
      .digest("hex");
    const given = Buffer.from(signature, "hex");
    const expected = Buffer.from(digest, "hex");
    if (given.length === expected.length && timingSafeEqual(given, expected)) return true;
  }
  return false;
}
