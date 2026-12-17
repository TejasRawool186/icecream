"use client";

import { useState } from "react";
import type { QuizQuestion } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface AnswerInputProps {
  question: QuizQuestion;
  onSubmit: (answer: string) => void;
  loading: boolean;
}

export function AnswerInput({ question, onSubmit, loading }: AnswerInputProps) {
  const [selected, setSelected] = useState<string>("");
  const [textAnswer, setTextAnswer] = useState("");

  const handleSubmit = () => {
    const answer =
      question.activity_type === "short_answer" ||
      question.activity_type === "fill_blank" ||
      question.activity_type === "single_word"
        ? textAnswer.trim()
        : selected;
    if (!answer) return;
    onSubmit(answer);
  };

  const isChoice = ["multiple_choice", "true_false", "yes_no", "odd_one_out"].includes(
    question.activity_type
  );
  const isText = ["short_answer", "fill_blank", "single_word"].includes(
    question.activity_type
  );
  const isGuess = question.activity_type === "guess_the_answer";

  return (
    <div className="space-y-4">
      {/* Choice options */}
      {isChoice && question.options && (
        <ul className="space-y-2" role="radiogroup" aria-label="Answer options">
          {question.options.map((opt) => (
            <li key={opt}>
              <button
                role="radio"
                aria-checked={selected === opt}
                onClick={() => setSelected(opt)}
                className={cn(
                  "w-full text-left px-4 py-3 rounded-lg border-2 font-body text-sm transition-all",
                  selected === opt
                    ? "border-arctic bg-arctic/10 text-arctic font-semibold"
                    : "border-border-ice bg-surface-card text-text-secondary hover:border-sky hover:bg-ice/30"
                )}
              >
                {opt}
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* Text answer */}
      {(isText || isGuess) && (
        <div>
          <label
            htmlFor="text-answer"
            className="block text-sm font-body font-medium text-text-secondary mb-1.5"
          >
            {question.activity_type === "short_answer"
              ? "Your answer"
              : question.activity_type === "fill_blank"
              ? "Fill in the blank"
              : "Your guess"}
          </label>
          {question.activity_type === "short_answer" ? (
            <textarea
              id="text-answer"
              rows={4}
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              placeholder="Type your answer here…"
              className="w-full px-4 py-3 rounded-md border border-border-arctic bg-surface-panel font-body text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-sky resize-none"
            />
          ) : (
            <input
              id="text-answer"
              type="text"
              value={textAnswer}
              onChange={(e) => setTextAnswer(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
              placeholder={
                question.activity_type === "fill_blank"
                  ? "Type the missing word…"
                  : "Type your answer…"
              }
              className="w-full h-11 px-4 rounded-md border border-border-arctic bg-surface-panel font-body text-text-primary text-sm focus:outline-none focus:ring-2 focus:ring-sky"
            />
          )}
        </div>
      )}

      <Button
        onClick={handleSubmit}
        loading={loading}
        disabled={
          loading ||
          (isChoice && !selected) ||
          ((isText || isGuess) && !textAnswer.trim())
        }
        size="lg"
        className="w-full"
      >
        Submit Answer
      </Button>
    </div>
  );
}
