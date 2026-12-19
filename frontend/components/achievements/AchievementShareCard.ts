import type { AchievementBadge } from "@/lib/api";
import {
  getAchievementGif,
  getTierTheme,
  PUBLIC_WEBSITE_URL,
} from "@/lib/achievement-assets";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3
): number {
  const words = text.split(/\s+/);
  let line = "";
  let currentY = y;
  let linesDrawn = 0;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      linesDrawn += 1;
      if (linesDrawn >= maxLines) {
        ctx.fillText(`${line.trimEnd()}…`, x, currentY);
        return currentY + lineHeight;
      }
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

/**
 * Render a 1200x630 branded PNG achievement share card on an offscreen canvas
 * and trigger browser download.
 */
export async function downloadShareCardPng(
  badge: AchievementBadge
): Promise<void> {
  const width = 1200;
  const height = 630;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D context unavailable.");

  const theme = getTierTheme(badge.tier);

  // 1. Midnight Navy Background + Arctic Gradient
  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#071B49");
  bgGrad.addColorStop(0.55, "#0D2B6B");
  bgGrad.addColorStop(1, "#123477");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle aurora radial glow behind badge
  const glow = ctx.createRadialGradient(275, 305, 30, 275, 305, 250);
  glow.addColorStop(0, `${theme.accentHex}55`);
  glow.addColorStop(0.55, "#55C7E825");
  glow.addColorStop(1, "transparent");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // Outer sharp frame
  ctx.strokeStyle = "#55C7E8";
  ctx.lineWidth = 4;
  ctx.strokeRect(20, 20, width - 40, height - 40);

  // Inner accent strip
  ctx.fillStyle = theme.accentHex;
  ctx.fillRect(20, 20, width - 40, 8);

  // 2. Left focal badge frame
  ctx.fillStyle = "rgba(7, 27, 73, 0.72)";
  ctx.strokeStyle = theme.accentHex;
  ctx.lineWidth = 3;
  ctx.fillRect(80, 115, 390, 390);
  ctx.strokeRect(80, 115, 390, 390);

  try {
    const badgeImg = await loadImage(getAchievementGif(badge.id));
    const targetSize = 330;
    const scale = Math.min(
      targetSize / (badgeImg.naturalWidth || targetSize),
      targetSize / (badgeImg.naturalHeight || targetSize)
    );
    const drawW = (badgeImg.naturalWidth || targetSize) * scale;
    const drawH = (badgeImg.naturalHeight || targetSize) * scale;
    const drawX = 80 + (390 - drawW) / 2;
    const drawY = 115 + (390 - drawH) / 2;
    ctx.drawImage(badgeImg, drawX, drawY, drawW, drawH);
  } catch {
    ctx.fillStyle = "#F4FBFF";
    ctx.font = "bold 96px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(badge.icon || "🏆", 275, 335);
    ctx.textAlign = "left";
  }

  // 3. Right column: Eyebrow, Title, Tier, Description
  const rightX = 525;
  const rightMaxW = 595;

  // Eyebrow pill
  ctx.fillStyle = theme.accentHex;
  ctx.fillRect(rightX, 118, 220, 34);
  ctx.fillStyle = "#071B49";
  ctx.font = "bold 15px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(
    `${(badge.tier || "ACHIEVEMENT").toUpperCase()} TIER`,
    rightX + 16,
    140
  );

  if (badge.category) {
    ctx.strokeStyle = "rgba(184, 237, 255, 0.4)";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(rightX + 236, 118, 160, 34);
    ctx.fillStyle = "#B8EDFF";
    ctx.font = "600 14px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.fillText(badge.category.toUpperCase(), rightX + 252, 140);
  }

  // Achievement title
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "800 50px 'Bricolage Grotesque', system-ui, sans-serif";
  const afterTitleY = wrapText(
    ctx,
    badge.label,
    rightX,
    220,
    rightMaxW,
    58,
    2
  );

  // Description
  ctx.fillStyle = "#D8F3FF";
  ctx.font = "500 24px 'Plus Jakarta Sans', system-ui, sans-serif";
  const afterDescY = wrapText(
    ctx,
    badge.description,
    rightX,
    afterTitleY + 22,
    rightMaxW,
    34,
    3
  );

  // XP & Unlocked Tag
  const pillY = Math.max(afterDescY + 22, 415);
  ctx.fillStyle = "rgba(85, 199, 232, 0.16)";
  ctx.strokeStyle = "#55C7E8";
  ctx.lineWidth = 1.5;
  ctx.fillRect(rightX, pillY, 220, 44);
  ctx.strokeRect(rightX, pillY, 220, 44);
  ctx.fillStyle = "#FFFFFF";
  ctx.font = "bold 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText(
    badge.xp_bonus ? `+${badge.xp_bonus} XP EARNED` : "ACHIEVEMENT UNLOCKED",
    rightX + 18,
    pillY + 28
  );

  // 4. Footer Branding
  ctx.strokeStyle = "rgba(184, 237, 255, 0.22)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(80, 540);
  ctx.lineTo(width - 80, 540);
  ctx.stroke();

  ctx.fillStyle = "#FFB84D";
  ctx.font = "800 22px 'Bricolage Grotesque', system-ui, sans-serif";
  ctx.fillText("ICYCREAM", 80, 582);

  ctx.fillStyle = "#B8EDFF";
  ctx.font = "500 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillText("· Achievement Vault", 205, 582);

  ctx.textAlign = "right";
  ctx.fillStyle = "#55C7E8";
  ctx.font = "600 18px 'JetBrains Mono', monospace";
  ctx.fillText(PUBLIC_WEBSITE_URL.replace(/^https?:\/\//, ""), width - 80, 582);
  ctx.textAlign = "left";

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), "image/png")
  );
  if (!blob) throw new Error("Failed to export PNG share card.");

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `icycream-${badge.id.toLowerCase()}-card.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Download the original animated GIF badge artwork.
 */
export async function downloadAnimatedBadgeGif(
  badge: AchievementBadge
): Promise<void> {
  const gifUrl = getAchievementGif(badge.id);
  const response = await fetch(gifUrl);
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = `icycream-${badge.id.toLowerCase()}.gif`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

