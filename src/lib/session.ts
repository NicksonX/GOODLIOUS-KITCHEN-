import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";
import { redirect } from "next/navigation";
import { getPublicUser } from "@/lib/db/repo/users";
import type { PublicUser } from "@/lib/db/types";

/**
 * Signed-cookie sessions. The cookie holds the user id and an expiry, signed
 * with SESSION_SECRET so it can't be forged or edited. Auth is our own: users
 * live in our `users` table, not Supabase Auth.
 */

const COOKIE = "gl_session";
const MAX_AGE = 60 * 60 * 24 * 30; // 30 days

function secret(): string {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 16) return s;
  if (process.env.NODE_ENV === "production") throw new Error("Set SESSION_SECRET (at least 16 characters) in production.");
  return "goodlicious-dev-only-secret-change-me";
}

function sign(value: string): string {
  return createHmac("sha256", secret()).update(value).digest("base64url");
}

/** Sign a small JSON payload for short-lived cookies (e.g. the Google sign-in handshake). */
export function sealPayload(data: object): string {
  const body = Buffer.from(JSON.stringify(data)).toString("base64url");
  return `${body}.${sign(body)}`;
}

export function openPayload<T>(token: string | undefined): T | null {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const a = Buffer.from(sig);
  const b = Buffer.from(sign(body));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    return JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
  } catch {
    return null;
  }
}

export async function startSession(userId: string) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const value = `${userId}.${exp}`;
  const jar = await cookies();
  jar.set(COOKIE, `${value}.${sign(value)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
}

export const getUser = cache(async (): Promise<PublicUser | null> => {
  const jar = await cookies();
  const raw = jar.get(COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 3) return null;
  const [userId, exp, sig] = parts;
  const expected = sign(`${userId}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  return getPublicUser(userId);
});

export async function requireUser(next = "/account"): Promise<PublicUser> {
  const user = await getUser();
  if (!user) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  return user;
}

/** Owner check on the server. Use at the top of every admin page and action. */
export async function requireOwner(): Promise<PublicUser> {
  const user = await getUser();
  if (!user) redirect("/sign-in?next=/admin");
  if (user.role !== "owner") redirect("/account?denied=admin");
  return user;
}

/* Guests can follow orders they placed on this device. */
const GUEST = "gl_guest_refs";

export async function rememberGuestRef(ref: string) {
  const jar = await cookies();
  const refs = new Set((jar.get(GUEST)?.value ?? "").split(",").filter(Boolean));
  refs.add(ref);
  const value = [...refs].slice(-20).join(",");
  jar.set(GUEST, `${value}.${sign(value)}`, { httpOnly: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 60, secure: process.env.NODE_ENV === "production" });
}

export async function guestRefs(): Promise<string[]> {
  const jar = await cookies();
  const raw = jar.get(GUEST)?.value;
  if (!raw) return [];
  const i = raw.lastIndexOf(".");
  const value = raw.slice(0, i);
  if (sign(value) !== raw.slice(i + 1)) return [];
  return value.split(",").filter(Boolean);
}
