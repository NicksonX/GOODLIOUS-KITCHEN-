"use client";

import { motion, useReducedMotion, useSpring } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { canHover } from "./use-in-view";

/**
 * Venom button: when the cursor comes close, the button grows tendrils that
 * reach out and grab it, and the section around it reacts (a glow follows the
 * cursor). The button itself leans towards the pointer.
 */
export function VenomButton({ href, children, className, reach = 220 }: { href: string; children: ReactNode; className?: string; reach?: number }) {
  const zone = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLAnchorElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const tx = useSpring(0, { stiffness: 180, damping: 14 });
  const ty = useSpring(0, { stiffness: 180, damping: 14 });

  useEffect(() => {
    if (reduce || !canHover()) return;
    const z = zone.current!;
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    const section = z.closest("section") as HTMLElement | null;
    let raf = 0;
    let mouse = { x: -9999, y: -9999 };
    let grip = 0;
    const tendrils = Array.from({ length: 7 }, (_, i) => ({ phase: Math.random() * 6, seed: i, len: 0 }));

    function resize() {
      const r = z.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio);
      c.width = r.width * dpr;
      c.height = r.height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    resize();
    window.addEventListener("resize", resize);

    const onMove = (e: PointerEvent) => {
      const r = z.getBoundingClientRect();
      mouse = { x: e.clientX - r.left, y: e.clientY - r.top };
      if (section) {
        const s = section.getBoundingClientRect();
        section.style.setProperty("--vx", `${e.clientX - s.left}px`);
        section.style.setProperty("--vy", `${e.clientY - s.top}px`);
      }
    };
    window.addEventListener("pointermove", onMove);

    const draw = (time: number) => {
      const r = z.getBoundingClientRect();
      const b = btn.current!.getBoundingClientRect();
      const cx = b.left - r.left + b.width / 2;
      const cy = b.top - r.top + b.height / 2;
      const dx = mouse.x - cx;
      const dy = mouse.y - cy;
      const d = Math.hypot(dx, dy);
      const want = d < reach ? 1 - d / reach : 0;
      grip += (want - grip) * 0.12;
      section?.style.setProperty("--venom", grip.toFixed(3));
      tx.set(dx * grip * 0.18);
      ty.set(dy * grip * 0.18);

      ctx.clearRect(0, 0, r.width, r.height);
      if (grip > 0.01) {
        for (const t of tendrils) {
          t.len += (grip - t.len) * (0.06 + t.seed * 0.01);
          const a0 = (t.seed / tendrils.length) * Math.PI * 2 + Math.sin(time / 900 + t.phase) * 0.4;
          const sx = cx + Math.cos(a0) * b.width * 0.42;
          const sy = cy + Math.sin(a0) * b.height * 0.5;
          const ex = sx + (mouse.x - sx) * t.len;
          const ey = sy + (mouse.y - sy) * t.len;
          const wob = Math.sin(time / 260 + t.phase) * 28 * t.len;
          const mx = (sx + ex) / 2 + Math.cos(a0 + 1.6) * wob;
          const my = (sy + ey) / 2 + Math.sin(a0 + 1.6) * wob;
          const steps = 18;
          for (let i = 0; i < steps; i++) {
            const u = i / steps;
            const u2 = (i + 1) / steps;
            const p = (v: number) => ({ x: (1 - v) ** 2 * sx + 2 * (1 - v) * v * mx + v ** 2 * ex, y: (1 - v) ** 2 * sy + 2 * (1 - v) * v * my + v ** 2 * ey });
            const a = p(u);
            const bb = p(u2);
            ctx.strokeStyle = `rgba(${Math.round(212 - u * 120)},${Math.round(42 - u * 20)},${Math.round(30 - u * 10)},${0.9 - u * 0.3})`;
            ctx.lineWidth = (1 - u) * 9 * t.len + 1;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(bb.x, bb.y);
            ctx.stroke();
          }
          ctx.fillStyle = "rgba(28,23,18,0.85)";
          ctx.beginPath();
          ctx.arc(ex, ey, 2.5 + t.len * 2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("resize", resize);
    };
  }, [reach, reduce, tx, ty]);

  return (
    <div ref={zone} className="relative inline-flex p-16 -m-16">
      <canvas ref={canvas} aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" />
      <motion.div style={{ x: tx, y: ty }} className="relative">
        <Link
          ref={btn}
          href={href}
          className={cn(
            "relative inline-flex h-16 items-center gap-3 rounded-full bg-red px-9 text-lg font-extrabold text-white shadow-pop transition-[background-color] hover:bg-red-700",
            className,
          )}
        >
          {children}
        </Link>
      </motion.div>
    </div>
  );
}
