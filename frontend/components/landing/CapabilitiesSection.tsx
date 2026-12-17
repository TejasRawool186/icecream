"use client";

import { CheckCircle2 } from "lucide-react";
import { RevealBlock, SectionHeading } from "./StoryPrimitives";

const CAPABILITIES = [
  {
    eyebrow: "01 · Multi-Format Ingestion",
    title: "Upload PDFs, docs, and wikis without manual prep.",
    description:
      "Drop in architecture RFCs, DOCX specs, Markdown notes, or web URLs. ICECREAM validates files, extracts headings and tables, and prevents duplicate uploads automatically.",
    highlights: [
      "PDF magic-byte & size validation",
      "Real-time pipeline stage tracking",
      "SHA-256 duplicate file detection",
    ],
    image: "/winter/story/document-illustration.png",
    alt: "Illustrated document upload and parsing workflow",
  },
  {
    eyebrow: "02 · Structured Knowledge",
    title: "Organize every paragraph into topics, entities, and citations.",
    description:
      "Extracted content is cleaned, chunked with 400-word context windows, and indexed into both SQLite FTS5 and dense vector embeddings for instant hybrid search.",
    highlights: [
      "Automatic topic & technology extraction",
      "FTS5 BM25 + vector cosine hybrid search",
      "Page and section source citations",
    ],
    image: "/winter/story/document-list-illustration.png",
    alt: "Structured list of extracted knowledge documents and topics",
  },
  {
    eyebrow: "03 · Developer Intelligence",
    title: "Connect repositories and inspect system architecture.",
    description:
      "Ingest GitHub repositories alongside your written docs so engineers can explore services, APIs, setup guides, and technical dependencies in one place.",
    highlights: [
      "GitHub repository & code parsing",
      "Framework, API, and database discovery",
      "Dedicated Explore modes for teams & tech",
    ],
    image: "/winter/story/code-editor-illustration.png",
    alt: "Code editor illustration representing repository and technical exploration",
  },
  {
    eyebrow: "04 · Interactive Learning Studio",
    title: "Turn documentation into active, source-grounded mastery.",
    description:
      "Generate quizzes across 8 activity types directly from your project chunks, receive instant source-cited feedback, and earn XP as you complete your onboarding.",
    highlights: [
      "8 interactive quiz & recall formats",
      "Source-grounded answer explanations",
      "Live XP, levels, and achievement badges",
    ],
    image: "/winter/story/browser-dashboard-illustration.png",
    alt: "Browser dashboard showing interactive learning workspace and progress",
  },
];

export function CapabilitiesSection() {
  return (
    <section
      id="capabilities"
      aria-labelledby="capabilities-heading"
      className="relative bg-[#EDF7FC] py-20 sm:py-28 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            eyebrow="What You Can Do"
            title="Everything a new engineer needs to ramp up fast."
            description="Built around real source documents and repositories—no generic templates, no disconnected wikis."
            showPineAccent
          />
        </RevealBlock>

        <div className="mt-16 space-y-20 sm:space-y-24">
          {CAPABILITIES.map((item, index) => {
            const imageFirst = index % 2 === 1;
            return (
              <RevealBlock key={item.eyebrow}>
                <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
                  <div
                    className={`lg:col-span-6 ${
                      imageFirst ? "lg:order-2" : "lg:order-1"
                    }`}
                  >
                    <p className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#153D8A]">
                      {item.eyebrow}
                    </p>
                    <h3 className="mt-3 font-display text-2xl font-extrabold tracking-tight text-[#07194D] sm:text-3xl text-balance">
                      {item.title}
                    </h3>
                    <p className="mt-4 text-base leading-relaxed text-[#153D8A]/85">
                      {item.description}
                    </p>
                    <ul className="mt-6 space-y-2.5">
                      {item.highlights.map((h) => (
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
                  </div>

                  <div
                    className={`lg:col-span-6 flex justify-center ${
                      imageFirst ? "lg:order-1" : "lg:order-2"
                    }`}
                  >
                    <div className="relative w-full max-w-md rounded-3xl border border-[#153D8A]/10 bg-white/80 p-6 sm:p-8 shadow-[0_12px_36px_rgba(7,25,77,0.07)] transition-transform duration-200 hover:-translate-y-1">
                      <img
                        src={item.image}
                        alt={item.alt}
                        loading="lazy"
                        decoding="async"
                        className="mx-auto h-52 sm:h-64 w-full object-contain select-none"
                      />
                    </div>
                  </div>
                </div>
              </RevealBlock>
            );
          })}
        </div>
      </div>
    </section>
  );
}

