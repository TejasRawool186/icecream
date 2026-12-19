"use client";

import { useEffect, useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Film,
  Link2,
  Share2,
  Sparkles,
  X,
} from "lucide-react";
import type { AchievementBadge } from "@/lib/api";
import {
  buildPlatformShareUrl,
  generateSocialPost,
  getTierTheme,
  PUBLIC_WEBSITE_URL,
  type SocialPlatform,
} from "@/lib/achievement-assets";
import { AchievementBadgeMedia } from "@/components/achievements/AchievementBadgeMedia";
import {
  downloadAnimatedBadgeGif,
  downloadShareCardPng,
} from "@/components/achievements/AchievementShareCard";
import { cn } from "@/lib/utils";

interface PlatformMeta {
  id: SocialPlatform;
  label: string;
  accent: string;
  icon: React.ReactNode;
}

const PLATFORMS: PlatformMeta[] = [
  {
    id: "linkedin",
    label: "LinkedIn",
    accent: "hover:border-[#0A66C2] hover:text-[#0A66C2]",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
      </svg>
    ),
  },
  {
    id: "x",
    label: "X",
    accent: "hover:border-[#071B49] hover:text-[#071B49]",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    id: "whatsapp",
    label: "WhatsApp",
    accent: "hover:border-[#16A34A] hover:text-[#16A34A]",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.08c-.24.69-1.42 1.31-1.97 1.39-.51.08-1.16.11-1.87-.12-.43-.14-.99-.32-1.7-.63-2.98-1.29-4.93-4.3-5.08-4.5-.15-.2-1.21-1.61-1.21-3.07 0-1.46.76-2.18 1.03-2.48.27-.3.59-.38.79-.38h.57c.18 0 .43-.07.67.51.25.6.85 2.07.92 2.22.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.18-.32.4-.45.54-.15.15-.31.31-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.16 1.37 2.46 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.19.2-.3.41-.25.69-.15.28.1 1.77.84 2.07.99.3.15.51.23.58.35.08.13.08.74-.16 1.43Z" />
      </svg>
    ),
  },
  {
    id: "telegram",
    label: "Telegram",
    accent: "hover:border-[#0088CC] hover:text-[#0088CC]",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42z" />
      </svg>
    ),
  },
  {
    id: "facebook",
    label: "Facebook",
    accent: "hover:border-[#1877F2] hover:text-[#1877F2]",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M12 2.04c-5.5 0-10 4.49-10 10.02 0 5 3.66 9.15 8.44 9.9v-7H7.9v-2.9h2.54V9.85c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.23.19 2.23.19v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.45 2.9h-2.33v7a10 10 0 0 0 8.44-9.9c0-5.53-4.5-10.02-10-10.02Z" />
      </svg>
    ),
  },
  {
    id: "reddit",
    label: "Reddit",
    accent: "hover:border-[#FF4500] hover:text-[#FF4500]",
    icon: (
      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
        <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10zm5.74-6.194a1.47 1.47 0 0 1-.46 2.02c-1.39.87-3.26 1.35-5.28 1.35s-3.89-.48-5.28-1.35a1.47 1.47 0 0 1-.46-2.02 1.45 1.45 0 0 1 1.99-.45c1.04.65 2.38 1.02 3.75 1.02s2.71-.37 3.75-1.02a1.45 1.45 0 0 1 1.99.45zm-8.49-4.12a1.38 1.38 0 1 1 0 2.76 1.38 1.38 0 0 1 0-2.76zm5.5 0a1.38 1.38 0 1 1 0 2.76 1.38 1.38 0 0 1 0-2.76z" />
      </svg>
    ),
  },
];

interface AchievementShareModalProps {
  badge: AchievementBadge | null;
  onClose: () => void;
}

export function AchievementShareModal({
  badge,
  onClose,
}: AchievementShareModalProps) {
  const [platform, setPlatform] = useState<SocialPlatform>("linkedin");
  const [postText, setPostText] = useState("");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [copiedKind, setCopiedKind] = useState<"post" | "link" | null>(null);
  const [downloadingPng, setDownloadingPng] = useState(false);
  const [downloadingGif, setDownloadingGif] = useState(false);

  useEffect(() => {
    if (!badge) return;
    setPostText(generateSocialPost(badge, platform));
  }, [badge, platform]);

  useEffect(() => {
    if (!badge) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [badge, onClose]);

  if (!badge || !badge.unlocked) return null;

  const theme = getTierTheme(badge.tier);
  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  const copyValue = async (value: string, kind: "post" | "link") => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKind(kind);
      setStatusMessage(
        kind === "link"
          ? "Public ICYCREAM URL copied to clipboard."
          : "Generated post copied to clipboard."
      );
      setTimeout(() => setCopiedKind(null), 2000);
    } catch {
      setStatusMessage("Clipboard access blocked by browser. Select and copy manually.");
    }
  };

  const handleOpenPlatform = (target: SocialPlatform) => {
    setPlatform(target);
    const nextText =
      target === platform ? postText : generateSocialPost(badge, target);
    const shareUrl = buildPlatformShareUrl(target, nextText, badge);
    const popup = window.open(shareUrl, "_blank", "noopener,noreferrer");
    const label = PLATFORMS.find((p) => p.id === target)?.label ?? target;
    if (!popup) {
      setStatusMessage(
        `Popup blocked for ${label}. Allow popups or copy the post text above.`
      );
    } else {
      setStatusMessage(
        `Opened ${label} share window with prefilled content. Review and publish there.`
      );
    }
  };

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: `ICYCREAM Achievement: ${badge.label}`,
        text: postText,
        url: PUBLIC_WEBSITE_URL,
      });
      setStatusMessage("Shared via device share sheet.");
    } catch {
      // User dismissed native share sheet
    }
  };

  const handleDownloadPng = async () => {
    setDownloadingPng(true);
    try {
      await downloadShareCardPng(badge);
      setStatusMessage("Downloaded 1200×630 PNG achievement share card.");
    } catch {
      setStatusMessage("Could not generate PNG share card in this browser.");
    } finally {
      setDownloadingPng(false);
    }
  };

  const handleDownloadGif = async () => {
    setDownloadingGif(true);
    try {
      await downloadAnimatedBadgeGif(badge);
      setStatusMessage("Downloaded original animated badge GIF.");
    } catch {
      setStatusMessage("Could not download animated GIF.");
    } finally {
      setDownloadingGif(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071B49]/75 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="achievement-share-title"
    >
      <div
        className="relative w-full max-w-3xl bg-white border-2 border-[#071B49] shadow-[8px_8px_0_0_#071B49] overflow-hidden max-h-[92vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Showcase */}
        <div className="relative bg-gradient-to-br from-[#071B49] via-[#0E2B6B] to-[#123477] px-6 py-6 text-white border-b-2 border-[#071B49]">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share modal"
            className="absolute top-4 right-4 p-2 border border-white/25 bg-white/10 text-white hover:bg-[#FFB84D] hover:text-[#071B49] hover:border-[#FFB84D] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex flex-col sm:flex-row items-center gap-5">
            <div className="p-2 bg-[#071B49]/50 border border-[#55C7E8]/35">
              <AchievementBadgeMedia
                badgeId={badge.id}
                label={badge.label}
                tier={badge.tier}
                unlocked
                size="share"
                eager
              />
            </div>
            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span
                  className={cn(
                    "px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider border",
                    theme.badgeBg,
                    theme.badgeText,
                    theme.badgeBorder
                  )}
                >
                  {badge.tier || "Achievement"}
                </span>
                {badge.xp_bonus ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-[#FFB84D] text-[#071B49] text-[11px] font-extrabold uppercase tracking-wider">
                    <Sparkles className="w-3 h-3" aria-hidden="true" />
                    +{badge.xp_bonus} XP
                  </span>
                ) : null}
              </div>

              <h2
                id="achievement-share-title"
                className="font-display font-extrabold text-2xl text-white"
              >
                Share &ldquo;{badge.label}&rdquo;
              </h2>
              <p className="text-sm text-[#D8F3FF]">
                Celebrate your milestone and invite others to explore ICYCREAM.
              </p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 bg-[#F4FBFF]">
          {/* Platform selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#071B49] mb-2">
              1. Choose Platform Tone
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {PLATFORMS.map((item) => {
                const active = platform === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPlatform(item.id)}
                    className={cn(
                      "flex items-center justify-center gap-1.5 px-2.5 py-2 text-xs font-bold border-2 transition-colors cursor-pointer",
                      active
                        ? "bg-[#071B49] text-[#FFB84D] border-[#071B49]"
                        : cn(
                            "bg-white text-[#102343] border-[#DCE8F0]",
                            item.accent
                          )
                    )}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Editable Auto-generated Post */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label
                htmlFor="share-post-textarea"
                className="text-xs font-bold uppercase tracking-wider text-[#071B49]"
              >
                2. Customize Your Announcement
              </label>
              <button
                type="button"
                onClick={() => copyValue(postText, "post")}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-bold bg-white text-[#071B49] border border-[#071B49] hover:bg-[#FFB84D] transition-colors cursor-pointer"
              >
                {copiedKind === "post" ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    <span>Copied Text</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>
            <textarea
              id="share-post-textarea"
              rows={6}
              value={postText}
              onChange={(e) => setPostText(e.target.value)}
              className="w-full p-3 text-sm text-[#102343] bg-white border-2 border-[#DCE8F0] focus:border-[#071B49] focus:outline-none font-sans leading-relaxed"
            />
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
              <span>
                Public URL included:{" "}
                <span className="font-mono text-[#123477]">
                  {PUBLIC_WEBSITE_URL}
                </span>
              </span>
              <button
                type="button"
                onClick={() => copyValue(PUBLIC_WEBSITE_URL, "link")}
                className="inline-flex items-center gap-1 font-bold text-[#071B49] hover:text-[#123477] cursor-pointer"
              >
                {copiedKind === "link" ? (
                  <Check className="w-3.5 h-3.5 text-[#16A34A]" aria-hidden="true" />
                ) : (
                  <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>{copiedKind === "link" ? "Link Copied" : "Copy Link"}</span>
              </button>
            </div>
          </div>

          {/* Share Destinations + Downloads */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
            <div className="bg-white border border-[#DCE8F0] p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#071B49]">
                3. Open Social Platform
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleOpenPlatform(platform)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-bold uppercase tracking-wider bg-[#FFB84D] text-[#071B49] border-2 border-[#071B49] shadow-[2px_2px_0_0_#071B49] hover:bg-[#ffc66d] transition-colors cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    Share on{" "}
                    {PLATFORMS.find((p) => p.id === platform)?.label}
                  </span>
                </button>
                {canNativeShare && (
                  <button
                    type="button"
                    onClick={handleNativeShare}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold uppercase tracking-wider bg-[#071B49] text-white border-2 border-[#071B49] hover:bg-[#123477] transition-colors cursor-pointer"
                  >
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Native</span>
                  </button>
                )}
              </div>
            </div>

            <div className="bg-white border border-[#DCE8F0] p-4 space-y-3">
              <p className="text-xs font-bold uppercase tracking-wider text-[#071B49]">
                4. Export Shareable Media
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDownloadPng}
                  disabled={downloadingPng}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold uppercase tracking-wider bg-[#071B49] text-[#FFB84D] border-2 border-[#071B49] hover:bg-[#123477] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {downloadingPng ? "Rendering…" : "1200×630 PNG"}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={handleDownloadGif}
                  disabled={downloadingGif}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-bold uppercase tracking-wider bg-white text-[#071B49] border-2 border-[#071B49] hover:bg-[#EAF7FC] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <Film className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{downloadingGif ? "Saving…" : "Animated GIF"}</span>
                </button>
              </div>
            </div>
          </div>

          {statusMessage && (
            <div
              role="status"
              className="px-3.5 py-2.5 text-xs font-semibold text-[#071B49] bg-[#EAF7FC] border border-[#55C7E8]"
            >
              {statusMessage}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

