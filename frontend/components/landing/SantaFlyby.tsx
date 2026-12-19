"use client";

import { useEffect, useRef, useState } from "react";

export const SANTA_FLYBY_CONFIG = {
  enabled: true,
  initialDelay: 2000,
  duration: 14000,
  repeatInterval: 15000,
  image: "/winter/story/santa_reindeer_flying.gif",
  sound: "/winter/story/warm-holiday-laugh.mp3",
} as const;

interface SantaFlybyProps {
  enabled?: boolean;
  initialDelay?: number;
  duration?: number;
  repeatInterval?: number;
}

export function SantaFlyby({
  enabled = SANTA_FLYBY_CONFIG.enabled,
  initialDelay = SANTA_FLYBY_CONFIG.initialDelay,
  duration = SANTA_FLYBY_CONFIG.duration,
  repeatInterval = SANTA_FLYBY_CONFIG.repeatInterval,
}: SantaFlybyProps) {
  const [flybyId, setFlybyId] = useState(0);
  const [isFlying, setIsFlying] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const isFlyingRef = useRef(false);
  const currentFlybyIdRef = useRef(0);
  const playedForFlybyRef = useRef(0);
  const audioUnlockedRef = useRef(false);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mq.matches) return;

    const audio = new Audio(SANTA_FLYBY_CONFIG.sound);
    audio.preload = "auto";
    audio.volume = 0.65;
    audioRef.current = audio;

    let nextTimer: number | undefined;
    let endTimer: number | undefined;
    let waitingForVisible = false;

    const tryPlayForFlyby = (id: number) => {
      const el = audioRef.current;
      if (!el || playedForFlybyRef.current === id) return;
      try {
        el.currentTime = 0;
        const playPromise = el.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => {
              audioUnlockedRef.current = true;
              playedForFlybyRef.current = id;
            })
            .catch(() => {
              // Browser autoplay blocked until first user interaction.
            });
        } else {
          audioUnlockedRef.current = true;
          playedForFlybyRef.current = id;
        }
      } catch {
        // Ignore playback errors gracefully.
      }
    };

    const handleUserUnlock = () => {
      if (audioUnlockedRef.current) return;
      const el = audioRef.current;
      if (!el) return;

      try {
        if (isFlyingRef.current && playedForFlybyRef.current !== currentFlybyIdRef.current) {
          tryPlayForFlyby(currentFlybyIdRef.current);
        } else {
          el.muted = true;
          const p = el.play();
          if (p !== undefined) {
            p.then(() => {
              el.pause();
              el.currentTime = 0;
              el.muted = false;
              audioUnlockedRef.current = true;
            }).catch(() => {
              el.muted = false;
            });
          }
        }
      } catch {
        el.muted = false;
      }
    };

    const unlockEvents: Array<keyof WindowEventMap> = [
      "pointerdown",
      "click",
      "keydown",
      "touchstart",
    ];
    unlockEvents.forEach((evt) =>
      window.addEventListener(evt, handleUserUnlock, { passive: true })
    );

    const scheduleNext = (delayMs: number) => {
      window.clearTimeout(nextTimer);
      nextTimer = window.setTimeout(startFlyby, delayMs);
    };

    const startFlyby = () => {
      if (isFlyingRef.current) return;
      if (document.hidden) {
        waitingForVisible = true;
        return;
      }

      waitingForVisible = false;
      const nextId = currentFlybyIdRef.current + 1;
      currentFlybyIdRef.current = nextId;
      isFlyingRef.current = true;
      setFlybyId(nextId);
      setIsFlying(true);

      tryPlayForFlyby(nextId);

      window.clearTimeout(endTimer);
      endTimer = window.setTimeout(() => {
        isFlyingRef.current = false;
        setIsFlying(false);
        const el = audioRef.current;
        if (el && !el.paused) {
          el.pause();
          el.currentTime = 0;
        }
        scheduleNext(repeatInterval);
      }, duration + 150);
    };

    const onVisibilityChange = () => {
      if (!document.hidden && waitingForVisible && !isFlyingRef.current) {
        waitingForVisible = false;
        scheduleNext(400);
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    scheduleNext(initialDelay);

    const onReducedMotionChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        window.clearTimeout(nextTimer);
        window.clearTimeout(endTimer);
        isFlyingRef.current = false;
        setIsFlying(false);
        audio.pause();
      }
    };
    mq.addEventListener("change", onReducedMotionChange);

    return () => {
      window.clearTimeout(nextTimer);
      window.clearTimeout(endTimer);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      mq.removeEventListener("change", onReducedMotionChange);
      unlockEvents.forEach((evt) =>
        window.removeEventListener(evt, handleUserUnlock)
      );

      isFlyingRef.current = false;
      setIsFlying(false);
      audio.pause();
      audio.src = "";
      audioRef.current = null;
    };
  }, [enabled, initialDelay, duration, repeatInterval]);

  if (!isFlying) return null;

  return (
    <div className="santa-flyby-layer" aria-hidden="true">
      <img
        key={flybyId}
        src={SANTA_FLYBY_CONFIG.image}
        alt="Santa flying with reindeer"
        className="santa-flyby-image"
        style={{ animationDuration: `${duration}ms` }}
      />
    </div>
  );
}
