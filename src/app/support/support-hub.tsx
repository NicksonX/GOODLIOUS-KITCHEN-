"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bike, ChefHat, Leaf, MessageCircle, Phone, Receipt, Search, User, Wallet, X, type LucideIcon } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { helpArticles, helpTopics, searchHelp, type HelpTopicId } from "@/config/help";
import { ui } from "@/lib/client-store";
import { cn } from "@/lib/utils";

const icons: Record<string, LucideIcon> = { receipt: Receipt, bike: Bike, wallet: Wallet, chef: ChefHat, leaf: Leaf, user: User };

export function SupportHub() {
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState<HelpTopicId | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(() => (q.trim() ? searchHelp(q, 8) : helpArticles.filter((a) => !topic || a.topic === topic)), [q, topic]);

  return (
    <>
      <section className="relative overflow-hidden rounded-[2rem] bg-green px-5 py-12 text-center text-cream sm:px-10 lg:rounded-[2.5rem] lg:py-16">
        <div aria-hidden className="dots absolute inset-0 opacity-[0.07]" />
        <p className="relative font-bold text-gold">Help centre</p>
        <h1 className="display relative mt-2 text-5xl sm:text-6xl">How can we help?</h1>
        <label className="relative mx-auto mt-8 block max-w-xl">
          <span className="sr-only">Search help</span>
          <Search className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => (setQ(e.target.value), setTopic(null))} type="search" placeholder="Try “late order”, “refund” or “deposit”" className="h-14 w-full rounded-full bg-white pl-14 pr-12 text-ink shadow-lift outline-none ring-red/30 focus:ring-4" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Clear" className="absolute right-4 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-cream-100 text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <div className="relative mt-6 flex flex-wrap justify-center gap-2">
          <button type="button" onClick={() => ui.openChat()} className="inline-flex items-center gap-2 rounded-full bg-red px-4 py-2.5 text-sm font-extrabold text-white transition hover:bg-red-700">
            <MessageCircle className="h-4 w-4" /> Chat with us
          </button>
          <Link href="/track" className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2.5 text-sm font-extrabold backdrop-blur transition hover:bg-white/20">
            <Bike className="h-4 w-4" /> Track an order
          </Link>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="sr-only">Topics</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {helpTopics.map((t) => {
            const Icon = icons[t.icon] ?? Receipt;
            const on = topic === t.id;
            return (
              <motion.button
                key={t.id}
                type="button"
                whileHover={{ y: -4 }}
                onClick={() => (setTopic(on ? null : t.id), setQ(""))}
                className={cn("rounded-[1.5rem] border-2 p-4 text-left transition", on ? "border-red bg-red-soft/60" : "border-transparent bg-white shadow-card hover:shadow-lift")}
              >
                <span className={cn("grid h-11 w-11 place-items-center rounded-xl transition", on ? "bg-red text-white" : "bg-cream-100 text-red")}>
                  <Icon className="h-5 w-5" />
                </span>
                <p className="mt-3 font-extrabold leading-tight">{t.title}</p>
                <p className="mt-0.5 text-xs text-muted">{t.blurb}</p>
              </motion.button>
            );
          })}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="headline text-2xl">{q ? `Results for “${q}”` : topic ? helpTopics.find((t) => t.id === topic)?.title : "Common questions"}</h2>
        {list.length === 0 ? (
          <div className="mt-4 rounded-[1.5rem] bg-cream-100 p-6">
            <p className="font-extrabold">No answers match that yet.</p>
            <p className="mt-1 text-muted">
              Chat with us, or{" "}
              <Link href="/support/new" className="font-bold text-red underline">
                send a support request
              </Link>
              .
            </p>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-line overflow-hidden rounded-[1.75rem] border border-line bg-white">
            {list.map((a) => {
              const isOpen = open === a.id;
              return (
                <li key={a.id}>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a.id)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-extrabold transition hover:bg-cream-100/50 sm:px-6">
                    {a.q}
                    <motion.span animate={{ rotate: isOpen ? 45 : 0 }} className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-cream-100 text-lg">
                      +
                    </motion.span>
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                        <div className="px-5 pb-5 text-muted sm:px-6">
                          <p>{a.a}</p>
                          {a.link && (
                            <Link href={a.link.href} className="mt-3 inline-block font-extrabold text-red hover:underline">
                              {a.link.label} →
                            </Link>
                          )}
                          <p className="mt-4 text-sm">
                            Didn’t solve it?{" "}
                            <Link href={`/support/new?topic=${a.topic === "orders" ? "order" : a.topic === "payments" ? "payment" : a.topic === "food" ? "other" : a.topic}`} className="font-bold text-ink underline">
                              Contact support
                            </Link>
                          </p>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}

export function ContactCards({ phoneHref, phone, whatsappHref, email, hours }: { phoneHref: string; phone: string; whatsappHref: string; email: string; hours: string }) {
  const cards = [
    { icon: MessageCircle, title: "Live chat", body: "Fastest. Instant answers, then a person if you need one.", action: <button type="button" onClick={() => ui.openChat()} className="font-extrabold text-red hover:underline">Start a chat →</button> },
    { icon: Phone, title: "Call the kitchen", body: hours, action: <a href={phoneHref} className="font-extrabold text-red hover:underline">{phone} →</a> },
    { icon: MessageCircle, title: "WhatsApp", body: "Send photos of a wrong or missing item.", action: <a href={whatsappHref} target="_blank" rel="noreferrer" className="font-extrabold text-red hover:underline">Open WhatsApp →</a> },
    { icon: Receipt, title: "Support request", body: `We reply by email (${email}) within a few hours.`, action: <Link href="/support/new" className="font-extrabold text-red hover:underline">Send a request →</Link> },
  ];
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {cards.map((c) => (
        <div key={c.title} className="card flex flex-col p-5">
          <c.icon className="h-6 w-6 text-green-500" />
          <p className="mt-3 font-extrabold">{c.title}</p>
          <p className="mt-1 flex-1 text-sm text-muted">{c.body}</p>
          <div className="mt-3 text-sm">{c.action}</div>
        </div>
      ))}
    </div>
  );
}
