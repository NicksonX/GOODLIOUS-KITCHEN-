import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_COOKIE, exchangeCode, findOrCreateGoogleUser, siteOrigin, type GoogleHandshake } from "@/lib/google-auth";
import { openPayload, startSession } from "@/lib/session";

/** Google sends people back here with a one-time code. */
export async function GET(req: NextRequest) {
  const origin = req.nextUrl.origin;
  const fail = (reason: string) => {
    const r = NextResponse.redirect(new URL(`/sign-in?error=${reason}`, origin));
    r.cookies.delete({ name: OAUTH_COOKIE, path: "/auth/google" });
    return r;
  };
  const p = req.nextUrl.searchParams;
  if (p.get("error")) return fail("google_cancelled");
  const h = openPayload<GoogleHandshake>(req.cookies.get(OAUTH_COOKIE)?.value);
  const code = p.get("code");
  if (!h || h.exp < Date.now() || !code || p.get("state") !== h.state) return fail("google_expired");

  try {
    const profile = await exchangeCode(code, h, `${siteOrigin(origin)}/auth/google/callback`);
    const found = await findOrCreateGoogleUser(profile);
    if ("error" in found) return fail("google_failed");
    await startSession(found.user.id);
    const dest = found.created && !found.user.phone ? `/account/profile?welcome=google${h.next ? `&next=${encodeURIComponent(h.next)}` : ""}` : h.next || (found.user.role === "owner" ? "/admin" : "/account");
    const res = NextResponse.redirect(new URL(dest, origin));
    res.cookies.delete({ name: OAUTH_COOKIE, path: "/auth/google" });
    return res;
  } catch (e) {
    console.error("Google sign-in failed:", (e as Error).message);
    return fail("google_failed");
  }
}
