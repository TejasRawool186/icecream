"use client";

import { useRef } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { WINTER_ASSETS } from "@/lib/winterAssets";
import { RevealBlock, RidgeDivider, SectionHeading } from "./StoryPrimitives";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Provide Your Sources",
    description:
      "Upload PDFs, DOCX, or Markdown files, or paste a website URL or GitHub repository.",
    image: WINTER_ASSETS.story.documentIllustration,
    alt: "Step 1: Uploading source documents",
  },
  {
    step: "02",
    title: "Extract & Preprocess",
    description:
      "Parsers extract text, tables, and headings, then clean whitespace and normalize structure.",
    image: WINTER_ASSETS.story.contentConversionIllustration,
    alt: "Step 2: Converting raw documents into clean structured text",
  },
  {
    step: "03",
    title: "Chunk, Embed & Index",
    description:
      "Content is split into semantic chunks, embedded into dense vectors, and indexed in FTS5.",
    image: WINTER_ASSETS.story.workflowDiagramIllustration,
    alt: "Step 3: Automated workflow indexing chunks and embeddings",
  },
  {
    step: "04",
    title: "Explore & Master",
    description:
      "Query your project library with hybrid search, browse entities, and complete interactive quizzes.",
    image: WINTER_ASSETS.story.stackedDocumentsIllustration,
    alt: "Step 4: Organized knowledge library ready for exploration",
  },
];

export function WorkflowSection() {
  const timelineRef = useRef<HTMLDivElement | null>(null);
  const inView = useInView(timelineRef, { once: true, amount: 0.25 });
  const prefersReduced = useReducedMotion();

  return (
    <section
      id="ingestion"
      aria-labelledby="workflow-heading"
      className="relative overflow-x-clip bg-[#F5FCFF] pt-20 pb-36 sm:pt-28 sm:pb-44 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            headingId="workflow-heading"
            eyebrow="How It Works"
            title="From raw upload to queryable knowledge in four clear stages."
            description="Every job reports real-time backend progress—validating, extracting, preprocessing, chunking, embedding, and indexing."
            showPineAccent
          />
        </RevealBlock>

        <div ref={timelineRef} className="relative mt-16">
          {/* Desktop Horizontal Animated SVG Connector Line (Stage 01 -> 04) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-[12%] right-[12%] top-6 z-0 hidden lg:block"
          >
            <svg
              viewBox="0 0 900 24"
              preserveAspectRatio="none"
              className="h-6 w-full overflow-visible"
            >
              <path
                d="M0,12 L900,12"
                stroke="rgba(100, 200, 239, 0.28)"
                strokeWidth="2.5"
                strokeDasharray="6 6"
                fill="none"
              />
              <motion.path
                d="M0,12 L900,12"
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
                  duration: prefersReduced ? 0 : 1.15,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </svg>
          </div>

          {/* Mobile Vertical Animated SVG Connector Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-14 left-6 top-10 z-0 block lg:hidden"
          >
            <svg
              width="4"
              height="100%"
              viewBox="0 0 4 600"
              preserveAspectRatio="none"
              className="h-full w-1 overflow-visible"
            >
              <path
                d="M2,0 L2,600"
                stroke="rgba(100, 200, 239, 0.28)"
                strokeWidth="2"
                strokeDasharray="6 6"
                fill="none"
              />
              <motion.path
                d="M2,0 L2,600"
                stroke="#36D8C4"
                strokeWidth="2.5"
                fill="none"
                pathLength={1}
                strokeDasharray="1"
                initial={{ strokeDashoffset: prefersReduced ? 0 : 1 }}
                animate={{
                  strokeDashoffset: prefersReduced || inView ? 0 : 1,
                }}
                transition={{
                  duration: prefersReduced ? 0 : 1.15,
                  ease: [0.16, 1, 0.3, 1],
                }}
              />
            </svg>
          </div>

          <div className="relative z-10 grid gap-8 lg:grid-cols-4 lg:gap-6">
            {WORKFLOW_STEPS.map((item, idx) => (
              <RevealBlock key={item.step} delay={idx * 0.1}>
                <div className="group relative flex h-full flex-col pl-12 lg:items-center lg:pl-0 lg:text-center">
                  {/* Step Number Node with Cyan Glow Ring on Hover */}
                  <div className="absolute left-0 top-0 lg:static lg:mb-6">
                    <span className="inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-[#64C8EF]/50 bg-[#07194D] font-mono text-sm font-bold text-[#36D8C4] shadow-[0_8px_20px_rgba(7,25,77,0.16)] transition-all duration-300 group-hover:scale-110 group-hover:border-[#36D8C4] group-hover:shadow-[0_0_0_6px_rgba(100,200,239,0.22),0_12px_28px_rgba(7,25,77,0.25)]">
                      {item.step}
                    </span>
                  </div>

                  {/* Open Floating Illustration (no boxed card) */}
                  <div className="relative my-3 flex h-40 w-full items-center justify-center lg:my-2">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-4 rounded-full bg-[radial-gradient(circle,rgba(100,200,239,0.2),transparent_70%)] opacity-80 transition-opacity duration-300 group-hover:opacity-100"
                    />
                    <img
                      src={item.image}
                      alt={item.alt}
                      loading="lazy"
                      decoding="async"
                      className="relative z-10 h-full w-full object-contain transition-transform duration-300 ease-out group-hover:scale-105 drop-shadow-[0_14px_24px_rgba(7,25,77,0.1)] select-none"
                    />
                  </div>

                  <h3 className="mt-3 font-display text-lg font-bold text-[#07194D]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#153D8A]/85">
                    {item.description}
                  </p>
                </div>
              </RevealBlock>
            ))}
          </div>
        </div>
      </div>

      {/* Smooth dark-navy mountain silhouette divider entering Section 4 (#07194D) */}
      <RidgeDivider
        fill="#07194D"
        ridgeAccent="rgba(21, 61, 138, 0.5)"
        variant="mountain"
      />
    </section>
  );
}
