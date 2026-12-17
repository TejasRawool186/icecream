import { useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  RotateCcw,
  XCircle,
} from 'lucide-react';
import { QUIZ_QUESTIONS } from '../../data/sampleProject';
import type { QuizActivityType, QuizQuestion } from '../../types/icecream';

interface QuizDemoProps {
  completedIds: string[];
  onCompleteQuestion: (questionId: string) => void;
}

interface SubmissionResult {
  submittedValue: string;
  isCorrect: boolean;
}

function evaluateAnswer(question: QuizQuestion, rawInput: string): boolean {
  const cleaned = rawInput.trim().toLowerCase();
  if (!cleaned) return false;

  if (question.type === 'short-answer' && question.requiredKeywords) {
    const matched = question.requiredKeywords.filter((kw) => cleaned.includes(kw.toLowerCase()));
    return cleaned.length >= 16 && matched.length >= 2;
  }

  if (question.acceptedAnswers) {
    return question.acceptedAnswers.some((ans) => cleaned === ans.toLowerCase());
  }

  return cleaned === question.correctAnswer.toLowerCase();
}

function ActivityGlyph({ type, active }: { type: QuizActivityType; active: boolean }) {
  const accent = active ? '#36D8C4' : '#153D8A';
  const muted = active ? '#B8EDFF' : '#64C8EF';

  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-5 w-5 shrink-0">
      {type === 'multiple-choice' && (
        <>
          <rect x="3" y="4" width="7" height="7" rx="2" fill={accent} />
          <rect x="14" y="4" width="7" height="7" rx="2" fill={muted} fillOpacity="0.45" />
          <rect x="3" y="13" width="7" height="7" rx="2" fill={muted} fillOpacity="0.45" />
          <rect x="14" y="13" width="7" height="7" rx="2" fill={muted} fillOpacity="0.45" />
        </>
      )}
      {type === 'true-false' && (
        <>
          <rect x="2.5" y="6" width="8.5" height="12" rx="3" fill={accent} />
          <rect x="13" y="6" width="8.5" height="12" rx="3" fill={muted} fillOpacity="0.4" />
        </>
      )}
      {type === 'fill-blank' && (
        <>
          <line x1="3" y1="15" x2="9" y2="15" stroke={muted} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="11" y1="15" x2="21" y2="15" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="16" cy="9" r="2.2" fill="#FFB84E" />
        </>
      )}
      {type === 'single-word' && (
        <rect x="4" y="7" width="16" height="10" rx="3" fill="none" stroke={accent} strokeWidth="2.2" />
      )}
      {type === 'short-answer' && (
        <>
          <line x1="4" y1="7" x2="20" y2="7" stroke={accent} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="4" y1="12" x2="18" y2="12" stroke={muted} strokeWidth="2.2" strokeLinecap="round" />
          <line x1="4" y1="17" x2="13" y2="17" stroke={muted} strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {type === 'yes-no' && (
        <>
          <circle cx="8" cy="12" r="4.5" fill={accent} />
          <circle cx="17" cy="12" r="4.5" fill="none" stroke={muted} strokeWidth="2" />
        </>
      )}
      {type === 'odd-one-out' && (
        <>
          <circle cx="6.5" cy="12" r="2.6" fill={muted} fillOpacity="0.55" />
          <circle cx="12" cy="12" r="2.6" fill={muted} fillOpacity="0.55" />
          <rect x="15.5" y="9" width="5.5" height="6" rx="1.5" fill="#FFB84E" />
        </>
      )}
      {type === 'guess-answer' && (
        <>
          <circle cx="12" cy="12" r="7.5" fill="none" stroke={accent} strokeWidth="2.2" />
          <circle cx="12" cy="12" r="2.8" fill="#FFB84E" />
        </>
      )}
    </svg>
  );
}

export function QuizDemo({ completedIds, onCompleteQuestion }: QuizDemoProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [draftAnswers, setDraftAnswers] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, SubmissionResult>>({});
  const [showHint, setShowHint] = useState(false);
  const [imgError, setImgError] = useState(false);
  const railRef = useRef<HTMLDivElement | null>(null);

  const question = QUIZ_QUESTIONS[activeIndex];
  const currentDraft = draftAnswers[question.id] ?? '';
  const currentResult = results[question.id];
  const isTextInput =
    question.type === 'fill-blank' ||
    question.type === 'single-word' ||
    question.type === 'short-answer';

  const scrollRail = (direction: 'left' | 'right') => {
    railRef.current?.scrollBy({
      left: direction === 'left' ? -240 : 240,
      behavior: 'smooth',
    });
  };

  const selectQuestion = (index: number) => {
    setActiveIndex(index);
    setShowHint(false);
  };

  const handleDraftChange = (value: string) => {
    setDraftAnswers((prev) => ({ ...prev, [question.id]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentDraft.trim()) return;
    const isCorrect = evaluateAnswer(question, currentDraft);
    setResults((prev) => ({
      ...prev,
      [question.id]: { submittedValue: currentDraft.trim(), isCorrect },
    }));
    onCompleteQuestion(question.id);
  };

  const handleRetry = () => {
    setResults((prev) => {
      const next = { ...prev };
      delete next[question.id];
      return next;
    });
    setDraftAnswers((prev) => ({ ...prev, [question.id]: '' }));
    setShowHint(false);
  };

  const handleNext = () => {
    selectQuestion((activeIndex + 1) % QUIZ_QUESTIONS.length);
  };

  const progressPct = Math.round((completedIds.length / QUIZ_QUESTIONS.length) * 100);
  const ringCircumference = 2 * Math.PI * 34;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  return (
    <div className="mt-10 overflow-hidden rounded-3xl border border-[#153D8A]/12 bg-white shadow-[0_18px_50px_rgba(7,25,77,0.06)]">
      {/* Visual Activity Selector Strip (all 8 formats with bespoke micro-illustrations) */}
      <div className="border-b border-[#153D8A]/10 bg-[#F5FCFF]/70 px-4 py-4 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <div
            ref={railRef}
            role="tablist"
            aria-label="Quiz activity formats"
            className="ice-scroll-rail flex flex-1 gap-2 overflow-x-auto pb-1"
          >
            {QUIZ_QUESTIONS.map((item, idx) => {
              const active = idx === activeIndex;
              const done = completedIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => selectQuestion(idx)}
                  className={`flex min-h-[44px] shrink-0 items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    active
                      ? 'border-[#07194D] bg-[#07194D] text-[#F5FCFF] shadow-sm'
                      : 'border-[#153D8A]/14 bg-white text-[#153D8A] hover:border-[#153D8A]/45 hover:text-[#07194D]'
                  }`}
                >
                  <ActivityGlyph type={item.type} active={active} />
                  <span>{item.shortLabel}</span>
                  {done && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-[#36D8C4]' : 'text-[#0F766E]'
                      }`}
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden sm:flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scrollRail('left')}
              aria-label="Scroll activities left"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#153D8A]/18 bg-white text-[#153D8A] hover:bg-[#EDF7FC] cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => scrollRail('right')}
              aria-label="Scroll activities right"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#153D8A]/18 bg-white text-[#153D8A] hover:bg-[#EDF7FC] cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Studio Body: Interactive Quiz Player + Visual Mastery Card */}
      <div className="grid grid-cols-1 divide-y divide-[#153D8A]/10 lg:grid-cols-12 lg:divide-x lg:divide-y-0">
        {/* Left: Interactive Quiz Player */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-9 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium text-[#153D8A]/75">
            <span className="font-semibold text-[#07194D]">
              {activeIndex + 1} / {QUIZ_QUESTIONS.length} · {question.label}
            </span>
            <span>{question.context}</span>
          </div>

          <h3 className="mt-4 font-display text-xl sm:text-2xl font-bold leading-snug text-[#07194D]">
            {question.prompt}
          </h3>

          <div className="mt-6">
            {!isTextInput && question.options ? (
              <fieldset>
                <legend className="sr-only">Choose an answer for {question.label}</legend>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {question.options.map((opt, idx) => {
                    const isSelected = currentDraft === opt;
                    const isLocked = Boolean(currentResult);
                    const isCorrectOpt = opt === question.correctAnswer;

                    let stateStyle =
                      'border-[#153D8A]/18 bg-[#F5FCFF] text-[#07194D] hover:border-[#07194D] hover:bg-white';
                    if (isLocked) {
                      if (isCorrectOpt) {
                        stateStyle = 'border-[#0F766E] bg-[#36D8C4]/15 text-[#07194D]';
                      } else if (isSelected && !currentResult?.isCorrect) {
                        stateStyle = 'border-[#B42318] bg-[#FEE4E2]/70 text-[#07194D]';
                      } else {
                        stateStyle = 'border-[#153D8A]/10 bg-white text-[#153D8A]/55';
                      }
                    } else if (isSelected) {
                      stateStyle = 'border-[#07194D] bg-[#07194D] text-[#F5FCFF]';
                    }

                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={isLocked}
                        onClick={() => handleDraftChange(opt)}
                        aria-pressed={isSelected}
                        className={`flex min-h-[54px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-semibold transition-colors ${stateStyle} ${
                          isLocked ? 'cursor-default' : 'cursor-pointer'
                        }`}
                      >
                        <span className="flex items-center gap-3">
                          <span className="font-mono text-xs opacity-65">
                            {String.fromCharCode(65 + idx)}
                          </span>
                          <span>{opt}</span>
                        </span>
                        {isLocked && isCorrectOpt && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#0F766E]" />
                        )}
                        {isLocked && isSelected && !currentResult?.isCorrect && (
                          <XCircle className="h-4 w-4 shrink-0 text-[#B42318]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            ) : question.type === 'short-answer' ? (
              <textarea
                aria-label="Your short answer"
                rows={3}
                disabled={Boolean(currentResult)}
                value={currentDraft}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder="Write a brief explanation..."
                className="w-full rounded-xl border border-[#153D8A]/22 bg-[#F5FCFF] p-4 text-sm text-[#07194D] placeholder:text-[#153D8A]/45 focus:border-[#07194D] focus:outline-none disabled:opacity-75"
              />
            ) : (
              <input
                aria-label="Your text answer"
                type="text"
                disabled={Boolean(currentResult)}
                value={currentDraft}
                onChange={(e) => handleDraftChange(e.target.value)}
                placeholder="Type your answer..."
                className="w-full max-w-md rounded-xl border border-[#153D8A]/22 bg-[#F5FCFF] px-4 py-3 text-sm text-[#07194D] placeholder:text-[#153D8A]/45 focus:border-[#07194D] focus:outline-none disabled:opacity-75"
              />
            )}
          </div>

          {question.hint && !currentResult && (
            <div className="mt-4">
              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#153D8A] hover:text-[#07194D] cursor-pointer"
              >
                <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
              </button>
              {showHint && (
                <p className="mt-1.5 text-xs text-[#153D8A]/80">{question.hint}</p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {!currentResult ? (
              <button
                type="submit"
                disabled={!currentDraft.trim()}
                className="min-h-[44px] rounded-xl bg-[#07194D] px-6 py-2.5 text-sm font-semibold text-[#F5FCFF] transition-colors hover:bg-[#153D8A] disabled:cursor-not-allowed disabled:bg-[#153D8A]/20 disabled:text-[#153D8A]/50 whitespace-nowrap cursor-pointer"
              >
                Check Answer
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FFB84E] px-5 py-2.5 text-sm font-bold text-[#07194D] hover:bg-[#ffc773] whitespace-nowrap cursor-pointer"
                >
                  <span>Next Activity</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleRetry}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#153D8A]/20 px-4 py-2.5 text-sm font-semibold text-[#153D8A] hover:bg-[#EDF7FC] whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </button>
              </>
            )}
          </div>

          {currentResult && (
            <div
              role="status"
              aria-live="polite"
              className={`mt-6 rounded-2xl border p-4 sm:p-5 ${
                currentResult.isCorrect
                  ? 'border-[#0F766E]/30 bg-[#36D8C4]/12 text-[#07194D]'
                  : 'border-[#B42318]/25 bg-[#FEE4E2]/50 text-[#07194D]'
              }`}
            >
              <div className="flex items-center gap-2 text-sm font-bold">
                {currentResult.isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 text-[#0F766E]" aria-hidden="true" />
                    <span className="text-[#0F766E]">Correct</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-[#B42318]" aria-hidden="true" />
                    <span className="text-[#B42318]">
                      Expected: {question.correctAnswer}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-2 text-sm leading-relaxed text-[#07194D]/90">
                {question.explanation}
              </p>
              <p className="mt-2 font-mono text-[11px] text-[#153D8A]/75">
                {question.sourceRef}
              </p>
            </div>
          )}
        </form>

        {/* Right: Visual Mastery Ring + Bespoke Learning Product Art */}
        <aside className="flex flex-col justify-between bg-[#F5FCFF] p-6 sm:p-7 lg:col-span-4">
          <div className="flex items-center gap-5">
            <div className="relative h-20 w-20 shrink-0">
              <svg viewBox="0 0 80 80" className="h-20 w-20 -rotate-90">
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="#153D8A"
                  strokeOpacity="0.12"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r="34"
                  fill="none"
                  stroke="#36D8C4"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  style={{ transition: 'stroke-dashoffset 400ms ease' }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center font-display text-base font-extrabold text-[#07194D] tabular-nums">
                {progressPct}%
              </span>
            </div>

            <div>
              <p className="font-display text-lg font-bold text-[#07194D] tabular-nums">
                {completedIds.length} of {QUIZ_QUESTIONS.length}
              </p>
              <p className="text-xs text-[#153D8A]/75">Activities verified</p>
            </div>
          </div>

          <div className="mt-6 overflow-hidden rounded-2xl border border-[#153D8A]/10 bg-white">
            {!imgError ? (
              <picture>
                <source srcSet="/product/learning-studio.webp" type="image/webp" />
                <img
                  src="/src/assets/images/learning_studio_visual_1796915329587.jpg"
                  alt="Ascending ICECREAM interactive learning tiles and progress arc"
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="aspect-[4/3] w-full object-cover select-none"
                />
              </picture>
            ) : (
              <div className="aspect-[4/3] w-full bg-gradient-to-br from-[#F5FCFF] to-[#B8EDFF]/40" />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
