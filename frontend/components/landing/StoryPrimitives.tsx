"use client";

import { ReactNode } from "react";
import { motion } from "framer-motion";

interface RevealBlockProps {
  children: ReactNode;
  className?: string;
  delay?: number;
}

export function RevealBlock({
  children,
  className = "",
  delay = 0,
}: RevealBlockProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.18 }}
      transition={{ duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface SectionHeadingProps {
  eyebrow: string;
  title: string;
  description?: string;
  align?: "center" | "left";
  dark?: boolean;
  showPineAccent?: boolean;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  align = "center",
  dark = false,
  showPineAccent = false,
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
            src="/winter/story/pine-tree-single.png"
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

