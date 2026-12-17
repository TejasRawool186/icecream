"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { WINTER_ASSETS } from "@/lib/winterAssets";
import { ParallaxLayer, RevealBlock } from "./StoryPrimitives";

export function FinalCtaSection() {
  const { isSignedIn } = useAuth();

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-x-clip bg-[#07194D] pt-24 pb-28 sm:pt-32 sm:pb-36 text-[#F5FCFF]"
    >
      {/* Twinkling stars & floating ice crystals framing the CTA */}
      <ParallaxLayer
        speed={-0.1}
        className="pointer-events-none absolute left-6 top-10 z-0 sm:left-12"
      >
        <img
          src={WINTER_ASSETS.story.magicalGlowingStars}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="animate-twinkle h-20 w-20 sm:h-28 sm:w-28 object-contain opacity-80 select-none"
        />
      </ParallaxLayer>

      <ParallaxLayer
        speed={0.08}
        className="pointer-events-none absolute right-6 top-12 z-0 hidden sm:block sm:right-12"
      >
        <img
          src={WINTER_ASSETS.story.blueIceCrystals}
          alt=""
          aria-hidden="true"
          loading="lazy"
          decoding="async"
          className="animate-crystal-bob h-24 w-24 sm:h-28 sm:w-28 object-contain opacity-70 select-none"
        />
      </ParallaxLayer>

      {/* Bottom corners: pine forest & glowing snowy cabin with subtle upward parallax */}
      <ParallaxLayer
        speed={-0.08}
        className="pointer-events-none absolute inset-x-0 bottom-6 z-0"
      >
        <div className="flex items-end justify-between opacity-55">
          <img
            src={WINTER_ASSETS.story.pineForestDense}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="h-44 w-auto sm:h-64 object-contain select-none -ml-6 sm:ml-0"
          />
          <div className="relative hidden md:block">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-36 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(255,184,78,0.28),transparent_70%)] blur-xl"
            />
            <img
              src={WINTER_ASSETS.story.snowyCabinMain}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              className="relative z-10 h-44 sm:h-56 w-auto object-contain select-none"
            />
          </div>
        </div>
      </ParallaxLayer>

      <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8">
        <RevealBlock>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.22em] text-[#64C8EF]">
            Ready for Basecamp
          </p>
          <h2
            id="final-cta-heading"
            className="mt-3 font-iceberg-bold text-[clamp(2.1rem,4.5vw,3.6rem)] uppercase leading-[1.05] text-[#F5FCFF] text-frost-glow text-balance"
          >
            Step inside and know your product.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-base sm:text-lg text-[#B8EDFF]/90">
            Upload your first document or repository and turn scattered project
            context into interactive team onboarding.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            {!isSignedIn ? (
              <Link
                href="/sign-up"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#FFB84E] px-7 py-3 text-sm sm:text-base font-bold text-[#07194D] transition-all duration-150 hover:bg-[#ffc773] active:scale-[0.98] shadow-[0_14px_34px_rgba(2,8,28,0.45)]"
              >
                <span>Get Started Free</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            ) : (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#36D8C4] px-7 py-3 text-sm sm:text-base font-bold text-[#07194D] transition-all duration-150 hover:bg-[#5ae3d2] active:scale-[0.98] shadow-[0_14px_34px_rgba(2,8,28,0.45)]"
              >
                <span>Open Workspace</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            )}
            <a
              href="#top"
              className="inline-flex min-h-[48px] items-center rounded-xl border border-[#B8EDFF]/35 bg-[#0C2464]/70 px-6 py-3 text-sm font-semibold text-[#F5FCFF] transition-colors hover:bg-[#153D8A]"
            >
              Back to Summit
            </a>
          </div>
        </RevealBlock>
      </div>

      {/* Drifting snowy ground mist across the bottom edge */}
      <img
        src={WINTER_ASSETS.story.snowyGroundMist}
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="animate-drift pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 sm:h-24 w-full object-cover object-bottom opacity-60 select-none"
      />
    </section>
  );
}
