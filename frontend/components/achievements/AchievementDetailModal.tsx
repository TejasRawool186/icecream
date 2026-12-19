"use client";

import { useEffect } from "react";
import {
  CheckCircle2,
  Lock,
  Share2,
  Sparkles,
  Target,
  X,
} from "lucide-react";
import type { AchievementBadge } from "@/lib/api";
import { getTierTheme } from "@/lib/achievement-assets";
import { AchievementBadgeMedia } from "@/components/achievements/AchievementBadgeMedia";
import { cn } from "@/lib/utils";

interface AchievementDetailModalProps {
  badge: AchievementBadge | null;
  relatedBadges?: AchievementBadge[];
  onClose: () => void;
  onShare: (badge: AchievementBadge) => void;
  onSelectBadge?: (badge: AchievementBadge) => void;
}

export function AchievementDetailModal({
  badge,
  relatedBadges = [],
  onClose,
  onShare,
  onSelectBadge,
}: AchievementDetailModalProps) {
  useEffect(() => {
    if (!badge) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [badge, onClose]);

  if (!badge) return null;

  const unlocked = Boolean(badge.unlocked);
  const theme = getTierTheme(badge.tier);
  const progress = badge.progress;
  const progressPct =
    progress && progress.target > 0
      ? Math.min(100, Math.round((progress.current / progress.target) * 100))
      : unlocked
      ? 100
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071B49]/75 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-detail-title"
    >
      <div
        className="relative w-full max-w-2xl bg-white border-2 border-[#071B49] shadow-[8px_8px_0_0_#071B49] overflow-hidden max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Navy Banner with Large Animated Badge */}
        <div className="relative bg-gradient-to-br from-[#071B49] via-[#0E2B6B] to-[#123477] px-6 py-7 text-white border-b-2 border-[#071B49]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close achievement details"
            className="absolute top-4 right-4 p-2 border border-white/25 bg-white/10 text-white hover:bg-[#FFB84D] hover:text-[#071B49] hover:border-[#FFB84D] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="relative flex items-center justify-center p-2 bg-[#071B49]/40 border border-[#55C7E8]/30">
              <AchievementBadgeMedia
                badgeId={badge.id}
                label={badge.label}
                tier={badge.tier}
                unlocked={unlocked}
                size="modal"
                eager
              />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2.5">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                {badge.tier && (
                  <span
                    className={cn(
                      "px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider border",
                      theme.badgeBg,
                      theme.badgeText,
                      theme.badgeBorder
                    )}
                  >
                    {badge.tier} Tier
                  </span>
                )}
                {badge.category && (
                  <span className="px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider bg-white/10 text-[#B8EDFF] border border-white/20">
                    {badge.category}
                  </span>
                )}
                {unlocked ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-[#16A34A]/20 text-[#86EFAC] border border-[#16A34A]/40">
                    <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    Unlocked
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-[11px] font-bold bg-white/10 text-slate-200 border border-white/20">
                    <Lock className="w-3 h-3" aria-hidden="true" />
                    Locked
                  </span>
                )}
              </div>

              <h2
                id="achievement-detail-title"
                className="font-display font-extrabold text-2xl sm:text-3xl text-white tracking-tight"
              >
                {badge.label}
              </h2>

              <p className="text-sm text-[#D8F3FF] leading-relaxed">
                {badge.description}
              </p>

              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 pt-1">
                {badge.xp_bonus ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FFB84D] text-[#071B49] text-xs font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    +{badge.xp_bonus} XP Reward
                  </span>
                ) : null}
                {badge.inspiration && (
                  <span className="text-xs text-[#B8EDFF]/80">
                    Inspired by {badge.inspiration}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 bg-[#F4FBFF]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white border border-[#DCE8F0] p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#64748B] mb-1.5">
                <Target className="w-3.5 h-3.5 text-[#071B49]" aria-hidden="true" />
                Unlock Requirement
              </div>
              <p className="text-sm font-semibold text-[#071B49]">
                {badge.criteria || badge.description}
              </p>
            </div>

            <div className="bg-white border border-[#DCE8F0] p-4">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2">
                <span>Progression</span>
                <span className="text-[#071B49]">
                  {progress
                    ? `${progress.current} / ${progress.target}`
                    : unlocked
                    ? "Completed"
                    : "In Progress"}
                </span>
              </div>
              <div className="w-full h-2.5 bg-[#EAF7FC] border border-[#DCE8F0] overflow-hidden">
                <div
                  className={cn(
                    "h-full transition-all duration-500",
                    unlocked ? "bg-[#16A34A]" : "bg-[#55C7E8]"
                  )}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>

          {relatedBadges.length > 0 && (
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#64748B] mb-2.5">
                More in {badge.category}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {relatedBadges.slice(0, 3).map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => onSelectBadge?.(rel)}
                    className="flex items-center gap-2.5 p-2.5 bg-white border border-[#DCE8F0] hover:border-[#071B49] text-left transition-colors cursor-pointer"
                  >
                    <AchievementBadgeMedia
                      badgeId={rel.id}
                      label={rel.label}
                      tier={rel.tier}
                      unlocked={Boolean(rel.unlocked)}
                      className="w-10 h-10"
                    />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#071B49] truncate">
                        {rel.label}
                      </p>
                      <p className="text-[11px] text-[#64748B] truncate">
                        {rel.tier}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-[#DCE8F0]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold uppercase tracking-wider bg-white text-[#071B49] border-2 border-[#071B49] hover:bg-[#EAF7FC] transition-colors cursor-pointer"
            >
              Close
            </button>
            {unlocked && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onShare(badge);
                }}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-bold uppercase tracking-wider bg-[#FFB84D] text-[#071B49] border-2 border-[#071B49] shadow-[3px_3px_0_0_#071B49] hover:bg-[#ffc66d] transition-colors cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Share Achievement</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

