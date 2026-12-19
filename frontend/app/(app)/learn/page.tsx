"use client";

import { useState } from "react";
import { useApp } from "@/lib/context";
import { QuizGenerator } from "@/components/quiz/QuizGenerator";
import { SessionPlayer } from "@/components/session/SessionPlayer";
import {
  ContentCard,
  LoadingState,
  PageContainer,
  PageHeader,
} from "@/components/dashboard/DashboardUI";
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
    return <LoadingState rows={2} />;
  }

  if (view === "play" && quiz) {
    return (
      <PageContainer className="max-w-3xl">
        <SessionPlayer quiz={quiz} onExit={handleExit} />
      </PageContainer>
    );
  }

  return (
    <PageContainer className="max-w-3xl">
      <PageHeader
        eyebrow="AI Assessment"
        title="Learning Studio"
        description="Generate an adaptive, source-grounded quiz from your project knowledge and test your understanding."
      />

      <ContentCard title="Configure Quiz">
        <QuizGenerator projectId={projectId} onGenerated={handleGenerated} />
      </ContentCard>
    </PageContainer>
  );
}
