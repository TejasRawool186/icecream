"use client";

import { useEffect, useState, useCallback } from "react";
import {
  sessions,
  onboarding,
  LearningProgress,
  Journey,
  XPSummary,
  ApiError,
} from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { timeAgo, scoreColor } from "@/lib/utils";
import { Trophy, BookOpen, Target } from "lucide-react";
import { XPBar } from "@/components/onboarding/XPBar";
import { BadgeShelf } from "@/components/onboarding/BadgeShelf";
import { RoadmapPath } from "@/components/onboarding/RoadmapPath";
import { Button } from "@/components/ui/button";

// TODO: replace with real project context from auth store
const DEMO_PROJECT_ID = "demo-project-id";

export default function JourneyPage() {
  const [progress, setProgress] = useState<LearningProgress | null>(null);
  const [journey, setJourney] = useState<Journey | null>(null);
  const [xp, setXp] = useState<XPSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

  const loadAll = useCallback(async () => {
    try {
      const [prog, journeys, xpData] = await Promise.all([
        sessions.getProgress(),
        onboarding.listJourneys(DEMO_PROJECT_ID),
        onboarding.getXP(DEMO_PROJECT_ID),
      ]);
      setProgress(prog);
      setJourney(journeys[0] ?? null);
      setXp(xpData);
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to load journey.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleCreateJourney = async () => {
    setCreating(true);
    try {
      const j = await onboarding.createJourney(DEMO_PROJECT_ID, {
        name: "My Onboarding Journey",
        target_role: "general",
      });
      setJourney(j);
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to create journey.");
    } finally {
      setCreating(false);
    }
  };

  const handleMarkComplete = async (stageId: string) => {
    if (!journey) return;
    setCompleting(stageId);
    try {
      const updated = await onboarding.markStageComplete(journey.id, stageId);
      setJourney(updated);
      // Refresh XP
      const newXp = await onboarding.getXP(DEMO_PROJECT_ID);
      setXp(newXp);
    } catch (e) {
      setError(e instanceof ApiError ? e.detail : "Failed to update progress.");
    } finally {
      setCompleting(null);
    }
  };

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
        <h1 className="font-heading font-bold text-3xl text-text-primary">My Journey</h1>
        <p className="text-text-secondary mt-1">
          Your personalized onboarding roadmap, learning progress, and achievements.
        </p>
      </div>

      {error && (
        <p role="alert" className="text-sm text-berry">
          <span aria-hidden="true">⚠</span> {error}
        </p>
      )}

      {/* XP Bar */}
      {xp && <XPBar xp={xp} />}

      {/* Stats row */}
      {progress && (
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "Completed", value: progress.completed_sessions, icon: Trophy, color: "text-orange", bg: "bg-orange/10" },
            { label: "Avg Score", value: `${progress.average_score}%`, icon: Target, color: "text-mint", bg: "bg-mint/10" },
            { label: "Questions", value: progress.total_questions_answered, icon: BookOpen, color: "text-arctic", bg: "bg-ice/60" },
          ].map(({ label, value, icon: Icon, color, bg }) => (
            <Card key={label} variant="flat">
              <CardContent className="pt-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm text-text-secondary">{label}</p>
                    <p className="text-2xl font-heading font-bold text-text-primary mt-1">{value}</p>
                  </div>
                  <div className={`p-2 rounded-lg ${bg}`}>
                    <Icon className={`w-4 h-4 ${color}`} aria-hidden="true" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Onboarding roadmap */}
      <Card variant="flat">
        <CardHeader>
          <CardTitle>Onboarding Roadmap</CardTitle>
        </CardHeader>
        <CardContent>
          {journey ? (
            <RoadmapPath
              journey={journey}
              onMarkComplete={handleMarkComplete}
              completing={completing}
            />
          ) : (
            <div className="text-center py-10">
              <div className="text-5xl mb-3" aria-hidden="true">🗺</div>
              <p className="font-heading font-semibold text-arctic">No journey yet</p>
              <p className="text-text-secondary text-sm mt-1 mb-5">
                Start your personalized onboarding journey.
              </p>
              <Button onClick={handleCreateJourney} loading={creating}>
                Start My Journey
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Badges */}
      {xp && (
        <Card variant="flat">
          <CardContent className="pt-6">
            <BadgeShelf badges={xp.badges} />
          </CardContent>
        </Card>
      )}

      {/* Accuracy bar */}
      {progress && progress.total_questions_answered > 0 && (
        <Card variant="flat">
          <CardHeader><CardTitle>Overall Accuracy</CardTitle></CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm text-text-secondary">
                <span>{progress.correct_answers} correct of {progress.total_questions_answered} answered</span>
                <span className="font-semibold text-arctic">
                  {Math.round((progress.correct_answers / progress.total_questions_answered) * 100)}%
                </span>
              </div>
              <Progress value={Math.round((progress.correct_answers / progress.total_questions_answered) * 100)} />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recent sessions */}
      {progress && (
        <Card variant="flat">
          <CardHeader><CardTitle>Recent Sessions</CardTitle></CardHeader>
          <CardContent>
            {progress.recent_sessions.length === 0 ? (
              <div className="text-center py-10">
                <div className="text-5xl mb-3" aria-hidden="true">⛄</div>
                <p className="font-heading font-semibold text-arctic">No sessions yet</p>
                <p className="text-text-secondary text-sm mt-1">Head to Learning Studio to take your first quiz.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border-ice" aria-label="Recent sessions">
                {progress.recent_sessions.map((s) => (
                  <li key={s.session_id} className="flex items-center gap-4 py-3 px-1 hover:bg-ice/20 rounded-md transition-colors">
                    <div className="flex-1 min-w-0">
                      <p className="font-body font-medium text-text-primary text-sm truncate">{s.quiz_title}</p>
                      <p className="text-xs text-text-muted mt-0.5">{timeAgo(s.started_at)}</p>
                    </div>
                    <Badge variant={s.status === "completed" ? "success" : "info"}>
                      {s.status === "completed" ? "Done" : "In Progress"}
                    </Badge>
                    {s.score !== null && (
                      <span className={`text-sm font-heading font-bold shrink-0 ${scoreColor(s.score)}`}>
                        {s.score}%
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
