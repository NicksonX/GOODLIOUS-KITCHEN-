import Image from "next/image";
import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { photo } from "@/config/photos";
import type { Tone } from "@/lib/status";
import { cn, positioned } from "@/lib/utils";

/* ------------------------------ Buttons ------------------------------ */

type Variant = "primary" | "green" | "outline" | "ghost" | "white" | "soft";
type Size = "sm" | "md" | "lg";

const base =
  "group/btn relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-full font-bold transition-[transform,background-color,box-shadow,color] duration-200 active:scale-[0.97] disabled:opacity-50 disabled:active:scale-100";
const variants: Record<Variant, string> = {
  primary: "bg-red text-white shadow-[0_10px_24px_-10px_rgb(212_42_30/0.7)] hover:bg-red-600 hover:shadow-[0_14px_28px_-10px_rgb(212_42_30/0.75)]",
  green: "bg-green text-cream hover:bg-green-600",
  outline: "border-[1.5px] border-ink/15 bg-white text-ink hover:border-ink/40",
  ghost: "text-ink hover:bg-ink/5",
  white: "bg-white text-ink shadow-card hover:shadow-lift",
  soft: "bg-cream-100 text-ink hover:bg-cream-200",
};
const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-sm",
  md: "h-12 px-6 text-[0.95rem]",
  lg: "h-14 px-8 text-base",
};

export function buttonClass(variant: Variant = "primary", size: Size = "md", className?: string) {
  return cn(base, variants[variant], sizes[size], className);
}

export function Button({ variant = "primary", size = "md", className, ...props }: ComponentProps<"button"> & { variant?: Variant; size?: Size }) {
  return <button className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant = "primary", size = "md", className, ...props }: ComponentProps<typeof Link> & { variant?: Variant; size?: Size }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

/* ------------------------------- Images ------------------------------ */

export function FoodImage({
  id,
  sizes,
  className,
  imgClassName,
  priority,
  alt,
}: {
  id: string;
  sizes: string;
  className?: string;
  imgClassName?: string;
  priority?: boolean;
  alt?: string;
}) {
  const p = photo(id);
  return (
    <div className={cn(positioned(className), "overflow-hidden bg-cream-200", className)}>
      <Image
        src={p.file}
        alt={alt ?? p.alt}
        fill
        sizes={sizes}
        priority={priority}
        className={cn("object-cover", imgClassName)}
        style={{ objectPosition: p.focus }}
      />
    </div>
  );
}

/* ------------------------------- Badges ------------------------------ */

const toneClass: Record<Tone, string> = {
  neutral: "bg-ink/6 text-ink/70",
  waiting: "bg-gold-soft text-[#7a5200]",
  action: "bg-red-soft text-red-700",
  good: "bg-green-soft text-green-600",
  stopped: "bg-ink/8 text-ink/50 line-through decoration-1",
};
const dotClass: Record<Tone, string> = {
  neutral: "bg-ink/40",
  waiting: "bg-gold",
  action: "bg-red",
  good: "bg-green-500",
  stopped: "bg-ink/30",
};

export function StatusPill({ tone, children, pulse, className }: { tone: Tone; children: ReactNode; pulse?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold", toneClass[tone], className)}>
      <span className={cn("relative h-1.5 w-1.5 rounded-full", dotClass[tone])}>
        {pulse && <span className={cn("absolute inset-0 animate-ping rounded-full", dotClass[tone])} />}
      </span>
      {children}
    </span>
  );
}

export function Tag({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[0.7rem] font-bold", className)}>{children}</span>;
}

/* ------------------------------- Layout ------------------------------ */

export function SectionHeading({
  eyebrow,
  title,
  body,
  action,
  className,
  center,
}: {
  eyebrow?: string;
  title: ReactNode;
  body?: ReactNode;
  action?: ReactNode;
  className?: string;
  center?: boolean;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", center && "flex-col items-center text-center", className)}>
      <div className={cn("max-w-2xl", center && "mx-auto")}>
        {eyebrow && <p className="eyebrow mb-2">{eyebrow}</p>}
        <h2 className="headline text-3xl sm:text-4xl lg:text-[2.75rem]">{title}</h2>
        {body && <p className="mt-3 text-base text-muted sm:text-lg">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ icon, title, body, action }: { icon: ReactNode; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-3xl border-2 border-dashed border-line bg-white/60 px-6 py-14 text-center">
      <div className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-cream-100 text-red">{icon}</div>
      <h3 className="text-lg font-extrabold">{title}</h3>
      {body && <p className="mt-1 max-w-sm text-muted">{body}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Field({ label, hint, error, children, htmlFor, className }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string; className?: string }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-bold text-ink">
        {label}
      </label>
      {children}
      {error ? (
        <p className="mt-1.5 text-sm font-semibold text-red-700" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-sm text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export function Kbd({ children }: { children: ReactNode }) {
  return <kbd className="rounded-md border border-line bg-white px-1.5 py-0.5 font-sans text-[0.7rem] font-bold text-muted">{children}</kbd>;
}
