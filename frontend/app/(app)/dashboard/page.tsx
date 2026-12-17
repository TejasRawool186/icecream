"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  Trophy,
  Zap,
} from "lucide-react";
import { useApp } from "@/lib/context";
import { ApiError, DashboardStats, projects } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { timeAgo } from "@/lib/utils";

export default function DashboardPage() {
  const { user, org, project, projectId, loading } = useApp();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let cancelled = false;
    projects
      .dashboard(projectId)
      .then((data) => {
        if (!cancelled) {
          setStats(data);
          setStatsError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatsError(
            err instanceof ApiError ? err.detail : "Failed to load dashboard."
          );
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-4">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-24 rounded-xl bg-[#EDF7FC] animate-pulse"
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  const statCards = [
    {
      label: "Sources Uploaded",
      value: stats ? String(stats.sources_total) : "—",
      sub: stats ? `${stats.chunks_total} chunks indexed` : undefined,
      icon: Layers,
      color: "text-[#07194D]",
      bg: "bg-[#B8EDFF]/50",
    },
    {
      label: "Quizzes Completed",
      value: stats ? String(stats.quizzes_completed) : "—",
      icon: BookOpen,
      color: "text-[#9F8BFF]",
      bg: "bg-[#9F8BFF]/15",
    },
    {
      label: "XP Earned",
      value: stats ? String(stats.xp_total) : "—",
      sub: stats ? `Level ${stats.level}` : undefined,
      icon: Zap,
      color: "text-[#FFB84E]",
      bg: "bg-[#FFB84E]/15",
    },
    {
      label: "Achievements",
      value: stats ? String(stats.badges_count) : "—",
      icon: Trophy,
      color: "text-[#36D8C4]",
      bg: "bg-[#36D8C4]/15",
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div>
        <h1 className="font-display font-bold text-3xl text-[#07194D]">
          Welcome back{user ? `, ${user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="text-[#153D8A]/80 mt-1">
          {project
            ? `Workspace: ${org?.name} / ${project.name}`
            : "Here is where your onboarding journey stands."}
        </p>
      </div>

      {statsError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-berry/30 bg-berry/5 px-4 py-3 text-sm text-berry"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statsError}</span>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, sub, icon: Icon, color, bg }) => (
          <Card key={label} variant="flat">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-sans text-[#153D8A]/80">{label}</p>
                  <p className="text-3xl font-display font-bold text-[#07194D] mt-1 tabular-nums">
                    {value}
                  </p>
                  {sub && (
                    <p className="text-xs text-[#4A6A9B] mt-1">{sub}</p>
                  )}
                </div>
                <div className={`p-3 rounded-xl ${bg}`}>
                  <Icon className={`w-5 h-5 ${color}`} aria-hidden="true" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div>
        <h2 className="font-display font-semibold text-xl text-[#07194D] mb-4">
          Quick Actions
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg">Upload a Document</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#153D8A]/80 mb-4">
                Add PDFs, DOCX, Markdown, URLs, or GitHub repos to build your
                knowledge base.
              </p>
              <Link
                href="/sources"
                className="btn-ice-pill text-sm px-4 py-2 inline-flex"
              >
                Add Source
              </Link>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg">Generate a Quiz</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#153D8A]/80 mb-4">
                Turn your indexed knowledge into interactive learning
                activities.
              </p>
              <Link
                href="/learn"
                className="btn-ice-pill text-sm px-4 py-2 inline-flex"
              >
                Start Learning
              </Link>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader>
              <CardTitle className="text-lg">Explore the Project</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#153D8A]/80 mb-4">
                Search across chunks and inspect discovered architecture
                entities.
              </p>
              <Link
                href="/explore/search"
                className="btn-ice-pill text-sm px-4 py-2 inline-flex"
              >
                Explore Search
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      <div>
        <h2 className="font-display font-semibold text-xl text-[#07194D] mb-4">
          Recent Sources
        </h2>
        <Card variant="flat">
          <CardContent className="pt-6">
            {!stats || stats.recent_sources.length === 0 ? (
              <div className="text-center py-8">
                <p className="font-display font-semibold text-[#07194D]">
                  No sources uploaded yet
                </p>
                <p className="text-sm text-[#153D8A]/75 mt-1">
                  Head to Knowledge Sources to upload your first PDF or connect
                  a repository.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#153D8A]/10">
                {stats.recent_sources.map((src) => (
                  <li
                    key={src.id}
                    className="flex items-center justify-between gap-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#07194D] truncate">
                        {src.source_name}
                      </p>
                      <p className="text-xs text-[#4A6A9B] mt-0.5">
                        {src.source_type.toUpperCase()} ·{" "}
                        {src.chunk_count} chunks · Added{" "}
                        {timeAgo(src.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs font-semibold">
                      {src.status === "done" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#36D8C4]/15 px-2.5 py-1 text-[#07194D]">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-[#36D8C4]"
                            aria-hidden="true"
                          />
                          Completed
                        </span>
                      )}
                      {(src.status === "pending" ||
                        src.status === "processing") && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#64C8EF]/20 px-2.5 py-1 text-[#07194D]">
                          <Clock
                            className="w-3.5 h-3.5 text-[#153D8A]"
                            aria-hidden="true"
                          />
                          {src.stage} ({src.progress_pct}%)
                        </span>
                      )}
                      {src.status === "error" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-berry/15 px-2.5 py-1 text-berry">
                          <AlertCircle
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          Failed
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
