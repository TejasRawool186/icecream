"use client";

import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Eye,
  Lock,
  Share2,
  Sparkles,
} from "lucide-react";
import type { AchievementBadge, XPSummary } from "@/lib/api";
import { getTierTheme } from "@/lib/achievement-assets";
import { AchievementBadgeMedia } from "@/components/achievements/AchievementBadgeMedia";
import { AchievementDetailModal } from "@/components/achievements/AchievementDetailModal";
import { AchievementShareModal } from "@/components/achievements/AchievementShareModal";
import { cn } from "@/lib/utils";

const CATEGORIES = [
  "All",
  "Ingestion",
  "Quizzes",
  "Mastery",
  "Streaks",
  "Exploration",
] as const;

interface BadgeShelfProps {
  xp?: XPSummary;
  badges?: AchievementBadge[];
  compact?: boolean;
  highlightedBadgeId?: string | null;
}

export function BadgeShelf({
  xp,
  badges,
  compact = false,
  highlightedBadgeId = null,
}: BadgeShelfProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<"all" | "unlocked" | "locked">("all");
  const [detailBadge, setDetailBadge] = useState<AchievementBadge | null>(null);
  const [shareBadge, setShareBadge] = useState<AchievementBadge | null>(null);

  const earnedList = useMemo(
    () => xp?.badges ?? badges ?? [],
    [xp, badges]
  );

  const earnedSet = useMemo(
    () => new Set(earnedList.map((b) => b.id)),
    [earnedList]
  );

  const catalog: AchievementBadge[] = useMemo(() => {
    if (xp?.all_badges && xp.all_badges.length > 0) {
      return xp.all_badges.map((b) => ({
        ...b,
        unlocked: b.unlocked ?? earnedSet.has(b.id),
      }));
    }
    return earnedList.map((b) => ({ ...b, unlocked: true }));
  }, [xp, earnedList, earnedSet]);

  const filtered = useMemo(() => {
    return catalog.filter((badge) => {
      if (selectedCategory !== "All" && badge.category !== selectedCategory) {
        return false;
      }
      if (statusFilter === "unlocked" && !badge.unlocked) return false;
      if (statusFilter === "locked" && badge.unlocked) return false;
      return true;
    });
  }, [catalog, selectedCategory, statusFilter]);

  const unlockedCount = catalog.filter((b) => b.unlocked).length;

  const relatedForDetail = useMemo(() => {
    if (!detailBadge) return [];
    return catalog.filter(
      (b) => b.category === detailBadge.category && b.id !== detailBadge.id
    );
  }, [catalog, detailBadge]);

  return (
    <div className="space-y-5">
      {/* Category & Unlock Status Filters */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Achievement categories"
        >
          {CATEGORIES.map((cat) => {
            const active = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(cat)}
                className={cn(
                  "px-3 py-1.5 text-xs font-bold uppercase tracking-wider border-2 transition-colors cursor-pointer",
                  active
                    ? "bg-[#071B49] text-[#FFB84D] border-[#071B49]"
                    : "bg-white text-[#102343] border-[#DCE8F0] hover:border-[#071B49]"
                )}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5">
          {(["all", "unlocked", "locked"] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={cn(
                "px-3 py-1.5 text-xs font-bold border-2 transition-colors cursor-pointer",
                statusFilter === status
                  ? "bg-[#FFB84D] text-[#071B49] border-[#071B49]"
                  : "bg-[#F4FBFF] text-[#102343] border-[#DCE8F0] hover:border-[#071B49]"
              )}
            >
              {status === "all"
                ? `All (${catalog.length})`
                : status === "unlocked"
                ? `Unlocked (${unlockedCount})`
                : `Locked (${catalog.length - unlockedCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Collectible Badge Grid */}
      {filtered.length === 0 ? (
        <div className="border-2 border-dashed border-[#DCE8F0] bg-[#F4FBFF] p-10 text-center space-y-2">
          <p className="font-display font-bold text-base text-[#071B49]">
            No achievements match these filters
          </p>
          <p className="text-sm text-[#64748B]">
            Try switching the category or unlock filter to explore all {catalog.length} badges.
          </p>
        </div>
      ) : (
        <div
          className={cn(
            "grid gap-4",
            compact
              ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3"
              : "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          )}
        >
          {filtered.map((badge) => {
            const unlocked = Boolean(badge.unlocked);
            const theme = getTierTheme(badge.tier);
            const isHighlighted = highlightedBadgeId === badge.id;
            const progress = badge.progress;
            const progressPct =
              progress && progress.target > 0
                ? Math.min(100, Math.round((progress.current / progress.target) * 100))
                : 0;

            return (
              <article
                key={badge.id}
                className={cn(
                  "group relative flex flex-col justify-between border-2 transition-all duration-200 overflow-hidden",
                  unlocked
                    ? cn(
                        "bg-white shadow-[4px_4px_0_0_#071B49] hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#071B49]",
                        theme.cardBorder
                      )
                    : "bg-[#F8FCFF] border-[#DCE8F0] hover:border-[#94A3B8]",
                  isHighlighted && "ring-2 ring-[#FFB84D] ring-offset-2"
                )}
              >
                {/* Top Tier Accent Strip */}
                <div
                  aria-hidden="true"
                  className={cn(
                    "h-1.5 w-full",
                    unlocked ? theme.railBg : "bg-slate-200"
                  )}
                />

                {/* Prominent Animated Artwork Stage */}
                <div
                  className={cn(
                    "relative px-4 pt-4 pb-3 bg-gradient-to-b border-b border-[#DCE8F0]/80 flex flex-col items-center",
                    unlocked ? theme.glowBg : "from-slate-100/70 to-[#F8FCFF]"
                  )}
                >
                  <div className="w-full flex items-center justify-between gap-2 mb-1">
                    {badge.tier && (
                      <span
                        className={cn(
                          "px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider border",
                          theme.badgeBg,
                          theme.badgeText,
                          theme.badgeBorder
                        )}
                      >
                        {badge.tier}
                      </span>
                    )}

                    {unlocked ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#DCFCE7] text-[#166534] border border-[#86EFAC]">
                        <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                        Unlocked
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-[#64748B] border border-slate-200">
                        <Lock className="w-3 h-3" aria-hidden="true" />
                        Locked
                      </span>
                    )}
                  </div>

                  <AchievementBadgeMedia
                    badgeId={badge.id}
                    label={badge.label}
                    tier={badge.tier}
                    unlocked={unlocked}
                    size="card"
                  />
                </div>

                {/* Card Content */}
                <div className="flex-1 flex flex-col justify-between p-4 gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display font-extrabold text-base text-[#071B49] leading-snug">
                        {badge.label}
                      </h3>
                      {badge.xp_bonus ? (
                        <span
                          className={cn(
                            "inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-extrabold shrink-0",
                            unlocked
                              ? "bg-[#FFB84D] text-[#071B49]"
                              : "bg-[#EAF7FC] text-[#64748B]"
                          )}
                        >
                          <Sparkles className="w-3 h-3" aria-hidden="true" />
                          +{badge.xp_bonus} XP
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1.5 text-xs text-[#64748B] leading-relaxed line-clamp-2">
                      {badge.description}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {/* Requirement & Measurable Progress */}
                    <div className="bg-[#F4FBFF] border border-[#DCE8F0] px-2.5 py-2 space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold text-[#102343] truncate">
                          {badge.criteria || badge.category}
                        </span>
                        {progress && (
                          <span className="font-bold text-[#123477] shrink-0">
                            {progress.current}/{progress.target}
                          </span>
                        )}
                      </div>
                      {progress && !unlocked && (
                        <div className="w-full h-1.5 bg-[#DCE8F0] overflow-hidden">
                          <div
                            className="h-full bg-[#55C7E8] transition-all duration-500"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      )}
                    </div>

                    {/* Clean Primary & Secondary Actions (View + Share for unlocked only) */}
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setDetailBadge(badge)}
                        className={cn(
                          "inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider border-2 transition-colors cursor-pointer",
                          unlocked
                            ? "flex-1 bg-white text-[#071B49] border-[#071B49] hover:bg-[#EAF7FC]"
                            : "w-full bg-white text-[#071B49] border-[#071B49] hover:bg-[#EAF7FC]"
                        )}
                      >
                        <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>View</span>
                      </button>

                      {unlocked && (
                        <button
                          type="button"
                          onClick={() => setShareBadge(badge)}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold uppercase tracking-wider bg-[#FFB84D] text-[#071B49] border-2 border-[#071B49] hover:bg-[#ffc66d] transition-colors cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Share</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail & Social Share Modals */}
      <AchievementDetailModal
        badge={detailBadge}
        relatedBadges={relatedForDetail}
        onClose={() => setDetailBadge(null)}
        onShare={(b) => setShareBadge(b)}
        onSelectBadge={(b) => setDetailBadge(b)}
      />

      <AchievementShareModal
        badge={shareBadge}
        onClose={() => setShareBadge(null)}
      />
    </div>
  );
}
