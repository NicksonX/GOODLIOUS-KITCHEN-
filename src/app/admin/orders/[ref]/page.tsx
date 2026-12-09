import { ArrowLeft, Bike, ExternalLink, MapPin, MessageCircle, Phone, Store } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FoodImage, StatusPill } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { optionSummary } from "@/lib/pricing";
import { normalizeReference } from "@/lib/reference";
import { ORDER_STATUS } from "@/lib/status";
import { ownerRead } from "@/lib/db/repo/admin";
import { formatDateTime, whatsappLink } from "@/lib/utils";
import { OrderControls } from "./order-controls";

const payLabel = { transfer: "Bank transfer", cash: "Cash on delivery", pos: "Card on delivery", bachs: "Bachs (online)" } as const;

export default async function AdminOrderPage({ params }: { params: Promise<{ ref: string }> }) {
  const ref = normalizeReference((await params).ref);
  const o = (await ownerRead()).orders.find((x) => x.ref === ref);
  if (!o) notFound();
  const phoneDigits = o.contact.phone.replace(/\D/g, "").replace(/^0/, "234");
  return (
    <div>
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-sm font-bold text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Orders
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="display text-4xl">{o.ref}</h1>
        <StatusPill tone={ORDER_STATUS[o.status].tone}>{ORDER_STATUS[o.status].label}</StatusPill>
        <Link href={`/orders/${o.ref}`} target="_blank" className="inline-flex items-center gap-1 text-sm font-bold text-red hover:underline">
          Customer view <ExternalLink className="h-3.5 w-3.5" />
        </Link>
      </div>
      <p className="text-sm text-muted">Placed {formatDateTime(o.createdAt)}{o.scheduledFor ? ` · scheduled for ${formatDateTime(o.scheduledFor)}` : ""}</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="font-extrabold">Items</h2>
            <ul className="mt-4 divide-y divide-line">
              {o.lines.map((l, i) => (
                <li key={i} className="flex gap-3 py-3">
                  <FoodImage id={l.photo} sizes="56px" className="h-14 w-14 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <p className="font-extrabold">
                      {l.qty}× {l.name}
                    </p>
                    {l.options.length > 0 && <p className="text-sm text-muted">{optionSummary(l.options)}</p>}
                    {l.note && <p className="mt-1 rounded-lg bg-gold-soft/60 px-2 py-1 text-sm">Note: {l.note}</p>}
                  </div>
                  <span className="font-bold">{formatNaira(l.lineKobo)}</span>
                </li>
              ))}
            </ul>
            {o.note && <p className="mt-2 rounded-xl bg-gold-soft/60 p-3 text-sm"><strong>Kitchen note:</strong> {o.note}</p>}
            <dl className="mt-4 space-y-1.5 border-t border-dashed border-line pt-4 text-sm">
              <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd className="font-bold">{formatNaira(o.subtotalKobo)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Delivery{o.distanceKm ? ` (${o.distanceKm.toFixed(1)} km)` : ""}</dt><dd className="font-bold">{formatNaira(o.deliveryKobo)}</dd></div>
              <div className="flex justify-between"><dt className="text-muted">Service fee</dt><dd className="font-bold">{formatNaira(o.serviceKobo)}</dd></div>
              <div className="flex justify-between pt-2 text-base"><dt className="font-extrabold">Total</dt><dd className="font-extrabold">{formatNaira(o.totalKobo)}</dd></div>
            </dl>
          </section>
          <section className="card p-5 sm:p-6">
            <h2 className="font-extrabold">Timeline</h2>
            <ol className="mt-3 space-y-2 text-sm">
              {o.timeline.map((t, i) => (
                <li key={i} className="flex justify-between gap-3">
                  <span className="font-bold">{ORDER_STATUS[t.status as keyof typeof ORDER_STATUS]?.label ?? t.status}</span>
                  <span className="text-muted">{formatDateTime(t.at)} · {t.by ?? "system"}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
        <aside className="space-y-4">
          <OrderControls order={o} />
          <section className="card p-5">
            <h2 className="font-extrabold">Customer</h2>
            <p className="mt-2 font-bold">{o.contact.name}</p>
            <p className="text-sm text-muted">{o.contact.phone}{o.contact.email ? ` · ${o.contact.email}` : ""}</p>
            <div className="mt-3 flex gap-2">
              <a href={`tel:${o.contact.phone.replace(/\s/g, "")}`} className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-cream-100 py-2 text-sm font-bold hover:bg-cream-200"><Phone className="h-4 w-4" /> Call</a>
              <a href={whatsappLink(phoneDigits, `Hi ${o.contact.name.split(" ")[0]}, it's Goodlicious about your order ${o.ref}`)} target="_blank" rel="noreferrer" className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-green-soft py-2 text-sm font-bold text-green hover:bg-green hover:text-cream"><MessageCircle className="h-4 w-4" /> WhatsApp</a>
            </div>
          </section>
          <section className="card p-5">
            <h2 className="flex items-center gap-2 font-extrabold">{o.fulfilment === "delivery" ? <Bike className="h-5 w-5" /> : <Store className="h-5 w-5" />} {o.fulfilment === "delivery" ? "Delivery" : "Pickup"}</h2>
            {o.address && (
              <>
                <p className="mt-2 text-sm font-bold">{o.address.line}</p>
                {o.address.landmark && <p className="text-sm text-muted">{o.address.landmark}</p>}
                {o.address.lat != null && (
                  <a href={`https://www.openstreetmap.org/?mlat=${o.address.lat}&mlon=${o.address.lng}#map=17/${o.address.lat}/${o.address.lng}`} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-sm font-bold text-red hover:underline">
                    <MapPin className="h-4 w-4" /> Open in map for the rider
                  </a>
                )}
              </>
            )}
            <p className="mt-3 text-sm">{payLabel[o.payment]} · {o.paid ? "paid" : "not paid"}</p>
          </section>
        </aside>
      </div>
    </div>
  );
}
