"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { Snow } from "snowpile/react";
import { fireworks } from "snowpile";

interface WinterEffectsContextValue {
  enabled: boolean;
  setEnabled: (val: boolean) => void;
  reducedMotion: boolean;
  launchCelebration: () => void;
}

const WinterEffectsContext = createContext<WinterEffectsContextValue>({
  enabled: true,
  setEnabled: () => {},
  reducedMotion: false,
  launchCelebration: () => {},
});

const STORAGE_KEY = "icecream_winter_effects";

export function WinterEffectsProvider({ children }: { children: ReactNode }) {
  const [enabled, setEnabledState] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "false") setEnabledState(false);
    } catch {
      // Ignore storage restrictions
    }

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMq = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMq);

    const onVis = () => setIsHidden(document.hidden);
    onVis();
    document.addEventListener("visibilitychange", onVis);

    return () => {
      mq.removeEventListener("change", onMq);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  const setEnabled = useCallback((val: boolean) => {
    setEnabledState(val);
    try {
      localStorage.setItem(STORAGE_KEY, String(val));
    } catch {
      // Ignore storage restrictions
    }
  }, []);

  const launchCelebration = useCallback(() => {
    if (!enabled || reducedMotion || typeof window === "undefined") return;
    try {
      const handle = fireworks({ click: false, scale: 0.85 });
      handle.launch(window.innerWidth * 0.35, window.innerHeight * 0.28);
      handle.launch(window.innerWidth * 0.65, window.innerHeight * 0.25);
      window.setTimeout(() => {
        handle.destroy();
      }, 3200);
    } catch {
      // Ignore celebration failure
    }
  }, [enabled, reducedMotion]);

  const active = mounted && enabled && !reducedMotion;

  return (
    <WinterEffectsContext.Provider
      value={{ enabled, setEnabled, reducedMotion, launchCelebration }}
    >
      {active && (
        <Snow
          density={85}
          speed={42}
          depth={12}
          rate={0.65}
          size={[1, 2.8]}
          color="#FFFFFF"
          accumulate="[data-winter-catch]"
          gust={true}
          melt={true}
          shake={true}
          paused={isHidden}
        />
      )}
      {children}
    </WinterEffectsContext.Provider>
  );
}

export function useWinterEffects() {
  return useContext(WinterEffectsContext);
}

