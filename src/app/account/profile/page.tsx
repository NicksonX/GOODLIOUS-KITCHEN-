import type { Metadata } from "next";
import { PartyPopper } from "lucide-react";
import Link from "next/link";
import { safeNext } from "@/lib/safe-next";
import { requireUser } from "@/lib/session";
import { ProfileForm } from "./profile-form";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: { searchParams: Promise<{ welcome?: string; next?: string }> }) {
  const user = await requireUser("/account/profile");
  const sp = await searchParams;
  const welcome = sp.welcome === "google" && !user.phone;
  const next = welcome ? safeNext(sp.next, "/account") : undefined;
  return (
    <div className="max-w-xl">
      {welcome && (
        <div className="mb-6 flex gap-4 rounded-3xl bg-green p-5 text-cream">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-gold text-ink">
            <PartyPopper className="h-5 w-5" />
          </span>
          <div>
            <p className="text-lg font-extrabold">You’re in, {user.name.split(" ")[0]}!</p>
            <p className="mt-0.5 text-sm text-cream/80">One last thing: add your phone number so riders and our events team can reach you.</p>
            <Link href={next ?? "/account"} className="mt-2 inline-block text-sm font-bold text-gold underline underline-offset-4">
              Skip for now
            </Link>
          </div>
        </div>
      )}
      <h1 className="display text-4xl">Profile</h1>
      <p className="mt-2 text-muted">Signed in as {user.email}.</p>
      <div className="mt-6">
        <ProfileForm name={user.name} phone={user.phone} next={next} />
      </div>
    </div>
  );
}
