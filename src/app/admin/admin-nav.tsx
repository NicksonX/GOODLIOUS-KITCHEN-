"use client";

import { AnimatePresence, motion } from "motion/react";
import { CalendarHeart, ChefHat, ExternalLink, LayoutDashboard, LifeBuoy, LogOut, Mail, Menu, MessagesSquare, Receipt, Settings, Users, UtensilsCrossed } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { LogoMark } from "@/components/logo";
import { cn } from "@/lib/utils";

type Counts = { orders: number; bookings: number; tickets: number; chats: number };

const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, count: null },
  { href: "/admin/orders", label: "Orders", icon: Receipt, count: "orders" },
  { href: "/admin/bookings", label: "Events", icon: CalendarHeart, count: "bookings" },
  { href: "/admin/chats", label: "Chats", icon: MessagesSquare, count: "chats" },
  { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed, count: null },
  { href: "/admin/support", label: "Support", icon: LifeBuoy, count: "tickets" },
  { href: "/admin/customers", label: "Customers", icon: Users, count: null },
  { href: "/admin/emails", label: "Emails", icon: Mail, count: null },
  { href: "/admin/settings", label: "Settings", icon: Settings, count: null },
] as const;

function NavLinks({ counts }: { counts: Counts }) {
  const path = usePathname();
  return (
    <>
      {links.map((l) => {
        const on = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
        const n = l.count ? counts[l.count] : 0;
        return (
          <Link key={l.href} href={l.href} className={cn("relative flex shrink-0 items-center gap-3 rounded-2xl text-sm font-extrabold transition", "px-4 py-3", on ? "text-ink" : "text-cream/75 hover:bg-white/5 hover:text-cream")}>
            {on && <motion.span layoutId="adm-nav" className="absolute inset-0 rounded-2xl bg-cream" transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
            <l.icon className="relative h-5 w-5" />
            <span className="relative">{l.label}</span>
            {n > 0 && <span className={cn("relative ml-auto grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.7rem]", on ? "bg-red text-white" : "bg-gold text-ink")}>{n}</span>}
          </Link>
        );
      })}
    </>
  );
}

export function AdminSidebar({ counts, name }: { counts: Counts; name: string }) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col bg-green p-4 text-cream lg:flex">
      <Link href="/admin" className="mb-6 flex items-center gap-3 px-2 py-2">
        <LogoMark className="h-10 w-10" />
        <span>
          <span className="block font-extrabold leading-tight">Goodlicious</span>
          <span className="flex items-center gap-1 text-xs text-cream/60">
            <ChefHat className="h-3 w-3" /> Kitchen dashboard
          </span>
        </span>
      </Link>
      <nav aria-label="Dashboard" className="flex flex-col gap-1">
        <NavLinks counts={counts} />
      </nav>
      <div className="mt-auto space-y-1 border-t border-white/10 pt-4">
        <Link href="/" target="_blank" className="flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-cream/75 hover:bg-white/5 hover:text-cream">
          <ExternalLink className="h-5 w-5" /> Customer view
        </Link>
        <form action={signOut}>
          <button type="submit" className="flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-cream/75 hover:bg-white/5 hover:text-cream">
            <LogOut className="h-5 w-5" /> Sign out ({name.split(" ")[0]})
          </button>
        </form>
      </div>
    </aside>
  );
}

const TAB_HREFS = ["/admin", "/admin/orders", "/admin/bookings", "/admin/chats"];

function titleFor(path: string): string {
  const hit = [...links].reverse().find((l) => (l.href === "/admin" ? path === "/admin" : path.startsWith(l.href)));
  return hit?.label ?? "Kitchen";
}

/** Phones: slim top bar + app-style bottom tabs, with the rest in a "More" sheet. */
export function AdminTopbar({ counts, name }: { counts: Counts; name: string }) {
  const path = usePathname();
  const [more, setMore] = useState(false);
  const [lastPath, setLastPath] = useState(path);
  if (lastPath !== path) {
    setLastPath(path);
    setMore(false);
  }
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [more]);
  const tabs = links.filter((l) => TAB_HREFS.includes(l.href));
  const rest = links.filter((l) => !TAB_HREFS.includes(l.href));
  const restCount = rest.reduce((n, l) => n + (l.count ? counts[l.count] : 0), 0);
  const moreActive = rest.some((l) => path.startsWith(l.href));

  return (
    <>
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between gap-3 bg-green px-4 text-cream lg:hidden">
        <Link href="/admin" className="flex min-w-0 items-center gap-2.5">
          <LogoMark className="h-8 w-8 shrink-0" />
          <span className="truncate text-lg font-extrabold">{titleFor(path)}</span>
        </Link>
        <Link href="/" className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-bold text-cream/90">
          <ExternalLink className="h-3.5 w-3.5" /> Shop
        </Link>
      </header>

      <nav aria-label="Dashboard" className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-green pb-[env(safe-area-inset-bottom)] text-cream lg:hidden">
        <ul className="grid grid-cols-5">
          {tabs.map((l) => {
            const on = l.href === "/admin" ? path === "/admin" : path.startsWith(l.href);
            const n = l.count ? counts[l.count] : 0;
            return (
              <li key={l.href}>
                <Link href={l.href} aria-current={on ? "page" : undefined} className={cn("relative flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-bold", on ? "text-gold" : "text-cream/65")}>
                  {on && <motion.span layoutId="adm-tab" className="absolute top-0 h-1 w-8 rounded-b-full bg-gold" />}
                  <span className="relative">
                    <l.icon className="h-[1.35rem] w-[1.35rem]" strokeWidth={on ? 2.5 : 2} />
                    {n > 0 && <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[0.6rem] text-white">{n}</span>}
                  </span>
                  {l.label}
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={() => setMore(true)} aria-expanded={more} className={cn("relative flex h-16 w-full flex-col items-center justify-center gap-1 text-[0.7rem] font-bold", moreActive ? "text-gold" : "text-cream/65")}>
              {moreActive && <span className="absolute top-0 h-1 w-8 rounded-b-full bg-gold" />}
              <span className="relative">
                <Menu className="h-[1.35rem] w-[1.35rem]" />
                {restCount > 0 && <span className="absolute -right-2.5 -top-1.5 grid h-4 min-w-4 place-items-center rounded-full bg-red px-1 text-[0.6rem] text-white">{restCount}</span>}
              </span>
              More
            </button>
          </li>
        </ul>
      </nav>

      <AnimatePresence>
        {more && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="More">
            <motion.button type="button" aria-label="Close" onClick={() => setMore(false)} className="absolute inset-0 bg-ink/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div
              className="absolute inset-x-0 bottom-0 rounded-t-[2rem] bg-cream p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]"
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", stiffness: 420, damping: 38 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.6 }}
              onDragEnd={(_, i) => (i.offset.y > 80 || i.velocity.y > 400) && setMore(false)}
            >
              <span className="mx-auto mb-4 block h-1.5 w-12 rounded-full bg-ink/15" />
              <div className="grid grid-cols-2 gap-2">
                {rest.map((l) => {
                  const on = path.startsWith(l.href);
                  const n = l.count ? counts[l.count] : 0;
                  return (
                    <Link key={l.href} href={l.href} className={cn("relative flex items-center gap-3 rounded-2xl p-4 font-extrabold", on ? "bg-green text-cream" : "bg-white text-ink shadow-card")}>
                      <l.icon className="h-5 w-5" />
                      {l.label}
                      {n > 0 && <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-gold px-1.5 text-[0.7rem] text-ink">{n}</span>}
                    </Link>
                  );
                })}
              </div>
              <form action={signOut} className="mt-3">
                <button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-red-soft font-extrabold text-red-700">
                  <LogOut className="h-4 w-4" /> Sign out ({name.split(" ")[0]})
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
