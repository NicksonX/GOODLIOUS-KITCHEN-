import type { Metadata } from "next";
import Link from "next/link";
import { StatusPill } from "@/components/ui";
import { TICKET_STATUS, TOPICS } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import type { TicketStatus } from "@/lib/db/types";
import { cn, timeAgo } from "@/lib/utils";

export const metadata: Metadata = { title: "Support" };

export default async function AdminSupportPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "open" } = await searchParams;
  const all = (await ownerRead()).tickets.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const list = status === "all" ? all : all.filter((t) => t.status === status);
  return (
    <div>
      <h1 className="display text-4xl sm:text-5xl">Support inbox</h1>
      <p className="mt-1 text-muted">Requests from the help centre and the chat. Customers see your replies on their request page.</p>
      <nav className="mt-6 flex gap-2">
        {(["open", "waiting", "resolved", "all"] as const).map((s) => (
          <Link key={s} href={`/admin/support?status=${s}`} className={cn("rounded-full px-4 py-2 text-sm font-bold transition", status === s ? "bg-ink text-cream" : "bg-white shadow-card")}>
            {s === "all" ? "All" : TICKET_STATUS[s as TicketStatus].label} <span className="opacity-60">{s === "all" ? all.length : all.filter((t) => t.status === s).length}</span>
          </Link>
        ))}
      </nav>
      <ul className="card mt-4 divide-y divide-line overflow-hidden">
        {list.map((t) => {
          const last = t.messages[t.messages.length - 1];
          return (
            <li key={t.ref}>
              <Link href={`/admin/support/${t.ref}`} className="flex items-start gap-4 px-5 py-4 transition hover:bg-cream-100/50">
                <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", t.status === "open" ? "bg-red" : "bg-transparent")} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-extrabold">{t.subject}</p>
                    <StatusPill tone={TICKET_STATUS[t.status].tone}>{TICKET_STATUS[t.status].label}</StatusPill>
                  </div>
                  <p className="mt-0.5 line-clamp-1 text-sm text-muted">
                    {last.from === "agent" ? "You: " : ""}
                    {last.body}
                  </p>
                  <p className="mt-1 text-xs text-muted">
                    {t.name} · {TOPICS[t.topic]}
                    {t.orderRef ? ` · ${t.orderRef}` : ""} · {t.ref}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted">{timeAgo(t.updatedAt)}</span>
              </Link>
            </li>
          );
        })}
        {list.length === 0 && <li className="px-5 py-10 text-center text-muted">Nothing here.</li>}
      </ul>
    </div>
  );
}
