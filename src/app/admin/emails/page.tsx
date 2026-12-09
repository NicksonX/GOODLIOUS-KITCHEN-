import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Clock, Inbox, Mail } from "lucide-react";
import { StatusPill } from "@/components/ui";
import { emailConfigured } from "@/lib/email/send";
import { ownerRead } from "@/lib/db/repo/admin";
import { cn, timeAgo } from "@/lib/utils";
import { sampleEmails } from "./samples";
import { EmailActions } from "./email-actions";

export const metadata: Metadata = { title: "Emails" };

const STATUS = {
  sent: { label: "Sent", tone: "good", icon: CheckCircle2 },
  queued: { label: "Sending", tone: "waiting", icon: Clock },
  failed: { label: "Failed", tone: "stopped", icon: CircleAlert },
  logged: { label: "Not sent", tone: "neutral", icon: Inbox },
} as const;

export default async function AdminEmailsPage({ searchParams }: { searchParams: Promise<{ id?: string; sample?: string }> }) {
  const { id, sample } = await searchParams;
  const db = await ownerRead();
  const samples = sampleEmails(db);
  const sent = db.outbox;
  const pickedSample = sample ? samples.find((s) => s.template === sample) : null;
  const picked = pickedSample ? null : (sent.find((e) => e.id === id) ?? (sample ? null : sent[0]));
  const view = pickedSample ?? picked ?? samples[0];
  const live = emailConfigured();

  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Emails</h1>
      <p className="mt-1 max-w-2xl text-muted">
        Every email customers get: welcome, order receipts, rider updates, quotes and replies.{" "}
        {live ? "Emails are being sent." : "No email service is connected yet, so emails are kept here and not sent."}
      </p>
      {!live && (
        <p className="mt-4 max-w-2xl rounded-2xl bg-gold-soft px-4 py-3 text-sm">
          <strong>To send real emails:</strong> create a free account at resend.com, verify your domain, then add <code className="rounded bg-white px-1">RESEND_API_KEY</code> and{" "}
          <code className="rounded bg-white px-1">EMAIL_FROM</code> (for example <code className="rounded bg-white px-1">Goodlicious &lt;orders@yourdomain.com&gt;</code>) to the server settings and restart.
        </p>
      )}

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <h2 className="font-extrabold">Sent to customers</h2>
              <span className="text-sm text-muted">{sent.length}</span>
            </div>
            {sent.length === 0 ? (
              <p className="px-4 py-6 text-sm text-muted">Nothing yet. Emails show up here as customers sign up, order and book.</p>
            ) : (
              <ul className="max-h-[28rem] divide-y divide-line overflow-y-auto">
                {sent.map((e) => {
                  const st = STATUS[e.status];
                  return (
                    <li key={e.id}>
                      <Link href={`/admin/emails?id=${e.id}`} scroll={false} className={cn("block px-4 py-3 transition hover:bg-cream-100/60", picked?.id === e.id && "bg-cream-100")}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="min-w-0 truncate text-sm font-extrabold">{e.subject}</p>
                          <StatusPill tone={st.tone}>{st.label}</StatusPill>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {e.to} · {timeAgo(e.createdAt)}
                        </p>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="border-b border-line px-4 py-3">
              <h2 className="font-extrabold">All email designs</h2>
              <p className="text-xs text-muted">Previews filled in with your latest orders, bookings and tickets.</p>
            </div>
            <ul className="divide-y divide-line">
              {samples.map((s) => (
                <li key={s.template}>
                  <Link href={`/admin/emails?sample=${s.template}`} scroll={false} className={cn("flex items-center gap-3 px-4 py-2.5 text-sm transition hover:bg-cream-100/60", pickedSample?.template === s.template && "bg-cream-100")}>
                    <Mail className="h-4 w-4 shrink-0 text-red" />
                    <span className="min-w-0 flex-1 truncate font-bold">{s.label}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className="card min-w-0 overflow-hidden" data-email-preview>
          {view ? (
            <>
              <div className="border-b border-line px-4 py-3 sm:px-5">
                <p className="text-xs font-bold text-muted">{pickedSample ? "Preview" : picked ? `To ${picked.name ? `${picked.name} <${picked.to}>` : picked.to}` : "Preview"}</p>
                <p className="mt-0.5 font-extrabold">{view.subject}</p>
                <p className="mt-0.5 line-clamp-1 text-sm text-muted">{view.preheader}</p>
                {picked && (picked.status === "failed" || picked.error) && <p className="mt-2 rounded-xl bg-red-soft px-3 py-2 text-sm font-semibold text-red-700">{picked.error}</p>}
                {picked && <EmailActions id={picked.id} canResend={live && picked.status === "failed"} />}
              </div>
              <iframe title="Email preview" srcDoc={view.html} sandbox="allow-same-origin" className="h-[75vh] w-full bg-cream" />
            </>
          ) : (
            <div className="px-5 py-16 text-center">
              <p className="font-extrabold">No emails yet</p>
              <p className="mt-1 text-sm text-muted">When a customer signs up or orders, the email appears here (and in its inbox once Resend is connected).</p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
