import "server-only";
import { and, asc, eq } from "drizzle-orm";
import { db, type Tx } from "../client";
import { newId } from "../ids";
import { mapUser, toPublic } from "../mappers";
import { addresses, users } from "../schema";
import { isOwnerEmail } from "@/lib/owners";
import type { Address, PublicUser, Role, User } from "../types";

export { toPublic };

export type NewUser = {
  id?: string;
  name: string;
  email: string;
  phone?: string;
  role?: Role;
  passwordHash?: string;
  googleSub?: string;
  avatarUrl?: string;
  demo?: boolean;
};

const addressOrder = [asc(addresses.position), asc(addresses.label)];

export async function findUserById(id: string): Promise<User | null> {
  // Both queries are keyed by the id we already have, so run them together.
  const [rows, addressRows] = await Promise.all([
    db.select().from(users).where(eq(users.id, id)).limit(1),
    db.select().from(addresses).where(eq(addresses.userId, id)).orderBy(...addressOrder),
  ]);
  const row = rows[0];
  return row ? mapUser(row, addressRows) : null;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const [row] = await db
    .select()
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1);
  if (!row) return null;
  const rows = await db.select().from(addresses).where(eq(addresses.userId, row.id)).orderBy(...addressOrder);
  return mapUser(row, rows);
}

export async function findUserByGoogleSub(sub: string): Promise<User | null> {
  const [row] = await db.select().from(users).where(eq(users.googleSub, sub)).limit(1);
  if (!row) return null;
  const rows = await db.select().from(addresses).where(eq(addresses.userId, row.id)).orderBy(...addressOrder);
  return mapUser(row, rows);
}

/** The signed-in visitor, without secrets. */
export async function getPublicUser(id: string): Promise<PublicUser | null> {
  const user = await findUserById(id);
  return user ? toPublic(user) : null;
}

export async function listUsers(): Promise<User[]> {
  const [userRows, addressRows] = await Promise.all([
    db.select().from(users).orderBy(asc(users.createdAt)),
    db.select().from(addresses).orderBy(...addressOrder),
  ]);
  const byUser = new Map<string, typeof addressRows>();
  for (const a of addressRows) {
    const list = byUser.get(a.userId);
    if (list) list.push(a);
    else byUser.set(a.userId, [a]);
  }
  return userRows.map((u) => mapUser(u, byUser.get(u.id) ?? []));
}

export async function createUser(input: NewUser): Promise<User> {
  const [row] = await db
    .insert(users)
    .values({
      id: input.id ?? newId("u"),
      name: input.name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone ?? "",
      role: input.role ?? "customer",
      passwordHash: input.passwordHash ?? "",
      googleSub: input.googleSub,
      avatarUrl: input.avatarUrl,
      demo: input.demo ?? false,
    })
    .returning();
  return mapUser(row, []);
}

export async function updateUserProfile(id: string, patch: { name: string; phone: string }): Promise<void> {
  await db
    .update(users)
    .set({ name: patch.name, phone: patch.phone })
    .where(eq(users.id, id));
}

/** Attach a Google account to an existing email account (the email is Google-verified). */
export async function linkGoogleAccount(id: string, sub: string, avatarUrl?: string): Promise<User | null> {
  const set: Partial<typeof users.$inferInsert> = { googleSub: sub };
  if (avatarUrl) set.avatarUrl = avatarUrl;
  const [row] = await db
    .update(users)
    .set(set)
    .where(eq(users.id, id))
    .returning();
  if (!row) return null;
  return findUserById(row.id);
}

/**
 * The owner emails in src/lib/owners.ts are always owner. Called on every
 * sign-in, sign-up and Google link, so it works whether the account existed or
 * was created just now.
 */
export async function ensureOwner(user: User): Promise<User> {
  if (user.role === "owner" || !isOwnerEmail(user.email)) return user;
  await db.update(users).set({ role: "owner" }).where(eq(users.id, user.id));
  return { ...user, role: "owner" };
}

/** Account → owner. Used by scripts/create-owner.ts, not by the website. */
export async function setUserRole(email: string, role: Role): Promise<User | null> {
  const [row] = await db
    .update(users)
    .set({ role })
    .where(eq(users.email, email.trim().toLowerCase()))
    .returning();
  if (!row) return null;
  return findUserById(row.id);
}

export async function userExists(email: string): Promise<boolean> {
  const [row] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, email.trim().toLowerCase()))
    .limit(1);
  return Boolean(row);
}

/* ------------------------------- Addresses ------------------------------- */

const MAX_ADDRESSES = 6;

async function orderedAddresses(tx: Tx, userId: string) {
  return tx.select().from(addresses).where(eq(addresses.userId, userId)).orderBy(...addressOrder);
}

async function writeAddresses(tx: Tx, userId: string, list: Address[]): Promise<void> {
  await tx.delete(addresses).where(eq(addresses.userId, userId));
  if (!list.length) return;
  await tx.insert(addresses).values(
    list.slice(0, MAX_ADDRESSES).map((a, i) => ({
      id: a.id,
      userId,
      label: a.label,
      line: a.line,
      landmark: a.landmark ?? null,
      lat: a.lat,
      lng: a.lng,
      position: i,
    })),
  );
}

/** Save an address, replacing one with the same label, newest first. */
export async function saveAddress(userId: string, address: Address): Promise<void> {
  await db.transaction(async (tx) => {
    const existing = await orderedAddresses(tx, userId);
    const mapped = existing.map((a) => ({
      id: a.id,
      label: a.label,
      line: a.line,
      landmark: a.landmark ?? undefined,
      lat: a.lat,
      lng: a.lng,
    }));
    const next = [address, ...mapped.filter((a) => a.label.toLowerCase() !== address.label.toLowerCase())];
    await writeAddresses(tx, userId, next);
  });
}

export async function deleteAddress(userId: string, addressId: string): Promise<void> {
  await db.delete(addresses).where(and(eq(addresses.userId, userId), eq(addresses.id, addressId)));
}

/** Keeps an address the customer just ordered to, unless it is already saved. */
export async function addAddressIfNew(tx: Tx, userId: string, address: Address): Promise<void> {
  const existing = await orderedAddresses(tx, userId);
  if (existing.some((a) => a.line === address.line)) return;
  const next = [
    { ...address, label: address.label || (existing.length ? "Other" : "Home") },
    ...existing.map((a) => ({
      id: a.id,
      label: a.label,
      line: a.line,
      landmark: a.landmark ?? undefined,
      lat: a.lat,
      lng: a.lng,
    })),
  ];
  await writeAddresses(tx, userId, next);
}
