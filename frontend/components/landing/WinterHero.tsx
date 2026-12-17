"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
import { useAuth } from "@clerk/nextjs";

export function WinterHero() {
  const { isSignedIn } = useAuth();
  const [reducedMotion, setReducedMotion] = useState(false);

  const sectionRef = useRef<HTMLElement | null>(null);
  const skyRef = useRef<HTMLDivElement | null>(null);
  const distantRef = useRef<HTMLDivElement | null>(null);
  const headlineRef = useRef<HTMLDivElement | null>(null);
  const mainRef = useRef<HTMLDivElement | null>(null);
  const villageRef = useRef<HTMLDivElement | null>(null);
  const foregroundRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updateReduced = () => setReducedMotion(mq.matches);
    updateReduced();
    mq.addEventListener("change", updateReduced);

    if (mq.matches) {
      return () => mq.removeEventListener("change", updateReduced);
    }

    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    let rafId = 0;
    let targetPx = 0;
    let targetPy = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    let smoothProgress = 0;

    const onPointerMove = (e: PointerEvent) => {
      if (!isFinePointer) return;
      targetPx = (e.clientX / window.innerWidth) * 2 - 1;
      targetPy = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const tick = () => {
      const section = sectionRef.current;
      if (section) {
        const rect = section.getBoundingClientRect();
        const scrollable = Math.max(1, rect.height - window.innerHeight);
        const rawProgress = Math.min(1, Math.max(0, -rect.top / scrollable));
        smoothProgress += (rawProgress - smoothProgress) * 0.14;
      }

      smoothPx += (targetPx - smoothPx) * 0.08;
      smoothPy += (targetPy - smoothPy) * 0.08;

      const p = smoothProgress;
      const mobileScale = window.innerWidth < 768 ? 0.55 : 1;
      const px = isFinePointer ? smoothPx : 0;
      const py = isFinePointer ? smoothPy : 0;

      // Sky & Aurora: full-bleed background, slowest drift
      if (skyRef.current) {
        const x = (px * -3).toFixed(2);
        const y = (-12 * p * mobileScale + py * -1.5).toFixed(2);
        const s = (1.08 + 0.02 * p).toFixed(4);
        skyRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      }

      // Distant mountains: slightly taller (0.80) so peak kisses bottom of headline
      if (distantRef.current) {
        const x = (px * -5.5).toFixed(2);
        const y = (-26 * p * mobileScale + py * -2.5).toFixed(2);
        const sx = (1.08 + 0.02 * p).toFixed(4);
        const sy = (0.80 + 0.06 * p).toFixed(4);
        distantRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})`;
      }

      // Headline: fully visible in open sky at scroll=0, glides behind Layer 03 on scroll
      if (headlineRef.current) {
        const x = (px * -4).toFixed(2);
        const y = (220 * p * mobileScale + py * -2).toFixed(2);
        const fade = p < 0.15 ? 1 : Math.max(0, 1 - (p - 0.15) * 1.3);
        headlineRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        headlineRef.current.style.opacity = fade.toFixed(3);
      }

      // Main mountains: peak reaches right up to the headline bottom edge at scroll=0
      if (mainRef.current) {
        const x = (px * -8.5).toFixed(2);
        const y = (-42 * p * mobileScale + py * -3.5).toFixed(2);
        const sx = (1.08 + 0.03 * p).toFixed(4);
        const sy = (0.80 + 0.07 * p).toFixed(4);
        mainRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${sx}, ${sy})`;
      }

      // Village & pine trees: preserved un-squished at bottom
      if (villageRef.current) {
        const x = (px * -11.5).toFixed(2);
        const y = (-64 * p * mobileScale + py * -4.5).toFixed(2);
        const s = (1.08 + 0.04 * p).toFixed(4);
        villageRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      }

      // Foreground snowdrift: fastest upward sweep
      if (foregroundRef.current) {
        const x = (px * -14.5).toFixed(2);
        const y = (-95 * p * mobileScale + py * -5.5).toFixed(2);
        const s = (1.09 + 0.05 * p).toFixed(4);
        foregroundRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    if (isFinePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
    }
    rafId = window.requestAnimationFrame(tick);

    return () => {
      mq.removeEventListener("change", updateReduced);
      window.cancelAnimationFrame(rafId);
      if (isFinePointer) {
        window.removeEventListener("pointermove", onPointerMove);
      }
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="top"
      aria-label="ICECREAM Winter Mountain Hero"
      className={`relative w-full bg-[#07194D] ${
        reducedMotion ? "h-screen" : "h-[195vh]"
      }`}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#07194D]">
        {/* Layer 1 (z-10): Starry royal-navy sky + aurora */}
        <div
          ref={skyRef}
          className="pointer-events-none absolute inset-0 z-10 will-change-transform"
          style={{
            transform: "translate3d(0, 0, 0) scale(1.08)",
            transformOrigin: "center top",
          }}
        >
          <picture>
            <source
              srcSet="/winter/hero/optimized/01-sky-aurora.webp"
              type="image/webp"
            />
            <img
              src="/winter/hero/01-sky-aurora.png"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-top select-none"
            />
          </picture>
        </div>

        {/* Layer 2 (z-15): Distant flanking mountain peaks */}
        <div
          ref={distantRef}
          className="pointer-events-none absolute inset-0 z-[15] will-change-transform"
          style={{
            transform: "translate3d(0, 0, 0) scale(1.08, 0.80)",
            transformOrigin: "bottom center",
          }}
        >
          <picture>
            <source
              srcSet="/winter/hero/optimized/02-distant-mountains.webp"
              type="image/webp"
            />
            <img
              src="/winter/hero/02-distant-mountains.png"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-bottom select-none"
            />
          </picture>
        </div>

        {/* Real HTML Display Headline (z-20) — sits in open aurora sky above mountain peak */}
        <div
          ref={headlineRef}
          className="pointer-events-none absolute inset-x-0 top-[9vh] sm:top-[10.5vh] z-20 px-4 text-center will-change-transform"
        >
          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#B8EDFF] drop-shadow-[0_2px_10px_rgba(7,25,77,0.9)]">
            ICECREAM · Interactive Engineering Onboarding
          </p>
          <h1 className="mx-auto mt-2.5 max-w-5xl font-iceberg-bold text-[clamp(2rem,4.6vw,4rem)] uppercase leading-[1.04] tracking-[0.04em] text-[#F5FCFF] text-frost-glow text-balance">
            KNOW YOUR PRODUCT.
            <span className="block text-[#B8EDFF]">BUILD WITH CONFIDENCE.</span>
          </h1>
        </div>

        {/* Layer 3 (z-30): Central snow-white alpine mountain massif */}
        <div
          ref={mainRef}
          className="pointer-events-none absolute inset-0 z-30 will-change-transform"
          style={{
            transform: "translate3d(0, 0, 0) scale(1.08, 0.80)",
            transformOrigin: "bottom center",
          }}
        >
          <picture>
            <source
              srcSet="/winter/hero/optimized/03-main-mountains.webp"
              type="image/webp"
            />
            <img
              src="/winter/hero/03-main-mountains.png"
              alt="Snow-capped alpine mountain peak rising into an aurora night sky"
              className="h-full w-full object-cover object-bottom select-none"
            />
          </picture>
        </div>

        {/* Layer 4 (z-34): Dark-blue snow-covered pine trees & glowing cabins */}
        <div
          ref={villageRef}
          className="pointer-events-none absolute inset-0 z-[34] will-change-transform"
          style={{
            transform: "translate3d(0, 0, 0) scale(1.08)",
            transformOrigin: "bottom center",
          }}
        >
          <picture>
            <source
              srcSet="/winter/hero/optimized/04-village-trees.webp"
              type="image/webp"
            />
            <img
              src="/winter/hero/04-village-trees.png"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-bottom select-none"
            />
          </picture>
        </div>

        {/* Layer 5 (z-38): Sweeping foreground snowdrift */}
        <div
          ref={foregroundRef}
          className="pointer-events-none absolute inset-0 z-[38] will-change-transform"
          style={{
            transform: "translate3d(0, 0, 0) scale(1.09)",
            transformOrigin: "bottom center",
          }}
        >
          <picture>
            <source
              srcSet="/winter/hero/optimized/05-foreground-snow.webp"
              type="image/webp"
            />
            <img
              src="/winter/hero/05-foreground-snow.png"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-bottom select-none"
            />
          </picture>
        </div>

        {/* Subtle bottom snow-white fade edge (z-42) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[42] h-14 sm:h-16 bg-gradient-to-t from-[#F5FCFF] via-[#F5FCFF]/45 to-transparent"
        />

        {/* High-contrast foreground CTA dock (z-45) */}
        <div className="absolute inset-x-0 bottom-4 sm:bottom-6 z-[45] px-4">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-2 text-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 rounded-2xl border border-[#B8EDFF]/25 bg-[#07194D]/88 px-3.5 py-2.5 backdrop-blur-md shadow-[0_18px_40px_rgba(7,25,77,0.4)]">
              {!isSignedIn ? (
                <Link
                  href="/sign-up"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#FFB84E] px-5 py-2 text-sm font-bold text-[#07194D] transition-all duration-150 hover:bg-[#ffc773] active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Get Started</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              ) : (
                <Link
                  href="/dashboard"
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#36D8C4] px-5 py-2 text-sm font-bold text-[#07194D] transition-all duration-150 hover:bg-[#5ae3d2] active:scale-[0.98] whitespace-nowrap"
                >
                  <span>Open Workspace</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
              <a
                href="#problem"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B8EDFF]/30 bg-[#153D8A]/65 px-4 py-2 text-sm font-semibold text-[#F5FCFF] transition-colors duration-150 hover:bg-[#153D8A] whitespace-nowrap"
              >
                <span>Explore Platform</span>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
