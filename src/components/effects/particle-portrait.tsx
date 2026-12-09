"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { photo } from "@/config/photos";
import { cn, positioned } from "@/lib/utils";
import { loadImage, optimised, useInView } from "./use-in-view";

/**
 * Particle portrait: one photo of a person becomes a cloud of coloured points
 * in 3D. It gathers from a scattered cloud when it comes on screen, slowly
 * sways, and turns to follow the cursor.
 */
export function ParticlePortrait({ id, className }: { id: string; className?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(wrap);

  useEffect(() => {
    if (!inView) return;
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    let disposed = false;
    const target = { x: 0, y: 0 };
    const cur = { x: 0, y: 0 };
    const onMove = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      target.x = ((e.clientX - r.left) / r.width - 0.5) * 1.2;
      target.y = ((e.clientY - r.top) / r.height - 0.5) * 0.8;
    };
    window.addEventListener("pointermove", onMove);

    loadImage(optimised(photo(id).file, 384)).then((img) => {
      if (disposed) return;
      const r = wrap.current!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio);
      const W = r.width;
      const H = r.height;
      if (W < 8 || H < 8) return;
      c.width = W * dpr;
      c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const step = W < 400 ? 4 : 3;
      const cols = Math.floor(W / step);
      const rows = Math.floor(H / step);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      const s = Math.max(cols / img.width, rows / img.height);
      o.drawImage(img, (cols - img.width * s) / 2, (rows - img.height * s) / 2, img.width * s, img.height * s);
      const data = o.getImageData(0, 0, cols, rows).data;
      type P = { x: number; y: number; z: number; sx: number; sy: number; sz: number; col: string; size: number };
      const pts: P[] = [];
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const i = (y * cols + x) * 4;
          const lum = (data[i] + data[i + 1] + data[i + 2]) / 765;
          if (Math.random() > 0.55 - (1 - lum) * 0.25) continue;
          const px = (x - cols / 2) * step;
          const py = (y - rows / 2) * step;
          pts.push({
            x: px,
            y: py,
            z: (lum - 0.5) * 90 + (Math.random() - 0.5) * 10,
            sx: (Math.random() - 0.5) * W * 2,
            sy: (Math.random() - 0.5) * H * 2,
            sz: (Math.random() - 0.5) * 900,
            col: `rgb(${data[i]},${data[i + 1]},${data[i + 2]})`,
            size: step * (0.55 + (1 - lum) * 0.45),
          });
        }
      }
      const start = performance.now();
      const draw = (now: number) => {
        const t = reduce ? 1 : Math.min(1, (now - start) / 2200);
        const ease = 1 - Math.pow(1 - t, 4);
        cur.x += (target.x - cur.x) * 0.05;
        cur.y += (target.y - cur.y) * 0.05;
        const sway = reduce ? 0 : Math.sin(now / 2400) * 0.18;
        const ay = cur.x + sway;
        const ax = cur.y * 0.6;
        const cy = Math.cos(ay);
        const sy = Math.sin(ay);
        const cx = Math.cos(ax);
        const sx = Math.sin(ax);
        ctx.clearRect(0, 0, W, H);
        for (const p of pts) {
          const x0 = p.sx + (p.x - p.sx) * ease;
          const y0 = p.sy + (p.y - p.sy) * ease;
          const z0 = p.sz + (p.z - p.sz) * ease;
          const x1 = x0 * cy + z0 * sy;
          const z1 = -x0 * sy + z0 * cy;
          const y1 = y0 * cx - z1 * sx;
          const z2 = y0 * sx + z1 * cx;
          const persp = 700 / (700 + z2);
          ctx.fillStyle = p.col;
          ctx.fillRect(W / 2 + x1 * persp, H / 2 + y1 * persp, p.size * persp, p.size * persp);
        }
        raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    }).catch(() => {
      // Photo failed to load: leave the dark panel empty rather than throw.
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [id, inView, reduce]);

  return (
    <div ref={wrap} className={cn(positioned(className), className)}>
      <canvas ref={canvas} role="img" aria-label={photo(id).alt} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
