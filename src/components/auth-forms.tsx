"use client";

import { motion } from "motion/react";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { signIn, signUp, type FormState } from "@/app/actions/auth";
import { cn } from "@/lib/utils";
import { buttonClass, Field } from "./ui";

function Submit({ children }: { children: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={buttonClass("primary", "lg", "w-full")}>
      {pending ? <LoaderCircle className="h-5 w-5 animate-spin" /> : children}
    </button>
  );
}

function PasswordInput({ name, autoComplete, invalid }: { name: string; autoComplete: string; invalid?: boolean }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input id={name} name={name} type={show ? "text" : "password"} required autoComplete={autoComplete} className="field pr-12" aria-invalid={invalid || undefined} />
      <button type="button" onClick={() => setShow((s) => !s)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-cream-100">
        {show ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
      </button>
    </div>
  );
}

function Alert({ state }: { state: FormState }) {
  if (!state?.message) return null;
  return (
    <motion.p initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} role="alert" className={cn("rounded-2xl px-4 py-3 text-sm font-semibold", state.ok ? "bg-green-soft text-green" : "bg-red-soft text-red-700")}>
      {state.message}
    </motion.p>
  );
}

export function SignInForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signIn, null);
  return (
    <form action={action} className="grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      <Alert state={state} />
      <Field label="Email" htmlFor="email">
        <input id="email" name="email" type="email" required autoComplete="email" className="field" />
      </Field>
      <Field label="Password" htmlFor="password">
        <PasswordInput name="password" autoComplete="current-password" />
      </Field>
      <Submit>Sign in</Submit>
      <p className="text-center text-sm text-muted">
        New here?{" "}
        <Link href={next ? `/sign-up?next=${encodeURIComponent(next)}` : "/sign-up"} className="font-extrabold text-red hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignUpForm({ next }: { next?: string }) {
  const [state, action] = useActionState(signUp, null);
  const f = state?.fields ?? {};
  return (
    <form action={action} className="grid gap-4" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      <Alert state={state} />
      <Field label="Full name" htmlFor="name" error={f.name}>
        <input id="name" name="name" required autoComplete="name" className="field" aria-invalid={!!f.name || undefined} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Email" htmlFor="email" error={f.email}>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" aria-invalid={!!f.email || undefined} />
        </Field>
        <Field label="Phone" htmlFor="phone" error={f.phone} hint="The rider calls this number">
          <input id="phone" name="phone" type="tel" required autoComplete="tel" inputMode="tel" placeholder="0803 123 4567" className="field" aria-invalid={!!f.phone || undefined} />
        </Field>
      </div>
      <Field label="Password" htmlFor="password" error={f.password} hint="At least 8 characters">
        <PasswordInput name="password" autoComplete="new-password" invalid={!!f.password} />
      </Field>
      <Submit>Create account</Submit>
      <p className="text-center text-sm text-muted">
        Have an account?{" "}
        <Link href={next ? `/sign-in?next=${encodeURIComponent(next)}` : "/sign-in"} className="font-extrabold text-red hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
