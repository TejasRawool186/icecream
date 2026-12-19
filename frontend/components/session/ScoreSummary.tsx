"use client";

import { useEffect } from "react";
import type { CompletionResult } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { useWinterEffects } from "@/components/winter/WinterEffectsProvider";
import { RotateCcw } from "lucide-react";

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
  const { launchCelebration } = useWinterEffects();

  useEffect(() => {
    if (score >= 70) {
      launchCelebration();
    }
  }, [score, launchCelebration]);

  return (
    <div className="max-w-md mx-auto text-center space-y-6 py-8">
      <div className="text-7xl" aria-hidden="true" role="img" aria-label={`Score: ${score}%`}>
        {scoreEmoji(score)}
      </div>

      <div>
        <h2 className="font-heading font-bold text-2xl text-[#102343] mb-1">
          {quiz_title}
        </h2>
        <p className="text-[#64748B]">{scoreMessage(score)}</p>
      </div>

      <div className="inline-flex flex-col items-center px-10 py-6 rounded-[6px] bg-white border border-[#DCE8F0] border-t-4 border-t-[#FFB84D] shadow-card">
        <p className="text-5xl font-heading font-bold text-[#071B49] tabular-nums">{score}%</p>
        <p className="text-[#64748B] text-sm mt-1">Final score</p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="p-4 rounded-[6px] bg-[#D1FAE5]/60 border border-[#065F46]/25">
          <p className="text-2xl font-heading font-bold text-[#065F46] tabular-nums">{correct_answers}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Correct</p>
        </div>
        <div className="p-4 rounded-[6px] bg-berry/10 border border-berry/30">
          <p className="text-2xl font-heading font-bold text-berry tabular-nums">{incorrect_answers}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Incorrect</p>
        </div>
        <div className="p-4 rounded-[6px] bg-white border border-[#DCE8F0]">
          <p className="text-2xl font-heading font-bold text-[#071B49] tabular-nums">{total_questions}</p>
          <p className="text-xs text-[#64748B] mt-0.5">Total</p>
        </div>
      </div>

      <Button onClick={onRestart} variant="primary" size="lg" className="w-full">
        <RotateCcw className="w-4 h-4 mr-2" aria-hidden="true" />
        Take Another Quiz
      </Button>
    </div>
  );
}
