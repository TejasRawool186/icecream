"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Award, Flame, Layers, Sparkles, Trophy } from "lucide-react";
import { useApp } from "@/lib/context";
import { ApiError, onboarding, XPSummary } from "@/lib/api";
import { getTierTheme, type AchievementTier } from "@/lib/achievement-assets";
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
import { XPBar } from "@/components/onboarding/XPBar";
import { BadgeShelf } from "@/components/onboarding/BadgeShelf";
import { cn } from "@/lib/utils";

const TIER_ORDER: AchievementTier[] = [
  "Bronze",
  "Silver",
  "Gold",
  "Platinum",
  "Mythic",
];

function AchievementsContent() {
  const { project, projectId, loading: ctxLoading } = useApp();
  const searchParams = useSearchParams();
  const highlightedBadgeId = searchParams.get("badge");
  const [xp, setXp] = useState<XPSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAchievements = useCallback(async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const data = await onboarding.getXP(projectId);
      setXp(data);
      setError(null);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.detail : "Failed to load achievements."
      );
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    if (projectId) {
      loadAchievements();
    } else if (!ctxLoading) {
      setLoading(false);
    }
  }, [projectId, ctxLoading, loadAchievements]);

  const tierStats = useMemo(() => {
    const catalog = xp?.all_badges ?? xp?.badges ?? [];
    const earnedIds = new Set((xp?.badges ?? []).map((b) => b.id));
    return TIER_ORDER.map((tier) => {
      const inTier = catalog.filter((b) => b.tier === tier);
      const unlocked = inTier.filter(
        (b) => b.unlocked ?? earnedIds.has(b.id)
      ).length;
      const pct = inTier.length > 0 ? Math.round((unlocked / inTier.length) * 100) : 0;
      return {
        tier,
        total: inTier.length,
        unlocked,
        pct,
        theme: getTierTheme(tier),
      };
    });
  }, [xp]);

  if (ctxLoading || loading) {
    return <LoadingState rows={3} />;
  }

  if (!projectId) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Achievements"
          title="Achievement Vault"
          description="Select or create a project to track your badges, streaks, and XP."
          winterAccent
        />
        <EmptyState
          title="No active project"
          message="Create or select a project first to start unlocking badges."
          action={
            <Link
              href="/explore/project"
              className="inline-flex items-center px-4 py-2 text-sm font-bold bg-[#FFB84D] text-[#071B49] border-2 border-[#071B49] hover:bg-[#ffa726] transition-colors"
            >
              Open Projects
            </Link>
          }
        />
      </PageContainer>
    );
  }

  const totalBadges = xp?.all_badges?.length ?? xp?.badges.length ?? 0;
  const unlockedCount = xp?.badges.length ?? 0;
  const completionPct =
    totalBadges > 0 ? Math.round((unlockedCount / totalBadges) * 100) : 0;

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Collectible Gallery"
        title="Achievement Vault"
        description={`Unlock ${totalBadges} animated badges across ingestion, quizzes, mastery, and streaks${project ? ` in ${project.name}` : ""}.`}
        winterAccent
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/sources"
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-white text-[#071B49] border-2 border-white hover:bg-[#EAF7FC] transition-colors"
            >
              Add Sources
            </Link>
            <Link
              href="/learn"
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-[#FFB84D] text-[#071B49] border-2 border-[#FFB84D] hover:bg-[#ffc66d] transition-colors"
            >
              Take a Quiz
            </Link>
          </div>
        }
      />

      {error && <ErrorState message={error} />}

      {xp && (
        <>
          {/* Real Data Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Badges Unlocked"
              value={`${unlockedCount} / ${totalBadges}`}
              sub={`${completionPct}% collection complete`}
              icon={Trophy}
            />
            <StatCard
              label="Total XP"
              value={String(xp.total_xp)}
              sub={`Level ${xp.level} · ${xp.level_label}`}
              icon={Sparkles}
            />
            <StatCard
              label="Current Streak"
              value={`${xp.streak_days}d`}
              sub="Consecutive active days"
              icon={Flame}
            />
            <StatCard
              label="Badge Tiers"
              value={`${tierStats.filter((t) => t.unlocked > 0).length} / ${TIER_ORDER.length}`}
              sub="Bronze through Mythic"
              icon={Award}
            />
          </div>

          {/* 8-Level XP Progression */}
          <XPBar xp={xp} />

          {/* Tier Breakdown with Distinct Identities */}
          <ContentCard className="p-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#071B49]" aria-hidden="true" />
                <h2 className="font-display font-bold text-sm text-[#071B49] uppercase tracking-wider">
                  Rarity Tiers
                </h2>
              </div>
              <span className="text-xs text-[#64748B]">
                Collectible tiers inspired by GitHub, AWS Builder, LeetCode &amp; Reddit
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {tierStats.map((t) => (
                <div
                  key={t.tier}
                  className={cn(
                    "border-2 p-3 bg-white space-y-2",
                    t.theme.badgeBorder
                  )}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        "px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border",
                        t.theme.badgeBg,
                        t.theme.badgeText,
                        t.theme.badgeBorder
                      )}
                    >
                      {t.tier}
                    </span>
                    <span className="text-xs font-extrabold text-[#071B49]">
                      {t.unlocked}/{t.total}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-[#EAF7FC] overflow-hidden">
                    <div
                      className={cn("h-full transition-all duration-500", t.theme.railBg)}
                      style={{ width: `${t.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </ContentCard>

          <DashboardDivider />

          <SectionHeading
            title="Badge Collection"
            action={
              <span className="text-xs font-medium text-[#64748B]">
                Click View to inspect or Share on unlocked badges
              </span>
            }
          />

          <BadgeShelf xp={xp} highlightedBadgeId={highlightedBadgeId} />
        </>
      )}
    </PageContainer>
  );
}

export default function AchievementsPage() {
  return (
    <Suspense fallback={<LoadingState rows={3} />}>
      <AchievementsContent />
    </Suspense>
  );
}
