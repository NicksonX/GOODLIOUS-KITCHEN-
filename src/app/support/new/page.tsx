import type { Metadata } from "next";
import { LifeBuoy } from "lucide-react";
import { getUser } from "@/lib/session";
import { ordersFor } from "@/lib/db/repo/orders";
import { TicketForm } from "./ticket-form";

export const metadata: Metadata = { title: "Contact support" };

const TOPIC_IDS = ["order", "payment", "delivery", "catering", "account", "other"] as const;

export default async function NewTicketPage({ searchParams }: { searchParams: Promise<{ topic?: string; ref?: string }> }) {
  const sp = await searchParams;
  const user = await getUser();
  const recent = user ? (await ordersFor(user.id)).slice(0, 5).map((o) => ({ ref: o.ref, label: `${o.ref} · ${o.lines[0]?.name ?? "Order"}` })) : [];
  const topic = TOPIC_IDS.find((t) => t === sp.topic) ?? "order";
  return (
    <div className="wrap max-w-2xl pb-20 pt-6 lg:pt-10">
      <span className="grid h-14 w-14 place-items-center rounded-2xl bg-red-soft text-red">
        <LifeBuoy className="h-7 w-7" />
      </span>
      <h1 className="display mt-5 text-4xl sm:text-5xl">Contact support</h1>
      <p className="mt-2 text-muted">Tell us what happened. A real person replies, usually within a few hours (faster in the chat).</p>
      <div className="mt-8">
        <TicketForm defaults={{ name: user?.name ?? "", email: user?.email ?? "", phone: user?.phone ?? "", topic, orderRef: sp.ref ?? "" }} recent={recent} />
      </div>
    </div>
  );
}
