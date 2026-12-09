import { cn } from "@/lib/utils";

/**
 * Goodlicious lockup. The "g" mark is the original round-stroke logo from
 * public/brand, recoloured to the new pepper red with a gold seed.
 */
const G_PATH = "M7,72 A21,21 0 1 0 49,72 A21,21 0 1 0 7,72 M49,51 V110 A15,14 0 0 1 32,124";

export function LogoMark({ className, title = "Goodlicious" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 128 128" className={className} role="img" aria-label={title}>
      <rect width="128" height="128" rx="34" fill="#D42A1E" />
      <g transform="translate(39.15,-16.54) scale(0.92)">
        <path d={G_PATH} fill="none" stroke="#FFF8EE" strokeWidth="16.1" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="11" cy="124" r="9.78" fill="#F2B53A" />
      </g>
    </svg>
  );
}

export function Logo({ className, reverse = false }: { className?: string; reverse?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <LogoMark className="h-9 w-9 shrink-0" />
      <span className={cn("text-[1.35rem] font-extrabold tracking-[-0.045em]", reverse ? "text-cream" : "text-ink")}>
        goodlicious<span className="text-gold">.</span>
      </span>
    </span>
  );
}
