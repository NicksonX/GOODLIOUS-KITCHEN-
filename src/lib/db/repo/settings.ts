import "server-only";
import { asc, eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "../client";
import { mapSettings } from "../mappers";
import { menuOverrides, settings } from "../schema";
import type { Settings } from "../types";

/** Owner's switches, announcement and per-dish price/availability overrides. */
export const getSettings = cache(async (): Promise<Settings> => {
  const [rows, overrides] = await Promise.all([
    db.select({ acceptingOrders: settings.acceptingOrders, announcement: settings.announcement }).from(settings).limit(1),
    db
      .select({ itemId: menuOverrides.itemId, priceKobo: menuOverrides.priceKobo, available: menuOverrides.available })
      .from(menuOverrides)
      .orderBy(asc(menuOverrides.itemId)),
  ]);
  return mapSettings(rows[0], overrides);
});

export async function setAccepting(accepting: boolean): Promise<void> {
  await db
    .insert(settings)
    .values({ id: 1, acceptingOrders: accepting })
    .onConflictDoUpdate({ target: settings.id, set: { acceptingOrders: accepting } });
}

export async function setAnnouncement(text: string): Promise<void> {
  await db
    .insert(settings)
    .values({ id: 1, announcement: text })
    .onConflictDoUpdate({ target: settings.id, set: { announcement: text } });
}

export type MenuOverride = { priceKobo?: number; available?: boolean };

/** Merge one field into a dish's override; `null` clears it. */
export async function setMenuOverride(itemId: string, patch: MenuOverride): Promise<void> {
  await db.transaction(async (tx) => {
    const [row] = await tx.select().from(menuOverrides).where(eq(menuOverrides.itemId, itemId)).limit(1);
    const priceKobo = patch.priceKobo === undefined ? (row?.priceKobo ?? null) : patch.priceKobo;
    const available = patch.available === undefined ? (row?.available ?? null) : patch.available;
    if (priceKobo === null && available === null) {
      await tx.delete(menuOverrides).where(eq(menuOverrides.itemId, itemId));
      return;
    }
    await tx
      .insert(menuOverrides)
      .values({ itemId, priceKobo, available })
      .onConflictDoUpdate({ target: menuOverrides.itemId, set: { priceKobo, available } });
  });
}
