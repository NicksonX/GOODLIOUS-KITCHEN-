import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { createUser, ensureOwner, findUserByEmail, findUserByGoogleSub, linkGoogleAccount } from "@/lib/db/repo/users";
import { emailWelcome } from "@/lib/email/notify";
import type { User } from "@/lib/db/types";

/**
 * "Continue with Google" (OpenID Connect, authorization code flow with PKCE).
 * Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET; without them the Google
 * button is hidden and visitors sign in with email instead.
 */

export const OAUTH_COOKIE = "gl_google";

export type GoogleHandshake = { state: string; nonce: string; verifier: string; next: string; exp: number };

export function googleConfig(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID ?? "";
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET ?? "";
  return clientId && clientSecret ? { clientId, clientSecret } : null;
}

/** The public address of the site, for the redirect URI Google sends people back to. */
export function siteOrigin(fallback: string): string {
  return (process.env.SITE_URL || fallback).replace(/\/$/, "");
}

export function newHandshake(next: string): GoogleHandshake {
  const rnd = () => randomBytes(32).toString("base64url");
  return { state: rnd(), nonce: rnd(), verifier: rnd(), next, exp: Date.now() + 10 * 60_000 };
}

export function authorizeUrl(h: GoogleHandshake, clientId: string, redirectUri: string): string {
  const challenge = createHash("sha256").update(h.verifier).digest("base64url");
  const q = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state: h.state,
    nonce: h.nonce,
    code_challenge: challenge,
    code_challenge_method: "S256",
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

export type GoogleProfile = { sub: string; email: string; name: string; picture?: string };

/**
 * Swap the code for tokens and check the ID token. It comes straight from
 * Google's token endpoint over TLS, so per OpenID Connect Core §3.1.3.7 we
 * check its claims (issuer, audience, expiry, nonce) rather than its signature.
 */
export async function exchangeCode(code: string, h: GoogleHandshake, redirectUri: string): Promise<GoogleProfile> {
  const c = googleConfig();
  if (!c) throw new Error("Google sign-in isn't set up.");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: c.clientId, client_secret: c.clientSecret, redirect_uri: redirectUri, grant_type: "authorization_code", code_verifier: h.verifier }),
    signal: AbortSignal.timeout(10_000),
  });
  const data = (await res.json().catch(() => ({}))) as { id_token?: string; error?: string };
  if (!res.ok || !data.id_token) throw new Error(data.error ?? `Google answered ${res.status}`);
  const claims = JSON.parse(Buffer.from(data.id_token.split(".")[1] ?? "", "base64url").toString("utf8")) as Record<string, unknown>;
  const now = Date.now() / 1000;
  if (claims.iss !== "https://accounts.google.com" && claims.iss !== "accounts.google.com") throw new Error("Wrong issuer");
  if (claims.aud !== c.clientId) throw new Error("Wrong audience");
  if (typeof claims.exp !== "number" || claims.exp < now) throw new Error("Expired");
  if (claims.nonce !== h.nonce) throw new Error("Nonce mismatch");
  if (claims.email_verified !== true || typeof claims.email !== "string") throw new Error("Google email isn't verified");
  return {
    sub: String(claims.sub),
    email: claims.email.toLowerCase(),
    name: typeof claims.name === "string" && claims.name.trim() ? claims.name.trim() : claims.email.split("@")[0],
    picture: typeof claims.picture === "string" ? claims.picture : undefined,
  };
}

/**
 * Find the account for a Google profile. Google has verified the email, so an
 * existing account with that email (created by the owner script, or by email
 * sign-up) is linked to this Google account rather than duplicated.
 */
export async function findOrCreateGoogleUser(p: GoogleProfile): Promise<{ user: User; created: boolean } | { error: string }> {
  const bySub = await findUserByGoogleSub(p.sub);
  if (bySub) return { user: await ensureOwner(bySub), created: false };

  const byEmail = await findUserByEmail(p.email);
  if (byEmail) {
    const user = await linkGoogleAccount(byEmail.id, p.sub, p.picture);
    if (!user) return { error: "That account could not be linked. Try again." };
    return { user: await ensureOwner(user), created: false };
  }

  const user = await createUser({
    name: p.name,
    email: p.email,
    phone: "",
    role: "customer",
    passwordHash: "",
    googleSub: p.sub,
    avatarUrl: p.picture,
  });
  const owner = await ensureOwner(user);
  await emailWelcome(owner.id);
  return { user: owner, created: true };
}
