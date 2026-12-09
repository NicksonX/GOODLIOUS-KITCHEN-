"use client";

import { LoaderCircle, Send } from "lucide-react";
import { useTransition } from "react";
import { sendWhatsAppTest } from "@/app/actions/admin";
import { toast } from "@/lib/client-store";

export function WhatsAppTestButton() {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await sendWhatsAppTest();
          toast({ title: r.ok ? "Test sent" : "Couldn't send", body: r.message, tone: r.ok ? "good" : "bad" });
        })
      }
      className="inline-flex h-11 items-center gap-2 rounded-full bg-green px-5 text-sm font-extrabold text-cream transition hover:bg-green-600 disabled:opacity-60"
    >
      {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />} Send a test message
    </button>
  );
}
