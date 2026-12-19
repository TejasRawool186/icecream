"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { CheckCircle2, FileCheck2, HelpCircle, Sparkles } from "lucide-react";
import { WINTER_ASSETS } from "@/lib/winterAssets";
import {
  ParallaxLayer,
  RevealBlock,
  RidgeDivider,
  SectionHeading,
  TiltIllustration,
} from "./StoryPrimitives";

const INGESTION_FORMATS = [
  { label: "PDF", speed: 0.06, pos: "left-2 top-4 sm:left-4 sm:top-6" },
  { label: "DOCX", speed: -0.05, pos: "right-3 top-6 sm:right-6 sm:top-8" },
  { label: "Markdown", speed: 0.08, pos: "left-0 bottom-14 sm:left-2 sm:bottom-16" },
  { label: "Website URL", speed: -0.06, pos: "right-0 bottom-12 sm:right-2 sm:bottom-14" },
  { label: "GitHub Repo", speed: 0.05, pos: "left-1/2 -translate-x-1/2 -bottom-2" },
];

const KNOWLEDGE_BADGES = [
  {
    label: "Documented",
    detail: "Direct quote + page/section citation",
    tone: "border-[#36D8C4]/45 bg-[#36D8C4]/12 text-[#07194D]",
    dot: "bg-[#36D8C4]",
    icon: FileCheck2,
  },
  {
    label: "Inferred",
    detail: "Synthesized across related chunks",
    tone: "border-[#64C8EF]/50 bg-[#64C8EF]/15 text-[#07194D]",
    dot: "bg-[#64C8EF]",
    icon: Sparkles,
  },
  {
    label: "Unavailable",
    detail: "Explicitly flagged when missing",
    tone: "border-[#FFB84E]/50 bg-[#FFB84E]/15 text-[#07194D]",
    dot: "bg-[#FFB84E]",
    icon: HelpCircle,
  },
];

const QUIZ_FORMATS = [
  "Multiple Choice",
  "True / False",
  "Fill in the Blanks",
  "Single Word Answer",
  "Short Answer",
  "Yes / No",
  "Odd One Out",
  "Guess the Answer",
];

export function CapabilitiesSection() {
  const trailContainerRef = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const [activeQuizIdx, setActiveQuizIdx] = useState(0);

  const { scrollYProgress } = useScroll({
    target: trailContainerRef,
    offset: ["start 75%", "end 70%"],
  });
  const trailLength = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReduced ? [1, 1] : [0, 1]
  );

  useEffect(() => {
    if (prefersReduced) return;
    const id = window.setInterval(() => {
      setActiveQuizIdx((prev) => (prev + 1) % QUIZ_FORMATS.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [prefersReduced]);

  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="relative overflow-x-clip bg-[#EDF7FC] pt-20 pb-32 sm:pt-28 sm:pb-40 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            headingId="capabilities-heading"
            eyebrow="What You Can Do"
            title="Everything a new engineer needs to ramp up fast."
            description="Built around real source documents and repositories—no generic templates, no disconnected wikis."
            showPineAccent
          />
        </RevealBlock>

        <div ref={trailContainerRef} className="relative mt-16 sm:mt-20">
          {/* Vertical animated scroll-progress SVG trail connecting 01 -> 02 -> 03 -> 04 */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-12 left-4 top-8 z-0 hidden sm:block lg:left-1/2 lg:-translate-x-1/2"
          >
            <svg
              width="24"
              height="100%"
              viewBox="0 0 24 1000"
              preserveAspectRatio="none"
              className="h-full w-6 overflow-visible"
            >
              <path
                d="M12,0 L12,1000"
                stroke="rgba(100, 200, 239, 0.25)"
                strokeWidth="2"
                strokeDasharray="7 7"
                fill="none"
              />
              <motion.path
                d="M12,0 L12,1000"
                stroke="#36D8C4"
                strokeWidth="2.5"
                strokeDasharray="8 6"
                fill="none"
                style={{ pathLength: trailLength }}
              />
            </svg>
          </div>

          <div className="relative z-10 space-y-24 sm:space-y-28 lg:space-y-32">
            {/* 01 · Multi-Format Ingestion */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <RevealBlock direction="left" className="lg:col-span-6">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#64C8EF]/40 bg-white/75 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#153D8A] backdrop-blur-sm">
                  01 · Multi-Format Ingestion
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#07194D] sm:text-4xl text-balance">
                  Upload PDFs, docs, URLs, and repos without manual prep.
                </h3>
                <p className="mt-4 text-base leading-relaxed text-[#153D8A]/85">
                  Drop in architecture RFCs, DOCX specs, Markdown notes, website
                  URLs, or GitHub repositories. ICYCREAM validates files,
                  extracts headings and tables, and prevents duplicate uploads
                  automatically.
                </p>
                <ul className="mt-6 space-y-2.5">
                  {[
                    "PDF, DOCX, Markdown, Web URL & GitHub ingestion",
                    "Real-time pipeline stage tracking",
                    "SHA-256 duplicate file detection",
                  ].map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2.5 text-sm font-medium text-[#07194D]"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#36D8C4]"
                        aria-hidden="true"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </RevealBlock>

              <RevealBlock
                direction="right"
                className="lg:col-span-6 flex justify-center"
              >
                <div className="relative flex w-full max-w-lg items-center justify-center py-8">
                  {/* Soft radial icy-blue aura */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(100,200,239,0.28),rgba(184,237,255,0.12)_55%,transparent_75%)] blur-xl"
                  />
                  <img
                    src={WINTER_ASSETS.story.snowflakes}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="animate-float-alt pointer-events-none absolute -right-2 top-0 h-20 w-20 object-contain opacity-65 select-none"
                  />

                  <TiltIllustration className="relative z-10 w-full max-w-sm">
                    <img
                      src={WINTER_ASSETS.story.documentIllustration}
                      alt="Illustrated document upload and parsing workflow"
                      loading="lazy"
                      decoding="async"
                      className="animate-float-slow mx-auto h-64 sm:h-72 w-full object-contain drop-shadow-[0_22px_36px_rgba(7,25,77,0.14)] select-none"
                    />
                  </TiltIllustration>

                  {/* Parallax floating format pills */}
                  {INGESTION_FORMATS.map((fmt) => (
                    <ParallaxLayer
                      key={fmt.label}
                      speed={fmt.speed}
                      className={`absolute z-20 ${fmt.pos}`}
                    >
                      <span className="inline-flex items-center rounded-full border border-[#64C8EF]/45 bg-white/85 px-3 py-1 font-mono text-xs font-semibold text-[#07194D] shadow-[0_8px_20px_rgba(7,25,77,0.1)] backdrop-blur-md">
                        {fmt.label}
                      </span>
                    </ParallaxLayer>
                  ))}
                </div>
              </RevealBlock>
            </div>

            {/* 02 · Structured Knowledge */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <RevealBlock
                direction="right"
                className="lg:col-span-6 lg:order-2"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-[#64C8EF]/40 bg-white/75 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#153D8A] backdrop-blur-sm">
                  02 · Structured Knowledge
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#07194D] sm:text-4xl text-balance">
                  Know what is documented, inferred, or unavailable.
                </h3>
                <p className="mt-4 text-base leading-relaxed text-[#153D8A]/85">
                  Extracted content is cleaned, chunked with semantic context
                  windows, and indexed into hybrid FTS5 + dense vector search—so
                  every answer distinguishes verified facts from inferences and
                  gaps.
                </p>

                {/* Documented / Inferred / Unavailable distinction chips */}
                <div className="mt-6 grid gap-3 sm:grid-cols-3">
                  {KNOWLEDGE_BADGES.map((b) => {
                    const Icon = b.icon;
                    return (
                      <div
                        key={b.label}
                        className={`rounded-xl border px-3.5 py-3 backdrop-blur-sm ${b.tone}`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`h-2 w-2 rounded-full ${b.dot}`}
                            aria-hidden="true"
                          />
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="font-display text-xs font-bold uppercase tracking-wide">
                            {b.label}
                          </span>
                        </div>
                        <p className="mt-1.5 text-xs leading-snug text-[#153D8A]/85">
                          {b.detail}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </RevealBlock>

              <RevealBlock
                direction="left"
                className="lg:col-span-6 lg:order-1 flex justify-center"
              >
                <div className="relative flex w-full max-w-lg items-center justify-center py-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(54,216,196,0.22),rgba(100,200,239,0.14)_55%,transparent_75%)] blur-xl"
                  />
                  <img
                    src={WINTER_ASSETS.story.blueIceCrystals}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="animate-crystal-bob pointer-events-none absolute -left-2 bottom-2 h-20 w-20 object-contain opacity-75 select-none"
                  />
                  <TiltIllustration className="relative z-10 w-full max-w-sm">
                    <img
                      src={WINTER_ASSETS.story.documentListIllustration}
                      alt="Structured list of extracted knowledge documents and citations"
                      loading="lazy"
                      decoding="async"
                      className="mx-auto h-64 sm:h-72 w-full object-contain drop-shadow-[0_22px_36px_rgba(7,25,77,0.14)] select-none"
                    />
                  </TiltIllustration>
                </div>
              </RevealBlock>
            </div>

            {/* 03 · Developer Intelligence */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <RevealBlock direction="left" className="lg:col-span-6">
                <span className="inline-flex items-center gap-2 rounded-full border border-[#64C8EF]/40 bg-white/75 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#153D8A] backdrop-blur-sm">
                  03 · Developer Intelligence
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#07194D] sm:text-4xl text-balance">
                  Connect GitHub repositories and inspect system architecture.
                </h3>
                <p className="mt-4 text-base leading-relaxed text-[#153D8A]/85">
                  Ingest GitHub repositories alongside your written specs so
                  engineers can explore services, APIs, setup guides, and
                  technical dependencies in one place.
                </p>
                <ul className="mt-6 space-y-2.5">
                  {[
                    "GitHub repository & codebase parsing",
                    "Framework, API, and database discovery",
                    "Dedicated Explore modes for teams & tech",
                  ].map((h) => (
                    <li
                      key={h}
                      className="flex items-center gap-2.5 text-sm font-medium text-[#07194D]"
                    >
                      <CheckCircle2
                        className="h-4 w-4 shrink-0 text-[#36D8C4]"
                        aria-hidden="true"
                      />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </RevealBlock>

              <RevealBlock
                direction="right"
                className="lg:col-span-6 flex justify-center"
              >
                <div className="relative flex w-full max-w-lg items-center justify-center py-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(100,200,239,0.28),rgba(159,139,255,0.12)_55%,transparent_75%)] blur-xl"
                  />
                  <img
                    src={WINTER_ASSETS.story.blueIceCrystals}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="animate-crystal-bob pointer-events-none absolute right-2 top-0 h-16 w-16 object-contain opacity-75 select-none"
                  />
                  <img
                    src={WINTER_ASSETS.story.snowflakes}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="animate-float-alt pointer-events-none absolute left-2 bottom-2 h-16 w-16 object-contain opacity-65 select-none"
                  />
                  <TiltIllustration className="relative z-10 w-full max-w-md">
                    <img
                      src={WINTER_ASSETS.story.codeEditorIllustration}
                      alt="Code editor illustration representing repository and technical exploration"
                      loading="lazy"
                      decoding="async"
                      className="mx-auto h-64 sm:h-72 w-full object-contain drop-shadow-[0_22px_36px_rgba(7,25,77,0.15)] select-none"
                    />
                  </TiltIllustration>
                </div>
              </RevealBlock>
            </div>

            {/* 04 · Interactive Learning Studio */}
            <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-16">
              <RevealBlock
                direction="right"
                className="lg:col-span-6 lg:order-2"
              >
                <span className="inline-flex items-center gap-2 rounded-full border border-[#64C8EF]/40 bg-white/75 px-3 py-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#153D8A] backdrop-blur-sm">
                  04 · Interactive Learning Studio
                </span>
                <h3 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-[#07194D] sm:text-4xl text-balance">
                  Turn documentation into active, source-grounded mastery.
                </h3>
                <p className="mt-4 text-base leading-relaxed text-[#153D8A]/85">
                  Generate quizzes across 8 interactive formats directly from
                  your project chunks, receive instant source-cited feedback,
                  and earn XP as you complete onboarding.
                </p>

                {/* Animated 8-quiz-format chip showcase */}
                <div className="mt-6">
                  <p className="mb-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[#153D8A]/80">
                    8 Interactive Quiz Formats
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {QUIZ_FORMATS.map((format, idx) => {
                      const isActive = idx === activeQuizIdx;
                      return (
                        <button
                          key={format}
                          type="button"
                          onClick={() => setActiveQuizIdx(idx)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${isActive
                              ? "border-[#07194D] bg-[#07194D] text-[#36D8C4] shadow-[0_6px_16px_rgba(7,25,77,0.18)] scale-[1.03]"
                              : "border-[#64C8EF]/40 bg-white/75 text-[#07194D] hover:border-[#153D8A]/45"
                            }`}
                        >
                          {format}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </RevealBlock>

              <RevealBlock
                direction="left"
                className="lg:col-span-6 lg:order-1 flex justify-center"
              >
                <div className="relative flex w-full max-w-lg items-center justify-center py-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(100,200,239,0.28),rgba(54,216,196,0.14)_55%,transparent_75%)] blur-xl"
                  />
                  <img
                    src={WINTER_ASSETS.story.magicalGlowingStars}
                    alt=""
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    className="animate-twinkle pointer-events-none absolute right-2 top-0 h-20 w-20 object-contain opacity-75 select-none"
                  />
                  <TiltIllustration className="relative z-10 w-full max-w-md">
                    <img
                      src={WINTER_ASSETS.story.browserDashboardIllustration}
                      alt="Browser dashboard showing interactive learning workspace and progress"
                      loading="lazy"
                      decoding="async"
                      className="mx-auto h-64 sm:h-72 w-full object-contain drop-shadow-[0_24px_38px_rgba(7,25,77,0.16)] select-none"
                    />
                  </TiltIllustration>
                </div>
              </RevealBlock>
            </div>
          </div>
        </div>
      </div>

      {/* SVG snow-drift divider into Workflow (#F5FCFF) */}
      <RidgeDivider fill="#F5FCFF" variant="drift" flip />
    </section>
  );
}
