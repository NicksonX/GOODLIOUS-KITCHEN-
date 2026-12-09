"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { photo } from "@/config/photos";
import { cn } from "@/lib/utils";
import { canHover, loadImage, optimised, useInView } from "./use-in-view";

/**
 * 3D parallax from one flat photo. A depth map (raised in the middle, like a
 * plate of food) shifts each pixel by a different amount as the cursor moves,
 * so the photo looks like it has real depth. WebGL; falls back to the plain
 * photo on phones, without WebGL, or with reduced motion.
 */
export function DepthImage({ id, className, strength = 0.035, round }: { id: string; className?: string; strength?: number; round?: boolean }) {
  const p = photo(id);
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(wrap);
  const [ready, setReady] = useState(false);
  const target = useRef({ x: 0, y: 0 });

  useEffect(() => {
    if (reduce || !canHover() || !inView) return;
    const c = canvas.current;
    const gl = c?.getContext("webgl", { premultipliedAlpha: false, antialias: true });
    if (!c || !gl) return;
    let raf = 0;
    let disposed = false;
    const cur = { x: 0, y: 0 };

    const vs = `attribute vec2 p;varying vec2 uv;void main(){uv=p*.5+.5;uv.y=1.-uv.y;gl_Position=vec4(p,0.,1.);}`;
    const fs = `precision mediump float;varying vec2 uv;uniform sampler2D t;uniform vec2 m;uniform float s;uniform float a;
      float depth(vec2 q){vec2 d=(q-.5)*vec2(a,1.);float r=length(d);return smoothstep(.62,.0,r)*.9+.1*sin(q.x*9.+q.y*7.);}
      void main(){float d=depth(uv);vec2 o=m*s*(d-.35);vec4 col=texture2D(t,clamp(uv+o,0.,1.));col.rgb*=1.+d*m.y*.06;gl_FragColor=col;}`;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const uM = gl.getUniformLocation(prog, "m");
    const uS = gl.getUniformLocation(prog, "s");
    const uA = gl.getUniformLocation(prog, "a");

    loadImage(optimised(p.file, 1080)).then((img) => {
      if (disposed) return;
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      // Crop to cover the canvas like object-fit: cover.
      const r = c.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio);
      c.width = Math.round(r.width * dpr);
      c.height = Math.round(r.height * dpr);
      const off = document.createElement("canvas");
      off.width = c.width;
      off.height = c.height;
      const ctx = off.getContext("2d")!;
      const scale = Math.max(off.width / img.width, off.height / img.height) * 1.08;
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (off.width - w) / 2, (off.height - h) / 2, w, h);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, off);
      gl.viewport(0, 0, c.width, c.height);
      gl.uniform1f(uS, strength);
      gl.uniform1f(uA, c.width / c.height);
      setReady(true);
      const loop = () => {
        cur.x += (target.current.x - cur.x) * 0.08;
        cur.y += (target.current.y - cur.y) * 0.08;
        gl.uniform2f(uM, cur.x, cur.y);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        raf = requestAnimationFrame(loop);
      };
      loop();
    }).catch(() => {
      // Photo failed to load: the plain image underneath stays visible.
    });

    const onMove = (e: PointerEvent) => {
      target.current = { x: (e.clientX / window.innerWidth - 0.5) * 2, y: (e.clientY / window.innerHeight - 0.5) * 2 };
    };
    window.addEventListener("pointermove", onMove);
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
    };
  }, [p.file, reduce, inView, strength]);

  return (
    <div ref={wrap} className={cn("relative overflow-hidden", round && "rounded-full", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={optimised(p.file, 1080)} alt={p.alt} className={cn("absolute inset-0 h-full w-full scale-[1.08] object-cover transition-opacity duration-500", ready && "opacity-0")} />
      <canvas ref={canvas} aria-hidden className={cn("absolute inset-0 h-full w-full transition-opacity duration-500", ready ? "opacity-100" : "opacity-0")} />
    </div>
  );
}
