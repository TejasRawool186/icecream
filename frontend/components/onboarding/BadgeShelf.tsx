import type { XPSummary } from "@/lib/api";

interface BadgeShelfProps {
  badges: XPSummary["badges"];
}

const ALL_BADGES = [
  { id: "FIRST_QUIZ",       icon: "🎯", label: "First Quiz" },
  { id: "PERFECT_SCORE",    icon: "⭐", label: "Perfect Score" },
  { id: "KNOWLEDGE_SEEKER", icon: "📚", label: "Knowledge Seeker" },
  { id: "EXPLORER",         icon: "🗺", label: "Explorer" },
  { id: "HALF_WAY",         icon: "🏔", label: "Halfway There" },
  { id: "SUMMIT",           icon: "⛰", label: "Summit" },
  { id: "STREAK_3",         icon: "❄️", label: "3-Day Streak" },
];

export function BadgeShelf({ badges }: BadgeShelfProps) {
  const earnedIds = new Set(badges.map((b) => b.id));

  return (
    <div>
      <h3 className="font-heading font-semibold text-sm text-text-secondary uppercase tracking-wider mb-3">
        Achievements
      </h3>
      <div className="grid grid-cols-4 sm:grid-cols-7 gap-3">
        {ALL_BADGES.map((badge) => {
          const earned = earnedIds.has(badge.id);
          const earnedData = badges.find((b) => b.id === badge.id);
          return (
            <div
              key={badge.id}
              title={earnedData?.description ?? `Complete actions to earn ${badge.label}`}
              className={`flex flex-col items-center gap-1.5 p-2 rounded-lg border transition-all ${
                earned
                  ? "border-orange/40 bg-orange/10 shadow-card"
                  : "border-border-ice bg-surface-card opacity-40"
              }`}
              aria-label={earned ? `${badge.label} — earned` : `${badge.label} — locked`}
            >
              <span
                className={`text-2xl ${!earned ? "grayscale" : ""}`}
                aria-hidden="true"
              >
                {badge.icon}
              </span>
              <span className="text-xs font-body text-center text-text-muted leading-tight">
                {badge.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
