import { useEffect, useRef, useState } from 'react';
import { ArrowRight, FileText, GitBranch, Layers } from 'lucide-react';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface WinterHeroProps {
  onGetStarted: () => void;
}

export function WinterHero({ onGetStarted }: WinterHeroProps) {
  const reducedMotion = useReducedMotion();
  const [heroImgError, setHeroImgError] = useState(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const artworkRef = useRef<HTMLDivElement | null>(null);
  const docCardRef = useRef<HTMLDivElement | null>(null);
  const codeCardRef = useRef<HTMLDivElement | null>(null);
  const archCardRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (reducedMotion) return;

    const isFinePointer =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(pointer: fine)').matches;

    if (!isFinePointer) return;

    let rafId = 0;
    let tx = 0;
    let ty = 0;
    let sx = 0;
    let sy = 0;

    const onMove = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const tick = () => {
      sx += (tx - sx) * 0.07;
      sy += (ty - sy) * 0.07;

      if (artworkRef.current) {
        artworkRef.current.style.transform = `translate3d(${(sx * -8).toFixed(2)}px, ${(sy * -5).toFixed(2)}px, 0) scale(1.02)`;
      }
      if (docCardRef.current) {
        docCardRef.current.style.transform = `translate3d(${(sx * -16).toFixed(2)}px, ${(sy * -12).toFixed(2)}px, 0)`;
      }
      if (codeCardRef.current) {
        codeCardRef.current.style.transform = `translate3d(${(sx * 14).toFixed(2)}px, ${(sy * -10).toFixed(2)}px, 0)`;
      }
      if (archCardRef.current) {
        archCardRef.current.style.transform = `translate3d(${(sx * 18).toFixed(2)}px, ${(sy * 12).toFixed(2)}px, 0)`;
      }

      rafId = window.requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [reducedMotion]);

  return (
    <section
      id="top"
      aria-label="ICECREAM Product Overview"
      className="relative overflow-hidden bg-[#06133B] pt-28 pb-20 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-28 text-[#F5FCFF]"
    >
      {/* Subtle arctic radial depth & precision dot grid */}
      <div
        aria-hidden="true"
        className="ice-grid-dark pointer-events-none absolute inset-0 opacity-60"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-[radial-gradient(ellipse_at_50%_18%,rgba(54,216,196,0.16),transparent_60%),radial-gradient(ellipse_at_80%_30%,rgba(100,200,239,0.14),transparent_55%)]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Centered Bold Minimal Editorial Header */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-4xl text-center"
        >
          <p className="text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#64C8EF]">
            ICECREAM · INTERACTIVE ENGINEERING ONBOARDING
          </p>
          <h1 className="mt-4 font-display text-[clamp(2.5rem,5.6vw,4.5rem)] font-extrabold leading-[1.03] tracking-[-0.03em] text-[#F5FCFF] text-balance">
            Understand your product before your first commit.
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base sm:text-xl leading-relaxed text-[#B8EDFF]/85">
            Your team&apos;s knowledge, architecture, and codebase. Connected.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <button
              type="button"
              onClick={onGetStarted}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FFB84E] px-7 py-3 text-sm sm:text-base font-bold text-[#07194D] transition-all duration-150 hover:bg-[#ffc773] active:scale-[0.98] whitespace-nowrap cursor-pointer shadow-[0_12px_30px_rgba(255,184,78,0.22)]"
            >
              <span>Get Started</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <a
              href="#ingestion"
              className="inline-flex min-h-[48px] items-center rounded-xl border border-[#B8EDFF]/25 bg-[#0C2464]/70 px-6 py-3 text-sm sm:text-base font-semibold text-[#F5FCFF] transition-colors duration-150 hover:border-[#B8EDFF]/50 hover:bg-[#153D8A]/70 whitespace-nowrap"
            >
              Explore How It Works
            </a>
          </div>
        </motion.div>

        {/* Layered 3D Enterprise Product Showcase */}
        <motion.div
          ref={stageRef}
          initial={reducedMotion ? false : { opacity: 0, y: 28 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          className="relative mx-auto mt-14 sm:mt-16 max-w-6xl"
        >
          {/* Main Isometric Frosted Knowledge System Canvas */}
          <div className="relative overflow-hidden rounded-3xl border border-[#B8EDFF]/18 bg-[#07194D] shadow-[0_32px_90px_rgba(2,8,28,0.65)]">
            <div ref={artworkRef} className="will-change-transform">
              {!heroImgError ? (
                <picture>
                  <source srcSet="/product/hero-knowledge-nexus.webp" type="image/webp" />
                  <img
                    src="/src/assets/images/hero_knowledge_nexus_1796915327095.jpg"
                    alt="Connected ICECREAM knowledge architecture linking documents, code snippets, repositories, and system nodes"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgError(true)}
                    className="aspect-[16/9] w-full object-cover select-none"
                  />
                </picture>
              ) : (
                <div className="aspect-[16/9] w-full bg-gradient-to-br from-[#07194D] via-[#153D8A] to-[#06133B]" />
              )}
            </div>

            {/* Subtle edge vignette so floating UI cards sit in crisp relief */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#06133B]/75 via-transparent to-[#06133B]/20"
            />

            {/* Floating UI Card 1: Document Knowledge Preview (Top Left) */}
            <div
              ref={docCardRef}
              className="hidden md:block absolute left-6 top-6 z-20 w-64 will-change-transform"
            >
              <div className="animate-float-slow rounded-2xl border border-[#B8EDFF]/20 bg-[#07194D]/90 p-4 backdrop-blur-md shadow-[0_16px_40px_rgba(2,8,28,0.5)]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#64C8EF]">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    Architecture RFC
                  </span>
                  <span className="font-mono text-[11px] text-[#36D8C4]">18 sections</span>
                </div>
                <div className="mt-3 space-y-2">
                  <div className="h-2 w-4/5 rounded-full bg-[#F5FCFF]/20" />
                  <div className="h-2 w-full rounded-full bg-[#B8EDFF]/12" />
                  <div className="h-2 w-3/5 rounded-full bg-[#36D8C4]/35" />
                </div>
              </div>
            </div>

            {/* Floating UI Card 2: Repository & Code Snippet (Top Right) */}
            <div
              ref={codeCardRef}
              className="hidden md:block absolute right-6 top-6 z-20 w-72 will-change-transform"
            >
              <div className="animate-float-alt rounded-2xl border border-[#B8EDFF]/20 bg-[#07194D]/92 p-4 backdrop-blur-md shadow-[0_16px_40px_rgba(2,8,28,0.5)]">
                <div className="flex items-center justify-between gap-2 text-xs text-[#FFB84E]">
                  <span className="inline-flex items-center gap-1.5 font-mono font-medium">
                    <GitBranch className="h-3.5 w-3.5" aria-hidden="true" />
                    relay-platform
                  </span>
                  <span className="font-mono text-[11px] text-[#B8EDFF]/70">main</span>
                </div>
                <pre className="mt-2.5 overflow-hidden font-mono text-[11px] leading-relaxed text-[#B8EDFF]">
                  <span className="text-[#64C8EF]">const</span> event = SensorSchema
                  .<span className="text-[#36D8C4]">parse</span>(raw);{'\n'}
                  <span className="text-[#64C8EF]">await</span> bus.<span className="text-[#FFB84E]">publish</span>(event);
                </pre>
              </div>
            </div>

            {/* Floating UI Card 3: Connected Architecture Pulse (Bottom Right) */}
            <div
              ref={archCardRef}
              className="hidden lg:block absolute right-6 bottom-6 z-20 w-72 will-change-transform"
            >
              <div className="rounded-2xl border border-[#36D8C4]/30 bg-[#07194D]/92 p-4 backdrop-blur-md shadow-[0_16px_40px_rgba(2,8,28,0.5)]">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#F5FCFF]">
                    <Layers className="h-3.5 w-3.5 text-[#36D8C4]" aria-hidden="true" />
                    Live Topology
                  </span>
                  <span className="font-mono text-[11px] text-[#64C8EF]">9 services</span>
                </div>
                <svg viewBox="0 0 240 42" aria-hidden="true" className="mt-3 h-10 w-full">
                  <line
                    x1="28"
                    y1="21"
                    x2="212"
                    y2="21"
                    stroke="#36D8C4"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                    className="animate-dash-stream"
                  />
                  {[
                    { x: 28, c: '#64C8EF', l: 'UI' },
                    { x: 90, c: '#36D8C4', l: 'API' },
                    { x: 152, c: '#9F8BFF', l: 'Bus' },
                    { x: 212, c: '#FFB84E', l: 'DB' },
                  ].map((n) => (
                    <g key={n.l}>
                      <circle cx={n.x} cy="21" r="13" fill="#06133B" stroke={n.c} strokeWidth="2" />
                      <text
                        x={n.x}
                        y="24.5"
                        textAnchor="middle"
                        fill="#F5FCFF"
                        fontSize="8.5"
                        fontWeight="700"
                        fontFamily="var(--font-mono)"
                      >
                        {n.l}
                      </text>
                    </g>
                  ))}
                </svg>
              </div>
            </div>

            {/* Bottom-Left Quiet Caption Bar inside Showcase */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#B8EDFF]/12 bg-[#06133B]/90 px-5 py-3.5 text-xs text-[#B8EDFF]/80 sm:px-7">
              <span className="font-medium text-[#F5FCFF]">
                Documents · Websites · GitHub Repositories → Interactive Onboarding
              </span>
              <span className="font-mono text-[#64C8EF]">
                Sample Workspace: Northstar Relay
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
