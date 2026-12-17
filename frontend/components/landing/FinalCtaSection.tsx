"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { RevealBlock } from "./StoryPrimitives";

export function FinalCtaSection() {
  const { isSignedIn } = useAuth();

  return (
    <section
      aria-labelledby="final-cta-heading"
      className="relative overflow-hidden bg-[#07194D] pt-20 pb-24 sm:pt-28 sm:pb-32 text-[#F5FCFF]"
    >
      {/* Decorative stars & ice crystal accents */}
      <img
        src="/winter/story/magical-glowing-stars.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute left-10 top-10 h-24 w-24 object-contain opacity-75 animate-twinkle select-none"
      />
      <img
        src="/winter/story/blue-ice-crystals.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute right-10 top-12 hidden sm:block h-24 w-24 object-contain opacity-65 select-none"
      />

      {/* Background pine forest & cozy cabin scenery */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-6 z-0 flex items-end justify-between opacity-45"
      >
        <img
          src="/winter/story/pine-forest-dense.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="h-44 sm:h-64 w-auto object-contain select-none"
        />
        <img
          src="/winter/story/snowy-cabin-main.png"
          alt=""
          loading="lazy"
          decoding="async"
          className="hidden md:block h-44 sm:h-56 w-auto object-contain select-none"
        />
      </div>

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

      {/* Bottom snowy ground mist transition into footer */}
      <img
        src="/winter/story/snowy-ground-mist.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 sm:h-24 w-full object-cover object-bottom opacity-60 select-none"
      />
    </section>
  );
}

