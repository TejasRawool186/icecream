"use client";

import { useState } from "react";
import { Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { quizzes, QuizDetail, ApiError } from "@/lib/api";

const ACTIVITY_TYPES = [
  { id: "multiple_choice", label: "Multiple Choice" },
  { id: "true_false",      label: "True / False" },
  { id: "fill_blank",      label: "Fill in the Blank" },
  { id: "single_word",     label: "Single Word" },
  { id: "yes_no",          label: "Yes or No" },
  { id: "short_answer",    label: "Short Answer" },
  { id: "odd_one_out",     label: "Odd One Out" },
  { id: "guess_the_answer",label: "Guess the Answer" },
];

interface QuizGeneratorProps {
  projectId: string;
  onGenerated: (quiz: QuizDetail) => void;
}

export function QuizGenerator({ projectId, onGenerated }: QuizGeneratorProps) {
  const [title, setTitle] = useState("Knowledge Quiz");
  const [difficulty, setDifficulty] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [count, setCount] = useState(10);
  const [types, setTypes] = useState<string[]>([
    "multiple_choice", "true_false", "fill_blank", "single_word", "yes_no",
  ]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggleType = (id: string) => {
    setTypes((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]
    );
  };

  const handleGenerate = async () => {
    if (types.length === 0) { setError("Select at least one activity type."); return; }
    setError(null);
    setLoading(true);
    try {
      const quiz = await quizzes.generate(projectId, {
        title,
        difficulty,
        question_count: count,
        activity_types: types,
      });
      onGenerated(quiz);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : "Failed to generate quiz.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <label htmlFor="quiz-title" className="block text-sm font-body font-medium text-text-primary mb-1.5">
          Quiz title
        </label>
        <input
          id="quiz-title"
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full h-11 px-4 rounded-md border border-border-arctic bg-surface-panel text-text-primary font-body focus:outline-none focus:ring-2 focus:ring-sky"
        />
      </div>

      {/* Difficulty + count */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="difficulty" className="block text-sm font-body font-medium text-text-primary mb-1.5">
            Difficulty
          </label>
          <select
            id="difficulty"
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as typeof difficulty)}
            className="w-full h-11 px-4 rounded-md border border-border-arctic bg-surface-panel text-text-primary font-body focus:outline-none focus:ring-2 focus:ring-sky"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label htmlFor="count" className="block text-sm font-body font-medium text-text-primary mb-1.5">
            Questions
          </label>
          <select
            id="count"
            value={count}
            onChange={(e) => setCount(Number(e.target.value))}
            className="w-full h-11 px-4 rounded-md border border-border-arctic bg-surface-panel text-text-primary font-body focus:outline-none focus:ring-2 focus:ring-sky"
          >
            {[5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>{n}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Activity types */}
      <div>
        <p className="text-sm font-body font-medium text-text-primary mb-2">
          Activity types
        </p>
        <div className="flex flex-wrap gap-2">
          {ACTIVITY_TYPES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggleType(t.id)}
              aria-pressed={types.includes(t.id)}
              className={
                types.includes(t.id)
                  ? "px-3 py-1.5 rounded-pill text-sm font-body font-medium bg-arctic text-snow border-2 border-arctic"
                  : "px-3 py-1.5 rounded-pill text-sm font-body font-medium bg-surface-card border-2 border-border-ice text-text-secondary hover:border-sky transition-colors"
              }
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-berry flex items-center gap-1">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      )}

      <Button
        onClick={handleGenerate}
        loading={loading}
        size="lg"
        className="w-full"
      >
        <Zap className="w-5 h-5" aria-hidden="true" />
        {loading ? "Generating quiz…" : "Generate Quiz"}
      </Button>
    </div>
  );
}
