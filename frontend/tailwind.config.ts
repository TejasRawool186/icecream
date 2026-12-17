import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Winter color system from design analysis
        sky: "#77DDF5",
        ice: "#B8F0FF",
        snow: "#EAFBFF",
        arctic: "#174B79",
        // Action colors
        orange: "#FFAD35",
        berry: "#F04468",
        purple: "#A65BEB",
        mint: "#49DB59",
        // Text
        "text-primary": "#0D2E4A",
        "text-secondary": "#2D5F82",
        // Surfaces
        "surface-card": "rgba(184, 240, 255, 0.55)",
        "surface-panel": "rgba(234, 251, 255, 0.90)",
        "surface-modal": "rgba(255, 255, 255, 0.92)",
        // Borders
        "border-ice": "rgba(119, 221, 245, 0.35)",
      },
      fontFamily: {
        heading: ["var(--font-nunito-sans)", "sans-serif"],
        body: ["var(--font-inter)", "sans-serif"],
        mono: ["var(--font-jetbrains-mono)", "monospace"],
      },
      borderRadius: {
        sm: "6px",
        md: "12px",
        lg: "20px",
        xl: "28px",
        pill: "999px",
      },
      boxShadow: {
        card: "0 4px 24px rgba(23,75,121,0.08), 0 1px 4px rgba(23,75,121,0.05)",
        modal: "0 16px 64px rgba(23,75,121,0.18)",
        icy: "inset 0 1px 2px rgba(255,255,255,0.7), 0 2px 8px rgba(119,221,245,0.3)",
      },
    },
  },
  plugins: [],
};

export default config;
