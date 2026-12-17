"use client";

import { ReactNode, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";
import { WINTER_ASSETS } from "@/lib/winterAssets";

interface RevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: "up" | "left" | "right" | "none";
}

export function RevealBlock({
  children,
  className = "",
  delay = 0,
  direction = "up",
}: RevealBlockProps) {
  const prefersReduced = useReducedMotion();

  const initialOffset = prefersReduced
    ? { opacity: 1, x: 0, y: 0 }
    : direction === "left"
      ? { opacity: 0, x: -24, y: 0 }
      : direction === "right"
        ? { opacity: 0, x: 24, y: 0 }
        : direction === "none"
          ? { opacity: 0, x: 0, y: 0 }
          : { opacity: 0, x: 0, y: 22 };

  return (
    <motion.div
      initial={initialOffset}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={{
        duration: prefersReduced ? 0 : 0.6,
        delay: prefersReduced ? 0 : delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface ParallaxLayerProps {
  children: ReactNode;
  /** Positive moves down slower / upward faster; negative drifts opposite. Range ~ -0.3 to 0.3 */
  speed?: number;
  className?: string;
  scaleRange?: [number, number];
}

export function ParallaxLayer({
  children,
  speed = 0.08,
  className = "",
  scaleRange,
}: ParallaxLayerProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });

  const distance = speed * 220;
  const y = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReduced ? [0, 0] : [-distance, distance]
  );
  const scale = useTransform(
    scrollYProgress,
    [0, 0.5, 1],
    scaleRange && !prefersReduced
      ? [scaleRange[0], scaleRange[1], scaleRange[1]]
      : [1, 1, 1]
  );

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={{ y, scale }}
        className="h-full w-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}

interface TiltIllustrationProps {
  children: ReactNode;
  className?: string;
  maxTilt?: number;
}

export function TiltIllustration({
  children,
  className = "",
  maxTilt = 6,
}: TiltIllustrationProps) {
  const prefersReduced = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovering: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType !== "mouse") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: Number((-ny * maxTilt * 2).toFixed(2)),
      ry: Number((nx * maxTilt * 2).toFixed(2)),
      hovering: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, hovering: false });
  };

  return (
    <div
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={`transition-transform duration-300 ease-out will-change-transform ${className}`}
      style={
        prefersReduced
          ? undefined
          : {
              transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translate3d(0, ${
                tilt.hovering ? "-4px" : "0px"
              }, 0)`,
            }
      }
    >
      {children}
    </div>
  );
}

interface RidgeDividerProps {
  /** Color of the incoming (bottom) section */
  fill: string;
  /** Optional subtle ridge highlight color */
  ridgeAccent?: string;
  variant?: "drift" | "mountain";
  flip?: boolean;
  className?: string;
}

export function RidgeDivider({
  fill,
  ridgeAccent = "rgba(184, 237, 255, 0.35)",
  variant = "drift",
  flip = false,
  className = "",
}: RidgeDividerProps) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 overflow-hidden leading-none select-none ${className}`}
    >
      {variant === "mountain" ? (
        <svg
          viewBox="0 0 1440 110"
          preserveAspectRatio="none"
          className={`block h-14 w-full sm:h-20 md:h-24 ${
            flip ? "-scale-x-100" : ""
          }`}
        >
          <path
            d="M0,78 L180,34 L340,68 L540,18 L720,62 L930,22 L1140,70 L1310,36 L1440,66 L1440,110 L0,110 Z"
            fill={ridgeAccent}
            opacity="0.45"
          />
          <path
            d="M0,92 L220,46 L420,82 L660,32 L870,78 L1080,38 L1280,82 L1440,56 L1440,110 L0,110 Z"
            fill={fill}
          />
        </svg>
      ) : (
        <svg
          viewBox="0 0 1440 96"
          preserveAspectRatio="none"
          className={`block h-12 w-full sm:h-16 md:h-20 ${
            flip ? "-scale-x-100" : ""
          }`}
        >
          <path
            d="M0,48 C240,12 460,82 720,44 C980,8 1200,76 1440,38 L1440,96 L0,96 Z"
            fill={ridgeAccent}
            opacity="0.45"
          />
          <path
            d="M0,62 C280,22 520,90 780,54 C1040,18 1240,78 1440,48 L1440,96 L0,96 Z"
            fill={fill}
          />
        </svg>
      )}
    </div>
  );
}

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  dark?: boolean;
  showPineAccent?: boolean;
  headingId?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  dark = false,
  showPineAccent = false,
  headingId,
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div
      className={
        centered ? "mx-auto max-w-3xl text-center" : "max-w-2xl text-left"
      }
    >
      <div
        className={`inline-flex items-center gap-2 ${
          centered ? "justify-center" : ""
        }`}
      >
        {showPineAccent && (
          <img
            src={WINTER_ASSETS.story.pineTreeSingle}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="h-5 w-5 object-contain select-none"
          />
        )}
        <p
          className={`text-xs font-semibold uppercase tracking-[0.2em] ${
            dark ? "text-[#64C8EF]" : "text-[#153D8A]"
          }`}
        >
          {eyebrow}
        </p>
      </div>
      <h2
        id={headingId}
        className={`mt-3 font-display text-3xl font-extrabold tracking-tight sm:text-5xl text-balance ${
          dark ? "text-[#F5FCFF]" : "text-[#07194D]"
        }`}
      >
        {title}
      </h2>
      {description && (
        <p
          className={`mt-4 text-base sm:text-lg leading-relaxed ${
            dark ? "text-[#B8EDFF]/85" : "text-[#153D8A]/85"
          }`}
        >
          {description}
        </p>
      )}
    </div>
  );
}
