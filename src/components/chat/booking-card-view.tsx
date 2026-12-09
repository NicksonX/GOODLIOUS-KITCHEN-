import {
  CalendarDays,
  ClipboardList,
  MapPin,
  Phone,
  Sparkles,
  StickyNote,
  Users,
} from "lucide-react";
import { formatNaira } from "@/lib/money";
import type { BookingCard } from "@/lib/db/types";
import { cn, formatDate, formatTime } from "@/lib/utils";

/** The booking snapshot posted into an event chat. */
export function BookingCardView({
  card,
  className,
  showPhone,
}: {
  card: BookingCard;
  className?: string;
  showPhone?: boolean;
}) {
  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border border-green/15 bg-white text-left shadow-card",
        className,
      )}
    >
      <div className="flex items-center justify-between gap-3 bg-green px-4 py-3 text-cream">
        <div className="min-w-0">
          <p className="text-[0.7rem] font-bold uppercase text-cream/60">
            Booking {card.ref}
          </p>
          <p className="truncate font-extrabold">{card.occasion}</p>
        </div>
        <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-1 text-[0.7rem] font-bold">
          {card.status}
        </span>
      </div>
      <dl className="space-y-2.5 px-4 py-3.5 text-sm">
        <Row icon={CalendarDays} label="Date and time">
          {formatDate(card.date, { weekday: "short" })} ·{" "}
          {formatTime(card.time)}
        </Row>
        <Row icon={Users} label="Guests">
          {card.guests.toLocaleString("en-NG")} guests
        </Row>
        <Row icon={MapPin} label="Venue">
          {card.venue}
          {card.landmark && (
            <span className="text-muted"> · {card.landmark}</span>
          )}
          <span className="text-muted"> · {card.venueType}</span>
        </Row>
        {card.items.length > 0 && (
          <Row icon={ClipboardList} label="Menu">
            <ul className="space-y-0.5">
              {card.items.map((i) => (
                <li key={i.label}>
                  {i.label} <span className="text-muted">× {i.qty}</span>
                </li>
              ))}
            </ul>
          </Row>
        )}
        {card.services.length > 0 && (
          <Row icon={Sparkles} label="Extras">
            {card.services
              .map((s) => (s.qty > 1 ? `${s.label} × ${s.qty}` : s.label))
              .join(", ")}
          </Row>
        )}
        {card.notes && (
          <Row icon={StickyNote} label="Notes">
            <span className="italic">“{card.notes}”</span>
          </Row>
        )}
        {showPhone && (
          <Row icon={Phone} label="Contact">
            {card.contactName} · {card.contactPhone}
          </Row>
        )}
      </dl>
      <div className="flex items-end justify-between gap-3 border-t border-dashed border-line bg-cream-100/50 px-4 py-3">
        <span className="text-xs font-bold text-muted">
          {card.quoteKobo != null ? "Quoted total" : "Estimate"}
        </span>
        <span className="text-right">
          <span className="block text-lg font-extrabold leading-tight">
            {formatNaira(card.quoteKobo ?? card.estimateKobo)}
          </span>
          {card.depositKobo != null && (
            <span className="block text-xs font-bold text-red">
              Deposit {formatNaira(card.depositKobo)}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}

function Row({
  icon: Icon,
  label,
  children,
}: {
  icon: typeof Users;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-2.5">
      <dt className="sr-only">{label}</dt>
      <Icon aria-hidden className="mt-0.5 h-4 w-4 shrink-0 text-green" />
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}
