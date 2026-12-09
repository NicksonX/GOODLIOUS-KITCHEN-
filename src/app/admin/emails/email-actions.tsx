"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RotateCw } from "lucide-react";
import { retryEmail } from "@/app/actions/admin";

export function EmailActions({ id, canResend }: { id: string; canResend: boolean }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);
  if (!canResend) return null;
  return (
    <div className="mt-2 flex items-center gap-3">
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await retryEmail(id);
            setMsg(r.ok ? "Sent." : "Still failing. Check the email settings.");
            router.refresh();
          })
        }
        className="inline-flex items-center gap-1.5 rounded-full bg-ink px-3.5 py-1.5 text-sm font-bold text-cream disabled:opacity-60"
      >
        <RotateCw className={pending ? "h-4 w-4 animate-spin" : "h-4 w-4"} /> Try again
      </button>
      {msg && <span className="text-sm text-muted">{msg}</span>}
    </div>
  );
}
