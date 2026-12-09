"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bike, Check, ChefHat, CircleCheckBig, Clock, CookingPot, CreditCard, Home, LoaderCircle, MessageCircle, PackageCheck, Phone, ReceiptText, RotateCcw, Star, Store, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { cancelOrder, orderStatus, rateOrder } from "@/app/actions/orders";
import { startBachsPayment, syncBachsPayment } from "@/app/actions/payments";
import { buttonClass, FoodImage, StatusPill } from "@/components/ui";
import { site } from "@/config/site";
import { cart, toast } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { optionSummary } from "@/lib/pricing";
import { ORDER_STATUS, orderSteps } from "@/lib/status";
import type { Order, OrderStatus, TimelineEntry } from "@/lib/db/types";
import { cn, formatClock, formatDateTime, whatsappLink } from "@/lib/utils";

const stepIcon: Record<OrderStatus, typeof Check> = {
  placed: ReceiptText,
  confirmed: ChefHat,
  preparing: CookingPot,
  on_the_way: Bike,
  ready: PackageCheck,
  delivered: CircleCheckBig,
  cancelled: X,
};

const payLabel = { transfer: "Bank transfer", cash: "Cash on delivery", pos: "Card on delivery", bachs: "Online payment (Bachs)" } as const;

export function OrderTracker({ order, justPlaced, justPaid, isOwner }: { order: Order; justPlaced: boolean; justPaid: boolean; isOwner: boolean }) {
  const router = useRouter();
  const [status, setStatus] = useState(order.status);
  const [timeline, setTimeline] = useState<TimelineEntry[]>(order.timeline);
  const [rating, setRating] = useState(order.rating ?? 0);
  const [pending, start] = useTransition();
  const [paying, setPaying] = useState(false);
  const steps = orderSteps(order.fulfilment);
  const idx = steps.indexOf(status);
  const live = status !== "delivered" && status !== "cancelled";

  useEffect(() => {
    if (!live) return;
    const t = setInterval(async () => {
      const r = await orderStatus(order.ref);
      if (r) {
        setStatus(r.status);
        setTimeline(r.timeline);
      }
    }, 6000);
    return () => clearInterval(t);
  }, [order.ref, live]);

  // Coming back from Bachs: ask the server to confirm with them (the webhook
  // may not have landed yet), then refresh so "Paid" appears.
  useEffect(() => {
    if (!justPaid || order.paid || order.payment !== "bachs") return;
    let tries = 0;
    const check = async () => {
      const r = await syncBachsPayment(order.ref);
      tries += 1;
      if (r.paid) router.refresh();
      else if (tries < 4) setTimeout(check, 4000);
    };
    void check();
  }, [justPaid, order.paid, order.payment, order.ref, router]);

  async function payNow() {
    setPaying(true);
    try {
      const r = await startBachsPayment(order.ref);
      if (r.ok) {
        window.location.assign(r.url);
        return;
      }
      toast({ title: "Payment didn't start", body: r.message, tone: "bad" });
    } catch {
      toast({ title: "Payment didn't start", body: "The server didn't answer. Check your connection and try again.", tone: "bad" });
    } finally {
      setPaying(false);
    }
  }

  const at = (s: string) => timeline.find((t) => t.status === s)?.at;
  const eta = new Date(new Date(order.scheduledFor ?? order.createdAt).getTime() + order.etaMins * 60_000);

  function reorder() {
    for (const l of order.lines) {
      const choices: Record<string, Record<string, number>> = {};
      for (const o of l.options) (choices[o.groupId] ??= {})[o.choiceId] = o.qty;
      cart.add(l.itemId, l.qty, choices, l.note);
    }
    toast({ title: "Added to your cart", body: "Same as last time. Check out when you're ready.", tone: "good" });
    router.push("/checkout");
  }

  return (
    <div className="wrap max-w-5xl pb-20 pt-4 lg:pt-8">
      <AnimatePresence>
        {justPlaced && (
          <motion.div initial={{ opacity: 0, y: -20, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} className="mb-6 flex items-center gap-4 rounded-[2rem] bg-green p-5 text-cream">
            <motion.span initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", delay: 0.2 }} className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-gold text-ink">
              <Check className="h-7 w-7" strokeWidth={3} />
            </motion.span>
            <div>
              <p className="text-xl font-extrabold">Thank you! Your order is in.</p>
              <p className="text-cream/80">
                Keep this reference: <strong className="text-gold">{order.ref}</strong>. We’ll update this page as the kitchen works.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid gap-6 lg:grid-cols-[1.25fr_1fr]">
        {/* Live status */}
        <section className="card overflow-hidden">
          <div className="relative overflow-hidden bg-cream-100 p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-sm font-bold text-muted">Order {order.ref}</p>
                <h1 className="display mt-1 text-4xl sm:text-5xl">{ORDER_STATUS[status].customer}</h1>
                {live && (
                  <p className="mt-2 flex items-center gap-1.5 font-bold text-green-600">
                    <Clock className="h-4 w-4" />
                    {order.scheduledFor ? `Scheduled for ${formatDateTime(order.scheduledFor)}` : `Expected by about ${formatClock(eta.toISOString())}`}
                  </p>
                )}
              </div>
              {live && <StatusPill tone="good" pulse>Live</StatusPill>}
            </div>
            {status !== "cancelled" && <RouteStrip progress={idx / (steps.length - 1)} pickup={order.fulfilment === "pickup"} />}
          </div>

          <ol className="p-6 sm:p-8">
            {status === "cancelled" ? (
              <li className="flex items-center gap-3 rounded-2xl bg-red-soft p-4 font-bold text-red-700">
                <X className="h-5 w-5" /> This order was cancelled{at("cancelled") ? ` at ${formatClock(at("cancelled")!)}` : ""}.
              </li>
            ) : (
              steps.map((s, i) => {
                const Icon = stepIcon[s];
                const done = i <= idx;
                const current = i === idx && live;
                return (
                  <li key={s} className="relative flex gap-4 pb-7 last:pb-0">
                    {i < steps.length - 1 && (
                      <span className="absolute left-[1.15rem] top-10 h-[calc(100%-2.5rem)] w-0.5 bg-line">
                        <motion.span className="block w-full origin-top bg-green-500" initial={false} animate={{ scaleY: i < idx ? 1 : 0 }} style={{ height: "100%" }} transition={{ duration: 0.6 }} />
                      </span>
                    )}
                    <motion.span
                      initial={false}
                      animate={{ scale: current ? [1, 1.12, 1] : 1 }}
                      transition={current ? { repeat: Infinity, duration: 1.6 } : {}}
                      className={cn("relative grid h-10 w-10 shrink-0 place-items-center rounded-full transition-colors", done ? "bg-green-500 text-white" : "bg-cream-200 text-muted")}
                    >
                      <Icon className="h-5 w-5" />
                    </motion.span>
                    <div className="pt-1.5">
                      <p className={cn("font-extrabold", !done && "text-muted")}>{ORDER_STATUS[s].customer}</p>
                      {at(s) ? <p className="text-sm text-muted">{formatClock(at(s)!)}</p> : current ? <p className="text-sm text-muted">In progress</p> : null}
                    </div>
                  </li>
                );
              })
            )}
          </ol>

          <div className="flex flex-wrap gap-2 border-t border-line p-5 sm:px-8">
            {status === "placed" && (
              <button
                type="button"
                disabled={pending}
                onClick={() =>
                  confirm("Cancel this order?") &&
                  start(async () => {
                    const r = await cancelOrder(order.ref);
                    if (r.ok) setStatus("cancelled");
                    else toast({ title: "Couldn't cancel", body: r.message, tone: "bad" });
                  })
                }
                className={buttonClass("outline", "md")}
              >
                {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <X className="h-4 w-4" />} Cancel order
              </button>
            )}
            <Link href={`/support/new?topic=order&ref=${order.ref}`} className={buttonClass("soft", "md")}>
              <MessageCircle className="h-4 w-4" /> Get help
            </Link>
            <a href={site.phoneHref} className={buttonClass("ghost", "md")}>
              <Phone className="h-4 w-4" /> Call kitchen
            </a>
            {!live && (
              <button type="button" onClick={reorder} className={buttonClass("primary", "md", "ml-auto")}>
                <RotateCcw className="h-4 w-4" /> Order again
              </button>
            )}
          </div>

          {status === "delivered" && (
            <div id="rate" className="scroll-mt-24 border-t border-line p-6 text-center sm:px-8">
              <p className="font-extrabold">{rating ? "Thanks for rating!" : "How was your food?"}</p>
              <div className="mt-3 flex justify-center gap-1.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <motion.button
                    key={n}
                    type="button"
                    whileHover={{ scale: 1.2, rotate: -8 }}
                    whileTap={{ scale: 0.9 }}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    onClick={() => {
                      setRating(n);
                      rateOrder(order.ref, n);
                    }}
                  >
                    <Star className={cn("h-9 w-9 transition", n <= rating ? "fill-gold text-gold" : "text-line")} />
                  </motion.button>
                ))}
              </div>
            </div>
          )}

          {isOwner && live && (
            <p className="border-t border-dashed border-line bg-gold-soft/50 px-6 py-3 text-sm sm:px-8">
              <strong>Kitchen tip:</strong> move this order along from{" "}
              <Link href={`/admin/orders/${order.ref}`} className="font-bold text-red underline">
                the kitchen dashboard
              </Link>
              . This page updates by itself every few seconds.
            </p>
          )}
        </section>

        {/* Receipt */}
        <section className="space-y-4">
          <div className="card p-5 sm:p-6">
            <h2 className="mb-4 flex items-center gap-2 font-extrabold">
              {order.fulfilment === "delivery" ? <Home className="h-5 w-5 text-red" /> : <Store className="h-5 w-5 text-red" />}
              {order.fulfilment === "delivery" ? "Delivering to" : "Pickup from"}
            </h2>
            <p className="font-bold">{order.fulfilment === "delivery" ? order.address?.line : site.kitchen.label}</p>
            <p className="text-sm text-muted">{order.fulfilment === "delivery" ? order.address?.landmark || (order.distanceKm ? `${order.distanceKm.toFixed(1)} km from the kitchen` : "") : site.kitchen.address}</p>
            <p className="mt-3 text-sm text-muted">
              {order.contact.name} · {order.contact.phone}
            </p>
          </div>

          <div className="card p-5 sm:p-6">
            <h2 className="mb-4 font-extrabold">Your order</h2>
            <ul className="space-y-3">
              {order.lines.map((l, i) => (
                <li key={i} className="flex gap-3">
                  <FoodImage id={l.photo} sizes="48px" className="h-12 w-12 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1 text-sm">
                    <p className="font-bold">
                      {l.qty}× {l.name}
                    </p>
                    {l.options.length > 0 && <p className="text-xs text-muted">{optionSummary(l.options)}</p>}
                  </div>
                  <span className="text-sm font-bold">{formatNaira(l.lineKobo)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 space-y-1.5 border-t border-dashed border-line pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-muted">Subtotal</dt>
                <dd className="font-bold">{formatNaira(order.subtotalKobo)}</dd>
              </div>
              {order.fulfilment === "delivery" && (
                <div className="flex justify-between">
                  <dt className="text-muted">Delivery</dt>
                  <dd className="font-bold">{order.deliveryKobo ? formatNaira(order.deliveryKobo) : "Free"}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-muted">Service fee</dt>
                <dd className="font-bold">{formatNaira(order.serviceKobo)}</dd>
              </div>
              <div className="flex justify-between pt-2 text-base">
                <dt className="font-extrabold">Total</dt>
                <dd className="font-extrabold">{formatNaira(order.totalKobo)}</dd>
              </div>
            </dl>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-cream-100 px-4 py-3 text-sm">
              <span className="font-bold">{payLabel[order.payment]}</span>
              <StatusPill tone={order.paid ? "good" : "waiting"}>{order.paid ? "Paid" : "Not paid yet"}</StatusPill>
            </div>
            {order.payment === "transfer" && !order.paid && live && <p className="mt-3 text-sm text-muted">The kitchen will send the account details when they confirm your order.</p>}
            {order.payment === "bachs" && !order.paid && (
              <div className="mt-4 rounded-2xl bg-green p-4 text-cream">
                <p className="font-extrabold">Pay {formatNaira(order.totalKobo)} now</p>
                <p className="mt-1 text-sm text-cream/80">Card, bank transfer or USSD through Bachs. You’ll come straight back here.</p>
                <button type="button" onClick={payNow} disabled={paying} className="mt-3 inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-cream px-4 font-extrabold text-green transition hover:bg-white disabled:opacity-60">
                  {paying ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
                  {paying ? "Opening Bachs…" : "Pay now"}
                </button>
                {justPaid && <p className="mt-2 text-sm text-cream/80">Payment sent — confirming with Bachs. This page updates by itself.</p>}
              </div>
            )}
            <Link href={`/orders/${order.ref}/receipt`} className="mt-4 flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-sm font-extrabold ring-1 ring-line transition hover:bg-cream-100">
              <ReceiptText className="h-4 w-4 text-red" /> View & download receipt
            </Link>
          </div>

          <a href={whatsappLink(site.whatsapp, `Hi Goodlicious, about my order ${order.ref}`)} target="_blank" rel="noreferrer" className={buttonClass("green", "md", "w-full")}>
            <MessageCircle className="h-4 w-4" /> WhatsApp the kitchen
          </a>
        </section>
      </div>
    </div>
  );
}

/** A little kitchen → door strip with the bike moving along it. */
function RouteStrip({ progress, pickup }: { progress: number; pickup: boolean }) {
  return (
    <div className="mt-8">
      <div className="relative h-12">
        <div className="absolute inset-x-6 top-1/2 h-1 -translate-y-1/2 rounded-full bg-[repeating-linear-gradient(90deg,var(--color-line)_0_10px,transparent_10px_18px)]" />
        <motion.div className="absolute left-6 top-1/2 h-1 -translate-y-1/2 rounded-full bg-green-500" initial={{ width: 0 }} animate={{ width: `calc(${progress} * (100% - 3rem))` }} transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }} />
        <span className="absolute left-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-green text-cream shadow-card">
          <ChefHat className="h-5 w-5" />
        </span>
        <span className="absolute right-0 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-red text-white shadow-card">
          {pickup ? <Store className="h-5 w-5" /> : <Home className="h-5 w-5" />}
        </span>
        <motion.span
          className="absolute top-1/2 grid h-10 w-10 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-lift"
          initial={{ left: "1.5rem" }}
          animate={{ left: `calc(1.5rem + ${progress} * (100% - 3rem))`, y: [0, -3, 0] }}
          transition={{ left: { duration: 1, ease: [0.16, 1, 0.3, 1] }, y: { repeat: Infinity, duration: 0.5 } }}
        >
          {pickup ? <PackageCheck className="h-5 w-5" /> : <Bike className="h-5 w-5" />}
        </motion.span>
      </div>
      <div className="mt-2 flex justify-between text-xs font-bold text-muted">
        <span>Kitchen</span>
        <span>{pickup ? "Pickup counter" : "Your door"}</span>
      </div>
    </div>
  );
}
