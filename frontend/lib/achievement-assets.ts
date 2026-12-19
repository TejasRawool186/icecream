import type { AchievementBadge } from "@/lib/api";

export type AchievementTier = "Bronze" | "Silver" | "Gold" | "Platinum" | "Mythic";

export type SocialPlatform =
  | "linkedin"
  | "x"
  | "whatsapp"
  | "telegram"
  | "facebook"
  | "reddit";

export const PUBLIC_WEBSITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://icycream.vercel.app"
).replace(/\/+$/, "");

/**
 * Verified 1:1 mapping from all 32 backend badge IDs to animated GIFs
 * in `frontend/public/winter/bages/`.
 */
export const ACHIEVEMENT_GIF_MAP: Record<string, string> = {
  // Collection 1 — Ingestion & Knowledge
  FIRST_SOURCE: "/winter/bages/first-source.gif",
  KNOWLEDGE_SEEKER: "/winter/bages/knowledge-seeker.gif",
  LIBRARIAN: "/winter/bages/librarian.gif",
  GRAND_ARCHIVE: "/winter/bages/grand-archive.gif",
  REPO_MASTER: "/winter/bages/repo-master.gif",
  WEB_CRAWLER: "/winter/bages/web-crawler.gif",
  DOC_SCHOLAR: "/winter/bages/doc-scholar.gif",
  POLYGLOT_INGEST: "/winter/bages/polyglot-ingest.gif",

  // Collection 2 — Quizzes & Assessments
  FIRST_QUIZ: "/winter/bages/first-quiz.gif",
  QUIZ_APPRENTICE: "/winter/bages/quiz-apprentice.gif",
  QUIZ_VETERAN: "/winter/bages/quiz-veteran.gif",
  QUIZ_CENTURION: "/winter/bages/quiz-centurion.gif",
  QUICK_LEARNER: "/winter/bages/quick-learner.gif",
  STANDARD_BEARER: "/winter/bages/standard-bearer.gif",
  DEEP_DIVER: "/winter/bages/deep-diver.gif",
  CENTURY_QUESTIONS: "/winter/bages/century-questions.gif",

  // Collection 3 — Mastery & Accuracy
  SHARP_SHOOTER: "/winter/bages/sharp-shooter.gif",
  PERFECT_SCORE: "/winter/bages/perfect-score.gif",
  TRIPLE_PERFECTION: "/winter/bages/triple-perfection.gif",
  DEEP_MASTER: "/winter/bages/deep-master.gif",
  ALL_FORMATS: "/winter/bages/all-formats.gif",
  SHORT_ANSWER_PRO: "/winter/bages/short-answer-pro.gif",
  ZERO_TO_HERO: "/winter/bages/zero-to-hero.gif",

  // Collection 4 — Streaks & Consistency
  STREAK_3: "/winter/bages/streak-3.gif",
  STREAK_7: "/winter/bages/streak-7.gif",
  STREAK_14: "/winter/bages/streak-14.gif",
  STREAK_30: "/winter/bages/streak-30.gif",
  NIGHT_OWL: "/winter/bages/night-owl.gif",

  // Collection 5 — Exploration & Milestones
  EXPLORER: "/winter/bages/explorer.gif",
  HALF_WAY: "/winter/bages/half-way.gif",
  SUMMIT: "/winter/bages/summit.gif",
  XP_1000: "/winter/bages/xp-1000.gif",
};

export interface TierTheme {
  label: AchievementTier;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  cardBorder: string;
  glowBg: string;
  accentHex: string;
  secondaryHex: string;
  railBg: string;
}

export const TIER_THEMES: Record<AchievementTier, TierTheme> = {
  Bronze: {
    label: "Bronze",
    badgeBg: "bg-[#FDF3E7]",
    badgeText: "text-[#8A4F16]",
    badgeBorder: "border-[#CD7F32]/50",
    cardBorder: "border-[#CD7F32]/60 hover:border-[#CD7F32]",
    glowBg: "from-[#CD7F32]/12 via-[#F4FBFF] to-white",
    accentHex: "#CD7F32",
    secondaryHex: "#F4D6B8",
    railBg: "bg-[#CD7F32]",
  },
  Silver: {
    label: "Silver",
    badgeBg: "bg-slate-100",
    badgeText: "text-[#334155]",
    badgeBorder: "border-slate-400/60",
    cardBorder: "border-slate-300 hover:border-slate-500",
    glowBg: "from-slate-200/35 via-[#F4FBFF] to-white",
    accentHex: "#94A3B8",
    secondaryHex: "#E2E8F0",
    railBg: "bg-slate-500",
  },
  Gold: {
    label: "Gold",
    badgeBg: "bg-[#FFB84D]/25",
    badgeText: "text-[#071B49]",
    badgeBorder: "border-[#FFB84D]",
    cardBorder: "border-[#FFB84D] hover:border-[#071B49]",
    glowBg: "from-[#FFB84D]/20 via-[#FFFDF7] to-white",
    accentHex: "#FFB84D",
    secondaryHex: "#FFE3B3",
    railBg: "bg-[#FFB84D]",
  },
  Platinum: {
    label: "Platinum",
    badgeBg: "bg-[#55C7E8]/20",
    badgeText: "text-[#071B49]",
    badgeBorder: "border-[#55C7E8]",
    cardBorder: "border-[#55C7E8] hover:border-[#123477]",
    glowBg: "from-[#55C7E8]/20 via-[#F4FBFF] to-white",
    accentHex: "#55C7E8",
    secondaryHex: "#B8EDFF",
    railBg: "bg-[#55C7E8]",
  },
  Mythic: {
    label: "Mythic",
    badgeBg: "bg-[#071B49]",
    badgeText: "text-[#FFB84D]",
    badgeBorder: "border-[#FFB84D]",
    cardBorder: "border-[#071B49] hover:border-[#123477]",
    glowBg: "from-[#55C7E8]/25 via-[#071B49]/5 to-white",
    accentHex: "#FFB84D",
    secondaryHex: "#55C7E8",
    railBg: "bg-[#071B49]",
  },
};

export function getAchievementGif(badgeId: string): string {
  return ACHIEVEMENT_GIF_MAP[badgeId] ?? "/winter/bages/first-source.gif";
}

export function getTierTheme(tier?: string): TierTheme {
  if (tier && tier in TIER_THEMES) {
    return TIER_THEMES[tier as AchievementTier];
  }
  return TIER_THEMES.Bronze;
}

const CATEGORY_HOOKS: Record<string, string> = {
  Ingestion:
    "Turning raw docs, websites, and GitHub repositories into structured, source-grounded engineering knowledge.",
  Quizzes:
    "Testing technical comprehension with adaptive, evidence-backed assessments.",
  Mastery:
    "Sharpening deep technical accuracy across 8 interactive question formats.",
  Streaks:
    "Building consistent daily momentum while mastering complex systems.",
  Exploration:
    "Charting new territory across project architecture and onboarding milestones.",
};

export function generateSocialPost(
  badge: AchievementBadge,
  platform: SocialPlatform
): string {
  const tier = badge.tier || "Achievement";
  const category = badge.category || "Learning";
  const hook = CATEGORY_HOOKS[category] ?? CATEGORY_HOOKS.Exploration;
  const bonus = badge.xp_bonus ? `+${badge.xp_bonus} XP` : "Milestone";

  switch (platform) {
    case "linkedin":
      return [
        `Just unlocked the ${badge.label} (${tier} · ${bonus}) achievement on ICYCREAM! ❄️`,
        "",
        `${badge.description}`,
        `${hook}`,
        "",
        `Every milestone makes onboarding and mastering complex codebases faster and more structured.`,
        "",
        `Explore ICYCREAM and start your own learning journey:`,
        PUBLIC_WEBSITE_URL,
        "",
        `#ICECREAM #DeveloperLearning #EngineeringOnboarding #Achievements #BuildInPublic`,
      ].join("\n");

    case "x":
      return [
        `Unlocked "${badge.label}" (${tier} · ${bonus}) on ICYCREAM! ❄️`,
        ``,
        `${badge.description}`,
        ``,
        `Turn docs & GitHub repos into interactive learning:`,
        PUBLIC_WEBSITE_URL,
        ``,
        `#ICECREAM #BuildInPublic #DevLearning`,
      ].join("\n");

    case "whatsapp":
      return [
        `Hey! I just unlocked the *${badge.label}* (${tier} · ${bonus}) badge on *ICYCREAM*! ❄️`,
        ``,
        `${badge.description}`,
        ``,
        `Check out ICYCREAM if you want to turn PDFs, docs, and GitHub repos into interactive quizzes:`,
        PUBLIC_WEBSITE_URL,
      ].join("\n");

    case "telegram":
      return [
        `Unlocked "${badge.label}" (${tier} · ${bonus}) on ICYCREAM! ❄️`,
        `${badge.description}`,
        `Explore ICYCREAM: ${PUBLIC_WEBSITE_URL}`,
      ].join("\n");

    case "facebook":
      return [
        `Just earned the ${badge.label} (${tier}) achievement on ICYCREAM! ❄️`,
        ``,
        `${badge.description} (${bonus})`,
        ``,
        `Learn faster from your docs and repositories:`,
        PUBLIC_WEBSITE_URL,
      ].join("\n");

    case "reddit":
      return [
        `Unlocked the "${badge.label}" (${tier}) achievement on ICYCREAM — ${badge.description}`,
        ``,
        `${hook}`,
        ``,
        `Check it out at ${PUBLIC_WEBSITE_URL}`,
      ].join("\n");
  }
}

export function buildPlatformShareUrl(
  platform: SocialPlatform,
  postText: string,
  badge: AchievementBadge
): string {
  const encodedUrl = encodeURIComponent(PUBLIC_WEBSITE_URL);
  const encodedText = encodeURIComponent(postText);
  const redditTitle = encodeURIComponent(
    `Unlocked "${badge.label}" (${badge.tier || "Achievement"}) on ICYCREAM`
  );

  switch (platform) {
    case "linkedin":
      return `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`;
    case "x":
      return `https://twitter.com/intent/tweet?text=${encodedText}`;
    case "whatsapp":
      return `https://wa.me/?text=${encodedText}`;
    case "telegram":
      return `https://t.me/share/url?url=${encodedUrl}&text=${encodedText}`;
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}&quote=${encodedText}`;
    case "reddit":
      return `https://www.reddit.com/submit?url=${encodedUrl}&title=${redditTitle}`;
  }
}

