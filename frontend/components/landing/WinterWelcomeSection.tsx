"use client";

import { BookOpen, Code2, Compass } from "lucide-react";
import { WINTER_ASSETS } from "@/lib/winterAssets";
import {
  ParallaxLayer,
  RevealBlock,
  RidgeDivider,
  SectionHeading,
} from "./StoryPrimitives";

const PILLARS = [
  {
    icon: BookOpen,
    label: "Docs & Specs",
    text: "PDFs, DOCX, and Markdown parsed with page and heading citations.",
    delay: 0.1,
  },
  {
    icon: Code2,
    label: "Live Codebases",
    text: "GitHub repositories and technical docs indexed alongside your architecture.",
    delay: 0.2,
  },
  {
    icon: Compass,
    label: "Guided Mastery",
    text: "Interactive quizzes and role-based onboarding paths built from your sources.",
    delay: 0.3,
  },
];

export function WinterWelcomeSection() {
  return (
    <section
      id="problem"
      aria-labelledby="welcome-heading"
      className="relative overflow-x-clip bg-gradient-to-b from-[#F5FCFF] via-[#F0FAFF] to-[#EDF7FC] pt-20 pb-32 sm:pt-28 sm:pb-40 text-[#07194D]"
    >
      {/* Background Layer (speed: -0.15): Edge-to-edge drifting winter clouds */}
      <ParallaxLayer
        speed={-0.15}
        className="pointer-events-none absolute inset-x-0 top-6 z-0 overflow-hidden"
      >
        <div className="flex w-full items-start justify-between gap-8 opacity-60">
          <img
            src={WINTER_ASSETS.story.winterClouds}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="animate-drift h-28 w-auto sm:h-40 md:h-48 object-contain select-none"
          />
          <img
            src={WINTER_ASSETS.story.winterClouds}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="animate-drift-slow hidden sm:block h-24 w-auto md:h-44 object-contain opacity-80 select-none"
          />
        </div>
      </ParallaxLayer>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            headingId="welcome-heading"
            eyebrow="Arrive at Basecamp"
            title="Turn scattered project knowledge into a warm, guided arrival."
            description="New engineers shouldn't spend their first month hunting through disconnected PDFs, stale wikis, and sprawling repositories. ICYCREAM brings every source into one clear winter basecamp."
            showPineAccent
          />
        </RevealBlock>

        {/* Open 2.5D Winter Meadow Stage (no boxed cards) */}
        <div className="relative mx-auto mt-12 max-w-6xl pt-8 sm:mt-16">
          {/* Soft snow-meadow ground aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 bottom-6 h-28 rounded-full bg-[radial-gradient(ellipse_at_center,rgba(100,200,239,0.22),transparent_70%)] blur-xl"
          />

          {/* Midground Layer (speed: -0.05): Pine forest flanking left and right edges */}
          <ParallaxLayer
            speed={-0.05}
            className="pointer-events-none absolute inset-x-0 bottom-6 z-[5]"
          >
            <div className="flex items-end justify-between opacity-90">
              <img
                src={WINTER_ASSETS.story.pineForestDense}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-36 w-auto sm:h-52 md:h-64 object-contain select-none -ml-4 sm:ml-0"
              />
              <img
                src={WINTER_ASSETS.story.pineTreeCluster}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="hidden sm:block h-36 w-auto sm:h-48 md:h-60 object-contain select-none -mr-4 sm:mr-0"
              />
            </div>
          </ParallaxLayer>

          {/* Focal Center Layer (speed: 0.08): Cabin rising gently with warm window glow + signpost */}
          <ParallaxLayer speed={0.08} className="relative z-10">
            <div className="grid grid-cols-1 items-end gap-4 md:grid-cols-12">
              <div className="hidden md:flex md:col-span-3 items-end justify-start gap-2 pb-2">
                <img
                  src={WINTER_ASSETS.story.woodenSignpost}
                  alt="Wooden signpost marking the start of your onboarding trail"
                  loading="lazy"
                  decoding="async"
                  className="h-32 lg:h-40 w-auto object-contain animate-float-slow select-none drop-shadow-[0_14px_22px_rgba(7,25,77,0.12)]"
                />
              </div>

              <div className="relative md:col-span-6 flex justify-center">
                {/* Warm glowing window accent aura behind the cabin */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 top-1/2 h-44 w-56 -translate-x-1/2 -translate-y-1/3 rounded-full bg-[radial-gradient(circle,rgba(255,184,78,0.34),rgba(255,184,78,0.08)_55%,transparent_75%)] blur-xl"
                />
                <img
                  src={WINTER_ASSETS.story.snowyCabinMain}
                  alt="Warm glowing snow-covered cabin representing the ICYCREAM knowledge basecamp"
                  loading="lazy"
                  decoding="async"
                  className="relative z-10 h-56 w-auto sm:h-72 md:h-80 object-contain drop-shadow-[0_24px_38px_rgba(7,25,77,0.16)] select-none"
                />
              </div>

              <div className="hidden md:flex md:col-span-3 items-end justify-end pb-3">
                <img
                  src={WINTER_ASSETS.story.snowyCabinSmall}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-28 lg:h-36 w-auto object-contain opacity-95 drop-shadow-[0_14px_22px_rgba(7,25,77,0.12)] select-none"
                />
              </div>
            </div>
          </ParallaxLayer>
        </div>

        {/* Foreground Depth: Three frosted glassmorphic pillar badges anchored below the diorama */}
        <div className="relative z-20 mx-auto mt-8 grid max-w-5xl gap-5 sm:grid-cols-3">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <RevealBlock key={item.label} delay={item.delay}>
                <div className="group h-full rounded-2xl border border-[#64C8EF]/35 bg-white/65 px-5 py-5 backdrop-blur-md shadow-[0_10px_30px_rgba(7,25,77,0.06)] transition-transform duration-200 hover:-translate-y-1 hover:border-[#64C8EF]/70 hover:bg-white/80">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#07194D] text-[#B8EDFF] shadow-sm">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <p className="font-display text-base font-bold text-[#07194D]">
                      {item.label}
                    </p>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#153D8A]/85">
                    {item.text}
                  </p>
                </div>
              </RevealBlock>
            );
          })}
        </div>
      </div>

      {/* Drifting mist + SVG snow-drift divider into Capabilities (#EDF7FC) */}
      <img
        src={WINTER_ASSETS.story.snowyGroundMist}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="animate-drift-slow pointer-events-none absolute inset-x-0 bottom-4 z-10 h-20 sm:h-28 w-full object-cover object-bottom opacity-65 select-none"
      />
      <RidgeDivider fill="#EDF7FC" variant="drift" />
    </section>
  );
}
