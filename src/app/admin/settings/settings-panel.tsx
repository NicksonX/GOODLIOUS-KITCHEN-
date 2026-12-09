"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { setAccepting, setAnnouncement } from "@/app/actions/admin";
import { buttonClass, Field } from "@/components/ui";
import { toast } from "@/lib/client-store";
import { cn } from "@/lib/utils";

export function SettingsPanel({ accepting, announcement }: { accepting: boolean; announcement: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <div className="grid max-w-3xl gap-5">
      <section className="card flex items-center gap-4 p-5 sm:p-6">
        <div className="flex-1">
          <h2 className="font-extrabold">Taking orders</h2>
          <p className="text-sm text-muted">Turn off when the kitchen is full or closed. Customers can still browse and book catering.</p>
        </div>
        <button type="button" role="switch" aria-checked={accepting} aria-label="Taking orders" disabled={pending} onClick={() => start(async () => (await setAccepting(!accepting), router.refresh()))} className={cn("relative h-9 w-16 shrink-0 rounded-full transition", accepting ? "bg-green-500" : "bg-cream-300")}>
          <span className={cn("absolute top-1 h-7 w-7 rounded-full bg-white shadow transition-all", accepting ? "left-8" : "left-1")} />
        </button>
      </section>
      <form
        action={(f) =>
          start(async () => {
            await setAnnouncement(f);
            toast({ title: "Banner updated", tone: "good" });
            router.refresh();
          })
        }
        className="card grid gap-3 p-5 sm:p-6"
      >
        <h2 className="font-extrabold">Announcement banner</h2>
        <Field label="Shown in red at the top of every page. Leave empty to hide." htmlFor="announcement">
          <input id="announcement" name="announcement" defaultValue={announcement} maxLength={140} placeholder="e.g. Free delivery in GRA this weekend" className="field" />
        </Field>
        <button type="submit" disabled={pending} className={buttonClass("primary", "md", "justify-self-start")}>
          {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Save banner"}
        </button>
      </form>
    </div>
  );
}
