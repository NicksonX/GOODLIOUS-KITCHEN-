"use client";

import { motion } from "motion/react";
import { LoaderCircle, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createTicket } from "@/app/actions/support";
import { buttonClass, Field } from "@/components/ui";
import { toast } from "@/lib/client-store";
import { TOPICS } from "@/lib/status";
import { cn } from "@/lib/utils";

type Topic = keyof typeof TOPICS;

export function TicketForm({ defaults, recent }: { defaults: { name: string; email: string; phone: string; topic: Topic; orderRef: string }; recent: Array<{ ref: string; label: string }> }) {
  const router = useRouter();
  const [topic, setTopic] = useState<Topic>(defaults.topic);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setError(null);
    start(async () => {
      const r = await createTicket({ ...f, topic });
      if (r.ok) {
        toast({ title: "Request sent", body: `Reference ${r.ref}`, tone: "good" });
        router.push(`/support/tickets/${r.ref}`);
      } else setError(r.message);
    });
  }

  return (
    <form onSubmit={onSubmit} className="card grid gap-5 p-5 sm:p-7" noValidate>
      <fieldset>
        <legend className="mb-2 text-sm font-bold">What’s it about?</legend>
        <div className="flex flex-wrap gap-2">
          {(Object.keys(TOPICS) as Topic[]).map((t) => (
            <button key={t} type="button" onClick={() => setTopic(t)} className={cn("relative rounded-full px-4 py-2 text-sm font-bold transition", topic === t ? "text-white" : "bg-cream-100 hover:bg-cream-200")}>
              {topic === t && <motion.span layoutId="topic" className="absolute inset-0 rounded-full bg-ink" />}
              <span className="relative">{TOPICS[t]}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {(topic === "order" || topic === "delivery" || topic === "payment" || topic === "catering") && (
        <Field label={topic === "catering" ? "Booking reference (optional)" : "Order reference (optional)"} htmlFor="orderRef">
          {recent.length > 0 && topic !== "catering" ? (
            <select id="orderRef" name="orderRef" defaultValue={defaults.orderRef} className="field">
              <option value="">Not about a specific order</option>
              {recent.map((r) => (
                <option key={r.ref} value={r.ref}>
                  {r.label}
                </option>
              ))}
            </select>
          ) : (
            <input id="orderRef" name="orderRef" defaultValue={defaults.orderRef} placeholder={topic === "catering" ? "EV-XXXXXX" : "GL-XXXXXX"} className="field uppercase" maxLength={12} />
          )}
        </Field>
      )}
      <Field label="Subject" htmlFor="subject">
        <input id="subject" name="subject" required maxLength={120} placeholder="e.g. My suya was missing from the order" className="field" />
      </Field>
      <Field label="Tell us more" htmlFor="message">
        <textarea id="message" name="message" required rows={5} maxLength={2000} className="field !h-auto py-3" placeholder="What happened, and what would you like us to do?" />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="name">
          <input id="name" name="name" required defaultValue={defaults.name} autoComplete="name" className="field" />
        </Field>
        <Field label="Email (we reply here)" htmlFor="email">
          <input id="email" name="email" type="email" required defaultValue={defaults.email} autoComplete="email" className="field" />
        </Field>
        <Field label="Phone (optional)" htmlFor="phone" className="sm:col-span-2">
          <input id="phone" name="phone" type="tel" defaultValue={defaults.phone} autoComplete="tel" className="field" />
        </Field>
      </div>
      {error && (
        <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-semibold text-red-700">
          {error}
        </p>
      )}
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
        {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <><Send className="h-5 w-5" /> Send request</>}
      </button>
    </form>
  );
}
