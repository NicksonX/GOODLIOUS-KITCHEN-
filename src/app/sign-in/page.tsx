import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { SignInForm } from "@/components/auth-forms";
import { GoogleButton } from "@/components/google-button";
import { googleConfig } from "@/lib/google-auth";
import { safeNext } from "@/lib/safe-next";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Sign in" };

const ERRORS: Record<string, string> = {
  google_cancelled: "Google sign-in was cancelled. Try again whenever you’re ready.",
  google_expired: "That took a little too long. Tap “Continue with Google” again.",
  google_failed: "We couldn’t sign you in with Google. Try again, or use your email.",
  google_unconfigured: "Google sign-in isn’t connected yet. Use your email, or ask the kitchen to finish setup.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const sp = await searchParams;
  const next = safeNext(sp.next, "") || undefined;
  const user = await getUser();
  if (user) redirect(next ?? (user.role === "owner" ? "/admin" : "/account"));
  const error = sp.error ? ERRORS[sp.error] : undefined;
  const google = Boolean(googleConfig());
  return (
    <AuthShell title={<>Welcome <em className="text-red">back.</em></>} body="Sign in to see your orders, bookings, chats and saved addresses.">
      {error && (
        <p role="alert" className="mb-5 rounded-2xl bg-red-soft px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      {google && (
        <>
          <GoogleButton next={next} />
          <div className="my-6 flex items-center gap-3 text-sm text-muted">
            <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}
      <SignInForm next={next} />
    </AuthShell>
  );
}
