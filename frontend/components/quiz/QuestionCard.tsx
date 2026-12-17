import { FileText } from "lucide-react";
import type { QuizQuestion } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

const TYPE_LABELS: Record<string, string> = {
  multiple_choice:  "Multiple Choice",
  true_false:       "True / False",
  fill_blank:       "Fill in the Blank",
  single_word:      "Single Word",
  short_answer:     "Short Answer",
  yes_no:           "Yes or No",
  odd_one_out:      "Odd One Out",
  guess_the_answer: "Guess the Answer",
};

interface QuestionCardProps {
  question: QuizQuestion;
  index: number;
}

export function QuestionCard({ question, index }: QuestionCardProps) {
  return (
    <Card variant="flat" className="overflow-visible">
      <CardContent className="pt-5">
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-full bg-arctic text-snow flex items-center justify-center text-xs font-bold shrink-0">
              {index + 1}
            </span>
            <Badge variant="info" className="text-xs">
              {TYPE_LABELS[question.activity_type] ?? question.activity_type}
            </Badge>
            <Badge variant="default" className="text-xs capitalize">
              {question.difficulty}
            </Badge>
          </div>
        </div>

        {/* Question text */}
        <p className="font-body text-text-primary text-sm leading-relaxed whitespace-pre-line mb-4">
          {question.question_text}
        </p>

        {/* Options (choice types) */}
        {question.options && question.options.length > 0 && (
          <ul className="space-y-2 mb-4" aria-label="Answer options">
            {question.options.map((opt) => {
              const isCorrect = opt === question.correct_answer;
              return (
                <li
                  key={opt}
                  className={
                    isCorrect
                      ? "flex items-center gap-2 px-3 py-2 rounded-md bg-mint/15 border border-mint/40 text-sm font-body text-green-800"
                      : "flex items-center gap-2 px-3 py-2 rounded-md bg-surface-card border border-border-ice text-sm font-body text-text-secondary"
                  }
                >
                  <span
                    className={`w-4 h-4 rounded-full border-2 shrink-0 ${isCorrect ? "border-mint bg-mint" : "border-border-arctic"}`}
                    aria-hidden="true"
                  />
                  {opt}
                  {isCorrect && (
                    <span className="ml-auto text-xs font-semibold text-mint" aria-label="Correct answer">
                      ✓ Correct
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Answer (non-choice types) */}
        {!question.options && (
          <div className="mb-4 p-3 rounded-md bg-mint/10 border border-mint/30">
            <p className="text-xs text-text-muted font-medium mb-0.5">Expected answer</p>
            <p className="text-sm font-body text-green-800">{question.correct_answer}</p>
          </div>
        )}

        {/* Explanation */}
        <div className="p-3 rounded-md bg-ice/40 border border-border-ice mb-3">
          <p className="text-xs text-text-muted font-medium mb-0.5">Explanation</p>
          <p className="text-sm font-body text-text-secondary">{question.explanation}</p>
        </div>

        {/* Source reference */}
        <div className="flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-text-muted shrink-0" aria-hidden="true" />
          <span className="text-xs font-mono text-text-muted truncate">
            {question.source_reference}
          </span>
        </div>
      </CardContent>
    </Card>
  );
}
