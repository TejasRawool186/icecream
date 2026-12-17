"use client";

import Link from "next/link";
import { CheckCircle, Circle, Lock, ChevronRight } from "lucide-react";
import type { Journey } from "@/lib/api";
import { cn } from "@/lib/utils";
import { Progress } from "@/components/ui/progress";

interface RoadmapPathProps {
  journey: Journey;
  onMarkComplete: (stageId: string) => void;
  completing: string | null;
}

export function RoadmapPath({ journey, onMarkComplete, completing }: RoadmapPathProps) {
  return (
    <div>
      {/* Overall progress */}
      <div className="mb-6 space-y-2">
        <div className="flex justify-between text-sm font-body text-text-secondary">
          <span>
            {journey.completed_stages} of {journey.total_stages} stages complete
          </span>
          <span className="font-semibold text-arctic">
            {journey.progress_percentage}%
          </span>
        </div>
        <Progress value={journey.progress_percentage} />
      </div>

      {/* Stage list */}
      <ol className="space-y-2" aria-label="Onboarding stages">
        {journey.stages.map((stage, idx) => {
          const isDone = stage.status === "completed";
          const isAvailable = stage.status === "available";
          const isLocked = stage.status === "locked";
          const isCurrent = stage.is_current;

          return (
            <li
              key={stage.id}
              className={cn(
                "flex items-start gap-4 p-4 rounded-xl border transition-all",
                isDone && "border-mint/30 bg-mint/5",
                isAvailable && isCurrent && "border-sky bg-sky/10 shadow-card",
                isAvailable && !isCurrent && "border-border-ice bg-surface-card",
                isLocked && "border-border-ice bg-surface-card opacity-50"
              )}
            >
              {/* Step icon */}
              <div className="shrink-0 mt-0.5">
                {isDone ? (
                  <CheckCircle className="w-6 h-6 text-mint" aria-hidden="true" />
                ) : isAvailable ? (
                  <div className="w-6 h-6 rounded-full bg-arctic flex items-center justify-center">
                    <span className="text-xs font-bold text-snow">{idx + 1}</span>
                  </div>
                ) : (
                  <Lock className="w-5 h-5 text-text-muted" aria-hidden="true" />
                )}
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p
                  className={cn(
                    "font-heading font-semibold text-sm",
                    isDone ? "text-green-800" : isAvailable ? "text-arctic" : "text-text-muted"
                  )}
                >
                  {stage.title}
                </p>
                <p className="text-xs text-text-secondary mt-0.5">{stage.description}</p>
              </div>

              {/* Action */}
              <div className="shrink-0 flex gap-2 items-center">
                {isAvailable && (
                  <>
                    <Link
                      href={stage.href}
                      className="text-xs text-arctic font-medium underline-offset-2 hover:underline"
                    >
                      Go
                    </Link>
                    <button
                      onClick={() => onMarkComplete(stage.id)}
                      disabled={completing === stage.id}
                      className="text-xs btn-ice-pill px-3 py-1 disabled:opacity-60"
                      aria-label={`Mark ${stage.title} as complete`}
                    >
                      {completing === stage.id ? "…" : "Done"}
                    </button>
                  </>
                )}
                {isDone && (
                  <ChevronRight className="w-4 h-4 text-mint" aria-hidden="true" />
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
