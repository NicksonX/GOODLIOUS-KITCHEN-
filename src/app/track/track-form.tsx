"use client";

import { ArrowRight, LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useActionState, useEffect } from "react";
import { trackLookup } from "@/app/actions/orders";
import { buttonClass, Field } from "@/components/ui";

export function TrackForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(trackLookup, null);
  useEffect(() => {
    if (state?.ok) router.push(state.href);
  }, [state, router]);
  return (
    <form action={action} className="grid gap-4">
      {state && !state.ok && (
        <p role="alert" className="rounded-2xl bg-red-soft px-4 py-3 text-sm font-semibold text-red-700">
          {state.message}
        </p>
      )}
      <Field label="Reference" htmlFor="ref" hint="e.g. GL-7K2M9Q">
        <input id="ref" name="ref" required autoCapitalize="characters" className="field uppercase tracking-wider" placeholder="GL-XXXXXX" />
      </Field>
      <Field label="Phone number used" htmlFor="phone">
        <input id="phone" name="phone" required type="tel" inputMode="tel" autoComplete="tel" className="field" placeholder="0803 123 4567" />
      </Field>
      <button type="submit" disabled={pending} className={buttonClass("primary", "lg")}>
        {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : <>Find it <ArrowRight className="h-5 w-5" /></>}
      </button>
    </form>
  );
}
