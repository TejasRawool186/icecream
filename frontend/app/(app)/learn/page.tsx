"use client";

import { useState } from "react";
import { QuizGenerator } from "@/components/quiz/QuizGenerator";
import { QuestionCard } from "@/components/quiz/QuestionCard";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { QuizDetail } from "@/lib/api";
import { ArrowLeft } from "lucide-react";

// TODO Phase 5: replace with real project context from auth store
const DEMO_PROJECT_ID = "demo-project-id";

export default function LearnPage() {
  const [quiz, setQuiz] = useState<QuizDetail | null>(null);

  if (quiz) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="font-heading font-bold text-2xl text-text-primary">
              {quiz.title}
            </h1>
            <div className="flex items-center gap-2 mt-2">
              <Badge variant="info">{quiz.question_count} questions</Badge>
              <Badge variant="default" className="capitalize">{quiz.difficulty}</Badge>
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setQuiz(null)}
            className="shrink-0"
          >
            <ArrowLeft className="w-4 h-4 mr-1" aria-hidden="true" />
            New Quiz
          </Button>
        </div>

        {/* Questions */}
        <div className="space-y-4">
          {quiz.questions.map((q, i) => (
            <QuestionCard key={q.id} question={q} index={i} />
          ))}
        </div>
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
          Generate interactive quizzes from your project knowledge.
        </p>
      </div>

      <Card variant="flat">
        <CardHeader>
          <CardTitle>Configure Quiz</CardTitle>
        </CardHeader>
        <CardContent>
          <QuizGenerator
            projectId={DEMO_PROJECT_ID}
            onGenerated={setQuiz}
          />
        </CardContent>
      </Card>
    </div>
  );
}
