import { Smartphone } from "lucide-react";
import Link from "next/link";
import { whatsappStatus } from "@/lib/whatsapp";
import { cn } from "@/lib/utils";

export function WhatsAppChip() {
  const wa = whatsappStatus();
  return (
    <Link
      href="/admin/settings#whatsapp"
      title={
        wa.connected
          ? `New messages also go to ${wa.number}`
          : "Connect WhatsApp to get chats on your phone"
      }
      className={cn(
        "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold",
        wa.connected
          ? "bg-green-soft text-green"
          : "bg-cream-100 text-muted hover:text-ink",
      )}
    >
      <Smartphone className="h-3.5 w-3.5" />{" "}
      {wa.connected ? "WhatsApp on" : "WhatsApp off"}
    </Link>
  );
}
