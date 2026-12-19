import type { XPSummary } from "@/lib/api";
import { Sparkles, Zap } from "lucide-react";

const LEVEL_XP = [0, 50, 150, 300, 500, 750, 1100, 1600];

interface XPBarProps {
  xp: XPSummary;
}

export function XPBar({ xp }: XPBarProps) {
  const { total_xp, level, level_label } = xp;
  const maxLevel = LEVEL_XP.length;
  const currentLevelXP = LEVEL_XP[level - 1] ?? 0;
  const nextLevelXP = LEVEL_XP[level] ?? currentLevelXP;
  const isMaxLevel = level >= maxLevel || nextLevelXP <= currentLevelXP;

  const progress = isMaxLevel
    ? 100
    : Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((total_xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100
          )
        )
      );
  const xpRemaining = isMaxLevel ? 0 : Math.max(0, nextLevelXP - total_xp);

  return (
    <div className="bg-white border-2 border-[#071B49] shadow-[4px_4px_0_0_#071B49] p-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-[#071B49] text-[#FFB84D] flex items-center justify-center shrink-0">
            <Zap className="w-5 h-5" aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="font-display font-extrabold text-[#071B49] text-base">
                Level {level} · {level_label}
              </p>
              <span className="px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider bg-[#EAF7FC] text-[#123477] border border-[#55C7E8]/50">
                {progress}%
              </span>
            </div>
            <p className="text-xs text-[#64748B]">
              {isMaxLevel
                ? "Maximum rank reached"
                : `${xpRemaining} XP needed for Level ${level + 1}`}
            </p>
          </div>
        </div>

        <div className="sm:text-right flex sm:flex-col items-center sm:items-end justify-between gap-1">
          <p className="inline-flex items-center gap-1 font-display font-extrabold text-lg text-[#071B49]">
            <Sparkles className="w-4 h-4 text-[#FFB84D]" aria-hidden="true" />
            <span>{total_xp} XP</span>
          </p>
          {!isMaxLevel && (
            <p className="text-[11px] font-medium text-[#64748B]">
              Next milestone: {nextLevelXP} XP
            </p>
          )}
        </div>
      </div>

      <div className="w-full h-3 bg-[#EAF7FC] border border-[#DCE8F0] overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#071B49] via-[#55C7E8] to-[#FFB84D] transition-all duration-700 ease-out"
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${progress}% progress toward level ${level + 1}`}
        />
      </div>
    </div>
  );
}
