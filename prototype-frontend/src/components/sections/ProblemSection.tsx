import { useState } from 'react';
import { motion } from 'motion/react';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const STAGES = [
  {
    step: '01',
    domain: 'Docs',
    unassisted: 'Scattered PDFs & stale wikis',
    guided: 'Unified cited index',
  },
  {
    step: '02',
    domain: 'Teams',
    unassisted: 'Guessing service owners',
    guided: 'Interactive squad map',
  },
  {
    step: '03',
    domain: 'Architecture',
    unassisted: 'Outdated static slides',
    guided: 'Clickable live topology',
  },
  {
    step: '04',
    domain: 'Codebase',
    unassisted: 'Hunting entry points',
    guided: 'Mapped module paths',
  },
];

export function ProblemSection() {
  const [mode, setMode] = useState<'curve' | 'guided'>('guided');
  const reducedMotion = useReducedMotion();

  return (
    <section
      id="problem"
      aria-labelledby="problem-heading"
      className="relative bg-[#F5FCFF] py-20 sm:py-28 text-[#07194D]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Clean Editorial Header + Functional Comparison Toggle */}
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <h2
              id="problem-heading"
              className="font-display text-[clamp(2rem,4.2vw,3.4rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
            >
              From day-one fog to clear direction.
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#153D8A]/80">
              Compare a fragmented ramp-up against a guided path with ICECREAM.
            </p>
          </motion.div>

          <div
            role="group"
            aria-label="Compare onboarding journeys"
            className="inline-flex self-start rounded-xl border border-[#153D8A]/15 bg-[#EDF7FC] p-1 lg:self-auto"
          >
            <button
              type="button"
              onClick={() => setMode('curve')}
              className={`rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'curve'
                  ? 'bg-[#07194D] text-[#F5FCFF]'
                  : 'text-[#153D8A] hover:text-[#07194D]'
              }`}
            >
              Unassisted
            </button>
            <button
              type="button"
              onClick={() => setMode('guided')}
              className={`rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'guided'
                  ? 'bg-[#07194D] text-[#F5FCFF]'
                  : 'text-[#153D8A] hover:text-[#07194D]'
              }`}
            >
              With ICECREAM
            </button>
          </div>
        </div>

        {/* Visual-First Journey Comparison Canvas */}
        <div className="mt-12 overflow-hidden rounded-3xl border border-[#153D8A]/12 bg-white shadow-[0_18px_50px_rgba(7,25,77,0.05)]">
          <div className="px-6 pt-8 pb-4 sm:px-10 sm:pt-10">
            <svg
              viewBox="0 0 960 220"
              role="img"
              aria-label={
                mode === 'curve'
                  ? 'Tangled unassisted onboarding path with detours'
                  : 'Direct guided onboarding path with ICECREAM'
              }
              className="h-auto w-full"
            >
              <defs>
                <linearGradient id="guidedGlow" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#64C8EF" />
                  <stop offset="55%" stopColor="#36D8C4" />
                  <stop offset="100%" stopColor="#FFB84E" />
                </linearGradient>
              </defs>

              {/* Subtle horizontal track lines */}
              <line x1="40" y1="112" x2="920" y2="112" stroke="#153D8A" strokeOpacity="0.08" strokeWidth="1" />

              {/* Tangled Unassisted Detour Path */}
              <path
                d="M 60 120 C 120 35, 165 190, 240 96 C 295 25, 345 192, 435 128 C 490 88, 530 198, 625 76 C 695 -5, 760 185, 898 112"
                fill="none"
                stroke="#153D8A"
                strokeOpacity={mode === 'curve' ? 0.7 : 0.14}
                strokeWidth={mode === 'curve' ? 3 : 1.5}
                strokeDasharray="8 8"
                strokeLinecap="round"
                style={{ transition: 'all 350ms ease' }}
              />

              {/* Direct Guided ICECREAM Path */}
              <path
                d="M 60 120 C 220 116, 400 114, 580 112 C 710 112, 810 112, 898 112"
                fill="none"
                stroke="url(#guidedGlow)"
                strokeOpacity={mode === 'guided' ? 1 : 0.16}
                strokeWidth={mode === 'guided' ? 5 : 2}
                strokeLinecap="round"
                style={{ transition: 'all 350ms ease' }}
              />

              {/* Animated flow shimmer along guided path */}
              {mode === 'guided' && (
                <path
                  d="M 60 120 C 220 116, 400 114, 580 112 C 710 112, 810 112, 898 112"
                  fill="none"
                  stroke="#F5FCFF"
                  strokeWidth="2"
                  strokeDasharray="10 26"
                  className="animate-dash-stream"
                />
              )}

              {/* Day 1 Start Node */}
              <g>
                <circle cx="60" cy="120" r="10" fill="#07194D" />
                <text x="60" y="152" textAnchor="middle" fill="#153D8A" fontSize="11.5" fontWeight="600">
                  Day 1
                </text>
              </g>

              {/* Four Domain Waypoints */}
              {[
                { x: 240, yCurve: 96, yGuided: 116, label: 'Docs' },
                { x: 435, yCurve: 128, yGuided: 114, label: 'Teams' },
                { x: 625, yCurve: 76, yGuided: 112, label: 'Architecture' },
                { x: 785, yCurve: 146, yGuided: 112, label: 'Codebase' },
              ].map((pt) => {
                const cy = mode === 'curve' ? pt.yCurve : pt.yGuided;
                return (
                  <g key={pt.label} style={{ transition: 'transform 350ms ease' }}>
                    <circle
                      cx={pt.x}
                      cy={cy}
                      r="14"
                      fill={mode === 'guided' ? '#F5FCFF' : '#EDF7FC'}
                      stroke={mode === 'guided' ? '#0E9F8E' : '#153D8A'}
                      strokeWidth="3"
                    />
                    <circle
                      cx={pt.x}
                      cy={cy}
                      r="5"
                      fill={mode === 'guided' ? '#36D8C4' : '#FFB84E'}
                    />
                    <text
                      x={pt.x}
                      y={cy - 24}
                      textAnchor="middle"
                      fill="#07194D"
                      fontSize="13"
                      fontWeight="700"
                      fontFamily="var(--font-display)"
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}

              {/* First Commit Summit Node */}
              <g>
                <circle
                  cx="898"
                  cy="112"
                  r="14"
                  fill={mode === 'guided' ? '#FFB84E' : '#EDF7FC'}
                  stroke="#07194D"
                  strokeWidth="2.5"
                />
                <text
                  x="898"
                  y="152"
                  textAnchor="end"
                  fill="#07194D"
                  fontSize="12"
                  fontWeight="700"
                >
                  First Commit
                </text>
              </g>
            </svg>
          </div>

          {/* Compact 4-Column Outcome Strip (Zero Paragraphs!) */}
          <div className="grid grid-cols-2 divide-x divide-y divide-[#153D8A]/10 border-t border-[#153D8A]/10 lg:grid-cols-4 lg:divide-y-0">
            {STAGES.map((item) => (
              <div key={item.step} className="px-5 py-5 sm:px-7">
                <div className="flex items-center justify-between text-xs font-semibold text-[#153D8A]/65">
                  <span>{item.domain}</span>
                  <span className="font-mono tabular-nums">{item.step}</span>
                </div>
                <p className="mt-2 font-display text-sm sm:text-base font-bold text-[#07194D]">
                  {mode === 'curve' ? item.unassisted : item.guided}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
