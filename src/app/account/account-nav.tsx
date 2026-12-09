"use client";

import { motion } from "motion/react";
import { ArrowLeft, CalendarHeart, ChevronRight, House, LayoutGrid, LifeBuoy, LogOut, MapPin, MessagesSquare, Receipt, UserRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const links = [
  { href: "/account", label: "Overview", icon: LayoutGrid, tint: "bg-cream-100 text-ink", hint: "" },
  { href: "/account/orders", label: "Orders", icon: Receipt, tint: "bg-red-soft text-red", hint: "Track and reorder" },
  { href: "/account/bookings", label: "Events", icon: CalendarHeart, tint: "bg-gold-soft text-ink", hint: "Quotes and bookings" },
  { href: "/account/chats", label: "Chats", icon: MessagesSquare, tint: "bg-green text-cream", hint: "Talk to the events team" },
  { href: "/account/addresses", label: "Addresses", icon: MapPin, tint: "bg-red-soft text-red", hint: "Home, office, mum’s place" },
  { href: "/account/support", label: "Support", icon: LifeBuoy, tint: "bg-green-soft text-green", hint: "Your help requests" },
  { href: "/account/profile", label: "Profile", icon: UserRound, tint: "bg-cream-100 text-ink", hint: "Name and phone" },
];

function isOn(path: string, href: string) {
  return href === "/account" ? path === "/account" : path.startsWith(href);
}

function Badge({ n, on }: { n: number; on?: boolean }) {
  if (n <= 0) return null;
  return <span className={cn("relative grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.7rem] font-extrabold", on ? "bg-gold text-ink" : "bg-green text-cream")}>{n}</span>;
}

export function AccountNav({ chatUnread = 0, name, email, initials }: { chatUnread?: number; name: string; email: string; initials: string }) {
  const path = usePathname();
  const onOverview = path === "/account";
  const current = links.find((l) => l.href !== "/account" && isOn(path, l.href));

  return (
    <>
      {/* Phones, overview: who you are + everything as big rows. */}
      {onOverview && (
        <div className="lg:hidden">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-red text-lg font-extrabold text-white">{initials}</span>
            <div className="min-w-0">
              <p className="truncate font-extrabold">{name}</p>
              <p className="truncate text-sm text-muted">{email}</p>
            </div>
          </div>
          <nav aria-label="Account" className="card divide-y divide-line overflow-hidden">
            {links.slice(1).map((l) => (
              <Link key={l.href} href={l.href} className="flex items-center gap-3 px-4 py-3.5 active:bg-cream-100">
                <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", l.tint)}>
                  <l.icon className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">{l.label}</span>
                  <span className="block truncate text-xs text-muted">{l.hint}</span>
                </span>
                {l.href === "/account/chats" && <Badge n={chatUnread} />}
                <ChevronRight className="h-5 w-5 text-muted" />
              </Link>
            ))}
            <form action={signOut}>
              <button type="submit" className="flex w-full items-center gap-3 px-4 py-3.5 text-left font-extrabold text-red-700 active:bg-red-soft">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-red-soft text-red">
                  <LogOut className="h-5 w-5" />
                </span>
                Sign out
              </button>
            </form>
          </nav>
        </div>
      )}

      {/* Phones, inside a section: a slim way back. */}
      {!onOverview && (
        <Link href="/account" className="-mt-1 inline-flex h-10 items-center gap-2 rounded-full bg-white pl-2 pr-4 text-sm font-extrabold shadow-card lg:hidden">
          <span className="grid h-7 w-7 place-items-center rounded-full bg-cream-100">
            <ArrowLeft className="h-4 w-4" />
          </span>
          My account{current ? <span className="font-bold text-muted">· {current.label}</span> : null}
        </Link>
      )}

      {/* Desktop: the full list in the sidebar. */}
      <div className="hidden lg:block">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-red text-lg font-extrabold text-white">{initials}</span>
          <div className="min-w-0">
            <p className="truncate font-extrabold">{name}</p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
        </div>
        <nav aria-label="Account" className="flex flex-col gap-1">
          {links.map((l) => {
            const on = isOn(path, l.href);
            return (
              <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined} className={cn("relative flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-extrabold transition", on ? "text-cream" : "text-ink/75 hover:bg-cream-100 hover:text-ink")}>
                {on && <motion.span layoutId="acct-nav" className="absolute inset-0 rounded-2xl bg-green" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                <l.icon className="relative h-5 w-5" />
                <span className="relative">{l.label}</span>
                {l.href === "/account/chats" && (
                  <span className="relative ml-auto">
                    <Badge n={chatUnread} on={on} />
                  </span>
                )}
              </Link>
            );
          })}
          <form action={signOut} className="mt-4 border-t border-line pt-4">
            <button type="submit" className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-extrabold text-muted transition hover:bg-red-soft hover:text-red-700">
              <LogOut className="h-5 w-5" /> Sign out
            </button>
          </form>
          <Link href="/" className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-extrabold text-muted hover:text-ink">
            <House className="h-5 w-5" /> Back to shop
          </Link>
        </nav>
      </div>
    </>
  );
}
