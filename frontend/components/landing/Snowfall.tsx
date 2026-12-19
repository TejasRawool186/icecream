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
  isCrystal: boolean;
  rotation: number;
  rotSpeed: number;
  color: string;
}

interface SnowfallProps {
  contained?: boolean;
  density?: "subtle" | "normal";
}

// Cohesive winter palette: snow white, icy cyan, arctic sky, soft frost, subtle aurora
const FLAKE_COLORS = [
  "245, 252, 255", // #F5FCFF snow white
  "245, 252, 255", // weighted toward pure snow
  "184, 237, 255", // #B8EDFF icy cyan
  "100, 200, 239", // #64C8EF arctic sky
  "168, 235, 255", // soft ice blue
  "138, 240, 224", // subtle aurora mint tint
];

function drawCrystal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rotation: number,
  color: string,
  opacity: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(${color}, ${opacity})`;
  ctx.lineWidth = Math.max(0.7, r * 0.16);
  ctx.lineCap = "round";

  // 6-pointed symmetrical crystal arms + tiny V-branches on larger flakes
  for (let arm = 0; arm < 6; arm++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    if (r >= 3.6) {
      const bY = -r * 0.58;
      const bLen = r * 0.3;
      ctx.moveTo(0, bY);
      ctx.lineTo(-bLen * 0.7, bY - bLen * 0.7);
      ctx.moveTo(0, bY);
      ctx.lineTo(bLen * 0.7, bY - bLen * 0.7);
    }
    ctx.stroke();
  }

  ctx.restore();
}

export function Snowfall({
  contained = false,
  density = "normal",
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
      const base = density === "subtle" ? 0.65 : 1;
      if (reducedMotion) return Math.round((w < 768 ? 14 : 24) * base);
      if (w < 640) return Math.round(32 * base);
      if (w < 1024) return Math.round(52 * base);
      return Math.round(74 * base);
    };

    const createFlake = (w: number, h: number, randomY: boolean): Snowflake => {
      const rand = Math.random();
      // 3 depth layers: far tiny, mid small, near crystal flakes
      const depth = rand < 0.45 ? 0 : rand < 0.8 ? 1 : 2;
      const isCrystal = depth === 2 ? Math.random() < 0.78 : depth === 1 ? Math.random() < 0.42 : false;

      const radius =
        depth === 0
          ? 0.9 + Math.random() * 0.9
          : depth === 1
            ? isCrystal
              ? 2.2 + Math.random() * 1.6
              : 1.5 + Math.random() * 1.1
            : isCrystal
              ? 3.8 + Math.random() * 3.4
              : 2.3 + Math.random() * 1.3;

      const speedY =
        depth === 0
          ? 12 + Math.random() * 10
          : depth === 1
            ? 22 + Math.random() * 14
            : 34 + Math.random() * 18;

      const opacity =
        depth === 0
          ? 0.25 + Math.random() * 0.2
          : depth === 1
            ? 0.38 + Math.random() * 0.24
            : 0.48 + Math.random() * 0.28;

      return {
        x: Math.random() * w,
        y: randomY ? Math.random() * h : -12 - Math.random() * 24,
        radius,
        speedY,
        driftAmp: depth === 0 ? 5 : depth === 1 ? 11 : 16,
        driftFreq: 0.3 + Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        opacity,
        depth,
        isCrystal,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * (depth === 2 ? 0.9 : 0.5),
        color: FLAKE_COLORS[Math.floor(Math.random() * FLAKE_COLORS.length)],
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
          f.rotation += f.rotSpeed * dt;

          if (f.y > height + 14) {
            f.y = -12;
            f.x = Math.random() * width;
          }
          if (f.x > width + 14) f.x = -12;
          if (f.x < -14) f.x = width + 12;
        }

        if (f.isCrystal) {
          drawCrystal(ctx, f.x, f.y, f.radius, f.rotation, f.color, f.opacity);
        } else {
          ctx.beginPath();
          ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${f.color}, ${f.opacity})`;
          ctx.fill();
        }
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
