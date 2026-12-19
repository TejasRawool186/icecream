"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { WINTER_ASSETS } from "@/lib/winterAssets";
import {
  ParallaxLayer,
  RevealBlock,
  RidgeDivider,
  SectionHeading,
} from "./StoryPrimitives";

const MILESTONES = [
  {
    step: "Trailhead",
    title: "Explore Mode",
    detail: "Understand teams, products, and system topology at a glance.",
  },
  {
    step: "Crossing",
    title: "Learn Mode",
    detail: "Test your knowledge with interactive, source-cited activities.",
  },
  {
    step: "Summit",
    title: "First Commit",
    detail: "Ship changes with full context on architecture and conventions.",
  },
];

export function WinterJourneySection() {
  const trailRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(trailRef, { once: true, amount: 0.25 });
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="architecture"
      aria-labelledby="journey-heading"
      className="relative overflow-x-clip bg-gradient-to-b from-[#EDF7FC] via-[#F2FAFE] to-[#F5FCFF] pt-20 pb-36 sm:pt-28 sm:pb-44 text-[#07194D]"
    >
      {/* Background: Drifting clouds & twinkling stars */}
      <ParallaxLayer
        speed={-0.14}
        className="pointer-events-none absolute inset-x-0 top-6 z-0 overflow-hidden"
      >
        <div className="flex items-start justify-between px-4 opacity-55">
          <img
            src={WINTER_ASSETS.story.magicalGlowingStars}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="animate-twinkle h-20 w-20 sm:h-24 sm:w-24 object-contain select-none"
          />
          <img
            src={WINTER_ASSETS.story.winterClouds}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="animate-drift hidden sm:block h-28 md:h-36 w-auto object-contain select-none"
          />
          <img
            src={WINTER_ASSETS.story.magicalGlowingStars}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="animate-twinkle-delayed h-16 w-16 sm:h-24 sm:w-24 object-contain select-none"
          />
        </div>
      </ParallaxLayer>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            headingId="journey-heading"
            eyebrow="The Onboarding Trail"
            title="Cross the bridge from day-one questions to confident shipping."
            description="Follow a structured trail through your organization, technical architecture, and setup guides—guided by clear milestones instead of guesswork."
            showPineAccent
          />
        </RevealBlock>

        {/* Full-bleed panoramic 2.5D parallax diorama (no card wrapper) */}
        <div ref={trailRef} className="relative mx-auto mt-14 max-w-6xl pt-4">
          {/* Soft snowy valley aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-10 bottom-16 h-24 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(100,200,239,0.22),transparent_70%)] blur-xl"
          />

          <div className="relative grid items-end gap-4 md:grid-cols-12">
            {/* Left bank: snowy pine tree + foreground rocks */}
            <ParallaxLayer
              speed={-0.06}
              className="hidden md:flex md:col-span-3 items-end justify-start gap-2"
            >
              <img
                src={WINTER_ASSETS.story.snowyPineTree}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-48 lg:h-56 w-auto object-contain select-none"
              />
              <img
                src={WINTER_ASSETS.story.snowCoveredRocks}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-16 w-auto object-contain select-none"
              />
            </ParallaxLayer>

            {/* Centerpiece: wooden snow bridge */}
            <ParallaxLayer
              speed={0.05}
              className="md:col-span-6 flex flex-col items-center"
            >
              <img
                src={WINTER_ASSETS.story.woodenSnowBridge}
                alt="Snow-covered wooden bridge representing the transition from onboarding to confident contribution"
                loading="lazy"
                decoding="async"
                className="h-48 w-auto sm:h-60 md:h-64 object-contain drop-shadow-[0_22px_36px_rgba(7,25,77,0.14)] select-none"
              />
            </ParallaxLayer>

            {/* Right bank: wooden signpost + single pine tree */}
            <ParallaxLayer
              speed={0.08}
              className="hidden md:flex md:col-span-3 items-end justify-end gap-3"
            >
              <img
                src={WINTER_ASSETS.story.woodenSignpost}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-36 lg:h-40 w-auto object-contain animate-float-slow select-none"
              />
              <img
                src={WINTER_ASSETS.story.pineTreeSingle}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-36 lg:h-44 w-auto object-contain select-none"
              />
            </ParallaxLayer>
          </div>

          {/* Animated glowing trail line + 3 milestone nodes */}
          <div className="relative mt-8">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-[16%] right-[16%] top-4 z-0 hidden sm:block"
            >
              <svg
                viewBox="0 0 800 24"
                preserveAspectRatio="none"
                className="h-6 w-full overflow-visible"
              >
                <path
                  d="M0,12 Q200,2 400,12 T800,12"
                  stroke="rgba(100, 200, 239, 0.35)"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  fill="none"
                />
                <motion.path
                  d="M0,12 Q200,2 400,12 T800,12"
                  stroke="#36D8C4"
                  strokeWidth="3"
                  strokeLinecap="round"
                  fill="none"
                  pathLength={1}
                  strokeDasharray="1"
                  initial={{ strokeDashoffset: prefersReduced ? 0 : 1 }}
                  animate={{
                    strokeDashoffset: prefersReduced || inView ? 0 : 1,
                  }}
                  transition={{
                    duration: prefersReduced ? 0 : 1.1,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                />
              </svg>
            </div>

            <div className="relative z-10 grid gap-6 sm:grid-cols-3">
              {MILESTONES.map((m, idx) => (
                <RevealBlock key={m.step} delay={idx * 0.12}>
                  <div className="flex flex-col items-center text-center sm:items-start sm:text-left">
                    <span className="inline-flex h-8 items-center rounded-full border border-[#64C8EF]/50 bg-white/80 px-3 font-mono text-xs font-bold uppercase tracking-wider text-[#153D8A] shadow-sm backdrop-blur-md">
                      {m.step}
                    </span>
                    <p className="mt-3 font-display text-lg font-bold text-[#07194D]">
                      {m.title}
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-[#153D8A]/85">
                      {m.detail}
                    </p>
                  </div>
                </RevealBlock>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Smooth dark-navy mountain silhouette divider entering Final CTA (#07194D) */}
      <RidgeDivider
        fill="#07194D"
        ridgeAccent="rgba(21, 61, 138, 0.5)"
        variant="mountain"
        flip
      />
    </section>
  );
}
