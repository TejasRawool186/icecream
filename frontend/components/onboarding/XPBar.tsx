import type { XPSummary } from "@/lib/api";
import { Zap } from "lucide-react";

const LEVEL_XP = [0, 50, 150, 300, 500, 750, 1000];
const LEVEL_COLORS = ["bg-sky", "bg-mint", "bg-purple", "bg-orange", "bg-berry", "bg-arctic"];

interface XPBarProps {
  xp: XPSummary;
}

export function XPBar({ xp }: XPBarProps) {
  const { total_xp, level, level_label } = xp;
  const currentLevelXP = LEVEL_XP[level - 1] ?? 0;
  const nextLevelXP = LEVEL_XP[level] ?? total_xp;
  const progress =
    nextLevelXP > currentLevelXP
      ? Math.round(((total_xp - currentLevelXP) / (nextLevelXP - currentLevelXP)) * 100)
      : 100;
  const barColor = LEVEL_COLORS[level - 1] ?? "bg-arctic";

  return (
    <div className="bg-surface-card border border-border-ice rounded-xl p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-full bg-arctic flex items-center justify-center">
            <Zap className="w-4 h-4 text-snow" aria-hidden="true" />
          </div>
          <div>
            <p className="font-heading font-bold text-arctic text-sm">{level_label}</p>
            <p className="text-xs text-text-muted">Level {level}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-heading font-bold text-arctic">{total_xp} XP</p>
          {level < 6 && (
            <p className="text-xs text-text-muted">
              {nextLevelXP - total_xp} to next level
            </p>
          )}
        </div>
      </div>
      <div className="w-full h-2 bg-ice rounded-pill overflow-hidden">
        <div
          className={`h-full rounded-pill transition-all duration-500 ${barColor}`}
          style={{ width: `${progress}%` }}
          role="progressbar"
          aria-valuenow={progress}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`${progress}% to level ${level + 1}`}
        />
      </div>
    </div>
  );
}
