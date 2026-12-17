"use client";

import { RevealBlock, SectionHeading } from "./StoryPrimitives";

export function WinterJourneySection() {
  return (
    <section
      id="architecture"
      aria-labelledby="journey-heading"
      className="relative overflow-hidden bg-gradient-to-b from-[#EDF7FC] to-[#F5FCFF] pt-20 pb-24 sm:pt-28 sm:pb-32 text-[#07194D]"
    >
      {/* Decorative glowing stars & ice crystals */}
      <img
        src="/winter/story/magical-glowing-stars.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute left-8 top-10 h-20 w-20 object-contain opacity-65 animate-twinkle select-none"
      />
      <img
        src="/winter/story/blue-ice-crystals.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute right-8 top-12 hidden sm:block h-20 w-20 object-contain opacity-60 select-none"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            eyebrow="The Onboarding Trail"
            title="Cross the bridge from day-one questions to confident shipping."
            description="Follow a structured trail through your organization, technical architecture, and setup guides—guided by clear milestones instead of guesswork."
            showPineAccent
          />
        </RevealBlock>

        {/* Environmental storytelling landscape */}
        <RevealBlock delay={0.1} className="relative mt-14">
          <div className="relative mx-auto max-w-5xl rounded-3xl border border-[#153D8A]/10 bg-white/75 px-6 pt-10 pb-8 shadow-[0_14px_40px_rgba(7,25,77,0.06)]">
            <div className="grid items-end gap-6 md:grid-cols-12">
              <div className="hidden md:flex md:col-span-3 items-end justify-start gap-2">
                <img
                  src="/winter/story/snowy-pine-tree.png"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-44 w-auto object-contain select-none"
                />
                <img
                  src="/winter/story/snow-covered-rocks.png"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-auto object-contain select-none"
                />
              </div>

              <div className="md:col-span-6 flex flex-col items-center">
                <img
                  src="/winter/story/wooden-snow-bridge.png"
                  alt="Snow-covered wooden bridge representing the transition from onboarding to confident contribution"
                  loading="lazy"
                  decoding="async"
                  className="h-44 sm:h-56 w-auto object-contain select-none"
                />
              </div>

              <div className="hidden md:flex md:col-span-3 items-end justify-end gap-3">
                <img
                  src="/winter/story/wooden-signpost.png"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-36 w-auto object-contain select-none"
                />
                <img
                  src="/winter/story/pine-tree-single.png"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-32 w-auto object-contain select-none"
                />
              </div>
            </div>

            {/* Journey milestones */}
            <div className="mt-8 grid gap-4 border-t border-[#153D8A]/10 pt-6 sm:grid-cols-3">
              {[
                {
                  step: "Trailhead",
                  title: "Explore Mode",
                  detail:
                    "Understand teams, products, and system topology at a glance.",
                },
                {
                  step: "Crossing",
                  title: "Learn Mode",
                  detail:
                    "Test your knowledge with interactive, source-cited activities.",
                },
                {
                  step: "Summit",
                  title: "First Commit",
                  detail:
                    "Ship changes with full context on architecture and conventions.",
                },
              ].map((m) => (
                <div key={m.step} className="text-center sm:text-left">
                  <p className="font-mono text-xs font-semibold uppercase tracking-wider text-[#153D8A]">
                    {m.step}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-[#07194D]">
                    {m.title}
                  </p>
                  <p className="mt-1 text-sm text-[#153D8A]/80">{m.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}

