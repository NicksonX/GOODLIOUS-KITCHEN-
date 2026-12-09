"use client";

import { AnimatePresence, motion } from "motion/react";
import { LoaderCircle, Plus, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addBookingNote, sendQuote, setBookingStatus } from "@/app/actions/admin";
import { buttonClass, Field } from "@/components/ui";
import { site } from "@/config/site";
import { toast } from "@/lib/client-store";
import { formatNaira } from "@/lib/money";
import { BOOKING_STATUS } from "@/lib/status";
import type { Booking, BookingStatus, QuoteLine } from "@/lib/db/types";
import { addDays, cn, formatDateTime, todayInNigeria } from "@/lib/utils";

function startingLines(b: Booking): QuoteLine[] {
  if (b.quote) return b.quote.lines;
  const e = b.estimate;
  return [
    ...(e.packageLine ? [{ id: e.packageLine.id, label: e.packageLine.name, qty: e.packageLine.guests, unitKobo: e.packageLine.unitKobo }] : []),
    ...e.lines.map((l) => ({ id: l.id, label: l.name, qty: l.qty, unitKobo: l.unitKobo })),
    ...e.serviceLines.map((l) => ({ id: l.id, label: l.label, qty: l.qty, unitKobo: l.unitKobo })),
  ];
}

export function QuoteBuilder({ booking }: { booking: Booking }) {
  const router = useRouter();
  const [lines, setLines] = useState<QuoteLine[]>(() => startingLines(booking));
  const [discount, setDiscount] = useState(booking.quote ? booking.quote.discountKobo / 100 : 0);
  const [deposit, setDeposit] = useState<number>(site.catering.depositPercent);
  const [validUntil, setValidUntil] = useState(booking.quote?.validUntil ?? addDays(todayInNigeria(), site.catering.quoteValidityDays));
  const [message, setMessage] = useState(booking.quote?.message ?? `Thanks for choosing Goodlicious for your event, ${booking.contact.name.split(" ")[0]}! Here's your quote.`);
  const [pending, start] = useTransition();

  const subtotal = lines.reduce((s, l) => s + l.qty * l.unitKobo, 0);
  const total = Math.max(0, subtotal - Math.round(discount * 100));
  const locked = ["accepted", "confirmed", "completed", "declined", "cancelled"].includes(booking.status);

  function update(i: number, patch: Partial<QuoteLine>) {
    setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  }

  function send() {
    start(async () => {
      const r = await sendQuote(booking.ref, { lines, discountKobo: Math.round(discount * 100), depositPercent: deposit, validUntil, message });
      if (r.ok) {
        toast({ title: "Quote sent", body: `${booking.contact.name} can see it now.`, tone: "good" });
        router.refresh();
      } else toast({ title: "Quote not sent", body: r.message, tone: "bad" });
    });
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-line px-5 py-4 sm:px-6">
        <h2 className="font-extrabold">{booking.quote ? "Quote" : "Build the quote"}</h2>
        {booking.quote && <span className="text-xs text-muted">Sent {formatDateTime(booking.quote.sentAt)}</span>}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[36rem] text-sm">
          <thead className="text-left text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-5 py-2 font-bold sm:px-6">Item</th>
              <th className="w-24 px-2 py-2 font-bold">Qty</th>
              <th className="w-32 px-2 py-2 font-bold">Unit ₦</th>
              <th className="w-32 px-2 py-2 text-right font-bold">Line</th>
              <th className="w-10" />
            </tr>
          </thead>
          <tbody>
            <AnimatePresence initial={false}>
              {lines.map((l, i) => (
                <motion.tr key={l.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="border-t border-line">
                  <td className="px-5 py-2 sm:px-6">
                    <input value={l.label} disabled={locked} onChange={(e) => update(i, { label: e.target.value })} className="w-full rounded-lg border border-transparent bg-transparent px-2 py-1.5 font-bold hover:border-line focus:border-red focus:outline-none" aria-label="Item" />
                  </td>
                  <td className="px-2 py-2">
                    <input type="number" min={1} value={l.qty} disabled={locked} onChange={(e) => update(i, { qty: Math.max(1, Number(e.target.value) || 1) })} className="w-full rounded-lg border border-line px-2 py-1.5 tabular-nums" aria-label="Quantity" />
                  </td>
                  <td className="px-2 py-2">
                    <input type="number" min={0} value={l.unitKobo / 100} disabled={locked} onChange={(e) => update(i, { unitKobo: Math.max(0, Math.round((Number(e.target.value) || 0) * 100)) })} className="w-full rounded-lg border border-line px-2 py-1.5 tabular-nums" aria-label="Unit price in naira" />
                  </td>
                  <td className="px-2 py-2 text-right font-bold tabular-nums">{formatNaira(l.qty * l.unitKobo)}</td>
                  <td className="pr-3">
                    {!locked && (
                      <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} aria-label={`Remove ${l.label}`} className="grid h-8 w-8 place-items-center rounded-full text-muted hover:bg-red-soft hover:text-red">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </td>
                </motion.tr>
              ))}
            </AnimatePresence>
          </tbody>
        </table>
      </div>
      {!locked && (
        <button type="button" onClick={() => setLines((ls) => [...ls, { id: `x${Date.now()}`, label: "Transport", qty: 1, unitKobo: 2000000 }])} className="mx-5 mt-2 inline-flex items-center gap-1.5 text-sm font-bold text-red hover:underline sm:mx-6">
          <Plus className="h-4 w-4" /> Add a line
        </button>
      )}
      <div className="mt-4 grid gap-4 border-t border-line bg-cream-100/40 p-5 sm:grid-cols-3 sm:p-6">
        <Field label="Discount (₦)" htmlFor="disc">
          <input id="disc" type="number" min={0} value={discount} disabled={locked} onChange={(e) => setDiscount(Math.max(0, Number(e.target.value) || 0))} className="field" />
        </Field>
        <Field label="Deposit %" htmlFor="dep">
          <input id="dep" type="number" min={0} max={100} value={deposit} disabled={locked} onChange={(e) => setDeposit(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} className="field" />
        </Field>
        <Field label="Valid until" htmlFor="valid">
          <input id="valid" type="date" value={validUntil} disabled={locked} onChange={(e) => setValidUntil(e.target.value)} className="field" />
        </Field>
        <Field label="Message to the customer" htmlFor="msg" className="sm:col-span-3">
          <textarea id="msg" rows={2} value={message} disabled={locked} onChange={(e) => setMessage(e.target.value)} className="field !h-auto py-3" maxLength={1000} />
        </Field>
        <div className="flex flex-wrap items-end justify-between gap-4 sm:col-span-3">
          <div className="text-sm">
            <p>
              Subtotal {formatNaira(subtotal)}
              {discount > 0 && ` − ${formatNaira(discount * 100)}`}
            </p>
            <p className="text-2xl font-extrabold">{formatNaira(total)}</p>
            <p className="text-muted">Deposit {formatNaira(Math.round((total * deposit) / 100))}</p>
          </div>
          {!locked && (
            <button type="button" onClick={send} disabled={pending || lines.length === 0} className={buttonClass("primary", "lg")}>
              {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <><Send className="h-5 w-5" /> {booking.quote ? "Send updated quote" : "Send quote"}</>}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

const flow: Array<{ to: BookingStatus; label: string; when: BookingStatus[]; tone: string }> = [
  { to: "reviewing", label: "Start reviewing", when: ["new"], tone: "bg-gold text-ink" },
  { to: "confirmed", label: "Deposit received: confirm", when: ["accepted"], tone: "bg-green text-cream" },
  { to: "completed", label: "Mark event done", when: ["confirmed"], tone: "bg-green text-cream" },
  { to: "declined", label: "Decline", when: ["new", "reviewing", "quoted"], tone: "bg-cream-100 text-ink" },
];

export function BookingStatusControls({ booking }: { booking: Booking }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [note, setNote] = useState("");
  const actions = flow.filter((f) => f.when.includes(booking.status));
  return (
    <div className="space-y-4">
      <section className="card p-5">
        <h2 className="font-extrabold">Status: {BOOKING_STATUS[booking.status].label}</h2>
        <div className="mt-3 grid gap-2">
          {actions.map((a) => (
            <button key={a.to} type="button" disabled={pending} onClick={() => (a.to !== "declined" || confirm("Decline this booking?")) && start(async () => (await setBookingStatus(booking.ref, a.to), router.refresh()))} className={cn("rounded-full px-4 py-2.5 text-sm font-extrabold transition hover:opacity-90", a.tone)}>
              {a.label}
            </button>
          ))}
          {actions.length === 0 && <p className="text-sm text-muted">{booking.status === "quoted" ? "Waiting for the customer to accept the quote." : "No actions."}</p>}
        </div>
      </section>
      <section className="card p-5">
        <h2 className="font-extrabold">Team notes</h2>
        <p className="text-xs text-muted">Only the kitchen sees these.</p>
        <ul className="mt-3 space-y-2">
          {booking.internalNotes.map((n, i) => (
            <li key={i} className="rounded-xl bg-cream-100 p-3 text-sm">
              {n.body}
              <p className="mt-1 text-xs text-muted">{formatDateTime(n.at)}</p>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!note.trim()) return;
            start(async () => {
              await addBookingNote(booking.ref, note);
              setNote("");
              router.refresh();
            });
          }}
        >
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note…" className="field !h-10 flex-1" aria-label="Note" />
          <button type="submit" disabled={pending} className="rounded-full bg-ink px-4 text-sm font-bold text-cream">
            Add
          </button>
        </form>
      </section>
    </div>
  );
}
