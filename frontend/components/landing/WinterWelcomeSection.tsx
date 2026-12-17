"use client";

import { RevealBlock, SectionHeading } from "./StoryPrimitives";

export function WinterWelcomeSection() {
  return (
    <section
      id="problem"
      aria-labelledby="welcome-heading"
      className="relative overflow-hidden bg-[#F5FCFF] pt-20 pb-28 sm:pt-28 sm:pb-36 text-[#07194D]"
    >
      {/* Subtle drifting winter clouds in upper atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-4 z-0 flex justify-between opacity-55"
      >
        <img
          src="/winter/story/winter-clouds.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="animate-cloud-drift h-28 sm:h-40 w-auto object-contain select-none"
        />
        <img
          src="/winter/story/winter-clouds.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="hidden md:block animate-cloud-drift h-32 w-auto object-contain opacity-75 select-none"
        />
      </div>

      {/* Subtle falling snow particle overlay */}
      <img
        src="/winter/story/falling-snow-particles.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover opacity-20 select-none"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            eyebrow="Welcome to Basecamp"
            title="Turn scattered project knowledge into a warm, guided arrival."
            description="New engineers shouldn't spend their first month hunting through disconnected PDFs, stale wikis, and sprawling repositories. ICECREAM brings every source into one clear winter basecamp."
            showPineAccent
          />
        </RevealBlock>

        {/* Layered Winter Village Panorama */}
        <RevealBlock delay={0.1} className="relative mt-12 sm:mt-16">
          <div className="relative mx-auto max-w-5xl pt-6 pb-8">
            {/* Background dense forest */}
            <div className="pointer-events-none absolute inset-x-0 bottom-8 z-0 flex items-end justify-between opacity-80">
              <img
                src="/winter/story/pine-forest-dense.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="h-36 sm:h-52 w-auto object-contain select-none"
              />
              <img
                src="/winter/story/pine-tree-cluster.png"
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="hidden sm:block h-36 sm:h-48 w-auto object-contain select-none"
              />
            </div>

            {/* Supporting cabins + story signpost + main cabin */}
            <div className="relative z-10 grid grid-cols-1 items-end gap-6 md:grid-cols-12">
              <div className="hidden md:flex md:col-span-3 flex-col items-start justify-end gap-3">
                <img
                  src="/winter/story/snowy-cabin-detail.png"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-24 w-auto object-contain opacity-90 select-none"
                />
                <img
                  src="/winter/story/wooden-signpost.png"
                  alt="Wooden signpost marking the start of your onboarding trail"
                  loading="lazy"
                  decoding="async"
                  className="h-32 w-auto object-contain animate-float-slow select-none"
                />
              </div>

              <div className="md:col-span-6 flex justify-center">
                <img
                  src="/winter/story/snowy-cabin-main.png"
                  alt="Warm glowing snow-covered cabin representing the ICECREAM knowledge basecamp"
                  loading="lazy"
                  decoding="async"
                  className="h-56 sm:h-72 md:h-80 w-auto object-contain drop-shadow-[0_20px_35px_rgba(7,25,77,0.14)] select-none"
                />
              </div>

              <div className="hidden md:flex md:col-span-3 flex-col items-end justify-end gap-3">
                <img
                  src="/winter/story/snowy-cabin-small.png"
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-32 w-auto object-contain select-none"
                />
              </div>
            </div>
          </div>

          {/* Concise story pillars below the cabin scene */}
          <div className="mx-auto mt-4 grid max-w-4xl gap-6 text-center sm:grid-cols-3 sm:text-left">
            {[
              {
                label: "Docs & Specs",
                text: "PDFs, DOCX, and Markdown parsed with page and heading citations.",
              },
              {
                label: "Live Codebases",
                text: "GitHub repositories and web docs indexed alongside your architecture.",
              },
              {
                label: "Guided Mastery",
                text: "Interactive quizzes and role-based onboarding paths built from your sources.",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-[#153D8A]/10 bg-white/85 px-5 py-4 shadow-[0_4px_20px_rgba(7,25,77,0.05)]"
              >
                <p className="font-display text-base font-bold text-[#07194D]">
                  {item.label}
                </p>
                <p className="mt-1 text-sm text-[#153D8A]/80 leading-relaxed">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </RevealBlock>
      </div>

      {/* Bottom snowy ground mist transition */}
      <img
        src="/winter/story/snowy-ground-mist.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-20 sm:h-28 w-full object-cover object-bottom opacity-80 select-none"
      />
    </section>
  );
}

