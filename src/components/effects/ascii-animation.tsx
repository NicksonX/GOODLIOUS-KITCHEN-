"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef } from "react";
import { photo } from "@/config/photos";
import { cn } from "@/lib/utils";
import { loadImage, optimised, useInView } from "./use-in-view";

const RAMP = " .,:;i1tfLCG08@";

/**
 * ASCII animation: a moving shot (a slow pan and zoom across the photo, like
 * video) is redrawn in text characters, one frame at a time, with steam
 * rising through it.
 */
export function AsciiAnimation({ id, className, cols = 96 }: { id: string; className?: string; cols?: number }) {
  const pre = useRef<HTMLPreElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(pre);

  useEffect(() => {
    if (!inView) return;
    let raf = 0;
    let disposed = false;
    loadImage(optimised(photo(id).file, 640)).then((img) => {
      if (disposed) return;
      const rows = Math.round(cols * 0.42);
      const off = document.createElement("canvas");
      off.width = cols;
      off.height = rows;
      const o = off.getContext("2d", { willReadFrequently: true })!;
      let frame = 0;
      let last = 0;
      const draw = (now: number) => {
        if (now - last > 80) {
          last = now;
          frame++;
          const t = reduce ? 0 : frame / 60;
          const zoom = 1.15 + Math.sin(t * 0.5) * 0.12;
          const panX = Math.sin(t * 0.3) * 0.08;
          const panY = Math.cos(t * 0.25) * 0.05;
          const sw = img.width / zoom;
          const sh = (sw * rows * 2) / cols;
          o.drawImage(img, img.width / 2 - sw / 2 + panX * img.width, img.height / 2 - sh / 2 + panY * img.height, sw, sh, 0, 0, cols, rows);
          const d = o.getImageData(0, 0, cols, rows).data;
          // Stretch contrast between the 5th and 95th percentile so the shape reads, not a flat block.
          const lums = new Float32Array(cols * rows);
          for (let k = 0; k < lums.length; k++) lums[k] = (0.299 * d[k * 4] + 0.587 * d[k * 4 + 1] + 0.114 * d[k * 4 + 2]) / 255;
          const sorted = Float32Array.from(lums).sort();
          const lo = sorted[Math.floor(sorted.length * 0.05)];
          const hi = Math.max(lo + 0.05, sorted[Math.floor(sorted.length * 0.95)]);
          let out = "";
          for (let y = 0; y < rows; y++) {
            for (let x = 0; x < cols; x++) {
              const i = (y * cols + x) * 4;
              let lum = Math.pow(Math.min(1, Math.max(0, (lums[i / 4] - lo) / (hi - lo))), 1.4);
              // Rising steam: brighten soft bands that drift upwards.
              const steam = Math.max(0, Math.sin(x * 0.18 + Math.sin(y * 0.3 + t * 2) * 1.5 - t * 1.2) * Math.sin((y + frame * 0.8) * 0.12)) * (1 - y / rows) * 0.35;
              lum = Math.min(1, lum + steam);
              out += RAMP[Math.floor((1 - lum) * (RAMP.length - 1))];
            }
            out += "\n";
          }
          if (pre.current) pre.current.textContent = out;
        }
        if (!reduce) raf = requestAnimationFrame(draw);
      };
      raf = requestAnimationFrame(draw);
    }).catch(() => {
      // Photo failed to load: show nothing rather than throw.
    });
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
    };
  }, [id, cols, inView, reduce]);

  // Reserve the final height (rows × line-height, in the pre's own em) so nothing jumps when the art appears.
  return <pre ref={pre} aria-hidden style={{ height: `${Math.round(cols * 0.42) * 1.05}em` }} className={cn("select-none overflow-hidden font-mono leading-[1.05] tracking-[0.05em]", className)} />;
}
