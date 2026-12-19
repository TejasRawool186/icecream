"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { WINTER_ASSETS } from "@/lib/winterAssets";
import {
  ParallaxLayer,
  RevealBlock,
  RidgeDivider,
  SectionHeading,
  TiltIllustration,
} from "./StoryPrimitives";

export function ShowcaseSection() {
  const { isSignedIn } = useAuth();

  return (
    <section
      id="studio"
      aria-labelledby="showcase-heading"
      className="relative overflow-x-clip bg-[#07194D] pt-20 pb-32 sm:pt-28 sm:pb-40 text-[#F5FCFF]"
    >
      {/* Ambient twinkling stars & floating ice crystals with scroll parallax */}
      <ParallaxLayer
        speed={-0.12}
        className="pointer-events-none absolute right-6 top-10 z-0"
      >
        <img
          src={WINTER_ASSETS.story.magicalGlowingStars}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="animate-twinkle h-24 w-24 sm:h-32 sm:w-32 object-contain opacity-75 select-none"
        />
      </ParallaxLayer>

      <ParallaxLayer
        speed={0.1}
        className="pointer-events-none absolute left-4 bottom-24 z-0 hidden sm:block"
      >
        <img
          src={WINTER_ASSETS.story.blueIceCrystals}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="animate-crystal-bob h-28 w-28 object-contain opacity-65 select-none"
        />
      </ParallaxLayer>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            dark
            headingId="showcase-heading"
            eyebrow="Product Experience"
            title="One workspace for exploration, search, and onboarding."
            description="Switch seamlessly between your Knowledge Sources, Hybrid Search, Explore views, and Learning Studio inside a unified Arctic workspace."
          />
        </RevealBlock>

        <div className="mt-16 grid items-center gap-12 lg:grid-cols-12">
          {/* Layered Showcase Stage (no empty border box) */}
          <div className="relative lg:col-span-8 flex items-center justify-center py-8 sm:py-12">
            {/* Soft cyan backlight glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle,rgba(100,200,239,0.28),rgba(54,216,196,0.14)_50%,transparent_75%)] blur-2xl"
            />

            {/* Center hero frame with scroll-linked elevation (scale: 0.94 -> 1.0) */}
            <ParallaxLayer
              speed={0.04}
              scaleRange={[0.94, 1]}
              className="relative z-10 w-full max-w-2xl"
            >
              <TiltIllustration maxTilt={4}>
                <img
                  src={WINTER_ASSETS.story.browserDashboardIllustration}
                  alt="ICYCREAM workspace dashboard showing sources, search, and quiz progress"
                  loading="lazy"
                  decoding="async"
                  className="mx-auto h-64 w-full sm:h-80 md:h-[26rem] object-contain drop-shadow-[0_28px_56px_rgba(2,8,28,0.65)] select-none"
                />
              </TiltIllustration>
            </ParallaxLayer>

            {/* Satellite card: Top-right document list */}
            <ParallaxLayer
              speed={-0.1}
              className="pointer-events-none absolute -right-2 top-0 z-20 hidden sm:block md:right-2"
            >
              <div className="rounded-2xl border border-[#B8EDFF]/25 bg-[#0C2464]/80 p-3 backdrop-blur-md shadow-[0_18px_40px_rgba(2,8,28,0.5)]">
                <img
                  src={WINTER_ASSETS.story.documentListIllustration}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-24 md:h-24 md:w-28 object-contain select-none"
                />
              </div>
            </ParallaxLayer>

            {/* Satellite card: Bottom-left code editor */}
            <ParallaxLayer
              speed={0.12}
              className="pointer-events-none absolute -left-2 bottom-0 z-20 hidden sm:block md:left-2"
            >
              <div className="rounded-2xl border border-[#36D8C4]/30 bg-[#0C2464]/85 p-3 backdrop-blur-md shadow-[0_18px_40px_rgba(2,8,28,0.5)]">
                <img
                  src={WINTER_ASSETS.story.codeEditorIllustration}
                  alt=""
                  aria-hidden="true"
                  loading="lazy"
                  decoding="async"
                  className="h-20 w-24 md:h-24 md:w-28 object-contain select-none"
                />
              </div>
            </ParallaxLayer>
          </div>

          {/* Right-side frosted dark-glass feature cards + primary CTA */}
          <RevealBlock direction="right" className="lg:col-span-4 space-y-5">
            <div className="group rounded-2xl border border-[#B8EDFF]/18 bg-[#0C2464]/65 p-5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#64C8EF]/60 hover:bg-[#153D8A]/45">
              <div className="flex items-center gap-4">
                <img
                  src={WINTER_ASSETS.story.documentListIllustration}
                  alt="Structured document extraction list"
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-16 shrink-0 object-contain select-none"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#F5FCFF]">
                    Source-Grounded Answers
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#B8EDFF]/80 leading-relaxed">
                    Every search snippet and quiz explanation traces back to
                    exact pages and headings.
                  </p>
                </div>
              </div>
            </div>

            <div className="group rounded-2xl border border-[#B8EDFF]/18 bg-[#0C2464]/65 p-5 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[#64C8EF]/60 hover:bg-[#153D8A]/45">
              <div className="flex items-center gap-4">
                <img
                  src={WINTER_ASSETS.story.codeEditorIllustration}
                  alt="Developer code and API explorer"
                  loading="lazy"
                  decoding="async"
                  className="h-16 w-16 shrink-0 object-contain select-none"
                />
                <div>
                  <h3 className="font-display text-lg font-bold text-[#F5FCFF]">
                    Built for Engineering Teams
                  </h3>
                  <p className="mt-1 text-xs sm:text-sm text-[#B8EDFF]/80 leading-relaxed">
                    Tenant-isolated projects, Clerk auth, and instant repository
                    exploration.
                  </p>
                </div>
              </div>
            </div>

            <div className="pt-2">
              <Link
                href={isSignedIn ? "/dashboard" : "/sign-up"}
                className="inline-flex w-full min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#36D8C4] px-6 py-3 text-sm font-bold text-[#07194D] transition-all duration-150 hover:bg-[#5ae3d2] active:scale-[0.98] shadow-[0_14px_34px_rgba(2,8,28,0.45)]"
              >
                <span>
                  {isSignedIn ? "Open Your Workspace" : "Try the Workspace"}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </RevealBlock>
        </div>
      </div>

      {/* SVG snow-drift divider transitioning into Onboarding Trail (#EDF7FC) */}
      <RidgeDivider
        fill="#EDF7FC"
        ridgeAccent="rgba(100, 200, 239, 0.3)"
        variant="drift"
      />
    </section>
  );
}
