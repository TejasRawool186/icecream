"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderOpen,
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
            className="h-24 rounded-[4px] bg-[#E6F2FA] animate-pulse"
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
      sub: stats ? `${stats.chunks_total} chunks indexed` : "Documents & repos",
      icon: Layers,
    },
    {
      label: "Quizzes Completed",
      value: stats ? String(stats.quizzes_completed) : "—",
      sub: "AI-generated sessions",
      icon: BookOpen,
    },
    {
      label: "XP Earned",
      value: stats ? String(stats.xp_total) : "—",
      sub: stats ? `Level ${stats.level}` : "Learning progress",
      icon: Zap,
    },
    {
      label: "Achievements",
      value: stats ? String(stats.badges_count) : "—",
      sub: "Unlocked badges",
      icon: Trophy,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      {/* High-contrast Navy + Mustard Yellow Header */}
      <div className="rounded-[4px] bg-[#07194D] text-[#F5FCFF] border border-[#07194D] p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-[0_4px_16px_rgba(7,25,77,0.12)]">
        <div>
          <span className="inline-block bg-[#FFB84E] text-[#07194D] text-[11px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 mb-2">
            Workspace Overview
          </span>
          <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#F5FCFF]">
            Welcome back{user ? `, ${user.name.split(" ")[0]}` : ""}
          </h1>
          <p className="text-[#B8EDFF] text-sm mt-1">
            {project
              ? `${org?.name} / ${project.name}`
              : "Here is where your onboarding journey stands."}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/sources"
            className="inline-flex items-center gap-2 rounded-none bg-[#FFB84E] text-[#07194D] border border-[#FFB84E] px-4 py-2.5 text-sm font-bold hover:bg-[#ffc66d] transition-colors"
          >
            <FolderOpen className="w-4 h-4" aria-hidden="true" />
            <span>Add Source</span>
          </Link>
          <Link
            href="/learn"
            className="inline-flex items-center gap-2 rounded-none bg-transparent text-[#F5FCFF] border border-[#FFB84E] px-4 py-2.5 text-sm font-semibold hover:bg-[#FFB84E] hover:text-[#07194D] transition-colors"
          >
            <span>Start Quiz</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>
      </div>

      {statsError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[4px] border border-berry/40 bg-berry/10 px-4 py-3 text-sm font-medium text-berry"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statsError}</span>
        </div>
      )}

      {/* Sharp Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, sub, icon: Icon }) => (
          <Card key={label} variant="flat" className="border-t-4 border-t-[#FFB84E]">
            <CardContent className="pt-5 pb-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-mono font-semibold uppercase tracking-wider text-[#153D8A]">
                    {label}
                  </p>
                  <p className="text-3xl font-display font-bold text-[#07194D] mt-1.5 tabular-nums">
                    {value}
                  </p>
                  {sub && (
                    <p className="text-xs font-medium text-[#334155] mt-1">{sub}</p>
                  )}
                </div>
                <div className="p-2.5 rounded-none bg-[#07194D] text-[#FFB84E]">
                  <Icon className="w-5 h-5" aria-hidden="true" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="font-display font-bold text-lg text-[#07194D] mb-3">
          Quick Actions
        </h2>
        <div className="grid md:grid-cols-3 gap-4">
          <Card variant="default">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-[#07194D]">Upload a Document</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#1E293B] leading-relaxed mb-5">
                Add PDFs, DOCX, Markdown, URLs, or GitHub repos to build your
                knowledge base.
              </p>
              <Link
                href="/sources"
                className="inline-flex items-center gap-2 rounded-none bg-[#FFB84E] text-[#07194D] border border-[#07194D] px-4 py-2 text-sm font-bold shadow-[2px_2px_0px_#07194D] hover:bg-[#ffc66d] transition-colors"
              >
                <span>Add Source</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-[#07194D]">Generate a Quiz</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#1E293B] leading-relaxed mb-5">
                Turn your indexed knowledge into AI-powered, source-grounded
                assessments.
              </p>
              <Link
                href="/learn"
                className="inline-flex items-center gap-2 rounded-none bg-[#FFB84E] text-[#07194D] border border-[#07194D] px-4 py-2 text-sm font-bold shadow-[2px_2px_0px_#07194D] hover:bg-[#ffc66d] transition-colors"
              >
                <span>Start Learning</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card variant="default">
            <CardHeader className="pb-2">
              <CardTitle className="text-lg text-[#07194D]">Inspect Project</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-[#1E293B] leading-relaxed mb-5">
                Review your project overview, active sources, and extracted
                architecture summary.
              </p>
              <Link
                href="/explore/project"
                className="inline-flex items-center gap-2 rounded-none bg-[#07194D] text-[#FFB84E] border border-[#07194D] px-4 py-2 text-sm font-bold hover:bg-[#153D8A] transition-colors"
              >
                <span>Open Project</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Sources */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display font-bold text-lg text-[#07194D]">
            Recent Sources
          </h2>
          <Link
            href="/sources"
            className="text-xs font-bold uppercase tracking-wider text-[#07194D] hover:underline"
          >
            Manage all →
          </Link>
        </div>
        <Card variant="flat">
          <CardContent className="pt-5 pb-5">
            {!stats || stats.recent_sources.length === 0 ? (
              <div className="text-center py-8">
                <p className="font-display font-semibold text-[#07194D]">
                  No sources uploaded yet
                </p>
                <p className="text-sm text-[#334155] mt-1">
                  Head to Knowledge Sources to upload your first PDF or connect
                  a repository.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#07194D]/10">
                {stats.recent_sources.map((src) => (
                  <li
                    key={src.id}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#07194D] truncate">
                        {src.source_name}
                      </p>
                      <p className="text-xs font-medium text-[#334155] mt-0.5">
                        {src.source_type.toUpperCase()} ·{" "}
                        {src.chunk_count} chunks · Added{" "}
                        {timeAgo(src.created_at)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 text-xs font-bold">
                      {src.status === "done" && (
                        <span className="inline-flex items-center gap-1.5 rounded-none border border-[#065F46]/30 bg-[#D1FAE5] px-2.5 py-1 text-[#065F46]">
                          <CheckCircle2
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          Completed
                        </span>
                      )}
                      {(src.status === "pending" ||
                        src.status === "processing") && (
                        <span className="inline-flex items-center gap-1.5 rounded-none border border-[#07194D]/30 bg-[#FFB84E]/25 px-2.5 py-1 text-[#07194D]">
                          <Clock
                            className="w-3.5 h-3.5"
                            aria-hidden="true"
                          />
                          {src.stage} ({src.progress_pct}%)
                        </span>
                      )}
                      {src.status === "error" && (
                        <span className="inline-flex items-center gap-1.5 rounded-none border border-berry/30 bg-berry/15 px-2.5 py-1 text-berry">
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
