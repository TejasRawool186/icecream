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
import {
  ContentCard,
  DashboardDivider,
  EmptyState,
  ErrorState,
  LoadingState,
  PageContainer,
  PageHeader,
  SectionHeading,
  StatCard,
} from "@/components/dashboard/DashboardUI";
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
    return <LoadingState rows={3} />;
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
    <PageContainer>
      <PageHeader
        eyebrow="Workspace Overview"
        title={`Welcome back${user ? `, ${user.name.split(" ")[0]}` : ""}`}
        description={
          project
            ? `${org?.name} / ${project.name}`
            : "Here is where your onboarding journey stands."
        }
        winterAccent
        actions={
          <>
            <Link
              href="/sources"
              className="inline-flex items-center gap-2 rounded-none bg-[#FFB84D] text-[#071B49] border border-[#FFB84D] px-4 py-2.5 text-sm font-bold hover:bg-[#ffc66d] transition-colors"
            >
              <FolderOpen className="w-4 h-4" aria-hidden="true" />
              <span>Add Source</span>
            </Link>
            <Link
              href="/learn"
              className="inline-flex items-center gap-2 rounded-none bg-transparent text-white border border-[#FFB84D] px-4 py-2.5 text-sm font-semibold hover:bg-[#FFB84D] hover:text-[#071B49] transition-colors"
            >
              <span>Start Quiz</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {statsError && <ErrorState message={statsError} />}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((item) =>
          item.label === "Achievements" ? (
            <Link key={item.label} href="/achievements" className="block">
              <StatCard
                label={item.label}
                value={item.value}
                sub="View all 32 badges →"
                icon={item.icon}
              />
            </Link>
          ) : (
            <StatCard
              key={item.label}
              label={item.label}
              value={item.value}
              sub={item.sub}
              icon={item.icon}
            />
          )
        )}
      </div>

      <DashboardDivider />

      <div>
        <SectionHeading title="Quick Actions" />
        <div className="grid md:grid-cols-3 gap-4">
          <ContentCard title="Upload a Document">
            <p className="text-sm text-[#64748B] leading-relaxed mb-5">
              Add PDFs, DOCX, Markdown, URLs, or GitHub repos to build your
              knowledge base.
            </p>
            <Link
              href="/sources"
              className="inline-flex items-center gap-2 rounded-none bg-[#FFB84D] text-[#071B49] border border-[#071B49] px-4 py-2 text-sm font-bold shadow-[2px_2px_0px_#071B49] hover:bg-[#ffc66d] transition-colors"
            >
              <span>Add Source</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ContentCard>

          <ContentCard title="Generate a Quiz">
            <p className="text-sm text-[#64748B] leading-relaxed mb-5">
              Turn your indexed knowledge into AI-powered, source-grounded
              assessments.
            </p>
            <Link
              href="/learn"
              className="inline-flex items-center gap-2 rounded-none bg-[#FFB84D] text-[#071B49] border border-[#071B49] px-4 py-2 text-sm font-bold shadow-[2px_2px_0px_#071B49] hover:bg-[#ffc66d] transition-colors"
            >
              <span>Start Learning</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ContentCard>

          <ContentCard title="Inspect Project">
            <p className="text-sm text-[#64748B] leading-relaxed mb-5">
              Review your project overview, active sources, and extracted
              architecture summary.
            </p>
            <Link
              href="/explore/project"
              className="inline-flex items-center gap-2 rounded-none bg-[#071B49] text-[#FFB84D] border border-[#071B49] px-4 py-2 text-sm font-bold hover:bg-[#123477] transition-colors"
            >
              <span>Open Project</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </ContentCard>
        </div>
      </div>

      <div>
        <SectionHeading
          title="Recent Sources"
          action={
            <Link
              href="/sources"
              className="text-xs font-bold uppercase tracking-wider text-[#071B49] hover:underline"
            >
              Manage all →
            </Link>
          }
        />
        <ContentCard>
          {!stats || stats.recent_sources.length === 0 ? (
            <EmptyState
              snowGlobe
              title="No sources uploaded yet"
              message="Head to Knowledge Sources to upload your first PDF, website URL, or GitHub repository."
              action={
                <Link
                  href="/sources"
                  className="inline-flex items-center gap-2 rounded-none bg-[#FFB84D] text-[#071B49] border border-[#071B49] px-4 py-2 text-sm font-bold shadow-[2px_2px_0px_#071B49]"
                >
                  <span>Upload First Source</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              }
            />
          ) : (
            <ul className="divide-y divide-[#DCE8F0]">
              {stats.recent_sources.map((src) => (
                <li
                  key={src.id}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#102343] truncate">
                      {src.source_name}
                    </p>
                    <p className="text-xs font-medium text-[#64748B] mt-0.5">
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
                      <span className="inline-flex items-center gap-1.5 rounded-none border border-[#071B49]/30 bg-[#FFB84D]/25 px-2.5 py-1 text-[#071B49]">
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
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
        </ContentCard>
      </div>
    </PageContainer>
  );
}
