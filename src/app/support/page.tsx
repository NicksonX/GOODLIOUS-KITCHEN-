import type { Metadata } from "next";
import Link from "next/link";
import { StatusPill } from "@/components/ui";
import { site } from "@/config/site";
import { getUser } from "@/lib/session";
import { TICKET_STATUS } from "@/lib/status";
import { ticketsFor } from "@/lib/db/repo/tickets";
import { timeAgo, whatsappLink } from "@/lib/utils";
import { ContactCards, SupportHub } from "./support-hub";

export const metadata: Metadata = { title: "Help & support", description: "Track orders, fix problems, ask about catering. Chat, call, WhatsApp or send a request." };

export default async function SupportPage() {
  const user = await getUser();
  const tickets = user ? (await ticketsFor(user.id)).slice(0, 3) : [];
  return (
    <div className="wrap pb-20 pt-3 lg:pt-6">
      <SupportHub />
      {tickets.length > 0 && (
        <section className="mt-12">
          <div className="flex items-baseline justify-between">
            <h2 className="headline text-2xl">Your requests</h2>
            <Link href="/account/support" className="text-sm font-bold text-red hover:underline">
              See all
            </Link>
          </div>
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {tickets.map((t) => (
              <li key={t.ref}>
                <Link href={`/support/tickets/${t.ref}`} className="card block p-4 transition hover:shadow-lift">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-muted">{t.ref}</span>
                    <StatusPill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</StatusPill>
                  </div>
                  <p className="mt-2 line-clamp-1 font-extrabold">{t.subject}</p>
                  <p className="text-sm text-muted">Updated {timeAgo(t.updatedAt)}</p>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-12">
        <h2 className="headline text-2xl">Still need a hand?</h2>
        <div className="mt-4">
          <ContactCards phone={site.phone} phoneHref={site.phoneHref} whatsappHref={whatsappLink(site.whatsapp, "Hi Goodlicious, I need help with…")} email={site.email} hours={site.hours} />
        </div>
      </section>
    </div>
  );
}
