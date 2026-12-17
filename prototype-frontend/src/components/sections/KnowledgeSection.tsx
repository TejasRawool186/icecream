import { useState } from 'react';
import { motion } from 'motion/react';
import { EXTRACTION_PREVIEWS } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const PIPELINE_STAGES = [
  { id: 'sections', label: 'Outline' },
  { id: 'topics', label: 'Topics' },
  { id: 'terms', label: 'Terminology' },
  { id: 'refs', label: 'Citations' },
] as const;

type StageId = (typeof PIPELINE_STAGES)[number]['id'];

export function KnowledgeSection() {
  const reducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);
  const [selectedSourceId, setSelectedSourceId] = useState(EXTRACTION_PREVIEWS[0].id);
  const [activeStage, setActiveStage] = useState<StageId>('sections');

  const current =
    EXTRACTION_PREVIEWS.find((item) => item.id === selectedSourceId) || EXTRACTION_PREVIEWS[0];

  return (
    <section
      id="extraction"
      aria-labelledby="extraction-heading"
      className="relative bg-[#06133B] py-20 sm:py-28 text-[#F5FCFF]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between"
        >
          <div className="max-w-2xl">
            <h2
              id="extraction-heading"
              className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#F5FCFF] text-balance"
            >
              Raw files in. Structured clarity out.
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#B8EDFF]/80">
              Select a source to trace how ICECREAM extracts outlines, terms, and citations.
            </p>
          </div>

          {/* Sample Source Switcher */}
          <div
            role="tablist"
            aria-label="Sample extraction sources"
            className="inline-flex flex-wrap gap-1 rounded-xl border border-[#B8EDFF]/18 bg-[#0B2058] p-1 self-start lg:self-auto"
          >
            {EXTRACTION_PREVIEWS.map((src) => {
              const active = src.id === current.id;
              return (
                <button
                  key={src.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedSourceId(src.id)}
                  className={`rounded-lg px-3.5 py-2 font-mono text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#36D8C4] text-[#06133B] font-semibold'
                      : 'text-[#B8EDFF] hover:text-[#F5FCFF]'
                  }`}
                >
                  {src.id === 'doc-rfc'
                    ? 'Architecture.pdf'
                    : src.id === 'web-docs'
                      ? 'docs/api'
                      : 'relay-platform'}
                </button>
              );
            })}
          </div>
        </motion.div>

        {/* Visual Optical Prism Centerpiece + Compact Interactive Output */}
        <div className="mt-12 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left: Optical Prism Visual + Animated Stage Conduit */}
          <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-[#B8EDFF]/16 bg-[#07194D] lg:col-span-7">
            <div className="relative">
              {!imgError ? (
                <picture>
                  <source srcSet="/product/extraction-prism.webp" type="image/webp" />
                  <img
                    src="/src/assets/images/extraction_prism_visual_1796915327662.jpg"
                    alt="Unstructured documents passing through an icy optical prism into ordered structured knowledge layers"
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={() => setImgError(true)}
                    className="aspect-[16/9] w-full object-cover select-none"
                  />
                </picture>
              ) : (
                <div className="aspect-[16/9] w-full bg-gradient-to-r from-[#07194D] via-[#153D8A] to-[#06133B]" />
              )}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#07194D] to-transparent"
              />
            </div>

            {/* Animated Pipeline Stage Bar */}
            <div className="px-5 pb-6 pt-2 sm:px-7">
              <svg viewBox="0 0 540 28" aria-hidden="true" className="h-7 w-full">
                <line
                  x1="20"
                  y1="14"
                  x2="520"
                  y2="14"
                  stroke="#64C8EF"
                  strokeOpacity="0.25"
                  strokeWidth="2"
                />
                <line
                  x1="20"
                  y1="14"
                  x2="520"
                  y2="14"
                  stroke="#36D8C4"
                  strokeWidth="2.5"
                  strokeDasharray="10 14"
                  className="animate-dash-stream"
                />
                {[65, 200, 340, 475].map((cx, i) => {
                  const selected = PIPELINE_STAGES[i].id === activeStage;
                  return (
                    <circle
                      key={cx}
                      cx={cx}
                      cy="14"
                      r={selected ? 7 : 4.5}
                      fill={selected ? '#FFB84E' : '#36D8C4'}
                    />
                  );
                })}
              </svg>

              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PIPELINE_STAGES.map((stage, idx) => {
                  const active = stage.id === activeStage;
                  return (
                    <button
                      key={stage.id}
                      type="button"
                      onClick={() => setActiveStage(stage.id)}
                      className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        active
                          ? 'border-[#FFB84E] bg-[#153D8A] text-[#F5FCFF]'
                          : 'border-[#B8EDFF]/14 bg-[#06133B]/60 text-[#B8EDFF] hover:border-[#B8EDFF]/35'
                      }`}
                    >
                      <span className="mr-1.5 font-mono text-[11px] text-[#64C8EF] tabular-nums">
                        0{idx + 1}
                      </span>
                      {stage.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Focused Structured Knowledge Card (Compact, Zero Bloat) */}
          <div className="flex flex-col justify-between rounded-3xl border border-[#B8EDFF]/16 bg-[#0B2058] p-6 sm:p-8 lg:col-span-5">
            <div>
              <div className="flex items-center justify-between gap-2 border-b border-[#B8EDFF]/12 pb-4">
                <p className="truncate font-mono text-xs font-medium text-[#36D8C4]">
                  {current.title}
                </p>
                <span className="shrink-0 font-mono text-xs text-[#FFB84E] tabular-nums">
                  {current.indexUnits} units
                </span>
              </div>

              {/* Active Stage Focused Output */}
              <div className="mt-6">
                {activeStage === 'sections' && (
                  <div>
                    <p className="text-xs font-semibold text-[#64C8EF]">Extracted Outline</p>
                    <ol className="mt-3.5 space-y-2.5">
                      {current.sections.map((sec) => (
                        <li
                          key={sec}
                          className="rounded-xl border border-[#B8EDFF]/12 bg-[#07194D]/75 px-4 py-3 text-sm font-medium text-[#F5FCFF]"
                        >
                          {sec}
                        </li>
                      ))}
                    </ol>
                  </div>
                )}

                {activeStage === 'topics' && (
                  <div>
                    <p className="text-xs font-semibold text-[#64C8EF]">Mapped Domain Topics</p>
                    <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      {current.topics.map((topic, idx) => (
                        <div
                          key={topic}
                          className="rounded-xl border border-[#36D8C4]/30 bg-[#07194D]/80 px-4 py-3.5"
                        >
                          <span className="font-mono text-[11px] text-[#36D8C4] tabular-nums">
                            0{idx + 1}
                          </span>
                          <p className="mt-1 text-sm font-semibold text-[#F5FCFF]">{topic}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeStage === 'terms' && (
                  <div>
                    <p className="text-xs font-semibold text-[#64C8EF]">Project Glossary</p>
                    <dl className="mt-3.5 space-y-3">
                      {current.terms.map((item) => (
                        <div
                          key={item.term}
                          className="rounded-xl border border-[#B8EDFF]/12 bg-[#07194D]/75 p-4"
                        >
                          <dt className="font-mono text-xs font-semibold text-[#FFB84E]">
                            {item.term}
                          </dt>
                          <dd className="mt-1.5 text-sm leading-relaxed text-[#B8EDFF]/90">
                            {item.definition}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>
                )}

                {activeStage === 'refs' && (
                  <div>
                    <p className="text-xs font-semibold text-[#64C8EF]">Verified Source Anchors</p>
                    <ul className="mt-3.5 space-y-2.5">
                      {current.citations.map((cite) => (
                        <li
                          key={cite}
                          className="rounded-xl border border-[#FFB84E]/35 bg-[#07194D]/80 px-4 py-3 font-mono text-xs text-[#36D8C4]"
                        >
                          {cite}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            {/* Compact Raw Excerpt Preview Footer */}
            <div className="mt-6 border-t border-[#B8EDFF]/12 pt-4">
              <p className="font-mono text-[11px] leading-relaxed text-[#B8EDFF]/70 line-clamp-2">
                {current.rawExcerpt}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
