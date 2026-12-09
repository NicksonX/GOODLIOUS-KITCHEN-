"use client";

import { LayoutGroup, motion } from "motion/react";
import { ArrowRight, Bike, Clock, LoaderCircle, Store, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { setOrderStatus } from "@/app/actions/admin";
import { StatusPill } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { nextOrderStatus, ORDER_STATUS } from "@/lib/status";
import type { Order, OrderStatus } from "@/lib/db/types";
import { cn, timeAgo } from "@/lib/utils";

const columns: Array<{ id: string; title: string; statuses: OrderStatus[]; tint: string }> = [
  { id: "new", title: "New", statuses: ["placed"], tint: "bg-red" },
  { id: "confirmed", title: "Confirmed", statuses: ["confirmed"], tint: "bg-gold" },
  { id: "cooking", title: "Cooking", statuses: ["preparing"], tint: "bg-gold" },
  { id: "out", title: "Out / ready", statuses: ["on_the_way", "ready"], tint: "bg-green-500" },
  { id: "done", title: "Done today", statuses: ["delivered", "cancelled"], tint: "bg-ink/30" },
];

const verb: Partial<Record<OrderStatus, string>> = { confirmed: "Confirm", preparing: "Start cooking", on_the_way: "Send rider", ready: "Mark ready", delivered: "Mark delivered" };

export function OrderBoard({ orders: initial }: { orders: Order[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [, start] = useTransition();
  const [filter, setFilter] = useState<"all" | "delivery" | "pickup">("all");
  // Phones show one column at a time: start on the first one with work in it.
  const [col, setCol] = useState(() => columns.find((c) => c.id !== "done" && initial.some((o) => c.statuses.includes(o.status)))?.id ?? "new");

  const [seen, setSeen] = useState(initial);
  if (seen !== initial) {
    setSeen(initial);
    setOrders(initial);
  }
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(t);
  }, [router]);

  function move(o: Order, to: OrderStatus) {
    setBusy(o.ref);
    setOrders((list) => list.map((x) => (x.ref === o.ref ? { ...x, status: to } : x)));
    start(async () => {
      await setOrderStatus(o.ref, to);
      setBusy(null);
      router.refresh();
    });
  }

  const shown = orders.filter((o) => filter === "all" || o.fulfilment === filter);
  const countFor = (c: (typeof columns)[number]) => shown.filter((o) => c.statuses.includes(o.status)).length;

  return (
    <>
      <div className="mb-4 flex gap-2">
        {(["all", "delivery", "pickup"] as const).map((f) => (
          <button key={f} type="button" onClick={() => setFilter(f)} className={cn("rounded-full px-4 py-2 text-sm font-bold capitalize transition", filter === f ? "bg-ink text-cream" : "bg-white shadow-card hover:shadow-lift")}>
            {f}
          </button>
        ))}
      </div>
      {/* Phones: pick a stage instead of scrolling a wide board sideways. */}
      <div role="tablist" aria-label="Order stage" className="no-scrollbar -mx-4 mb-3 flex gap-2 overflow-x-auto px-4 sm:-mx-6 sm:px-6 lg:hidden">
        {columns.map((c) => {
          const n = countFor(c);
          const on = col === c.id;
          return (
            <button key={c.id} type="button" role="tab" aria-selected={on} onClick={() => setCol(c.id)} className={cn("flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-sm font-extrabold transition", on ? "bg-green text-cream" : "bg-white text-ink shadow-card")}>
              <span className={cn("h-2 w-2 rounded-full", c.tint)} />
              {c.title}
              <span className={cn("grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.7rem]", on ? "bg-white/15" : n > 0 && c.id === "new" ? "bg-red text-white" : "bg-cream-100")}>{n}</span>
            </button>
          );
        })}
      </div>
      <LayoutGroup>
        <div className="no-scrollbar flex flex-col gap-4 lg:snap-x lg:flex-row lg:overflow-x-auto lg:pb-4 2xl:grid 2xl:grid-cols-5">
          {columns.map((c) => {
            const list = shown.filter((o) => c.statuses.includes(o.status));
            return (
              <section key={c.id} className={cn("flex-col rounded-[1.5rem] bg-cream-200/50 p-3 lg:flex lg:w-[19rem] lg:shrink-0 lg:snap-start 2xl:w-auto", col === c.id ? "flex" : "hidden")}>
                <h2 className="mb-3 hidden items-center gap-2 px-1 text-sm font-extrabold lg:flex">
                  <span className={cn("h-2.5 w-2.5 rounded-full", c.tint)} />
                  {c.title}
                  <span className="ml-auto rounded-full bg-white px-2 py-0.5 text-xs">{list.length}</span>
                </h2>
                <div className="flex min-h-24 flex-1 flex-col gap-2.5">
                  {list.map((o) => {
                    const next = nextOrderStatus(o.status, o.fulfilment);
                    return (
                      <motion.article key={o.ref} layoutId={o.ref} layout transition={{ type: "spring", stiffness: 300, damping: 30 }} className={cn("rounded-2xl bg-white p-3.5 shadow-card", o.status === "cancelled" && "opacity-60")}>
                        <div className="flex items-center justify-between gap-2">
                          <Link href={`/admin/orders/${o.ref}`} className="font-extrabold hover:text-red">
                            {o.ref}
                          </Link>
                          <span className="flex items-center gap-1 text-xs text-muted">
                            <Clock className="h-3.5 w-3.5" /> {timeAgo(o.createdAt)}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-sm font-bold">
                          {o.fulfilment === "delivery" ? <Bike className="h-4 w-4 text-muted" /> : <Store className="h-4 w-4 text-muted" />}
                          {o.contact.name}
                        </p>
                        <ul className="mt-2 space-y-0.5 text-xs text-muted">
                          {o.lines.slice(0, 3).map((l, i) => (
                            <li key={i} className="truncate">
                              {l.qty}× {l.name}
                            </li>
                          ))}
                          {o.lines.length > 3 && <li>+{o.lines.length - 3} more</li>}
                        </ul>
                        <div className="mt-2.5 flex items-center justify-between">
                          <span className="text-sm font-extrabold">{formatNaira(o.totalKobo)}</span>
                          <StatusPill tone={o.paid ? "good" : "waiting"}>{o.paid ? "Paid" : o.payment === "bachs" ? "Awaiting payment" : o.payment === "transfer" ? "Awaiting transfer" : "Pay on delivery"}</StatusPill>
                        </div>
                        {o.scheduledFor && <p className="mt-2 rounded-lg bg-gold-soft/60 px-2 py-1 text-xs font-bold">Scheduled {new Date(o.scheduledFor).toLocaleString("en-NG", { weekday: "short", hour: "numeric", minute: "2-digit" })}</p>}
                        {next && (
                          <div className="mt-3 flex gap-2">
                            <button type="button" disabled={busy === o.ref} onClick={() => move(o, next)} className={cn("flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full text-sm font-extrabold text-white transition", o.status === "placed" ? "bg-red hover:bg-red-700" : "bg-green hover:bg-green-600")}>
                              {busy === o.ref ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <>{verb[next]} <ArrowRight className="h-4 w-4" /></>}
                            </button>
                            {o.status === "placed" && (
                              <button type="button" aria-label={`Cancel ${o.ref}`} onClick={() => confirm(`Cancel ${o.ref}?`) && move(o, "cancelled")} className="grid h-9 w-9 place-items-center rounded-full bg-cream-100 text-muted transition hover:bg-red-soft hover:text-red">
                                <X className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        )}
                        {!next && <p className="mt-2 text-xs font-bold text-muted">{ORDER_STATUS[o.status].label}</p>}
                      </motion.article>
                    );
                  })}
                  {list.length === 0 && <p className="rounded-2xl border-2 border-dashed border-line py-6 text-center text-xs font-bold text-muted">Nothing here</p>}
                </div>
              </section>
            );
          })}
        </div>
      </LayoutGroup>
    </>
  );
}
