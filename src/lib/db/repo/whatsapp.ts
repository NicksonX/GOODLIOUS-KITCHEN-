import "server-only";
import { desc, eq, inArray, lt } from "drizzle-orm";
import { db } from "../client";
import { whatsappLinks, whatsappLog } from "../schema";
import type { WhatsAppState } from "../types";

/** WhatsApp ids we sent to the owner, so a reply can be matched to its chat. */
const LINK_TTL_DAYS = 30;
const MAX_LINKS = 500;
const MAX_LOG = 100;

export async function addWhatsAppLink(waId: string, bookingRef: string, at = new Date()): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(whatsappLinks).values({ waId, bookingRef, at }).onConflictDoNothing();
    await tx.delete(whatsappLinks).where(lt(whatsappLinks.at, new Date(Date.now() - LINK_TTL_DAYS * 86_400_000)));
    const stale = tx.select({ waId: whatsappLinks.waId }).from(whatsappLinks).orderBy(desc(whatsappLinks.at)).offset(MAX_LINKS);
    await tx.delete(whatsappLinks).where(inArray(whatsappLinks.waId, stale));
  });
}

export async function findWhatsAppLink(waId: string) {
  const [row] = await db.select().from(whatsappLinks).where(eq(whatsappLinks.waId, waId)).limit(1);
  return row ? { waId: row.waId, bookingRef: row.bookingRef, at: row.at.toISOString() } : null;
}

export async function latestWhatsAppLink() {
  const [row] = await db.select().from(whatsappLinks).orderBy(desc(whatsappLinks.at)).limit(1);
  return row ? { waId: row.waId, bookingRef: row.bookingRef, at: row.at.toISOString() } : null;
}

export async function addWhatsAppLog(dir: "out" | "in", ok: boolean, detail: string): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.insert(whatsappLog).values({ at: new Date(), dir, ok, detail: detail.slice(0, 300) });
    const stale = tx.select({ id: whatsappLog.id }).from(whatsappLog).orderBy(desc(whatsappLog.at), desc(whatsappLog.id)).offset(MAX_LOG);
    await tx.delete(whatsappLog).where(inArray(whatsappLog.id, stale));
  });
}

/** Newest first, for Admin → Settings. */
export async function listWhatsAppLog(limit = 6): Promise<WhatsAppState["log"]> {
  const rows = await db
    .select()
    .from(whatsappLog)
    .orderBy(desc(whatsappLog.at), desc(whatsappLog.id))
    .limit(limit);
  return rows.map((r) => ({ at: r.at.toISOString(), dir: r.dir as "out" | "in", ok: r.ok, detail: r.detail }));
}

export async function getWhatsAppState(): Promise<WhatsAppState> {
  const [linkRows, logRows] = await Promise.all([
    db.select().from(whatsappLinks).orderBy(desc(whatsappLinks.at)).limit(MAX_LINKS),
    db.select().from(whatsappLog).orderBy(desc(whatsappLog.at), desc(whatsappLog.id)).limit(MAX_LOG),
  ]);
  return {
    links: linkRows.map((l) => ({ waId: l.waId, bookingRef: l.bookingRef, at: l.at.toISOString() })),
    log: logRows.map((l) => ({ at: l.at.toISOString(), dir: l.dir as "out" | "in", ok: l.ok, detail: l.detail })),
  };
}
