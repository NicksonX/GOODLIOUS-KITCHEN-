"use client";

import { AnimatePresence, motion } from "motion/react";
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCheck,
  ChefHat,
  FileText,
  LoaderCircle,
  MessageCircleMore,
  SendHorizontal,
  Smartphone,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useTransition,
  type ReactNode,
} from "react";
import {
  markChatRead,
  ownerAcceptChat,
  ownerCloseChat,
  ownerMarkChatRead,
  ownerSendChatMessage,
  sendChatMessage,
} from "@/app/actions/chat";
import { CHAT_MAX_LENGTH, firstName, type ChatView } from "@/lib/chat-view";
import type { ChatMessage } from "@/lib/db/types";
import { cn, formatClock, initials } from "@/lib/utils";
import { BookingCardView } from "./booking-card-view";

type Side = "customer" | "owner";

const CUSTOMER_STARTERS = [
  "Hi! I have a few questions about my event",
  "Can I change the menu?",
  "Can we do a food tasting?",
  "Can I pay the deposit in two parts?",
  "Do you bring plates and chafing dishes?",
];
const OWNER_QUICK = (name: string) => [
  `Hi ${name}! Thanks for reaching out. Let me look at your booking.`,
  "Yes, we can do that. I’ll update your quote today.",
  "Can I call you to go through the menu?",
  "Your quote is ready on your booking page.",
];

function dayLabel(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(Date.now() - 86_400_000);
  const same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  if (same(d, today)) return "Today";
  if (same(d, y)) return "Yesterday";
  return d.toLocaleDateString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "Africa/Lagos",
  });
}

export function EventChat({
  bookingRef,
  side,
  initial,
  occasion,
  hours,
  headerActions,
  whatsappOn = false,
  backHref,
  bookingHref,
  className,
}: {
  bookingRef: string;
  side: Side;
  initial: ChatView | null;
  occasion?: string;
  hours?: string;
  headerActions?: ReactNode;
  /** Owner side: the kitchen's WhatsApp is connected, so replies can come from there too. */
  whatsappOn?: boolean;
  backHref?: string;
  bookingHref?: string;
  className?: string;
}) {
  const [chat, setChat] = useState<ChatView | null>(initial);
  const [body, setBody] = useState("");
  const [optimistic, setOptimistic] = useState<ChatMessage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const scroller = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const lastMarked = useRef<string | null>(null);
  const router = useRouter();
  const me = side === "customer" ? "customer" : "owner";

  // Pick up the other side's messages while the screen is open.
  useEffect(() => {
    let stop = false;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(
          `/api/chats/${bookingRef}${side === "owner" ? "?as=owner" : ""}`,
          { cache: "no-store" },
        );
        if (!res.ok || stop) return;
        const data = (await res.json()) as { chat: ChatView | null };
        if (!stop && data.chat) setChat(data.chat);
      } catch {
        // Offline for a moment: try again on the next tick.
      }
    };
    const t = window.setInterval(tick, 4000);
    return () => {
      stop = true;
      window.clearInterval(t);
    };
  }, [bookingRef, side]);

  const messages = chat
    ? [...chat.messages, ...(optimistic ? [optimistic] : [])]
    : optimistic
      ? [optimistic]
      : [];
  const lastId = messages.at(-1)?.id;

  // Keep the newest message in view, and mark the chat as read.
  useEffect(() => {
    const el = scroller.current;
    // Jump straight to the end when the chat opens; glide for new messages after that.
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: lastMarked.current ? "smooth" : "instant" });
    if (!chat || !lastId || lastMarked.current === lastId) return;
    lastMarked.current = lastId;
    // Refresh afterwards so unread badges in the menus catch up.
    (side === "owner" ? ownerMarkChatRead : markChatRead)(bookingRef)
      .then(() => router.refresh())
      .catch(() => {});
  }, [lastId, chat, side, bookingRef, router]);

  const send = useCallback(
    (text: string) => {
      const t = text.trim();
      if (!t || pending) return;
      setError(null);
      setBody("");
      setOptimistic({
        id: "pending",
        from: me,
        body: t,
        at: new Date().toISOString(),
      });
      start(async () => {
        const r =
          side === "owner"
            ? await ownerSendChatMessage(bookingRef, t)
            : await sendChatMessage(bookingRef, t);
        setOptimistic(null);
        if (r.ok) setChat(r.chat);
        else {
          setError(r.message);
          setBody(t);
        }
      });
    },
    [bookingRef, me, pending, side],
  );

  function endChat() {
    if (
      !window.confirm(
        `End the chat with ${customerFirst}? They can write again any time to reopen it.`,
      )
    )
      return;
    start(async () => {
      const r = await ownerCloseChat(bookingRef);
      if (r.ok) setChat(r.chat);
      else setError(r.message);
    });
  }

  function accept() {
    start(async () => {
      const r = await ownerAcceptChat(bookingRef);
      if (r.ok) {
        setChat(r.chat);
        input.current?.focus();
      } else setError(r.message);
    });
  }

  const status = chat?.status ?? "none";
  const ownerFirst = chat?.ownerName ?? "Goodlicious";
  const customerFirst = chat ? firstName(chat.customerName) : "there";
  const gate = side === "owner" && status === "requested";
  const lastMine = [...messages].reverse().find((m) => m.from === me);
  const seen = Boolean(
    lastMine &&
    chat?.otherReadAt &&
    chat.otherReadAt >= lastMine.at &&
    lastMine.id !== "pending",
  );

  let lastDay = "";

  return (
    <div
      className={cn("card flex min-h-0 flex-col overflow-hidden", className)}
    >
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-line px-3 py-3 sm:px-5">
        {backHref && (
          <Link
            href={backHref}
            aria-label="All chats"
            className="-mr-1 grid h-9 w-9 shrink-0 place-items-center rounded-full hover:bg-cream-100 xl:hidden"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
        )}
        <span
          className={cn(
            "relative grid h-10 w-10 shrink-0 place-items-center rounded-full font-extrabold sm:h-11 sm:w-11",
            side === "customer" ? "bg-green text-cream" : "bg-red text-white",
          )}
        >
          {side === "customer" ? (
            <ChefHat className="h-5 w-5" />
          ) : (
            initials(chat?.customerName ?? "?")
          )}
          <span
            className={cn(
              "absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full ring-2 ring-white",
              status === "active"
                ? "bg-green-500"
                : status === "requested"
                  ? "bg-gold"
                  : "bg-cream-200",
            )}
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-extrabold">
            {side === "customer"
              ? "Goodlicious events team"
              : (chat?.customerName ?? "Customer")}
          </p>
          <p className="truncate text-xs text-muted">
            {side === "customer"
              ? status === "active"
                ? `${ownerFirst} is in the chat`
                : status === "requested"
                  ? "Waiting for the team to join"
                  : status === "closed"
                    ? "Chat closed · write to open it again"
                    : (hours ?? "Usually replies within 15 minutes")
              : status === "requested"
                ? "New chat request · accept to reply"
                : status === "active"
                  ? `Booking ${bookingRef} · in progress`
                  : `Booking ${bookingRef} · closed`}
          </p>
        </div>
        {bookingHref && (
          <Link
            href={bookingHref}
            aria-label="Open booking"
            className={cn("h-9 shrink-0 items-center gap-1.5 rounded-full bg-cream-100 px-3 text-xs font-extrabold transition hover:bg-cream-200", side === "owner" ? "hidden sm:inline-flex" : "inline-flex")}
          >
            <FileText className="h-4 w-4" />{" "}
            <span className="hidden sm:inline">Booking</span>
          </Link>
        )}
        {headerActions}
        {side === "owner" && status === "active" && (
          <button
            type="button"
            onClick={endChat}
            disabled={pending}
            className="inline-flex h-9 shrink-0 items-center rounded-full px-2 text-xs font-extrabold text-muted transition hover:bg-red-soft hover:text-red-700 sm:px-3"
          >
            End
          </button>
        )}
      </div>

      {/* Messages */}
      <div
        ref={scroller}
        role="log"
        aria-live="polite"
        aria-label="Messages"
        className="min-h-0 flex-1 space-y-3 overflow-y-auto bg-cream-100/50 px-3 py-4 sm:px-5"
      >
        {messages.length === 0 && side === "customer" && (
          <div className="mx-auto max-w-sm py-6 text-center">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-green-soft text-green">
              <MessageCircleMore className="h-7 w-7" />
            </span>
            <p className="mt-3 text-lg font-extrabold">
              Questions about your {occasion?.toLowerCase() ?? "event"}?
            </p>
            <p className="mt-1 text-sm text-muted">
              Say hi to our events team. They’ll see everything you booked, so
              you don’t have to type it all again.
            </p>
          </div>
        )}
        <AnimatePresence initial={false}>
          {messages.map((m) => {
            const day = dayLabel(m.at);
            const showDay = day !== lastDay;
            lastDay = day;
            return (
              <motion.div
                key={m.id}
                layout="position"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25 }}
              >
                {showDay && (
                  <p className="mb-3 mt-1 text-center text-[0.7rem] font-extrabold text-muted">
                    {day}
                  </p>
                )}
                <Message
                  m={m}
                  me={me}
                  side={side}
                  ownerFirst={ownerFirst}
                  customerFirst={customerFirst}
                />
              </motion.div>
            );
          })}
        </AnimatePresence>
        {lastMine && side === "customer" && messages.filter((m) => m.from !== "system").at(-1) === lastMine && (
          <p className="flex items-center justify-end gap-1 pr-1 text-[0.7rem] font-bold text-muted">
            {lastMine.id === "pending" ? (
              <>
                <LoaderCircle className="h-3 w-3 animate-spin" /> Sending
              </>
            ) : seen ? (
              <>
                <CheckCheck className="h-3.5 w-3.5 text-green" /> Seen
              </>
            ) : (
              <>
                <Check className="h-3.5 w-3.5" /> Sent
              </>
            )}
          </p>
        )}
      </div>

      {/* Footer */}
      {gate ? (
        <div className="border-t border-line bg-gold-soft/40 p-4">
          <p className="text-sm">
            <strong>{customerFirst}</strong> wants to chat about their booking.
            Check the details above, then accept to reply here{whatsappOn ? " or on WhatsApp" : ""}.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={accept}
              disabled={pending}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-green px-5 font-extrabold text-cream transition hover:bg-green-600 disabled:opacity-60"
            >
              {pending ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}{" "}
              Accept chat
            </button>
          </div>
        </div>
      ) : (
        <>
          {(messages.length === 0 ||
            (side === "owner" &&
              status === "active" &&
              messages.filter((m) => m.from === "owner").length === 0)) && (
            <div className="no-scrollbar flex gap-2 overflow-x-auto border-t border-line px-3 pt-3 sm:px-5">
              {(side === "customer"
                ? CUSTOMER_STARTERS
                : OWNER_QUICK(customerFirst)
              ).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() =>
                    side === "customer"
                      ? send(q)
                      : (setBody(q), input.current?.focus())
                  }
                  className="shrink-0 rounded-full border border-line bg-white px-3.5 py-2 text-xs font-bold transition hover:border-green hover:text-green"
                >
                  {q}
                </button>
              ))}
            </div>
          )}
          {error && (
            <p
              role="alert"
              className="mx-3 mt-3 rounded-xl bg-red-soft px-3 py-2 text-sm font-semibold text-red-700 sm:mx-5"
            >
              {error}
            </p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send(body);
            }}
            className="flex items-end gap-2 p-3 sm:px-5"
          >
            <label className="sr-only" htmlFor={`chat-${bookingRef}`}>
              Message
            </label>
            <textarea
              id={`chat-${bookingRef}`}
              ref={input}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              onKeyDown={(e) => {
                if (
                  e.key === "Enter" &&
                  !e.shiftKey &&
                  !e.nativeEvent.isComposing
                ) {
                  e.preventDefault();
                  send(body);
                }
              }}
              rows={1}
              maxLength={CHAT_MAX_LENGTH}
              placeholder={
                side === "customer"
                  ? status === "none"
                    ? "Say hi to the events team…"
                    : "Message the events team…"
                  : `Reply to ${customerFirst}…`
              }
              className="field !h-auto max-h-36 min-h-12 flex-1 resize-none py-3"
            />
            <motion.button
              whileTap={{ scale: 0.9 }}
              type="submit"
              disabled={pending || !body.trim()}
              aria-label="Send message"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-red text-white transition hover:bg-red-700 disabled:opacity-40"
            >
              {pending ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <SendHorizontal className="h-5 w-5" />
              )}
            </motion.button>
          </form>
        </>
      )}
    </div>
  );
}

function Message({
  m,
  me,
  side,
  ownerFirst,
  customerFirst,
}: {
  m: ChatMessage;
  me: string;
  side: Side;
  ownerFirst: string;
  customerFirst: string;
}) {
  if (m.from === "system") {
    if (m.card) {
      return (
        <div className="mx-auto max-w-sm">
          <p className="mb-2 text-center text-[0.7rem] font-bold text-muted">
            {side === "customer"
              ? "We shared your booking with the team"
              : "Booking details"}
          </p>
          <BookingCardView card={m.card} showPhone={side === "owner"} />
          {side === "owner" && (
            <Link href={`/admin/bookings/${m.card.ref}`} className="mt-2 flex h-10 items-center justify-center gap-1.5 rounded-full bg-white text-sm font-extrabold text-green shadow-card transition hover:bg-green hover:text-cream">
              <FileText className="h-4 w-4" /> Open booking &amp; send quote
            </Link>
          )}
        </div>
      );
    }
    return (
      <p className="mx-auto w-fit max-w-[90%] rounded-full bg-white/80 px-3 py-1.5 text-center text-xs font-semibold text-muted shadow-card">
        {m.body}
      </p>
    );
  }
  const mine = m.from === me;
  const who =
    m.from === "owner" ? `${ownerFirst} · Goodlicious` : customerFirst;
  return (
    <div className={cn("flex items-end gap-2", mine && "flex-row-reverse")}>
      {!mine && (
        <span
          className={cn(
            "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.65rem] font-extrabold",
            m.from === "owner" ? "bg-green text-cream" : "bg-red text-white",
          )}
        >
          {m.from === "owner" ? (
            <ChefHat className="h-3.5 w-3.5" />
          ) : (
            initials(customerFirst)
          )}
        </span>
      )}
      <div className={cn("max-w-[82%] sm:max-w-[70%]", mine && "text-right")}>
        <div
          className={cn(
            "whitespace-pre-line break-words rounded-3xl px-4 py-2.5 text-left text-[0.95rem] leading-snug",
            mine
              ? "rounded-br-lg bg-ink text-cream"
              : "rounded-bl-lg bg-white shadow-card",
            m.id === "pending" && "opacity-60",
          )}
        >
          {m.body}
        </div>
        <p
          className={cn(
            "mt-1 flex items-center gap-1.5 px-1 text-[0.7rem] text-muted",
            mine && "justify-end",
          )}
        >
          {!mine && <span className="font-bold">{who}</span>}
          <span>{formatClock(m.at)}</span>
          {side === "owner" && m.via === "whatsapp" && (
            <span className="inline-flex items-center gap-0.5 font-bold text-green">
              <Smartphone className="h-3 w-3" /> via WhatsApp
            </span>
          )}
          {side === "owner" && m.from === "customer" && m.relay === "sent" && (
            <span className="font-bold text-green">
              · sent to your WhatsApp
            </span>
          )}
          {side === "owner" &&
            m.from === "customer" &&
            m.relay === "failed" && (
              <span className="inline-flex items-center gap-0.5 font-bold text-red-700">
                <AlertTriangle className="h-3 w-3" /> didn’t reach WhatsApp
              </span>
            )}
        </p>
      </div>
    </div>
  );
}
