"use client";

import { useEffect, useRef } from "react";

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftAmp: number;
  driftFreq: number;
  phase: number;
  opacity: number;
  depth: number;
}

interface SnowfallProps {
  contained?: boolean;
  density?: "subtle" | "normal";
}

export function Snowfall({
  contained = false,
  density = "subtle",
}: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let width = contained
      ? canvas.parentElement?.clientWidth || window.innerWidth
      : window.innerWidth;
    let height = contained
      ? canvas.parentElement?.clientHeight || 560
      : window.innerHeight;
    let rafId = 0;
    let isHidden = document.hidden;
    let lastTime = performance.now();

    const getCount = (w: number) => {
      const base = density === "subtle" ? 0.6 : 1;
      if (reducedMotion) return Math.round((w < 768 ? 12 : 20) * base);
      if (w < 640) return Math.round(24 * base);
      if (w < 1024) return Math.round(40 * base);
      return Math.round(58 * base);
    };

    const createFlake = (w: number, h: number, randomY: boolean): Snowflake => {
      const rand = Math.random();
      const depth = rand < 0.5 ? 0 : rand < 0.84 ? 1 : 2;
      const radius =
        depth === 0
          ? 0.9 + Math.random() * 0.8
          : depth === 1
          ? 1.5 + Math.random() * 1.0
          : 2.3 + Math.random() * 1.2;
      const speedY =
        depth === 0
          ? 12 + Math.random() * 10
          : depth === 1
          ? 24 + Math.random() * 14
          : 38 + Math.random() * 18;
      const opacity =
        depth === 0
          ? 0.2 + Math.random() * 0.18
          : depth === 1
          ? 0.32 + Math.random() * 0.22
          : 0.42 + Math.random() * 0.24;

      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -10 - Math.random() * 24,
        radius,
        speedY,
        driftAmp: depth === 0 ? 5 : depth === 1 ? 10 : 15,
        driftFreq: 0.3 + Math.random() * 0.4,
        phase: Math.random() * Math.PI * 2,
        opacity,
        depth,
      };
    };

    let flakes: Snowflake[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const parent = canvas.parentElement;
      width = contained && parent ? parent.clientWidth : window.innerWidth;
      height = contained && parent ? parent.clientHeight : window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = getCount(width);
      while (flakes.length < targetCount) {
        flakes.push(createFlake(width, height, true));
      }
      if (flakes.length > targetCount) {
        flakes = flakes.slice(0, targetCount);
      }
    };

    const drawFrame = (now: number, stepMotion: boolean) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);
      const t = now * 0.001;

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        if (stepMotion) {
          f.y += f.speedY * dt;
          f.x +=
            Math.sin(t * f.driftFreq + f.phase) * f.driftAmp * dt +
            (f.depth + 1) * 3 * dt;

          if (f.y > height + 10) {
            f.y = -10;
            f.x = Math.random() * width;
          }
          if (f.x > width + 10) f.x = -10;
          if (f.x < -10) f.x = width + 10;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(245, 252, 255, ${f.opacity})`;
        ctx.fill();
      }
    };

    const loop = (now: number) => {
      if (!isHidden) drawFrame(now, true);
      rafId = window.requestAnimationFrame(loop);
    };

    const onVisibility = () => {
      isHidden = document.hidden;
      if (!isHidden) lastTime = performance.now();
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);

    if (reducedMotion) {
      drawFrame(performance.now(), false);
    } else {
      rafId = window.requestAnimationFrame(loop);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [contained, density]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={
        contained
          ? "pointer-events-none absolute inset-0 z-10 h-full w-full"
          : "pointer-events-none fixed inset-0 z-10 h-full w-full"
      }
    />
  );
}

