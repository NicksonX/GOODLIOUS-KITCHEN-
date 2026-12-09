"use client";

import { useReducedMotion, useScroll } from "motion/react";
import { useEffect, useRef } from "react";
import { photo } from "@/config/photos";
import { cn, positioned } from "@/lib/utils";
import { loadImage, optimised, useInView } from "./use-in-view";

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

/**
 * Dither explosion: the photo is drawn as tiny dots (ordered dithering). As
 * you scroll through, the dots burst out from the centre as streaks of light.
 */
export function DitherBurst({ id, className, dot = 4, ink = "#D42A1E", glow = "#F2B53A" }: { id: string; className?: string; dot?: number; ink?: string; glow?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(wrap, "0px");
  const { scrollYProgress } = useScroll({ target: wrap, offset: ["start end", "end start"] });

  useEffect(() => {
    if (!inView) return;
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let raf = 0;
    let dots: Array<{ x: number; y: number; r: number; dx: number; dy: number; speed: number }> = [];
    let W = 0;
    let H = 0;
    let disposed = false;

    loadImage(optimised(photo(id).file, 640)).then((img) => {
      if (disposed) return;
      const r = wrap.current!.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio);
      W = r.width;
      H = r.height;
      if (W < 8 || H < 8) return;
      c.width = W * dpr;
      c.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.floor(W / dot);
      const rows = Math.floor(H / dot);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      const s = Math.max(cols / img.width, rows / img.height);
      o.drawImage(img, (cols - img.width * s) / 2, (rows - img.height * s) / 2, img.width * s, img.height * s);
      const data = o.getImageData(0, 0, cols, rows).data;
      dots = [];
      // Stretch contrast (5th to 95th percentile) so the dish reads clearly in dots.
      const lums = new Float32Array(cols * rows);
      for (let k = 0; k < lums.length; k++) lums[k] = (0.299 * data[k * 4] + 0.587 * data[k * 4 + 1] + 0.114 * data[k * 4 + 2]) / 255;
      const sorted = Array.from(lums).sort((a, b) => a - b);
      const lo = sorted[Math.floor(sorted.length * 0.05)];
      const hi = sorted[Math.floor(sorted.length * 0.95)];
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const lum = Math.pow(Math.min(1, Math.max(0, (lums[y * cols + x] - lo) / Math.max(0.01, hi - lo))), 1.3);
          if (1 - lum > BAYER[(y % 4) * 4 + (x % 4)]) {
            const px = x * dot + dot / 2;
            const py = y * dot + dot / 2;
            const ang = Math.atan2(py - H / 2, px - W / 2);
            dots.push({ x: px, y: py, r: dot * 0.36, dx: Math.cos(ang), dy: Math.sin(ang), speed: 0.4 + Math.random() * 1.2 });
          }
        }
      }
      const draw = () => {
        const p = reduce ? 0 : Math.max(0, Math.min(1, (scrollYProgress.get() - 0.42) / 0.45));
        const burst = p * p * Math.max(W, H) * 0.9;
        ctx.clearRect(0, 0, W, H);
        if (burst < 1) {
          ctx.fillStyle = ink;
          ctx.beginPath();
          for (const d of dots) {
            ctx.moveTo(d.x + d.r, d.y);
            ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
          }
          ctx.fill();
        } else {
          ctx.lineCap = "round";
          ctx.lineWidth = dot * 0.5;
          ctx.strokeStyle = ink;
          ctx.globalAlpha = 1 - p * 0.6;
          ctx.beginPath();
          for (const d of dots) {
            const len = burst * d.speed;
            const hx = d.x + d.dx * len;
            const hy = d.y + d.dy * len;
            ctx.moveTo(hx - d.dx * len * 0.35, hy - d.dy * len * 0.35);
            ctx.lineTo(hx, hy);
          }
          ctx.stroke();
          ctx.strokeStyle = glow;
          ctx.globalAlpha = p * 0.8;
          ctx.beginPath();
          for (let k = 0; k < dots.length; k += 9) {
            const d = dots[k];
            const len = burst * d.speed * 1.1;
            ctx.moveTo(d.x + d.dx * len * 0.7, d.y + d.dy * len * 0.7);
            ctx.lineTo(d.x + d.dx * len, d.y + d.dy * len);
          }
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
        raf = requestAnimationFrame(draw);
      };
      draw();
    }).catch(() => {
      // Photo failed to load: show nothing rather than throw.
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [id, dot, ink, glow, inView, reduce, scrollYProgress]);

  return (
    <div ref={wrap} className={cn(positioned(className), className)} aria-hidden>
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
