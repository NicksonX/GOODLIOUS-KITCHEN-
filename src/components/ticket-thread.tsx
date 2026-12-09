"use client";

import { AnimatePresence, motion } from "motion/react";
import { Bot, CheckCircle2, Headset, LoaderCircle, SendHorizontal, User } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { replyToTicket, setTicketStatus } from "@/app/actions/support";
import { toast } from "@/lib/client-store";
import { TICKET_STATUS } from "@/lib/status";
import type { Ticket } from "@/lib/db/types";
import { cn, formatDateTime } from "@/lib/utils";
import { StatusPill } from "./ui";

const quick = ["Sorry about that! We're sending a replacement now.", "We've refunded you. It should reach your account within 24 hours.", "Thanks for waiting. The rider is 10 minutes away.", "Could you send a photo of the item, please?"];

export function TicketThread({ ticket, asOwner }: { ticket: Ticket; asOwner?: boolean }) {
  const router = useRouter();
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  const end = useRef<HTMLDivElement>(null);
  const me = asOwner ? "agent" : "customer";

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [ticket.messages.length]);

  // Pick up replies from the other side while the page is open.
  useEffect(() => {
    if (ticket.status === "resolved") return;
    const t = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(t);
  }, [router, ticket.status]);

  function send(text = body) {
    if (!text.trim()) return;
    start(async () => {
      const r = await replyToTicket(ticket.ref, text);
      if (r.ok) {
        setBody("");
        router.refresh();
      } else toast({ title: "Not sent", body: r.message, tone: "bad" });
    });
  }

  function status(s: Ticket["status"]) {
    start(async () => {
      await setTicketStatus(ticket.ref, s);
      router.refresh();
    });
  }

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
        <StatusPill tone={TICKET_STATUS[ticket.status].tone} pulse={ticket.status === "open"}>
          {TICKET_STATUS[ticket.status].label}
        </StatusPill>
        <div className="flex gap-2">
          {asOwner ? (
            (["open", "waiting", "resolved"] as const).map((s) => (
              <button key={s} type="button" disabled={pending || ticket.status === s} onClick={() => status(s)} className={cn("rounded-full px-3 py-1.5 text-xs font-extrabold transition", ticket.status === s ? "bg-ink text-cream" : "bg-cream-100 hover:bg-cream-200")}>
                {TICKET_STATUS[s].label}
              </button>
            ))
          ) : ticket.status !== "resolved" ? (
            <button type="button" disabled={pending} onClick={() => status("resolved")} className="inline-flex items-center gap-1.5 rounded-full bg-green-soft px-3 py-1.5 text-xs font-extrabold text-green transition hover:bg-green hover:text-cream">
              <CheckCircle2 className="h-4 w-4" /> Mark as solved
            </button>
          ) : null}
        </div>
      </div>

      <div className="max-h-[60vh] min-h-64 space-y-4 overflow-y-auto bg-cream-100/40 px-4 py-5 sm:px-6">
        <AnimatePresence initial={false}>
          {ticket.messages.map((m) => {
            const mine = m.from === me;
            const Icon = m.from === "agent" ? Headset : m.from === "bot" ? Bot : User;
            return (
              <motion.div key={m.id} layout initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} className={cn("flex gap-2.5", mine && "flex-row-reverse")}>
                <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full", m.from === "agent" ? "bg-green text-cream" : m.from === "bot" ? "bg-gold text-ink" : "bg-red text-white")}>
                  <Icon className="h-4 w-4" />
                </span>
                <div className={cn("max-w-[80%]", mine && "text-right")}>
                  <div className={cn("whitespace-pre-line rounded-2xl px-4 py-2.5 text-left text-sm", mine ? "rounded-tr-md bg-ink text-cream" : m.from === "bot" ? "rounded-tl-md bg-gold-soft/70" : "rounded-tl-md bg-white shadow-card")}>{m.body}</div>
                  <p className="mt-1 text-[0.7rem] text-muted">
                    {m.from === "agent" ? "Goodlicious support" : m.from === "bot" ? "Assistant" : ticket.name} · {formatDateTime(m.at)}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
        <div ref={end} />
      </div>

      {asOwner && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-line px-4 pt-3 sm:px-6">
          {quick.map((q) => (
            <button key={q} type="button" onClick={() => setBody(q)} className="shrink-0 rounded-full border border-line bg-white px-3 py-1.5 text-xs font-bold transition hover:border-ink/30">
              {q.slice(0, 38)}…
            </button>
          ))}
        </div>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          send();
        }}
        className="flex items-end gap-2 p-3 sm:p-4"
      >
        <label className="sr-only" htmlFor="reply">
          Your reply
        </label>
        <textarea
          id="reply"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              send();
            }
          }}
          rows={1}
          maxLength={2000}
          placeholder={ticket.status === "resolved" ? "Reply to reopen this request" : "Write a message…"}
          className="field !h-auto max-h-40 min-h-12 flex-1 resize-none py-3"
        />
        <motion.button whileTap={{ scale: 0.9 }} type="submit" disabled={pending || !body.trim()} aria-label="Send" className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-red text-white transition hover:bg-red-700 disabled:opacity-40">
          {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <SendHorizontal className="h-5 w-5" />}
        </motion.button>
      </form>
    </div>
  );
}
