import "server-only";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db } from "../client";
import { mapEmail } from "../mappers";
import { emails } from "../schema";
import type { EmailRecord } from "../types";

/** How many emails Admin → Emails keeps. Older ones are trimmed after each insert. */
export const OUTBOX_KEEP = 300;

export type NewEmail = {
  id: string;
  to: string;
  name?: string;
  template: string;
  subject: string;
  preheader: string;
  html: string;
  text: string;
  status: EmailRecord["status"];
  ref?: string;
  createdAt: string;
};

/** Write to the outbox before trying to send, so a failure is never lost. */
export async function insertEmail(input: NewEmail): Promise<EmailRecord> {
  const [row] = await db
    .insert(emails)
    .values({
      id: input.id,
      to: input.to,
      name: input.name ?? null,
      template: input.template,
      subject: input.subject,
      preheader: input.preheader,
      html: input.html,
      text: input.text,
      status: input.status,
      ref: input.ref ?? null,
      createdAt: new Date(input.createdAt),
    })
    .returning();

  await trimOutbox();
  return mapEmail(row);
}

async function trimOutbox(): Promise<void> {
  const stale = db
    .select({ id: emails.id })
    .from(emails)
    .orderBy(desc(emails.createdAt))
    .offset(OUTBOX_KEEP);
  await db.delete(emails).where(inArray(emails.id, stale));
}

export async function listEmails(limit = OUTBOX_KEEP): Promise<EmailRecord[]> {
  const rows = await db.select().from(emails).orderBy(desc(emails.createdAt)).limit(limit);
  return rows.map(mapEmail);
}

export async function findEmail(id: string): Promise<EmailRecord | null> {
  const [row] = await db.select().from(emails).where(eq(emails.id, id)).limit(1);
  return row ? mapEmail(row) : null;
}

type EmailPatch = {
  status?: EmailRecord["status"];
  providerId?: string | null;
  error?: string | null;
  sentAt?: string | null;
};

export async function updateEmail(id: string, patch: EmailPatch): Promise<void> {
  const set: Partial<typeof emails.$inferInsert> = {};
  if (patch.status !== undefined) set.status = patch.status;
  if ("providerId" in patch) set.providerId = patch.providerId ?? null;
  if ("error" in patch) set.error = patch.error ?? null;
  if ("sentAt" in patch) set.sentAt = patch.sentAt ? new Date(patch.sentAt) : null;
  if (!Object.keys(set).length) return;
  await db.update(emails).set(set).where(eq(emails.id, id));
}

/** The last email of this template for a booking, for "don't email twice" checks. */
export async function latestEmailFor(template: string, ref: string): Promise<EmailRecord | null> {
  const [row] = await db
    .select()
    .from(emails)
    .where(and(eq(emails.template, template), eq(emails.ref, ref)))
    .orderBy(desc(emails.createdAt))
    .limit(1);
  return row ? mapEmail(row) : null;
}

export async function clearEmails(): Promise<void> {
  await db.delete(emails);
}

export async function countEmails(): Promise<number> {
  const [row] = await db.select({ n: count() }).from(emails);
  return Number(row?.n ?? 0);
}
