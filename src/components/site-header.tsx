"use client";

import { AnimatePresence, motion, useMotionValueEvent, useScroll } from "motion/react";
import {
  CalendarDays,
  ChefHat,
  ChevronDown,
  CookingPot,
  House,
  Info,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu as MenuIcon,
  MessagesSquare,
  PackageSearch,
  PartyPopper,
  Receipt,
  Search,
  ShoppingBag,
  Sparkles,
  User,
  X,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { signOut } from "@/app/actions/auth";
import { ui, useCart } from "@/lib/client-store";
import { cn, initials } from "@/lib/utils";
import { LogoMark } from "./logo";
import { Money } from "./motion";
import { LocationPill, useCartTotals } from "./overlays";
import { useApp } from "./providers";

/* ----------------------------------------------------------------------------
 * Floating-pill navbar: no bar behind it, just white pills on the page. Links
 * sit in one centred pill and get a hand-drawn squiggle on hover; dropdowns
 * open as a cascade of separate pills. On phones a full-screen menu takes over.
 * ------------------------------------------------------------------------- */

type NavLink = { href: string; label: string; icon: LucideIcon; tint: string; hint?: string };

const CATERING: NavLink[] = [
  { href: "/catering/book", label: "Plan my event", icon: PartyPopper, tint: "bg-red text-white" },
  { href: "/catering#packages", label: "Packages & prices", icon: Sparkles, tint: "bg-gold text-ink" },
  { href: "/account/bookings", label: "My events", icon: CalendarDays, tint: "bg-green-soft text-green" },
  { href: "/account/chats", label: "Chat with the events team", icon: MessagesSquare, tint: "bg-green text-cream" },
];

function isActive(pathname: string, href: string) {
  const path = href.split("#")[0];
  return path === "/" ? pathname === "/" : pathname === path || pathname.startsWith(`${path}/`);
}

/** The hand-drawn wave over and under a hovered link. */
function Squiggle({ show, tone, className }: { show: boolean; tone: "gold" | "red"; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 48 6" preserveAspectRatio="none" className={cn("pointer-events-none absolute left-1/2 h-1.5 w-[62%] -translate-x-1/2 overflow-visible", tone === "gold" ? "text-gold" : "text-red", className)}>
      <motion.path
        d="M0 3 Q3 0 6 3 T12 3 T18 3 T24 3 T30 3 T36 3 T42 3 T48 3"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.25}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={false}
        animate={{ pathLength: show ? 1 : 0, opacity: show ? 1 : 0 }}
        transition={{ duration: show ? 0.35 : 0.2, ease: "easeOut" }}
      />
    </svg>
  );
}

function PillLink({ href, label, active }: { href: string; label: string; active: boolean }) {
  const [hover, setHover] = useState(false);
  const show = hover || active;
  const tone = active && !hover ? "red" : "gold";
  return (
    <Link
      href={href}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      aria-current={active ? "page" : undefined}
      className="relative inline-flex h-12 items-center whitespace-nowrap px-4 text-[0.95rem] font-bold text-ink xl:px-5"
    >
      <Squiggle show={show} tone={tone} className="top-1.5" />
      {label}
      <Squiggle show={show} tone={tone} className="bottom-1.5" />
    </Link>
  );
}

/** Opens on hover (mouse) or click/Enter (touch, keyboard). */
function useDropdown() {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const pathname = usePathname();
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    // Close after navigating.
    setLastPath(pathname);
    setOpen(false);
  }
  useEffect(() => {
    const onDoc = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("click", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDoc);
      document.removeEventListener("keydown", onKey);
      window.clearTimeout(timer.current);
    };
  }, []);
  const hoverProps = {
    onMouseEnter: () => {
      window.clearTimeout(timer.current);
      setOpen(true);
    },
    onMouseLeave: () => {
      timer.current = window.setTimeout(() => setOpen(false), 160);
    },
  };
  return { open, setOpen, wrap, hoverProps };
}

/** Dropdown items as a cascade of separate pills. */
function PillStack({ open, id, children }: { open: boolean; id: string; children: React.ReactNode[] }) {
  return (
    <AnimatePresence>
      {open && (
        <motion.ul
          id={id}
          className="absolute right-0 top-full z-50 flex flex-col items-end gap-2 pt-3"
          initial="hide"
          animate="show"
          exit="hide"
          variants={{ show: { transition: { staggerChildren: 0.045 } }, hide: { transition: { staggerChildren: 0.03, staggerDirection: -1 } } }}
        >
          {children.map((c, i) => (
            <motion.li key={i} variants={{ hide: { opacity: 0, y: -10, scale: 0.92 }, show: { opacity: 1, y: 0, scale: 1 } }} transition={{ type: "spring", stiffness: 520, damping: 30 }} className="origin-right">
              {c}
            </motion.li>
          ))}
        </motion.ul>
      )}
    </AnimatePresence>
  );
}

const stackItem =
  "flex h-12 items-center gap-2.5 whitespace-nowrap rounded-full bg-white pl-2 pr-5 text-[0.95rem] font-bold text-ink shadow-[0_6px_24px_-8px_rgb(28_23_18/0.25)] ring-1 ring-line/70 transition hover:-translate-x-0.5 hover:ring-2 hover:ring-gold";

function StackLink({ l, onClick }: { l: NavLink; onClick?: () => void }) {
  return (
    <Link href={l.href} onClick={onClick} className={stackItem}>
      <span className={cn("grid h-8 w-8 place-items-center rounded-full", l.tint)}>
        <l.icon className="h-4 w-4" />
      </span>
      {l.label}
    </Link>
  );
}

function Chevron({ open }: { open: boolean }) {
  return (
    <span className={cn("grid h-5 w-5 place-items-center rounded-full border-[1.5px] border-current transition-transform duration-300", open && "rotate-180")}>
      <ChevronDown className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

function CateringMenu({ active }: { active: boolean }) {
  const { open, setOpen, wrap, hoverProps } = useDropdown();
  const id = useId();
  const tone = active && !open ? "red" : "gold";
  return (
    <div ref={wrap} className="relative" {...hoverProps}>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen((o) => !o)} className="relative inline-flex h-12 items-center gap-1.5 whitespace-nowrap pl-4 pr-3 text-[0.95rem] font-bold text-ink xl:pl-5">
        <Squiggle show={open || active} tone={tone} className="top-1.5 !left-[calc(50%-0.75rem)] !w-[48%]" />
        Catering
        <Chevron open={open} />
        <Squiggle show={open || active} tone={tone} className="bottom-1.5 !left-[calc(50%-0.75rem)] !w-[48%]" />
      </button>
      <PillStack open={open} id={id}>
        {CATERING.map((l) => (
          <StackLink key={l.href} l={l} onClick={() => setOpen(false)} />
        ))}
      </PillStack>
    </div>
  );
}

function CartButton({ className }: { className?: string }) {
  const { bump } = useCart();
  const { count, subtotal } = useCartTotals();
  return (
    <button
      type="button"
      onClick={ui.openCart}
      aria-label={`Cart, ${count} item${count === 1 ? "" : "s"}`}
      className={cn("relative flex items-center justify-center gap-2 rounded-full bg-white px-3 font-extrabold text-ink transition hover:ring-2 hover:ring-gold active:scale-95", className)}
    >
      <motion.span key={bump} animate={bump ? { rotate: [0, -14, 10, -6, 0], scale: [1, 1.2, 1] } : {}} transition={{ duration: 0.5 }} className="text-green">
        <ShoppingBag className="h-5 w-5" />
      </motion.span>
      {count > 0 && (
        <span className="hidden pr-1 text-sm lg:inline">
          <Money kobo={subtotal} />
        </span>
      )}
      <AnimatePresence>
        {count > 0 && (
          <motion.span key={count} initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-red px-1 text-[0.7rem] text-white ring-2 ring-cream">
            {count}
          </motion.span>
        )}
      </AnimatePresence>
    </button>
  );
}

function accountLinks(role: "owner" | "customer"): NavLink[] {
  return role === "owner"
    ? [
        { href: "/admin", label: "Kitchen dashboard", icon: LayoutDashboard, tint: "bg-green text-cream" },
        { href: "/admin/chats", label: "Event chats", icon: MessagesSquare, tint: "bg-gold text-ink" },
        { href: "/admin/orders", label: "Live orders", icon: Receipt, tint: "bg-red-soft text-red" },
        { href: "/admin/bookings", label: "Bookings", icon: CalendarDays, tint: "bg-green-soft text-green" },
      ]
    : [
        { href: "/account", label: "My account", icon: User, tint: "bg-green text-cream" },
        { href: "/account/orders", label: "My orders", icon: Receipt, tint: "bg-red-soft text-red" },
        { href: "/account/chats", label: "Chats", icon: MessagesSquare, tint: "bg-gold text-ink" },
        { href: "/support", label: "Help & support", icon: LifeBuoy, tint: "bg-green-soft text-green" },
      ];
}

function AccountMenu({ float }: { float: string }) {
  const { viewer } = useApp();
  const { open, setOpen, wrap, hoverProps } = useDropdown();
  const id = useId();
  if (!viewer)
    return (
      <Link href="/sign-in" className={cn("flex h-12 items-center whitespace-nowrap rounded-full bg-white px-5 text-[0.95rem] font-bold transition hover:ring-2 hover:ring-gold", float)}>
        Sign in
      </Link>
    );
  return (
    <div ref={wrap} className="relative" {...hoverProps}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-controls={id}
        aria-label="Account menu"
        className={cn("flex h-12 items-center gap-2 rounded-full bg-white pl-1.5 pr-3 transition", open ? "ring-2 ring-gold" : "hover:ring-2 hover:ring-gold", float)}
      >
        <span className="grid h-9 w-9 place-items-center rounded-full bg-green text-sm font-extrabold text-cream">{initials(viewer.name) || <User className="h-4 w-4" />}</span>
        <Chevron open={open} />
      </button>
      <PillStack open={open} id={id}>
        {[
          <p key="me" className="max-w-64 truncate rounded-full bg-ink px-5 py-3 text-sm font-bold text-cream">
            {viewer.name}
          </p>,
          ...accountLinks(viewer.role).map((l) => <StackLink key={l.href} l={l} onClick={() => setOpen(false)} />),
          <form key="out" action={signOut}>
            <button type="submit" className={cn(stackItem, "text-red-700")}>
              <span className="grid h-8 w-8 place-items-center rounded-full bg-red-soft text-red">
                <LogOut className="h-4 w-4" />
              </span>
              Sign out
            </button>
          </form>,
        ]}
      </PillStack>
    </div>
  );
}

/* ------------------------------ Phone menu ------------------------------ */

function MobileMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const { viewer } = useApp();
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const rows: NavLink[] = [
    { href: "/", label: "Home", icon: House, tint: "bg-cream text-ink" },
    { href: "/menu", label: "Order food", icon: CookingPot, tint: "bg-red text-white" },
    { href: "/catering", label: "Event catering", icon: ChefHat, tint: "bg-gold text-ink", hint: "Weddings, assemblies, office lunches" },
    { href: "/catering/book", label: "Plan my event", icon: PartyPopper, tint: "bg-red-soft text-red" },
    ...(viewer
      ? viewer.role === "owner"
        ? [
            { href: "/admin", label: "Kitchen dashboard", icon: LayoutDashboard, tint: "bg-green-soft text-green" },
            { href: "/admin/chats", label: "Event chats", icon: MessagesSquare, tint: "bg-gold-soft text-ink" },
          ]
        : [
            { href: "/account/orders", label: "My orders", icon: Receipt, tint: "bg-green-soft text-green" },
            { href: "/account/chats", label: "Chats", icon: MessagesSquare, tint: "bg-gold-soft text-ink", hint: "Talk to the events team" },
            { href: "/account", label: "My account", icon: User, tint: "bg-cream text-ink" },
          ]
      : [{ href: "/track", label: "Track an order", icon: PackageSearch, tint: "bg-green-soft text-green" }]),
    { href: "/support", label: "Help & support", icon: LifeBuoy, tint: "bg-white text-green" },
    { href: "/about", label: "About us", icon: Info, tint: "bg-white/15 text-cream" },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
          initial={{ clipPath: "circle(0% at calc(100% - 2.75rem) 2.25rem)" }}
          animate={{ clipPath: "circle(150% at calc(100% - 2.75rem) 2.25rem)" }}
          exit={{ clipPath: "circle(0% at calc(100% - 2.75rem) 2.25rem)" }}
          transition={{ duration: 0.45, ease: [0.65, 0, 0.35, 1] }}
          className="fixed inset-0 z-[60] flex flex-col overflow-y-auto bg-[#10241c] text-cream lg:hidden"
        >
          <div className="wrap flex h-[var(--header-h)] shrink-0 items-center justify-between gap-3">
            <Link href="/" onClick={onClose} aria-label="Goodlicious home">
              <LogoMark className="h-11 w-11" />
            </Link>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  ui.openSearch();
                }}
                aria-label="Search the menu"
                className="grid h-11 w-11 place-items-center rounded-full bg-white/10"
              >
                <Search className="h-5 w-5" />
              </button>
              <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close menu" className="grid h-11 w-11 place-items-center rounded-full bg-white text-ink">
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>
          <motion.nav aria-label="Menu" className="wrap flex-1 pb-8" initial="hide" animate="show" variants={{ show: { transition: { staggerChildren: 0.035, delayChildren: 0.12 } } }}>
            <ul className="border-t border-white/10">
              {rows.map((r) => {
                const on = isActive(pathname, r.href) && !(r.href === "/catering" && pathname.startsWith("/catering/book"));
                return (
                  <motion.li key={r.href} variants={{ hide: { opacity: 0, x: -16 }, show: { opacity: 1, x: 0 } }} className="border-b border-white/10">
                    <Link href={r.href} onClick={onClose} aria-current={on ? "page" : undefined} className="flex items-center gap-4 py-4">
                      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full", r.tint)}>
                        <r.icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0">
                        <span className={cn("block text-[1.35rem] font-extrabold leading-tight", on ? "text-gold" : "text-cream")}>{r.label}</span>
                        {r.hint && <span className="block text-sm text-cream/55">{r.hint}</span>}
                      </span>
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
            <div className="mt-6">
              {viewer ? (
                <form action={signOut}>
                  <button type="submit" className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white/10 font-extrabold text-cream">
                    <LogOut className="h-4 w-4" /> Sign out ({viewer.name.split(" ")[0]})
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Link href="/sign-in" onClick={onClose} className="flex h-12 items-center justify-center rounded-full bg-white/10 font-extrabold">
                    Sign in
                  </Link>
                  <Link href="/sign-up" onClick={onClose} className="flex h-12 items-center justify-center rounded-full bg-gold font-extrabold text-ink">
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </motion.nav>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* -------------------------------- Header -------------------------------- */

export function SiteHeader() {
  const pathname = usePathname();
  const { announcement, accepting, viewer } = useApp();
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useMotionValueEvent(scrollY, "change", (y) => setScrolled(y > 8));
  if (pathname.startsWith("/admin")) return null;

  // Once the page scrolls under the pills, lift them a little so they stay readable.
  const float = scrolled ? "shadow-[0_8px_30px_-12px_rgb(28_23_18/0.3)] ring-1 ring-line/60" : "";

  return (
    <>
      {viewer?.role === "owner" && (
        <div className="bg-ink text-cream">
          <div className="wrap flex flex-wrap items-center justify-between gap-2 py-1.5 text-xs font-bold">
            <span className="flex items-center gap-1.5">
              <LayoutDashboard className="h-3.5 w-3.5" /> Customer view — you’re signed in as the kitchen.
            </span>
            <Link href="/admin" className="rounded-full bg-cream/15 px-2.5 py-1 transition hover:bg-cream/25">
              Back to dashboard
            </Link>
          </div>
        </div>
      )}
      {(announcement || !accepting) && (
        <div className="bg-red px-4 py-2 text-center text-sm font-bold text-white">{!accepting ? "The kitchen is closed for orders right now. You can still book catering." : announcement}</div>
      )}
      <header className="pointer-events-none sticky top-0 z-50">
        <div className="wrap flex h-[var(--header-h)] items-center gap-2 sm:gap-3">
          {/* Left: logo + where we're delivering */}
          <div className="pointer-events-auto flex min-w-0 items-center gap-2 sm:gap-3">
            <Link href="/" aria-label="Goodlicious home" className={cn("shrink-0 rounded-[0.85rem] transition hover:-rotate-6", float)}>
              <LogoMark className="h-11 w-11 lg:h-12 lg:w-12" />
            </Link>
            <LocationPill className={cn("h-11 max-w-[46vw] !shadow-none sm:max-w-none lg:h-12", float)} />
          </div>

          {/* Centre: the link pill */}
          <nav aria-label="Main" className={cn("pointer-events-auto mx-auto hidden items-center rounded-full bg-white px-2 transition-shadow lg:flex", float)}>
            <PillLink href="/menu" label="Order food" active={isActive(pathname, "/menu")} />
            <CateringMenu active={isActive(pathname, "/catering")} />
            <PillLink href="/track" label="Track order" active={isActive(pathname, "/track")} />
            <PillLink href="/support" label="Help" active={isActive(pathname, "/support")} />
          </nav>

          {/* Right: search, account, cart on desktop; cart + menu on phones */}
          <div className="pointer-events-auto ml-auto flex shrink-0 items-center gap-2 lg:ml-0">
            <button type="button" onClick={ui.openSearch} aria-label="Search the menu" className={cn("hidden h-12 w-12 place-items-center rounded-full bg-white transition hover:ring-2 hover:ring-gold lg:grid", float)}>
              <Search className="h-5 w-5" />
            </button>
            <div className="hidden lg:block">
              <AccountMenu float={float} />
            </div>
            <CartButton className={cn("h-11 min-w-11 lg:h-12 lg:min-w-12", float)} />
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
              className={cn("grid h-11 w-11 place-items-center rounded-full bg-green text-cream transition active:scale-95 lg:hidden", float)}
            >
              <MenuIcon className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>
      <MobileMenu open={menuOpen} onClose={closeMenu} />
    </>
  );
}

/* ------------------------- Mobile bottom tabs ------------------------ */

export function MobileTabBar() {
  const pathname = usePathname();
  const { viewer } = useApp();
  const { count, subtotal } = useCartTotals();
  // Hidden where a full-screen task (checkout, booking, a conversation) needs the space.
  if (pathname.startsWith("/admin") || pathname.startsWith("/checkout") || pathname.startsWith("/catering/book") || /^\/account\/chats\/./.test(pathname)) return null;
  const tabs = [
    { href: "/", label: "Home", icon: House },
    { href: "/menu", label: "Menu", icon: CookingPot },
    { href: "/catering", label: "Events", icon: ChefHat },
    viewer && viewer.role !== "owner" ? { href: "/account/chats", label: "Chats", icon: MessagesSquare } : { href: "/track", label: "Orders", icon: Receipt },
    { href: viewer ? (viewer.role === "owner" ? "/admin" : "/account") : "/sign-in", label: viewer ? "Account" : "Sign in", icon: User },
  ];
  const showCartBar = count > 0 && (pathname === "/" || pathname.startsWith("/menu"));
  return (
    <div className="lg:hidden">
      <div className="h-[calc(4.5rem+env(safe-area-inset-bottom))]" aria-hidden />
      <div className="fixed inset-x-0 bottom-0 z-40">
        <AnimatePresence>
          {showCartBar && (
            <motion.button
              type="button"
              onClick={ui.openCart}
              initial={{ y: 80, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 80, opacity: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 32 }}
              className="mx-3 mb-2 flex h-14 w-[calc(100%-1.5rem)] items-center justify-between rounded-full bg-red px-5 font-extrabold text-white shadow-pop"
            >
              <span className="flex items-center gap-2">
                <span className="grid h-7 min-w-7 place-items-center rounded-full bg-white/20 px-1.5 text-sm">{count}</span>
                View cart
              </span>
              <Money kobo={subtotal} />
            </motion.button>
          )}
        </AnimatePresence>
        <nav aria-label="Tabs" className="border-t border-line bg-cream/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
          <ul className="grid grid-cols-5">
            {tabs.map((t) => {
              const active = t.href === "/" ? pathname === "/" : pathname.startsWith(t.href) && !(t.href === "/account" && pathname.startsWith("/account/chats"));
              return (
                <li key={t.label}>
                  <Link href={t.href} className={cn("relative flex h-[4.25rem] flex-col items-center justify-center gap-1 text-[0.7rem] font-bold", active ? "text-red" : "text-muted")}>
                    {active && <motion.span layoutId="tab-dot" className="absolute top-0 h-1 w-8 rounded-b-full bg-red" />}
                    <t.icon className={cn("h-[1.35rem] w-[1.35rem] transition", active && "scale-110")} strokeWidth={active ? 2.5 : 2} />
                    {t.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </div>
  );
}
