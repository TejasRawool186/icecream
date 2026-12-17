"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useAuth } from "@clerk/nextjs";
import { RevealBlock, SectionHeading } from "./StoryPrimitives";

export function ShowcaseSection() {
  const { isSignedIn } = useAuth();

  return (
    <section
      id="studio"
      aria-labelledby="showcase-heading"
      className="relative overflow-hidden bg-[#07194D] py-20 sm:py-28 text-[#F5FCFF]"
    >
      {/* Subtle decorative glowing stars & ice crystal accents */}
      <img
        src="/winter/story/magical-glowing-stars.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute right-6 top-8 h-28 w-28 object-contain opacity-65 animate-twinkle select-none"
      />
      <img
        src="/winter/story/blue-ice-crystals.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        decoding="async"
        className="pointer-events-none absolute left-4 bottom-8 hidden sm:block h-28 w-28 object-contain opacity-55 select-none"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            dark
            eyebrow="Product Experience"
            title="One workspace for exploration, search, and onboarding."
            description="Switch seamlessly between your Knowledge Sources, Hybrid Search, Explore views, and Learning Studio inside a unified Arctic workspace."
          />
        </RevealBlock>

        <RevealBlock delay={0.1} className="mt-14">
          <div className="grid items-center gap-8 lg:grid-cols-12">
            {/* Primary large workspace showcase */}
            <div className="lg:col-span-8 rounded-3xl border border-[#B8EDFF]/20 bg-[#0C2464]/75 p-6 sm:p-10 shadow-[0_24px_64px_rgba(2,8,28,0.45)]">
              <img
                src="/winter/story/browser-dashboard-illustration.png"
                alt="ICECREAM workspace dashboard showing sources, search, and quiz progress"
                loading="lazy"
                decoding="async"
                className="mx-auto h-64 sm:h-80 md:h-96 w-full object-contain select-none"
              />
            </div>

            {/* Supporting technical & structured extraction callouts */}
            <div className="lg:col-span-4 space-y-6">
              <div className="rounded-2xl border border-[#B8EDFF]/18 bg-[#0C2464]/65 p-5">
                <div className="flex items-center gap-4">
                  <img
                    src="/winter/story/document-list-illustration.png"
                    alt="Structured document extraction list"
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-20 shrink-0 object-contain select-none"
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

              <div className="rounded-2xl border border-[#B8EDFF]/18 bg-[#0C2464]/65 p-5">
                <div className="flex items-center gap-4">
                  <img
                    src="/winter/story/code-editor-illustration.png"
                    alt="Developer code and API explorer"
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-20 shrink-0 object-contain select-none"
                  />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#F5FCFF]">
                      Built for Engineering Teams
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm text-[#B8EDFF]/80 leading-relaxed">
                      Tenant-isolated projects, Clerk auth, and instant
                      repository exploration.
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href={isSignedIn ? "/dashboard" : "/sign-up"}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#36D8C4] px-6 py-3 text-sm font-bold text-[#07194D] transition-colors hover:bg-[#5ae3d2]"
                >
                  <span>
                    {isSignedIn ? "Open Your Workspace" : "Try the Workspace"}
                  </span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </RevealBlock>
      </div>
    </section>
  );
}

