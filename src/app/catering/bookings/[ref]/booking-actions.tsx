"use client";

import { CheckCircle2, LoaderCircle, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { acceptQuote, cancelBooking } from "@/app/actions/catering";
import { buttonClass } from "@/components/ui";
import { toast } from "@/lib/client-store";
import type { BookingStatus } from "@/lib/db/types";

export function BookingActions({ refCode, status, canAccept }: { refCode: string; status: BookingStatus; canAccept: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const canCancel = ["new", "reviewing", "quoted"].includes(status);
  if (!canAccept && !canCancel) return null;
  return (
    <div className="flex flex-wrap gap-3">
      {canAccept && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              const r = await acceptQuote(refCode);
              if (r.ok) {
                toast({ title: "Quote accepted", body: "We'll send deposit details shortly.", tone: "good" });
                router.refresh();
              } else toast({ title: "Couldn't accept", body: r.message, tone: "bad" });
            })
          }
          className={buttonClass("primary", "lg")}
        >
          {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <CheckCircle2 className="h-5 w-5" />} Accept quote
        </button>
      )}
      {canCancel && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            confirm("Cancel this booking request?") &&
            start(async () => {
              const r = await cancelBooking(refCode);
              if (r.ok) router.refresh();
              else toast({ title: "Couldn't cancel", body: r.message, tone: "bad" });
            })
          }
          className={buttonClass("outline", "lg")}
        >
          <X className="h-5 w-5" /> Cancel request
        </button>
      )}
    </div>
  );
}
