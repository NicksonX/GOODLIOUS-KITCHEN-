"use client";

import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { formatNaira } from "@/lib/money";
import { cn } from "@/lib/utils";

/* ------------------------------- Reveal ------------------------------ */

const DESKTOP_MQ = "(min-width: 768px)";
const noopSubscribe = () => () => {};
function subscribeDesktop(cb: () => void) {
  const mq = window.matchMedia(DESKTOP_MQ);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

export function Reveal({
  children,
  delay = 0,
  y = 24,
  className,
  as = "div",
}: {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  as?: "div" | "li" | "section";
}) {
  const reduce = useReducedMotion();
  const C = motion[as];
  return (
    <C
      data-reveal=""
      className={className}
      initial={reduce ? false : { opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </C>
  );
}

/* ------------------------------ TiltCard ----------------------------- */

export function TiltCard({ children, className, max = 10, glare = true }: { children: ReactNode; className?: string; max?: number; glare?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const rx = useSpring(0, { stiffness: 200, damping: 18 });
  const ry = useSpring(0, { stiffness: 200, damping: 18 });
  const gx = useMotionValue(50);
  const gy = useMotionValue(50);
  const glareBg = useTransform([gx, gy], ([x, y]) => `radial-gradient(circle at ${x}% ${y}%, rgb(255 255 255 / 0.35), transparent 55%)`);

  function onMove(e: React.PointerEvent) {
    if (reduce || e.pointerType !== "mouse" || !ref.current) return;
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ry.set((px - 0.5) * max * 2);
    rx.set(-(py - 0.5) * max * 2);
    gx.set(px * 100);
    gy.set(py * 100);
  }
  function onLeave() {
    rx.set(0);
    ry.set(0);
  }
  return (
    <motion.div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 900 }}
      className={cn("relative [transform-style:preserve-3d]", className)}
    >
      {children}
      {glare && !reduce && <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-[inherit] opacity-0 transition-opacity duration-300 [@media(hover:hover)]:group-hover:opacity-100" style={{ background: glareBg }} />}
    </motion.div>
  );
}

/* ------------------------------- Sheet ------------------------------- */

/** Bottom sheet on phones, centred dialog (or side drawer) on larger screens. */
export function Sheet({
  open,
  onClose,
  children,
  title,
  side = "center",
  className,
  hideTitle,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title: string;
  side?: "center" | "right";
  className?: string;
  hideTitle?: boolean;
}) {
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const isDesktop = useSyncExternalStore(subscribeDesktop, () => window.matchMedia(DESKTOP_MQ).matches, () => false);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panel.current) {
        const f = panel.current.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),textarea,select,[tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0];
        const last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const html = document.documentElement;
    const sw = window.innerWidth - html.clientWidth;
    html.style.overflow = "hidden";
    html.style.paddingRight = `${sw}px`;
    const t = window.setTimeout(() => panel.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus() ?? panel.current?.focus(), 60);
    return () => {
      document.removeEventListener("keydown", onKey);
      html.style.overflow = "";
      html.style.paddingRight = "";
      window.clearTimeout(t);
      prev?.focus?.();
    };
  }, [open, onClose]);

  if (!mounted) return null;

  const mode = !isDesktop ? "bottom" : side;
  const anim =
    mode === "bottom"
      ? { initial: { y: "100%" }, animate: { y: 0 }, exit: { y: "100%" } }
      : mode === "right"
        ? { initial: { x: "100%" }, animate: { x: 0 }, exit: { x: "100%" } }
        : { initial: { opacity: 0, scale: 0.94, y: 24 }, animate: { opacity: 1, scale: 1, y: 0 }, exit: { opacity: 0, scale: 0.96, y: 12 } };

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className={cn("fixed inset-0 z-[80]", mode === "center" && "grid place-items-center p-4")} role="presentation">
          <motion.div
            className="absolute inset-0 bg-ink/45 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            tabIndex={-1}
            {...(reduce ? { initial: false, animate: {}, exit: { opacity: 0 } } : anim)}
            transition={{ type: "spring", stiffness: 380, damping: 36 }}
            drag={mode === "bottom" && !reduce ? "y" : false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, info) => {
              if (info.offset.y > 120 || info.velocity.y > 600) onClose();
            }}
            className={cn(
              "flex flex-col overflow-hidden bg-cream shadow-lift outline-none",
              mode !== "center" && "absolute",
              mode === "bottom" && "inset-x-0 bottom-0 max-h-[92dvh] rounded-t-[1.75rem]",
              mode === "right" && "inset-y-0 right-0 w-full max-w-md",
              mode === "center" && "relative max-h-[88dvh] w-[min(92vw,44rem)] rounded-[1.75rem]",
              className,
            )}
          >
            {mode === "bottom" && <div aria-hidden className="mx-auto mt-2.5 h-1.5 w-11 shrink-0 rounded-full bg-ink/15" />}
            <div className={cn("flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3 sm:px-6", hideTitle && "absolute right-0 top-0 z-10")}>
              <h2 id={titleId} className={cn("text-lg font-extrabold", hideTitle && "sr-only")}>
                {title}
              </h2>
              <button
                type="button"
                onClick={onClose}
                className="grid h-10 w-10 place-items-center rounded-full bg-white/90 text-ink shadow-card transition hover:rotate-90 hover:bg-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

/* ------------------------------ Stepper ------------------------------ */

/**
 * The Chowdeck-style control: a round "+" that grows into "− 1 +".
 */
export function QtyStepper({
  qty,
  onChange,
  min = 0,
  max = 50,
  size = "md",
  label,
  className,
  dark,
}: {
  qty: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  size?: "sm" | "md" | "lg";
  label: string;
  className?: string;
  dark?: boolean;
}) {
  const h = size === "sm" ? "h-8" : size === "lg" ? "h-12" : "h-10";
  const w = size === "sm" ? "w-8" : size === "lg" ? "w-12" : "w-10";
  const icon = size === "lg" ? "h-5 w-5" : "h-4 w-4";
  const collapsed = qty <= 0 && min === 0;
  return (
    <motion.div
      layout
      transition={{ type: "spring", stiffness: 500, damping: 34 }}
      className={cn(
        "inline-flex items-center overflow-hidden rounded-full font-extrabold",
        dark ? "bg-green text-cream" : collapsed ? "bg-red text-white shadow-pop" : "bg-white text-ink shadow-card ring-1 ring-line",
        h,
        className,
      )}
      onClick={(e) => e.stopPropagation()}
    >
      <AnimatePresence initial={false} mode="popLayout">
        {!collapsed && (
          <motion.button
            key="minus"
            type="button"
            initial={{ opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 12 }}
            onClick={() => onChange(Math.max(min, qty - 1))}
            disabled={qty <= min}
            aria-label={`Remove one ${label}`}
            className={cn("grid place-items-center rounded-full transition hover:bg-ink/5", h, w)}
          >
            {qty === 1 && min === 0 ? <Trash2 className={cn(icon, "text-red")} /> : <Minus className={icon} />}
          </motion.button>
        )}
        {!collapsed && (
          <motion.span
            key={`n${qty}`}
            initial={{ y: 10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -10, opacity: 0 }}
            className="min-w-6 text-center tabular-nums"
            aria-live="polite"
          >
            {qty}
          </motion.span>
        )}
        <motion.button
          key="plus"
          layout
          type="button"
          onClick={() => onChange(Math.min(max, qty + 1))}
          disabled={qty >= max}
          aria-label={`Add one ${label}`}
          className={cn("grid place-items-center rounded-full transition", collapsed ? "hover:bg-red-600" : "hover:bg-ink/5", h, w)}
        >
          <Plus className={icon} strokeWidth={2.75} />
        </motion.button>
      </AnimatePresence>
    </motion.div>
  );
}

/* --------------------------- Animated money -------------------------- */

export function Money({ kobo, className }: { kobo: number; className?: string }) {
  const [shown, setShown] = useState(kobo);
  const prev = useRef(kobo);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (reduce) {
      prev.current = kobo;
      return;
    }
    const controls = animate(prev.current, kobo, { duration: 0.5, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => setShown(Math.round(v / 100) * 100) });
    prev.current = kobo;
    return () => controls.stop();
  }, [kobo, reduce]);
  return <span className={cn("tabular-nums", className)}>{formatNaira(reduce ? kobo : shown)}</span>;
}

/* ------------------------------ Marquee ------------------------------ */

export function Marquee({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("marquee overflow-hidden", className)}>
      <div className="marquee-track flex w-max">
        <div className="flex shrink-0">{children}</div>
        <div className="flex shrink-0" aria-hidden>
          {children}
        </div>
      </div>
    </div>
  );
}
