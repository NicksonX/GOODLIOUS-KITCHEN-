import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { SignUpForm } from "@/components/auth-forms";
import { GoogleButton } from "@/components/google-button";
import { googleConfig } from "@/lib/google-auth";
import { safeNext } from "@/lib/safe-next";
import { getUser } from "@/lib/session";

export const metadata: Metadata = { title: "Create an account" };

export default async function SignUpPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = safeNext((await searchParams).next, "") || undefined;
  if (await getUser()) redirect(next ?? "/account");
  const google = Boolean(googleConfig());
  return (
    <AuthShell photo="jollof-abuja" title={<>Join the <em className="text-red">table.</em></>} body="One account for ordering, tracking and booking events. It takes a minute.">
      {google && (
        <>
          <GoogleButton next={next} label="Sign up with Google" />
          <div className="my-6 flex items-center gap-3 text-sm text-muted">
            <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}
      <SignUpForm next={next} />
    </AuthShell>
  );
}
