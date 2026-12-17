import { CheckCircle2, Circle, RotateCcw } from 'lucide-react';
import { motion } from 'motion/react';
import { JOURNEY_STAGES } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';

interface JourneySectionProps {
  completedStages: string[];
  onToggleStage: (stageId: string) => void;
  onResetStages: () => void;
  completedQuizCount: number;
}

const TRAIL_POINTS = [
  { x: 64, y: 144 },
  { x: 192, y: 122 },
  { x: 320, y: 104 },
  { x: 448, y: 84 },
  { x: 576, y: 66 },
  { x: 704, y: 48 },
  { x: 836, y: 28 },
];

export function JourneySection({
  completedStages,
  onToggleStage,
  onResetStages,
  completedQuizCount,
}: JourneySectionProps) {
  const reducedMotion = useReducedMotion();
  const completedCount = completedStages.length;
  const totalCount = JOURNEY_STAGES.length;
  const progressPct = Math.round((completedCount / totalCount) * 100);

  return (
    <section
      id="journey"
      aria-labelledby="journey-heading"
      className="relative bg-[#07194D] py-20 sm:py-28 text-[#F5FCFF]"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <h2
              id="journey-heading"
              className="font-display text-[clamp(2rem,4vw,3.3rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#F5FCFF] text-balance"
            >
              Your path to first commit.
            </h2>
            <p className="mt-3 text-base sm:text-lg text-[#B8EDFF]/80">
              Every quiz and diagram you explore advances your live onboarding trail.
            </p>
          </motion.div>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-left lg:text-right">
              <p className="font-display text-3xl font-extrabold text-[#FFB84E] tabular-nums">
                {progressPct}%
              </p>
              <p className="text-xs text-[#B8EDFF]/75 tabular-nums">
                {completedCount}/{totalCount} milestones · {completedQuizCount} quizzes
              </p>
            </div>
            <button
              type="button"
              onClick={onResetStages}
              disabled={completedCount === 0}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#B8EDFF]/25 px-3.5 py-2 text-xs font-semibold text-[#B8EDFF] transition-colors hover:bg-[#153D8A] hover:text-[#F5FCFF] disabled:opacity-40 whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Visual Ascending Alpine-Trail Progress Map */}
        <div className="mt-10 overflow-x-auto rounded-3xl border border-[#B8EDFF]/16 bg-[#06133B] p-6 sm:p-8 shadow-[0_20px_50px_rgba(2,8,28,0.4)]">
          <svg
            viewBox="0 0 900 186"
            role="img"
            aria-label={`Onboarding progress: ${completedCount} of ${totalCount} milestones completed`}
            className="h-auto min-w-[620px] w-full"
          >
            <defs>
              <linearGradient id="summitRidge" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#153D8A" stopOpacity="0.45" />
                <stop offset="100%" stopColor="#06133B" stopOpacity="0" />
              </linearGradient>
            </defs>

            <path
              d="M 0 178 L 145 130 L 290 152 L 460 84 L 635 118 L 785 40 L 900 72 L 900 186 L 0 186 Z"
              fill="url(#summitRidge)"
            />

            <path
              d="M 64 144 L 192 122 L 320 104 L 448 84 L 576 66 L 704 48 L 836 28"
              fill="none"
              stroke="#64C8EF"
              strokeOpacity="0.22"
              strokeWidth="4"
              strokeLinecap="round"
            />

            {TRAIL_POINTS.slice(0, -1).map((pt, idx) => {
              const next = TRAIL_POINTS[idx + 1];
              const bothDone =
                completedStages.includes(JOURNEY_STAGES[idx].id) &&
                completedStages.includes(JOURNEY_STAGES[idx + 1].id);
              if (!bothDone) return null;
              return (
                <line
                  key={`seg-${idx}`}
                  x1={pt.x}
                  y1={pt.y}
                  x2={next.x}
                  y2={next.y}
                  stroke="#36D8C4"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                />
              );
            })}

            {JOURNEY_STAGES.map((stage, idx) => {
              const pt = TRAIL_POINTS[idx];
              const done = completedStages.includes(stage.id);
              return (
                <g
                  key={stage.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={done}
                  aria-label={`Step ${stage.step}: ${stage.title} (${done ? 'Completed' : 'Not completed'})`}
                  onClick={() => onToggleStage(stage.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onToggleStage(stage.id);
                    }
                  }}
                  className="cursor-pointer outline-none"
                >
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={done ? 13 : 10}
                    fill={done ? '#36D8C4' : '#0B2058'}
                    stroke={done ? '#F5FCFF' : '#64C8EF'}
                    strokeWidth="2.5"
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 4}
                    textAnchor="middle"
                    fill={done ? '#06133B' : '#F5FCFF'}
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="var(--font-mono)"
                  >
                    {stage.step}
                  </text>
                  <text
                    x={pt.x}
                    y={pt.y + 30}
                    textAnchor="middle"
                    fill={done ? '#F5FCFF' : '#B8EDFF'}
                    fontSize="10.5"
                    fontWeight="600"
                    fontFamily="var(--font-sans)"
                  >
                    {stage.title.split(' ')[0]}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Compact Interactive Milestone Toggles (Zero Paragraph Bloat) */}
        <ol className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-7">
          {JOURNEY_STAGES.map((stage) => {
            const done = completedStages.includes(stage.id);
            return (
              <li key={stage.id}>
                <button
                  type="button"
                  onClick={() => onToggleStage(stage.id)}
                  aria-pressed={done}
                  className={`flex h-full w-full flex-col justify-between rounded-2xl border p-4 text-left transition-colors cursor-pointer ${
                    done
                      ? 'border-[#36D8C4] bg-[#153D8A]/65 text-[#F5FCFF]'
                      : 'border-[#B8EDFF]/14 bg-[#06133B]/70 text-[#B8EDFF] hover:border-[#B8EDFF]/38'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-[#64C8EF] tabular-nums">
                      0{stage.step}
                    </span>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 text-[#36D8C4]" aria-hidden="true" />
                    ) : (
                      <Circle className="h-4 w-4 text-[#64C8EF]/45" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-3 font-display text-sm font-bold leading-snug text-[#F5FCFF]">
                    {stage.title}
                  </p>
                  <p className="mt-2 text-[11px] font-medium text-[#FFB84E]">
                    {done ? 'Done' : stage.estimatedTime}
                  </p>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
