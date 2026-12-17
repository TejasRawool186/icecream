"use client";

import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  FileText,
  Github,
  Globe,
  Search,
  Sparkles,
  Trophy,
} from "lucide-react";

const PIPELINE_STAGES = [
  "Upload & Validate",
  "Extract PDF / Code",
  "Preprocess & Clean",
  "Semantic Chunking",
  "Vector Embeddings",
  "FTS5 Indexing",
];

const EXPLORE_MODES = [
  {
    icon: Compass,
    title: "Organization & Teams",
    desc: "Map products, ownership boundaries, and domain terminology from day one.",
    color: "text-[#64C8EF]",
  },
  {
    icon: Code2,
    title: "Technical Architecture",
    desc: "Surface frameworks, databases, APIs, and services automatically.",
    color: "text-[#36D8C4]",
  },
  {
    icon: Search,
    title: "Hybrid Knowledge Search",
    desc: "Combine SQLite FTS5 BM25 keyword precision with dense vector similarity.",
    color: "text-[#9F8BFF]",
  },
  {
    icon: Trophy,
    title: "Interactive Learning Studio",
    desc: "Master your stack with 8 source-grounded quiz formats, XP, and badges.",
    color: "text-[#FFB84E]",
  },
];

export function StorylineSection() {
  return (
    <div className="bg-[#F5FCFF] text-[#07194D]">
      {/* Scene 1: Scattered Information */}
      <section id="problem" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#153D8A]">
            The Problem
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            From scattered information to shared understanding.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#153D8A]/85">
            Architecture specs live in PDFs, setup guides live in wikis, and
            real conventions live in GitHub repositories. New engineers spend
            weeks piecing them together.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: FileText,
              title: "Static PDFs & RFCs",
              desc: "Dense 40-page design docs buried in shared drives with no quick way to query.",
              accent: "bg-[#B8EDFF]/50 text-[#07194D]",
            },
            {
              icon: Globe,
              title: "Internal Docs & Wikis",
              desc: "Multi-page web documentation that drifts out of sync from actual services.",
              accent: "bg-[#36D8C4]/20 text-[#07194D]",
            },
            {
              icon: Github,
              title: "Repositories & APIs",
              desc: "Critical architecture decisions hidden across dozens of source files.",
              accent: "bg-[#9F8BFF]/20 text-[#07194D]",
            },
          ].map(({ icon: Icon, title, desc, accent }) => (
            <div
              key={title}
              className="rounded-2xl border border-[#153D8A]/12 bg-white p-6 shadow-[0_6px_24px_rgba(7,25,77,0.06)]"
            >
              <div
                className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${accent}`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#153D8A]/80">
                {desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Scene 2: Convergence Pipeline */}
      <section
        id="ingestion"
        className="border-y border-[#153D8A]/10 bg-[#EDF7FC] py-20"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#153D8A]">
                Ingestion Pipeline
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
                Every source processed into a single queryable knowledge base.
              </h2>
              <p className="mt-4 text-base text-[#153D8A]/85 leading-relaxed">
                Upload PDFs, DOCX, Markdown, web URLs, or GitHub repos. Each
                source moves through a transparent, verifiable pipeline with
                real-time stage progress and deduplication.
              </p>

              <ul className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {PIPELINE_STAGES.map((stage, idx) => (
                  <li
                    key={stage}
                    className="flex items-center gap-3 rounded-xl border border-[#153D8A]/12 bg-white px-4 py-3 text-sm font-semibold"
                  >
                    <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#07194D] font-mono text-xs text-[#36D8C4]">
                      {idx + 1}
                    </span>
                    <span>{stage}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-3xl border border-[#B8EDFF]/30 bg-[#07194D] p-6 sm:p-8 text-[#F5FCFF] shadow-[0_24px_60px_rgba(7,25,77,0.2)]">
              <div className="flex items-center justify-between border-b border-[#B8EDFF]/15 pb-4">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Sparkles
                    className="h-4 w-4 text-[#36D8C4]"
                    aria-hidden="true"
                  />
                  <span>Live Processing Telemetry</span>
                </div>
                <span className="rounded-full bg-[#36D8C4]/15 px-3 py-1 font-mono text-xs text-[#36D8C4]">
                  100% Completed
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {[
                  {
                    name: "system-architecture.pdf",
                    stage: "Completed · 42 chunks indexed",
                    pct: 100,
                  },
                  {
                    name: "api-reference.md",
                    stage: "Embedding · 256-dim vectors",
                    pct: 80,
                  },
                  {
                    name: "core-service-repo",
                    stage: "Chunking · 400-word windows",
                    pct: 65,
                  },
                ].map((item) => (
                  <div
                    key={item.name}
                    className="rounded-xl border border-[#B8EDFF]/15 bg-[#0C2464]/70 p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono font-semibold text-[#F5FCFF]">
                        {item.name}
                      </span>
                      <span className="font-mono text-[#64C8EF]">
                        {item.pct}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#06133B]">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#64C8EF] to-[#36D8C4]"
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-xs text-[#B8EDFF]/75">{item.stage}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Scene 3: Understanding & Studio */}
      <section
        id="studio"
        className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8"
      >
        <div id="architecture" className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#153D8A]">
            Explore &amp; Learn
          </p>
          <h2 className="mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl">
            Built for both exploration and mastery.
          </h2>
          <p className="mt-4 text-base sm:text-lg text-[#153D8A]/85">
            Switch seamlessly between exploring your system architecture and
            completing source-grounded onboarding quizzes.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {EXPLORE_MODES.map(({ icon: Icon, title, desc, color }) => (
            <div
              key={title}
              className="rounded-2xl border border-[#153D8A]/12 bg-white p-6 shadow-[0_6px_24px_rgba(7,25,77,0.06)] transition-transform duration-150 hover:-translate-y-0.5"
            >
              <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#07194D]">
                <Icon className={`h-5 w-5 ${color}`} aria-hidden="true" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-[#153D8A]/80">
                {desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/sign-up"
            className="inline-flex items-center gap-2 rounded-xl bg-[#07194D] px-6 py-3 text-sm font-bold text-[#F5FCFF] hover:bg-[#153D8A] transition-colors"
          >
            <BookOpen className="h-4 w-4 text-[#36D8C4]" aria-hidden="true" />
            <span>Launch Your Workspace</span>
          </Link>
          <span className="inline-flex items-center gap-2 text-sm font-medium text-[#153D8A]">
            <CheckCircle2
              className="h-4 w-4 text-[#36D8C4]"
              aria-hidden="true"
            />
            Tenant-isolated projects · Source-grounded citations
          </span>
        </div>
      </section>
    </div>
  );
}

