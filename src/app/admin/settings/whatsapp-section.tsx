import { CheckCircle2, CircleAlert, Smartphone } from "lucide-react";
import { headers } from "next/headers";
import { whatsappLog, whatsappStatus } from "@/lib/whatsapp";
import { cn, timeAgo } from "@/lib/utils";
import { WhatsAppTestButton } from "./whatsapp-test";

const STEPS = [
  "Create a Meta developer app (type: Business) and add the WhatsApp product.",
  "Add a phone number for the business. Use a new SIM, not the one on your personal WhatsApp.",
  "Copy the phone number ID, a permanent access token and the app secret into the server settings (WHATSAPP_… in .env).",
  "Set WHATSAPP_OWNER_NUMBER to the phone you’ll reply from, and message the business number once from it.",
  "In the app’s WhatsApp → Configuration, paste the webhook address below with your verify token and subscribe to “messages”.",
  "Optional: get a message template approved so chats still reach you after 24 hours of quiet (WHATSAPP_TEMPLATE_NAME).",
];

export async function WhatsAppSection() {
  const wa = whatsappStatus();
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "your-site.com";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const log = await whatsappLog();
  return (
    <section id="whatsapp" className="card scroll-mt-24 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex gap-4">
          <span className={cn("grid h-12 w-12 shrink-0 place-items-center rounded-2xl", wa.connected ? "bg-green text-cream" : "bg-cream-100 text-muted")}>
            <Smartphone className="h-6 w-6" />
          </span>
          <div>
            <h2 className="font-extrabold">Reply to event chats from WhatsApp</h2>
            <p className="mt-0.5 max-w-xl text-sm text-muted">
              {wa.connected
                ? `On. New chat messages go to ${wa.number}. Swipe to reply on a message and your answer shows up in the customer’s chat on the website.`
                : "Off. Chats still work here in the dashboard. Connect WhatsApp to get them on your phone and reply from there."}
            </p>
          </div>
        </div>
        <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold", wa.connected ? "bg-green-soft text-green" : "bg-cream-100 text-muted")}>
          {wa.connected ? <CheckCircle2 className="h-4 w-4" /> : <CircleAlert className="h-4 w-4" />} {wa.connected ? "Connected" : "Not connected"}
        </span>
      </div>

      {wa.connected ? (
        <div className="mt-5 space-y-4">
          <div className="rounded-2xl bg-cream-100/70 p-4 text-sm">
            <p className="font-extrabold">On WhatsApp you can</p>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-muted">
              <li>Swipe to reply on a customer’s message to answer them.</li>
              <li>Start a message with the booking reference (e.g. EV-4KQ7M2) to pick a chat.</li>
              <li>Reply <strong className="text-ink">ACCEPT</strong> to join a chat, or <strong className="text-ink">END</strong> to close it.</li>
            </ul>
          </div>
          <WhatsAppTestButton />
          {log.length > 0 && (
            <div>
              <p className="text-xs font-extrabold text-muted">Recent activity</p>
              <ul className="mt-2 divide-y divide-line rounded-2xl border border-line text-sm">
                {log.map((l, i) => (
                  <li key={i} className="flex items-center justify-between gap-3 px-4 py-2.5">
                    <span className="min-w-0 truncate">
                      <span className={cn("mr-2 font-extrabold", l.ok ? "text-green" : "text-red-700")}>{l.dir === "out" ? "Sent" : "Received"}</span>
                      {l.detail}
                    </span>
                    <span className="shrink-0 text-xs text-muted">{timeAgo(l.at)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <ol className="mt-5 space-y-3 text-sm">
          {STEPS.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-cream-100 text-xs font-extrabold">{i + 1}</span>
              <span className="text-muted">{s}</span>
            </li>
          ))}
          <li className="rounded-2xl bg-cream-100/70 p-4">
            <p className="text-xs font-extrabold text-muted">Webhook address</p>
            <code className="mt-1 block break-all text-sm font-bold">{`${proto}://${host}/api/whatsapp/webhook`}</code>
          </li>
        </ol>
      )}
    </section>
  );
}
