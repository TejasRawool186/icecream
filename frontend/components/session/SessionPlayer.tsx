"use client";

import { useState } from "react";
import type { QuizDetail, AnswerFeedback, CompletionResult } from "@/lib/api";
import { sessions, ApiError } from "@/lib/api";
import { AnswerInput } from "./AnswerInput";
import { FeedbackPanel } from "./FeedbackPanel";
import { ScoreSummary } from "./ScoreSummary";
import { Progress } from "@/components/ui/progress";

type Phase = "answering" | "feedback" | "completed";

interface SessionPlayerProps {
  quiz: QuizDetail;
  onExit: () => void;
}

export function SessionPlayer({ quiz, onExit }: SessionPlayerProps) {
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>("answering");
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [completion, setCompletion] = useState<CompletionResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [started, setStarted] = useState(false);

  const question = quiz.questions[currentIndex];
  const totalQ = quiz.questions.length;
  const progress = Math.round(((currentIndex) / totalQ) * 100);

  const startSession = async () => {
    setError(null);
    try {
      const s = await sessions.start(quiz.id);
      setSessionId(s.session_id);
      setStarted(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to start session.");
    }
  };

  const handleSubmit = async (answer: string) => {
    if (!sessionId || !question) return;
    setSubmitting(true);
    setError(null);
    try {
      const fb = await sessions.submitAnswer(sessionId, question.id, answer);
      setFeedback(fb);
      setPhase("feedback");
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to submit answer.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = async () => {
    const isLast = currentIndex >= totalQ - 1;
    if (isLast) {
      // Complete session
      try {
        const result = await sessions.complete(sessionId!);
        setCompletion(result);
        setPhase("completed");
      } catch (err) {
        setError(err instanceof ApiError ? err.detail : "Failed to complete session.");
      }
    } else {
      setCurrentIndex((i) => i + 1);
      setFeedback(null);
      setPhase("answering");
    }
  };

  // ── Not started yet ──────────────────────────────────────────────────────
  if (!started) {
    return (
      <div className="max-w-xl mx-auto text-center space-y-6 py-12">
        <div className="text-6xl" aria-hidden="true">📋</div>
        <div>
          <h2 className="font-heading font-bold text-2xl text-arctic">
            {quiz.title}
          </h2>
          <p className="text-text-secondary mt-2">
            {totalQ} questions · {quiz.difficulty} · source-grounded
          </p>
          {quiz.sufficiency_note && (
            <p className="mt-3 mx-auto max-w-md rounded-md border border-border-ice bg-surface-panel px-3.5 py-2 text-xs text-text-secondary">
              {quiz.sufficiency_note}
            </p>
          )}
        </div>
        {error && (
          <p role="alert" className="text-sm text-berry">{error}</p>
        )}
        <button onClick={startSession} className="btn-ice-pill text-lg px-10 py-3 w-full">
          Start Session
        </button>
        <button
          onClick={onExit}
          className="text-sm text-text-muted hover:text-arctic transition-colors"
        >
          Back
        </button>
      </div>
    );
  }

  // ── Completed ────────────────────────────────────────────────────────────
  if (phase === "completed" && completion) {
    return <ScoreSummary result={completion} onRestart={onExit} />;
  }

  // ── Active session ───────────────────────────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Progress header */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-sm font-body">
          <span className="text-text-muted">
            Question {currentIndex + 1} of {totalQ}
          </span>
          <span className="text-text-muted capitalize">{quiz.difficulty}</span>
        </div>
        <Progress value={progress} aria-label={`${currentIndex} of ${totalQ} questions answered`} />
      </div>

      {/* Question */}
      <div className="bg-surface-modal rounded-xl border border-border-ice shadow-card p-6 space-y-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-3">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-pill bg-ice text-arctic text-xs font-medium border border-border-ice">
              {question.activity_type.replace(/_/g, " ")}
            </span>
            {question.topic && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-pill bg-surface-panel text-text-secondary text-xs font-medium border border-border-ice">
                {question.topic}
              </span>
            )}
          </div>
          <p className="font-body text-text-primary text-base leading-relaxed whitespace-pre-line">
            {question.question_text}
          </p>
        </div>

        {error && (
          <p role="alert" className="text-sm text-berry flex gap-1">
            <span aria-hidden="true">⚠</span> {error}
          </p>
        )}

        {phase === "answering" ? (
          <AnswerInput
            question={question}
            onSubmit={handleSubmit}
            loading={submitting}
          />
        ) : (
          feedback && (
            <FeedbackPanel
              feedback={feedback}
              onNext={handleNext}
              isLast={currentIndex >= totalQ - 1}
            />
          )
        )}
      </div>
    </div>
  );
}
