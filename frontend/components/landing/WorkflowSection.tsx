"use client";

import { ArrowRight } from "lucide-react";
import { RevealBlock, SectionHeading } from "./StoryPrimitives";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Provide Your Sources",
    description:
      "Upload PDFs, DOCX, or Markdown files, or paste a website URL or GitHub repository.",
    image: "/winter/story/document-illustration.png",
    alt: "Step 1: Uploading source documents",
  },
  {
    step: "02",
    title: "Extract & Preprocess",
    description:
      "Parsers extract text, tables, and headings, then clean whitespace and normalize structure.",
    image: "/winter/story/content-conversion-illustration.png",
    alt: "Step 2: Converting raw documents into clean structured text",
  },
  {
    step: "03",
    title: "Chunk, Embed & Index",
    description:
      "Content is split into semantic chunks, embedded into 256-dim vectors, and indexed in FTS5.",
    image: "/winter/story/workflow-diagram-illustration.png",
    alt: "Step 3: Automated workflow indexing chunks and embeddings",
  },
  {
    step: "04",
    title: "Explore & Master",
    description:
      "Query your project library with hybrid search, browse entities, and complete interactive quizzes.",
    image: "/winter/story/stacked-documents-illustration.png",
    alt: "Step 4: Organized knowledge library ready for exploration",
  },
];

export function WorkflowSection() {
  return (
    <section
      id="ingestion"
      aria-labelledby="workflow-heading"
      className="relative overflow-hidden bg-[#F5FCFF] py-20 sm:py-28 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <RevealBlock>
          <SectionHeading
            eyebrow="How It Works"
            title="From raw upload to queryable knowledge in four clear stages."
            description="Every job reports real-time backend progress—validating, extracting, preprocessing, chunking, embedding, and indexing."
            showPineAccent
          />
        </RevealBlock>

        <div className="mt-14 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          {WORKFLOW_STEPS.map((item, idx) => (
            <RevealBlock key={item.step} delay={idx * 0.06}>
              <div className="relative flex h-full flex-col rounded-2xl border border-[#153D8A]/12 bg-white p-6 shadow-[0_6px_24px_rgba(7,25,77,0.06)]">
                <div className="flex items-center justify-between">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#07194D] font-mono text-xs font-bold text-[#36D8C4]">
                    {item.step}
                  </span>
                  {idx < WORKFLOW_STEPS.length - 1 && (
                    <ArrowRight
                      className="hidden lg:block h-4 w-4 text-[#64C8EF]"
                      aria-hidden="true"
                    />
                  )}
                </div>

                <div className="my-5 flex h-36 items-center justify-center rounded-xl bg-[#EDF7FC]/70 p-3">
                  <img
                    src={item.image}
                    alt={item.alt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain select-none"
                  />
                </div>

                <h3 className="font-display text-lg font-bold text-[#07194D]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#153D8A]/80">
                  {item.description}
                </p>
              </div>
            </RevealBlock>
          ))}
        </div>
      </div>
    </section>
  );
}

