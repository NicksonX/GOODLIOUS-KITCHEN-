import { ChefHat, MessageCirclePlus } from "lucide-react";
import Link from "next/link";
import type { ChatStatus } from "@/lib/db/types";
import { cn, initials, timeAgo } from "@/lib/utils";

export type ChatListItem = {
  bookingRef: string;
  href: string;
  title: string;
  subtitle: string;
  preview: string;
  at: string;
  unread: number;
  status: ChatStatus | "none";
  avatar: "team" | string;
};

const STATUS_LABEL: Record<ChatListItem["status"], string> = {
  requested: "Waiting",
  active: "Active",
  closed: "Closed",
  none: "Start chat",
};

export function ChatList({
  items,
  activeRef,
  emptyText,
}: {
  items: ChatListItem[];
  activeRef?: string;
  emptyText: string;
}) {
  if (!items.length)
    return (
      <p className="px-4 py-10 text-center text-sm text-muted">{emptyText}</p>
    );
  return (
    <ul className="divide-y divide-line">
      {items.map((c) => {
        const on = c.bookingRef === activeRef;
        return (
          <li key={c.bookingRef}>
            <Link
              href={c.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "flex gap-3 px-4 py-3.5 transition",
                on ? "bg-green-soft/60" : "hover:bg-cream-100/70",
              )}
            >
              <span
                className={cn(
                  "relative grid h-12 w-12 shrink-0 place-items-center rounded-full font-extrabold",
                  c.avatar === "team"
                    ? "bg-green text-cream"
                    : "bg-red text-white",
                )}
              >
                {c.avatar === "team" ? (
                  <ChefHat className="h-5 w-5" />
                ) : (
                  initials(c.avatar)
                )}
                {c.status === "requested" && (
                  <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 animate-pulse rounded-full bg-gold ring-2 ring-white" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate font-extrabold">{c.title}</span>
                  <span
                    className={cn(
                      "shrink-0 text-[0.7rem]",
                      c.unread ? "font-extrabold text-green" : "text-muted",
                    )}
                  >
                    {c.status === "none" ? "" : timeAgo(c.at)}
                  </span>
                </span>
                <span className="block truncate text-xs text-muted">
                  {c.subtitle}
                </span>
                <span className="mt-0.5 flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "truncate text-sm",
                      c.unread ? "font-bold text-ink" : "text-muted",
                    )}
                  >
                    {c.status === "none" ? (
                      <span className="inline-flex items-center gap-1 font-bold text-green">
                        <MessageCirclePlus className="h-4 w-4" /> Ask the events
                        team
                      </span>
                    ) : (
                      c.preview
                    )}
                  </span>
                  {c.unread > 0 ? (
                    <span className="grid h-5 min-w-5 shrink-0 place-items-center rounded-full bg-green px-1.5 text-[0.7rem] font-extrabold text-cream">
                      {c.unread}
                    </span>
                  ) : (
                    c.status !== "none" && (
                      <span
                        className={cn(
                          "shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-extrabold",
                          c.status === "requested"
                            ? "bg-gold-soft text-ink"
                            : c.status === "active"
                              ? "bg-green-soft text-green"
                              : "bg-cream-100 text-muted",
                        )}
                      >
                        {STATUS_LABEL[c.status]}
                      </span>
                    )
                  )}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
