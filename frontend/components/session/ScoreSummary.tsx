import type { CompletionResult } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Trophy, RotateCcw } from "lucide-react";

interface ScoreSummaryProps {
  result: CompletionResult;
  onRestart: () => void;
}

function scoreEmoji(score: number): string {
  if (score >= 90) return "⛄";
  if (score >= 70) return "🏔";
  if (score >= 50) return "❄️";
  return "🌨";
}

function scoreMessage(score: number): string {
  if (score >= 90) return "Outstanding! You nailed it.";
  if (score >= 70) return "Great work! Keep exploring.";
  if (score >= 50) return "Good start! Review and try again.";
  return "Keep practicing — you will get there.";
}

export function ScoreSummary({ result, onRestart }: ScoreSummaryProps) {
  const { score, correct_answers, incorrect_answers, total_questions, quiz_title } = result;

  return (
    <div className="max-w-md mx-auto text-center space-y-6 py-8">
      {/* Winter mascot based on score */}
      <div className="text-7xl" aria-hidden="true" role="img" aria-label={`Score: ${score}%`}>
        {scoreEmoji(score)}
      </div>

      <div>
        <h2 className="font-heading font-bold text-2xl text-arctic mb-1">
          {quiz_title}
        </h2>
        <p className="text-text-secondary">{scoreMessage(score)}</p>
      </div>

      {/* Score ring */}
      <div className="inline-flex flex-col items-center px-10 py-6 rounded-2xl bg-surface-card border border-border-ice shadow-card">
        <p className="text-5xl font-heading font-bold text-arctic">{score}%</p>
        <p className="text-text-secondary text-sm mt-1">Final score</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-lg bg-mint/10 border border-mint/30">
          <p className="text-2xl font-heading font-bold text-green-800">{correct_answers}</p>
          <p className="text-xs text-text-muted mt-0.5">Correct</p>
        </div>
        <div className="p-4 rounded-lg bg-berry/10 border border-berry/30">
          <p className="text-2xl font-heading font-bold text-berry">{incorrect_answers}</p>
          <p className="text-xs text-text-muted mt-0.5">Incorrect</p>
        </div>
        <div className="p-4 rounded-lg bg-ice/50 border border-border-ice">
          <p className="text-2xl font-heading font-bold text-arctic">{total_questions}</p>
          <p className="text-xs text-text-muted mt-0.5">Total</p>
        </div>
      </div>

      <Button onClick={onRestart} variant="secondary" size="lg" className="w-full">
        <RotateCcw className="w-4 h-4 mr-2" aria-hidden="true" />
        Take Another Quiz
      </Button>
    </div>
  );
}
