import "server-only";
import { after } from "next/server";
import { findEmail, insertEmail, updateEmail } from "@/lib/db/repo/emails";
import { newId } from "@/lib/db/ids";
import type { EmailRecord } from "@/lib/db/types";
import type { EmailContent } from "./templates";

/**
 * Every email goes into the outbox first (Admin → Emails shows it). If
 * RESEND_API_KEY and EMAIL_FROM are set, it's then sent through Resend after
 * the page has responded, so a slow or failed email never blocks an order.
 */

export function emailConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);
}

export async function queueEmail(
  to: string | null | undefined,
  content: EmailContent | null,
  opts: { name?: string; ref?: string } = {},
): Promise<void> {
  const address = (to ?? "").trim();
  if (!content || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return;
  const rec: EmailRecord = {
    id: newId("em"),
    to: address,
    name: opts.name,
    ref: opts.ref,
    template: content.template,
    subject: content.subject,
    preheader: content.preheader,
    html: content.html,
    text: content.text,
    status: emailConfigured() ? "queued" : "logged",
    createdAt: new Date().toISOString(),
  };
  await insertEmail({
    id: rec.id,
    to: rec.to,
    name: rec.name,
    ref: rec.ref,
    template: rec.template,
    subject: rec.subject,
    preheader: rec.preheader,
    html: rec.html,
    text: rec.text,
    status: rec.status,
    createdAt: rec.createdAt,
  });
  if (rec.status !== "queued") return;
  const send = () => deliver(rec.id);
  try {
    after(send);
  } catch {
    // Outside a request (scripts): send now.
    await send();
  }
}

async function deliver(id: string): Promise<void> {
  const rec = await findEmail(id);
  if (!rec) return;
  const base = (process.env.RESEND_API_BASE || "https://api.resend.com").replace(/\/$/, "");
  let update: { status: EmailRecord["status"]; providerId?: string; error?: string; sentAt?: string };
  try {
    const res = await fetch(`${base}/emails`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": rec.id },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [rec.name ? `${rec.name.replace(/["<>]/g, "")} <${rec.to}>` : rec.to],
        subject: rec.subject,
        html: rec.html,
        text: rec.text,
        ...(process.env.EMAIL_REPLY_TO ? { reply_to: process.env.EMAIL_REPLY_TO } : {}),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    update = res.ok ? { status: "sent", providerId: data.id, sentAt: new Date().toISOString() } : { status: "failed", error: `${res.status}: ${data.message ?? "rejected"}` };
  } catch (e) {
    update = { status: "failed", error: (e as Error).message };
  }
  if (update.status === "failed") console.error(`Email ${rec.template} to ${rec.to} failed: ${update.error}`);
  await updateEmail(id, update);
}

/** Try a failed email again (Admin → Emails). */
export async function resendEmail(id: string): Promise<boolean> {
  if (!emailConfigured()) return false;
  await updateEmail(id, { status: "queued", error: null, providerId: null, sentAt: null });
  await deliver(id);
  return (await findEmail(id))?.status === "sent";
}
