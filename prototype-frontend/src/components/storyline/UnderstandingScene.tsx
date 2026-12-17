import { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { motion, useScroll, useTransform } from 'motion/react';
import { QUIZ_QUESTIONS } from '../../data/sampleProject';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { QuizQuestion } from '../../types/icecream';

interface UnderstandingSceneProps {
  completedQuizIds: string[];
  onCompleteQuestion: (questionId: string) => void;
  completedLessons: string[];
  onMarkLesson: (lessonId: string) => void;
  onToggleLesson: (lessonId: string) => void;
}

const LESSONS = [
  { id: 'lesson-org', num: '01', title: 'People & ownership', time: '5 min' },
  { id: 'lesson-arch', num: '02', title: 'System architecture', time: '8 min' },
  { id: 'lesson-code', num: '03', title: 'First contribution', time: '10 min' },
];

const COMPACT_TEAMS = [
  {
    id: 't-ingest',
    name: 'Telemetry Ingest',
    lead: 'S. Patel · Sample',
    owns: 'services/ingest-gateway · AlertEvaluator',
    x: 112,
    y: 126,
  },
  {
    id: 't-storage',
    name: 'Data & Storage',
    lead: 'K. Novak · Sample',
    owns: 'PostgreSQL Ledger · TimescaleDB',
    x: 262,
    y: 126,
  },
  {
    id: 't-console',
    name: 'Console Squad',
    lead: 'A. Morales · Sample',
    owns: 'apps/console-web · Live feed',
    x: 187,
    y: 204,
  },
];

const COMPACT_ARCH = [
  {
    id: 'a-ui',
    label: 'Console',
    tier: 'Frontend',
    x: 28,
    y: 66,
    w: 96,
    color: '#64C8EF',
    file: 'apps/console-web/src/App.tsx',
    snippet: `const { shipments, acknowledge } = useShipmentStream();`,
  },
  {
    id: 'a-api',
    label: 'Dispatch API',
    tier: 'REST / WS',
    x: 162,
    y: 66,
    w: 110,
    color: '#36D8C4',
    file: 'services/dispatch-api/src/index.ts',
    snippet: `app.use('/v2/shipments', verifyScope('telemetry:read'), router);`,
  },
  {
    id: 'a-bus',
    label: 'NATS Bus',
    tier: 'Stream',
    x: 310,
    y: 66,
    w: 96,
    color: '#9F8BFF',
    file: 'services/alert-evaluator/src/worker.ts',
    snippet: `const event = SensorEventSchema.parse(raw);`,
  },
  {
    id: 'a-db',
    label: 'Postgres',
    tier: 'Ledger',
    x: 162,
    y: 162,
    w: 110,
    color: '#FFB84E',
    file: 'packages/telemetry-schema/src/event.ts',
    snippet: `await ledger.acknowledgeAlert(id, idempotencyKey, body);`,
  },
];

function evaluateAnswer(question: QuizQuestion, rawInput: string): boolean {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return false;
  if (question.type === 'short-answer' && question.requiredKeywords) {
    const matched = question.requiredKeywords.filter((kw) => cleaned.includes(kw.toLowerCase()));
    return cleaned.length >= 14 && matched.length >= 2;
  }
  if (question.acceptedAnswers) {
    return question.acceptedAnswers.some((ans) => cleaned === ans.toLowerCase());
  }
  return cleaned === question.correctAnswer.toLowerCase();
}

export function UnderstandingScene({
  completedQuizIds,
  onCompleteQuestion,
  completedLessons,
  onMarkLesson,
  onToggleLesson,
}: UnderstandingSceneProps) {
  const reducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);
  const [quizIndex, setQuizIndex] = useState(0);
  const [draft, setDraft] = useState('');
  const [quizResult, setQuizResult] = useState<{ correct: boolean } | null>(null);
  const [selectedTeamId, setSelectedTeamId] = useState(COMPACT_TEAMS[0].id);
  const [selectedArchId, setSelectedArchId] = useState(COMPACT_ARCH[1].id);
  const sectionRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });
  const bgY = useTransform(scrollYProgress, [0, 1], reducedMotion ? [0, 0] : [-20, 22]);

  const question = QUIZ_QUESTIONS[quizIndex];
  const isTextInput =
    question.type === 'fill-blank' ||
    question.type === 'single-word' ||
    question.type === 'short-answer';
  const activeTeam = COMPACT_TEAMS.find((t) => t.id === selectedTeamId) || COMPACT_TEAMS[0];
  const activeArch = COMPACT_ARCH.find((a) => a.id === selectedArchId) || COMPACT_ARCH[1];

  const handleSelectQuiz = (idx: number) => {
    setQuizIndex(idx);
    setDraft('');
    setQuizResult(null);
  };

  const handleQuizSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    const correct = evaluateAnswer(question, draft);
    setQuizResult({ correct });
    onCompleteQuestion(question.id);
    onMarkLesson('lesson-code');
  };

  const progressPct = Math.round((completedLessons.length / LESSONS.length) * 100);

  return (
    <section
      id="studio"
      ref={sectionRef}
      aria-labelledby="understanding-heading"
      className="relative z-20 overflow-hidden bg-[#F5FCFF] pt-24 pb-28 sm:pt-32 sm:pb-36 text-[#07194D]"
    >
      <span id="journey" className="sr-only" />
      <span id="organization" className="sr-only" />
      <span id="architecture" className="sr-only" />
      <span id="codebase" className="sr-only" />

      {/* Winter Dawn Ridge Backdrop (Slow Parallax) */}
      <motion.div
        style={{ y: bgY }}
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-12 inset-x-0 z-0 will-change-transform"
      >
        {!imgError ? (
          <picture>
            <source srcSet="/winter/story/03-clarity-ridge.webp" type="image/webp" />
            <img
              src="/src/assets/images/winter_clarity_ridge_1796916765747.jpg"
              alt=""
              loading="lazy"
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-bottom opacity-90 select-none"
            />
          </picture>
        ) : (
          <div className="h-full w-full bg-gradient-to-b from-[#F5FCFF] via-[#EDF7FC] to-[#D6EEFC]" />
        )}
      </motion.div>

      {/* Seamless Top Snow Blend + Seamless Bottom Blend into Untouched Winter Footer (#0B215C) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-[1] h-24 bg-gradient-to-b from-[#F5FCFF] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[1] h-32 bg-gradient-to-b from-transparent via-[#0B215C]/45 to-[#0B215C]"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Minimal Scene 3 Heading */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
          className="mx-auto max-w-2xl text-center"
        >
          <h2
            id="understanding-heading"
            className="font-display text-[clamp(2.1rem,4.5vw,3.6rem)] font-extrabold leading-[1.06] tracking-[-0.025em] text-[#07194D] text-balance"
          >
            Understanding before your first commit.
          </h2>
          <p className="mt-3.5 text-base sm:text-lg text-[#153D8A]/85">
            Connected knowledge settles into a clear learning path, teams, and live architecture.
          </p>
        </motion.div>

        {/* Settled Organized Structure */}
        <div className="mt-14 space-y-6">
          {/* Row 1: Learning Path & 3 Compact Lesson Cards */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 22 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.25 }}
            transition={{ duration: 0.55 }}
            className="rounded-3xl border border-white/85 bg-white/85 p-5 sm:p-6 backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.07)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-display text-sm font-bold text-[#07194D]">
                Learning Path · Northstar Relay (Demo)
              </span>
              <span className="font-mono text-xs font-semibold text-[#0E9F8E] tabular-nums">
                {progressPct}% complete
              </span>
            </div>

            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EDF7FC]">
              <div
                className="h-full rounded-full bg-[#36D8C4] transition-all duration-400"
                style={{ width: `${progressPct}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              {LESSONS.map((lesson) => {
                const done = completedLessons.includes(lesson.id);
                return (
                  <button
                    key={lesson.id}
                    type="button"
                    onClick={() => onToggleLesson(lesson.id)}
                    aria-pressed={done}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left transition-colors cursor-pointer ${
                      done
                        ? 'border-[#36D8C4] bg-[#36D8C4]/10 text-[#07194D]'
                        : 'border-[#153D8A]/12 bg-[#F5FCFF]/90 text-[#07194D] hover:border-[#64C8EF]'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[11px] text-[#153D8A]/65 tabular-nums">
                        {lesson.num} · {lesson.time}
                      </span>
                      <p className="mt-0.5 font-display text-sm font-bold truncate">
                        {lesson.title}
                      </p>
                    </div>
                    {done ? (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-[#0F766E]" aria-hidden="true" />
                    ) : (
                      <Circle className="h-5 w-5 shrink-0 text-[#153D8A]/30" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Row 2: Compact Interactive Quiz + Team Node + Simple Architecture Map */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            {/* Compact Interactive Quiz Card (all 8 formats accessible) */}
            <motion.form
              onSubmit={handleQuizSubmit}
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.06 }}
              className="flex flex-col justify-between rounded-3xl border border-white/85 bg-white/88 p-6 backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.08)] lg:col-span-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#07194D]">
                    Interactive Quiz
                  </span>
                  <span className="font-mono text-xs text-[#153D8A]/75 tabular-nums">
                    {completedQuizIds.length}/{QUIZ_QUESTIONS.length} done
                  </span>
                </div>

                {/* Compact Format Switcher Rail (All 8 formats) */}
                <div
                  role="tablist"
                  aria-label="Quiz activity formats"
                  className="ice-scroll-rail mt-3 flex gap-1.5 overflow-x-auto pb-1.5"
                >
                  {QUIZ_QUESTIONS.map((q, idx) => (
                    <button
                      key={q.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === quizIndex}
                      onClick={() => handleSelectQuiz(idx)}
                      className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                        idx === quizIndex
                          ? 'bg-[#07194D] text-[#F5FCFF]'
                          : 'bg-[#EDF7FC] text-[#153D8A] hover:text-[#07194D]'
                      }`}
                    >
                      {q.shortLabel}
                    </button>
                  ))}
                </div>

                <h3 className="mt-4 font-display text-base sm:text-lg font-bold leading-snug text-[#07194D]">
                  {question.prompt}
                </h3>

                <div className="mt-4">
                  {!isTextInput && question.options ? (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {question.options.map((opt) => {
                        const selected = draft === opt;
                        const locked = Boolean(quizResult);
                        const isRight = opt === question.correctAnswer;
                        let style =
                          'border-[#153D8A]/15 bg-[#F5FCFF] text-[#07194D] hover:border-[#07194D]';
                        if (locked && isRight) {
                          style = 'border-[#0F766E] bg-[#36D8C4]/15 text-[#07194D]';
                        } else if (locked && selected && !quizResult?.correct) {
                          style = 'border-[#B42318] bg-[#FEE4E2]/70 text-[#07194D]';
                        } else if (selected) {
                          style = 'border-[#07194D] bg-[#07194D] text-[#F5FCFF]';
                        }
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={locked}
                            onClick={() => setDraft(opt)}
                            className={`min-h-[42px] rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${style} ${
                              locked ? 'cursor-default' : 'cursor-pointer'
                            }`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <input
                      aria-label="Quiz answer input"
                      type="text"
                      disabled={Boolean(quizResult)}
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder={question.hint || 'Type your answer...'}
                      className="w-full rounded-xl border border-[#153D8A]/20 bg-[#F5FCFF] px-3.5 py-2.5 text-sm text-[#07194D] focus:border-[#07194D] focus:outline-none"
                    />
                  )}
                </div>

                {quizResult && (
                  <div
                    role="status"
                    className={`mt-4 rounded-xl border px-3.5 py-3 text-xs ${
                      quizResult.correct
                        ? 'border-[#0F766E]/30 bg-[#36D8C4]/12 text-[#07194D]'
                        : 'border-[#B42318]/25 bg-[#FEE4E2]/60 text-[#07194D]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      {quizResult.correct ? (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#0F766E]" aria-hidden="true" />
                          <span className="text-[#0F766E]">Correct</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-4 w-4 text-[#B42318]" aria-hidden="true" />
                          <span className="text-[#B42318]">
                            Expected: {question.correctAnswer}
                          </span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 leading-relaxed text-[#07194D]/85">{question.explanation}</p>
                  </div>
                )}
              </div>

              <div className="mt-5 flex items-center gap-2.5 pt-2">
                {!quizResult ? (
                  <button
                    type="submit"
                    disabled={!draft.trim()}
                    className="min-h-[40px] rounded-xl bg-[#07194D] px-5 py-2 text-xs font-semibold text-[#F5FCFF] hover:bg-[#153D8A] disabled:opacity-40 whitespace-nowrap cursor-pointer"
                  >
                    Check Answer
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSelectQuiz((quizIndex + 1) % QUIZ_QUESTIONS.length)}
                      className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#FFB84E] px-4 py-2 text-xs font-bold text-[#07194D] hover:bg-[#ffc773] whitespace-nowrap cursor-pointer"
                    >
                      <span>Next</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraft('');
                        setQuizResult(null);
                      }}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-[#153D8A]/20 px-3 py-2 text-xs font-semibold text-[#153D8A] hover:bg-[#EDF7FC] cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Retry</span>
                    </button>
                  </>
                )}
              </div>
            </motion.form>

            {/* Interactive Team / People Node */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.12 }}
              className="flex flex-col justify-between rounded-3xl border border-white/85 bg-white/88 p-6 backdrop-blur-md shadow-[0_18px_45px_rgba(7,25,77,0.08)] lg:col-span-3"
            >
              <div>
                <span className="font-display text-sm font-bold text-[#07194D]">Team Map</span>

                <svg
                  viewBox="0 0 374 244"
                  role="img"
                  aria-label="Compact team ownership map"
                  className="mt-3 h-auto w-full"
                >
                  {/* Root Company Node */}
                  <line x1="187" y1="48" x2="112" y2="104" stroke="#64C8EF" strokeWidth="1.8" />
                  <line x1="187" y1="48" x2="262" y2="104" stroke="#64C8EF" strokeWidth="1.8" />
                  <line
                    x1="112"
                    y1="146"
                    x2="187"
                    y2="184"
                    stroke="#36D8C4"
                    strokeWidth="1.8"
                    strokeDasharray="5 5"
                    className="animate-dash-stream"
                  />
                  <line
                    x1="262"
                    y1="146"
                    x2="187"
                    y2="184"
                    stroke="#36D8C4"
                    strokeWidth="1.8"
                    strokeDasharray="5 5"
                    className="animate-dash-stream"
                  />

                  <rect x="115" y="14" width="144" height="36" rx="11" fill="#07194D" />
                  <text
                    x="187"
                    y="36"
                    textAnchor="middle"
                    fill="#F5FCFF"
                    fontSize="11.5"
                    fontWeight="700"
                    fontFamily="var(--font-display)"
                  >
                    Northstar Relay
                  </text>

                  {COMPACT_TEAMS.map((team) => {
                    const active = team.id === activeTeam.id;
                    return (
                      <g
                        key={team.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedTeamId(team.id);
                          onMarkLesson('lesson-org');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedTeamId(team.id);
                            onMarkLesson('lesson-org');
                          }
                        }}
                        className="cursor-pointer outline-none"
                      >
                        <rect
                          x={team.x - 66}
                          y={team.y - 22}
                          width="132"
                          height="44"
                          rx="11"
                          fill={active ? '#07194D' : '#F5FCFF'}
                          stroke={active ? '#FFB84E' : '#153D8A'}
                          strokeOpacity={active ? 1 : 0.22}
                          strokeWidth={active ? 2.2 : 1.4}
                        />
                        <text
                          x={team.x}
                          y={team.y + 4}
                          textAnchor="middle"
                          fill={active ? '#F5FCFF' : '#07194D'}
                          fontSize="11"
                          fontWeight="700"
                          fontFamily="var(--font-display)"
                        >
                          {team.name}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="mt-4 border-t border-[#153D8A]/10 pt-3.5">
                <p className="text-xs font-semibold text-[#0E9F8E]">{activeTeam.lead}</p>
                <p className="mt-1 font-mono text-[11px] text-[#07194D]">{activeTeam.owns}</p>
              </div>
            </motion.div>

            {/* Simple Interactive Architecture & Entry-Point Code Map */}
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.55, delay: 0.18 }}
              className="flex flex-col justify-between rounded-3xl border border-[#B8EDFF]/20 bg-[#07194D]/94 p-6 text-[#F5FCFF] backdrop-blur-md shadow-[0_22px_50px_rgba(7,25,77,0.22)] lg:col-span-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-sm font-bold text-[#F5FCFF]">
                    Architecture Map
                  </span>
                  <span className="font-mono text-[11px] text-[#36D8C4]">Click node</span>
                </div>

                <svg
                  viewBox="0 0 434 232"
                  role="img"
                  aria-label="Simple interactive system architecture map"
                  className="mt-3 h-auto w-full"
                >
                  {/* Animated Flow Lines */}
                  <line
                    x1="124"
                    y1="92"
                    x2="162"
                    y2="92"
                    stroke="#36D8C4"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                    className="animate-dash-stream"
                  />
                  <line
                    x1="272"
                    y1="92"
                    x2="310"
                    y2="92"
                    stroke="#36D8C4"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                    className="animate-dash-stream"
                  />
                  <line
                    x1="217"
                    y1="118"
                    x2="217"
                    y2="162"
                    stroke="#FFB84E"
                    strokeWidth="2"
                    strokeDasharray="6 6"
                    className="animate-dash-stream"
                  />

                  {COMPACT_ARCH.map((node) => {
                    const active = node.id === activeArch.id;
                    return (
                      <g
                        key={node.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={active}
                        onClick={() => {
                          setSelectedArchId(node.id);
                          onMarkLesson('lesson-arch');
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedArchId(node.id);
                            onMarkLesson('lesson-arch');
                          }
                        }}
                        className="cursor-pointer outline-none"
                      >
                        <rect
                          x={node.x}
                          y={node.y}
                          width={node.w}
                          height="52"
                          rx="11"
                          fill={active ? '#153D8A' : '#0A205C'}
                          stroke={active ? '#FFB84E' : node.color}
                          strokeOpacity={active ? 1 : 0.55}
                          strokeWidth={active ? 2.2 : 1.4}
                        />
                        <text
                          x={node.x + 12}
                          y={node.y + 20}
                          fill={node.color}
                          fontSize="9"
                          fontWeight="600"
                          fontFamily="var(--font-sans)"
                        >
                          {node.tier}
                        </text>
                        <text
                          x={node.x + 12}
                          y={node.y + 38}
                          fill="#F5FCFF"
                          fontSize="11.5"
                          fontWeight="700"
                          fontFamily="var(--font-display)"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Clean Entry-Point Code Snippet for Selected Architecture Node */}
              <div className="mt-4 rounded-xl border border-[#B8EDFF]/15 bg-[#051238] px-3.5 py-3">
                <p className="font-mono text-[10.5px] text-[#FFB84E] truncate">{activeArch.file}</p>
                <p className="mt-1.5 font-mono text-[11px] text-[#B8EDFF] truncate">
                  {activeArch.snippet}
                </p>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </section>
  );
}
