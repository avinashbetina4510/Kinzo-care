import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // KinZo Care brand palette — extracted from flyer
        orange: {
          DEFAULT: "#E87722",
          50:  "#FEF3E8",
          100: "#FDE0C3",
          400: "#F0974A",
          500: "#E87722",
          600: "#C85F0F",
          700: "#A04A09",
        },
        teal: {
          DEFAULT: "#2AB5A0",
          50:  "#E8F8F6",
          100: "#C3EDE8",
          400: "#4DCAB7",
          500: "#2AB5A0",
          600: "#1E9387",
          700: "#166E65",
        },
        navy: {
          DEFAULT: "#1B3A4B",
          50:  "#E8EEF2",
          100: "#C3D2DC",
          400: "#4A7A93",
          500: "#1B3A4B",
          600: "#142D3A",
          700: "#0D1F28",
          900: "#071218",
        },
        kinzo: {
          orange:  "#E87722",
          teal:    "#2AB5A0",
          navy:    "#1B3A4B",
          dark:    "#1A1A2E",
          muted:   "#6B7280",
          card:    "#F8F9FA",
          border:  "#E5E7EB",
        },
      },
      fontFamily: {
        sans:  ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        serif: ["var(--font-lora)", "Georgia", "serif"],
        mono:  ["var(--font-geist-mono)", "monospace"],
      },
      boxShadow: {
        card:    "0 2px 12px rgba(0,0,0,0.08)",
        "card-hover": "0 8px 32px rgba(0,0,0,0.14)",
        nav:     "0 1px 8px rgba(0,0,0,0.08)",
      },
      borderRadius: {
        card: "12px",
        btn:  "8px",
      },
      animation: {
        "fade-up": "fadeUp 0.6s ease forwards",
        "fade-in": "fadeIn 0.5s ease forwards",
      },
      keyframes: {
        fadeUp: {
          "0%":   { opacity: "0", transform: "translateY(24px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        fadeIn: {
          "0%":   { opacity: "0" },
          "100%": { opacity: "1" },
        },
      },
    },
  },
  plugins: [],
};

export default config;
