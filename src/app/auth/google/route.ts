import { NextResponse, type NextRequest } from "next/server";
import { OAUTH_COOKIE, authorizeUrl, googleConfig, newHandshake, siteOrigin } from "@/lib/google-auth";
import { safeNext } from "@/lib/safe-next";
import { sealPayload } from "@/lib/session";

/** "Continue with Google": send the visitor to Google. Needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET. */
export async function GET(req: NextRequest) {
  const next = safeNext(req.nextUrl.searchParams.get("next"), "");
  const c = googleConfig();
  if (!c) return NextResponse.redirect(new URL("/sign-in?error=google_unconfigured", req.nextUrl.origin));
  const h = newHandshake(next);
  const res = NextResponse.redirect(authorizeUrl(h, c.clientId, `${siteOrigin(req.nextUrl.origin)}/auth/google/callback`));
  res.cookies.set(OAUTH_COOKIE, sealPayload(h), { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/auth/google", maxAge: 600 });
  return res;
}
