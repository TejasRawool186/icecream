"use client";

import { useState } from "react";
import { getAchievementGif, getTierTheme } from "@/lib/achievement-assets";
import { cn } from "@/lib/utils";

interface AchievementBadgeMediaProps {
  badgeId: string;
  label: string;
  tier?: string;
  unlocked: boolean;
  size?: "card" | "modal" | "share";
  eager?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  card: "w-28 h-28 sm:w-32 sm:h-32",
  modal: "w-44 h-44 sm:w-48 sm:h-48",
  share: "w-36 h-36 sm:w-40 sm:h-40",
} as const;

export function AchievementBadgeMedia({
  badgeId,
  label,
  tier,
  unlocked,
  size = "card",
  eager = false,
  className,
}: AchievementBadgeMediaProps) {
  const [loaded, setLoaded] = useState(false);
  const src = getAchievementGif(badgeId);
  const theme = getTierTheme(tier);

  return (
    <div
      className={cn(
        "relative flex items-center justify-center shrink-0 select-none",
        SIZE_CLASSES[size],
        className
      )}
    >
      {/* Subtle radial arctic lighting behind the hexagonal artwork */}
      <div
        aria-hidden="true"
        className={cn(
          "absolute inset-2 rounded-full blur-xl transition-opacity duration-300",
          unlocked ? "opacity-55" : "opacity-20"
        )}
        style={{
          background: `radial-gradient(circle, ${theme.accentHex}55 0%, ${theme.secondaryHex}22 55%, transparent 75%)`,
        }}
      />

      {!loaded && (
        <div
          aria-hidden="true"
          className="absolute inset-3 rounded-full bg-[#EAF7FC]/60 animate-pulse"
        />
      )}

      <img
        src={src}
        alt={`${label} achievement badge`}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={cn(
          "relative z-10 w-full h-full object-contain transition-all duration-300",
          unlocked
            ? "drop-shadow-[0_10px_18px_rgba(7,27,73,0.22)]"
            : "opacity-65 saturate-50 contrast-90"
        )}
      />
    </div>
  );
}

