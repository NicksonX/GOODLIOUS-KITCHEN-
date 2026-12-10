"use client";

import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Bot, LoaderCircle, MessageCircle, Send, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createTicket } from "@/app/actions/support";
import { helpArticles, searchHelp } from "@/config/help";
import { site } from "@/config/site";
import { ui, useCart, useUI } from "@/lib/client-store";
import { cn, whatsappLink } from "@/lib/utils";
import { useApp } from "./providers";

type Msg = { id: number; from: "bot" | "me"; text: string; link?: { href: string; label: string }; quick?: string[] };

const QUICK = ["Where's my order?", "Delivery fee", "How do I pay?", "Catering quote", "Talk to a person"];

let mid = 0;

/**
 * Support chat: answers common questions instantly from the help centre and
 * hands over to a person by opening a support ticket with the chat attached.
 */
export function ChatWidget() {
  const pathname = usePathname();
  const cartLines = useCart().lines.length;
  const { chatOpen } = useUI();
  const { viewer } = useApp();
  const [msgs, setMsgs] = useState<Msg[]>(() => [
    { id: ++mid, from: "bot", text: `Hi${viewer ? ` ${viewer.name.split(" ")[0]}` : ""}! I'm the Goodlicious helper. Ask me anything, or pick a topic.`, quick: QUICK },
  ]);
  const [text, setText] = useState("");
  const [handover, setHandover] = useState<null | { step: "form" | "sending" | "done"; ref?: string }>(null);
  const [form, setForm] = useState({ name: viewer?.name ?? "", email: viewer?.email ?? "", message: "" });
  const [error, setError] = useState<string | null>(null);
  const list = useRef<HTMLDivElement>(null);
  const [typing, setTyping] = useState(false);

  useEffect(() => {
    list.current?.scrollTo({ top: list.current.scrollHeight, behavior: "smooth" });
  }, [msgs, typing, handover]);

  // Hidden where it would cover a message box or the checkout button.
  const HIDE = ["/admin", "/checkout", "/account/chats", "/account/support/", "/catering/bookings/", "/support/tickets/"];
  if (HIDE.some((p) => pathname.startsWith(p))) return null;
  // On phones the "View cart" bar sits above the tabs on these pages; stay above it.
  const aboveCartBar = cartLines > 0 && (pathname === "/" || pathname.startsWith("/menu"));

  function botSay(m: Omit<Msg, "id" | "from">) {
    setTyping(true);
    window.setTimeout(() => {
      setTyping(false);
      setMsgs((x) => [...x, { id: ++mid, from: "bot", ...m }]);
    }, 650);
  }

  function ask(q: string) {
    if (!q.trim()) return;
    setMsgs((x) => [...x, { id: ++mid, from: "me", text: q }]);
    setText("");
    const lower = q.toLowerCase();
    if (/person|human|agent|someone|talk|complain/.test(lower)) {
      botSay({ text: "Sure. Leave your details and a short message and a person from our team will reply. You'll get a reference to follow the conversation." });
      setHandover({ step: "form" });
      return;
    }
    if (/where.*order|track|my order/.test(lower) && viewer) {
      botSay({ text: "Your latest orders are in My orders, with live status for anything on the way.", link: { href: "/account/orders", label: "Open my orders" }, quick: ["Talk to a person"] });
      return;
    }
    const hits = searchHelp(q, 1);
    if (hits.length) {
      const a = hits[0];
      botSay({ text: a.a, link: a.link, quick: ["That helped", "Talk to a person"] });
    } else if (/helped|thanks|thank/.test(lower)) {
      botSay({ text: "Glad I could help. Enjoy your food!" });
    } else {
      botSay({ text: "I'm not sure about that one. A person can help.", quick: ["Talk to a person", ...QUICK.slice(0, 2)] });
    }
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setHandover({ step: "sending" });
    const transcript = msgs.map((m) => `${m.from === "me" ? "Customer" : "Helper"}: ${m.text}`).join("\n");
    const res = await createTicket({ name: form.name, email: form.email, topic: "other", subject: form.message.slice(0, 60) || "Chat request", message: form.message, transcript });
    if (!res.ok) {
      setError(res.message);
      setHandover({ step: "form" });
      return;
    }
    setHandover({ step: "done", ref: res.ref });
  }

  return (
    <>
      <AnimatePresence>
        {!chatOpen && (
          <motion.button
            type="button"
            onClick={ui.openChat}
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            whileHover={{ scale: 1.06 }}
            className={cn(
              "fixed right-4 z-40 flex h-14 items-center gap-2 rounded-full bg-green pl-4 pr-5 font-extrabold text-cream shadow-lift transition-[bottom] lg:bottom-6 lg:right-6",
              aboveCartBar ? "bottom-[calc(9.25rem+env(safe-area-inset-bottom))]" : "bottom-[calc(5.75rem+env(safe-area-inset-bottom))]",
            )}
            aria-label="Open support chat"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="hidden sm:inline">Need help?</span>
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {chatOpen && (
          <motion.section
            aria-label="Support chat"
            initial={{ opacity: 0, y: 40, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 40, scale: 0.92 }}
            transition={{ type: "spring", stiffness: 380, damping: 32 }}
            className="fixed inset-x-2 bottom-2 z-[85] flex h-[min(38rem,calc(100dvh-1rem))] origin-bottom-right flex-col overflow-hidden rounded-[1.75rem] bg-cream shadow-lift ring-1 ring-line sm:inset-x-auto sm:right-6 sm:w-[24rem] lg:bottom-6"
          >
            <header className="flex items-center gap-3 bg-green px-4 py-3.5 text-cream">
              <span className="relative grid h-10 w-10 place-items-center rounded-full bg-white/15">
                <Bot className="h-5 w-5" />
                <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-[#4ade80] ring-2 ring-green" />
              </span>
              <div className="flex-1">
                <p className="font-extrabold leading-tight">Goodlicious support</p>
                <p className="text-xs text-cream/70">Instant answers · people reply in minutes</p>
              </div>
              <button type="button" onClick={ui.closeChat} aria-label="Close chat" className="grid h-9 w-9 place-items-center rounded-full hover:bg-white/10">
                <X className="h-5 w-5" />
              </button>
            </header>

            <div ref={list} className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
              {msgs.map((m) => (
                <motion.div key={m.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("flex flex-col", m.from === "me" ? "items-end" : "items-start")}>
                  <div className={cn("max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-sm", m.from === "me" ? "rounded-br-md bg-red text-white" : "rounded-bl-md bg-white shadow-card")}>
                    {m.text}
                    {m.link && (
                      <Link href={m.link.href} onClick={ui.closeChat} className="mt-2 flex items-center gap-1 font-extrabold text-red">
                        {m.link.label} <ArrowRight className="h-4 w-4" />
                      </Link>
                    )}
                  </div>
                  {m.quick && m.id === msgs[msgs.length - 1].id && !handover && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {m.quick.map((q) => (
                        <button key={q} type="button" onClick={() => ask(q)} className="rounded-full border-[1.5px] border-green/25 bg-white px-3 py-1.5 text-xs font-bold text-green transition hover:border-green hover:bg-green hover:text-cream">
                          {q}
                        </button>
                      ))}
                    </div>
                  )}
                </motion.div>
              ))}
              {typing && (
                <div className="flex w-14 items-center justify-center gap-1 rounded-2xl rounded-bl-md bg-white py-3 shadow-card">
                  {[0, 1, 2].map((i) => (
                    <motion.span key={i} className="h-1.5 w-1.5 rounded-full bg-muted" animate={{ y: [0, -4, 0] }} transition={{ repeat: Infinity, duration: 0.8, delay: i * 0.12 }} />
                  ))}
                </div>
              )}
              {handover && handover.step !== "done" && !typing && (
                <form onSubmit={send} className="space-y-2 rounded-2xl bg-white p-3 shadow-card">
                  <input required className="field !py-2.5 text-sm" placeholder="Your name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  <input required type="email" className="field !py-2.5 text-sm" placeholder="Email for our reply" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                  <textarea required minLength={10} rows={3} className="field resize-none !py-2.5 text-sm" placeholder="How can we help? Add your order reference if you have one." value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
                  {error && <p className="text-xs font-bold text-red-700">{error}</p>}
                  <button disabled={handover.step === "sending"} className="flex h-11 w-full items-center justify-center gap-2 rounded-full bg-red text-sm font-extrabold text-white">
                    {handover.step === "sending" ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send to the team
                  </button>
                  <a href={whatsappLink(site.whatsapp, "Hi Goodlicious, I need help with…")} target="_blank" rel="noreferrer" className="block text-center text-xs font-bold text-green underline">
                    Or chat on WhatsApp
                  </a>
                </form>
              )}
              {handover?.step === "done" && (
                <div className="rounded-2xl bg-green-soft p-4 text-sm">
                  <p className="font-extrabold text-green">Sent! Reference {handover.ref}</p>
                  <p className="mt-1 text-green/80">We’ll reply by email and on your request page.</p>
                  <Link href={`/support/tickets/${handover.ref}`} onClick={ui.closeChat} className="mt-2 inline-flex items-center gap-1 font-extrabold text-green">
                    Open conversation <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                ask(text);
              }}
              className="flex items-center gap-2 border-t border-line bg-white px-3 py-2.5"
            >
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Type your question…" className="h-11 flex-1 rounded-full bg-cream px-4 text-sm outline-none focus:ring-2 focus:ring-green-500/40" aria-label="Your question" />
              <button aria-label="Send" className="grid h-11 w-11 place-items-center rounded-full bg-red text-white transition hover:bg-red-600 disabled:opacity-40" disabled={!text.trim()}>
                <Send className="h-4 w-4" />
              </button>
            </form>
            <p className="sr-only">{helpArticles.length} help articles available</p>
          </motion.section>
        )}
      </AnimatePresence>
    </>
  );
}
