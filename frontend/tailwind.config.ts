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
        // Winter color system (unified with prototype)
        sky: "#64C8EF",
        ice: "#B8EDFF",
        snow: "#F5FCFF",
        arctic: "#07194D",
        "ice-navy": "#07194D",
        "ice-royal": "#153D8A",
        "ice-arctic": "#64C8EF",
        "ice-cyan": "#B8EDFF",
        "ice-snow": "#F5FCFF",
        "ice-mist": "#EDF7FC",
        "ice-aurora": "#36D8C4",
        "ice-amber": "#FFB84E",
        "ice-violet": "#9F8BFF",
        // Action colors
        orange: "#FFB84E",
        berry: "#F04468",
        purple: "#9F8BFF",
        mint: "#36D8C4",
        // Text
        "text-primary": "#07194D",
        "text-secondary": "#153D8A",
        // Surfaces
        "surface-card": "rgba(184, 240, 255, 0.55)",
        "surface-panel": "rgba(234, 251, 255, 0.90)",
        "surface-modal": "rgba(255, 255, 255, 0.92)",
        // Borders
        "border-ice": "rgba(119, 221, 245, 0.35)",
      },
      fontFamily: {
        display: ["var(--font-display)", "sans-serif"],
        heading: ["var(--font-display)", "sans-serif"],
        body: ["var(--font-sans)", "sans-serif"],
        sans: ["var(--font-sans)", "sans-serif"],
        mono: ["var(--font-mono)", "monospace"],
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
