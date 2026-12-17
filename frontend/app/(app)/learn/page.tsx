"use client";

import { useState } from "react";
import { useApp } from "@/lib/context";
import { QuizGenerator } from "@/components/quiz/QuizGenerator";
import { SessionPlayer } from "@/components/session/SessionPlayer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { QuizDetail } from "@/lib/api";

type View = "configure" | "play";

export default function LearnPage() {
  const { projectId, loading } = useApp();
  const [view, setView] = useState<View>("configure");
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);

  const handleGenerated = (q: QuizDetail) => {
    setQuiz(q);
    setView("play");
  };

  const handleExit = () => {
    setQuiz(null);
    setView("configure");
  };

  if (loading || !projectId) {
    return (
      <div className="max-w-2xl mx-auto space-y-4">
        {[1, 2].map((i) => (
          <div key={i} className="h-24 rounded-lg bg-ice/40 animate-pulse" aria-hidden="true" />
        ))}
      </div>
    );
  }

  if (view === "play" && quiz) {
    return (
      <div className="max-w-2xl mx-auto">
        <SessionPlayer quiz={quiz} onExit={handleExit} />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          Learning Studio
        </h1>
        <p className="text-text-secondary mt-1">
          Generate a quiz from your project knowledge and test your understanding.
        </p>
      </div>

      <Card variant="flat">
        <CardHeader>
          <CardTitle>Configure Quiz</CardTitle>
        </CardHeader>
        <CardContent>
          <QuizGenerator projectId={projectId} onGenerated={handleGenerated} />
        </CardContent>
      </Card>
    </div>
  );
}
