"use client";

import { useEffect, useState } from "react";
import { sessions, LearningProgress, ApiError } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { timeAgo, scoreColor } from "@/lib/utils";
import { Trophy, Zap, BookOpen, Target } from "lucide-react";

export default function JourneyPage() {
  const [progress, setProgress] = useState<LearningProgress | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    sessions
      .getProgress()
      .then(setProgress)
      .catch((err) =>
        setError(err instanceof ApiError ? err.detail : "Failed to load progress.")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto space-y-4">
        {[1, 2, 3].map((i) => (
          <div key={i} className="h-28 rounded-lg bg-ice/40 animate-pulse" aria-hidden="true" />
        ))}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="font-heading font-bold text-3xl text-text-primary">
          My Journey
        </h1>
        <p className="text-text-secondary mt-1">
          Your learning progress and quiz history.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-berry">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      )}

      {progress && (
        <>
          {/* Stats cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: "Sessions",
                value: progress.total_sessions,
                icon: BookOpen,
                color: "text-arctic",
                bg: "bg-ice/60",
              },
              {
                label: "Completed",
                value: progress.completed_sessions,
                icon: Trophy,
                color: "text-orange",
                bg: "bg-orange/10",
              },
              {
                label: "Avg Score",
                value: `${progress.average_score}%`,
                icon: Target,
                color: "text-mint",
                bg: "bg-mint/10",
              },
              {
                label: "Questions",
                value: progress.total_questions_answered,
                icon: Zap,
                color: "text-purple",
                bg: "bg-purple/10",
              },
            ].map(({ label, value, icon: Icon, color, bg }) => (
              <Card key={label} variant="flat">
                <CardContent className="pt-6">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-body text-text-secondary">{label}</p>
                      <p className="text-3xl font-heading font-bold text-text-primary mt-1">
                        {value}
                      </p>
                    </div>
                    <div className={`p-2.5 rounded-lg ${bg}`}>
                      <Icon className={`w-5 h-5 ${color}`} aria-hidden="true" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Accuracy bar */}
          {progress.total_questions_answered > 0 && (
            <Card variant="flat">
              <CardHeader>
                <CardTitle>Overall Accuracy</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm font-body text-text-secondary">
                    <span>
                      {progress.correct_answers} correct of{" "}
                      {progress.total_questions_answered} answered
                    </span>
                    <span className="font-semibold text-arctic">
                      {Math.round(
                        (progress.correct_answers /
                          progress.total_questions_answered) *
                          100
                      )}
                      %
                    </span>
                  </div>
                  <Progress
                    value={Math.round(
                      (progress.correct_answers /
                        progress.total_questions_answered) *
                        100
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent sessions */}
          <Card variant="flat">
            <CardHeader>
              <CardTitle>Recent Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              {progress.recent_sessions.length === 0 ? (
                <div className="text-center py-12">
                  <div className="text-5xl mb-3" aria-hidden="true">⛄</div>
                  <p className="font-heading font-semibold text-arctic">
                    No sessions yet
                  </p>
                  <p className="text-text-secondary text-sm mt-1">
                    Head to Learning Studio to take your first quiz.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-border-ice" aria-label="Recent quiz sessions">
                  {progress.recent_sessions.map((s) => (
                    <li
                      key={s.session_id}
                      className="flex items-center gap-4 py-3 hover:bg-ice/20 rounded-md px-1 transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-body font-medium text-text-primary text-sm truncate">
                          {s.quiz_title}
                        </p>
                        <p className="text-xs text-text-muted mt-0.5">
                          {timeAgo(s.started_at)}
                        </p>
                      </div>

                      <Badge
                        variant={s.status === "completed" ? "success" : "info"}
                        className="shrink-0"
                      >
                        {s.status === "completed" ? "Done" : "In Progress"}
                      </Badge>

                      {s.score !== null && (
                        <span
                          className={`text-sm font-heading font-bold shrink-0 ${scoreColor(s.score)}`}
                        >
                          {s.score}%
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
