"use client";

import { LoaderCircle } from "lucide-react";
import { useActionState } from "react";
import { updateProfile } from "@/app/actions/auth";
import { buttonClass, Field } from "@/components/ui";
import { cn } from "@/lib/utils";

export function ProfileForm({ name, phone, next }: { name: string; phone: string; next?: string }) {
  const [state, action, pending] = useActionState(updateProfile, null);
  return (
    <form action={action} className="card grid gap-4 p-5 sm:p-6">
      {next && <input type="hidden" name="next" value={next} />}
      {state?.message && <p className={cn("rounded-2xl px-4 py-3 text-sm font-semibold", state.ok ? "bg-green-soft text-green" : "bg-red-soft text-red-700")}>{state.message}</p>}
      <Field label="Name" htmlFor="name">
        <input id="name" name="name" defaultValue={name} required autoComplete="name" className="field" />
      </Field>
      <Field label="Phone" htmlFor="phone" hint="Riders and the events team call this number">
        <input id="phone" name="phone" defaultValue={phone} required type="tel" inputMode="tel" autoComplete="tel" placeholder="0803 123 4567" autoFocus={!phone} className="field" />
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("primary", "md", "justify-self-start")}>
        {pending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : "Save changes"}
      </button>
    </form>
  );
}
