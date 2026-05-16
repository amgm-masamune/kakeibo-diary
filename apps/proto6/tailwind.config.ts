import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-elevated": "var(--surface-elevated)",
        border: "var(--border)",
        "text-primary": "var(--text-primary)",
        "text-secondary": "var(--text-secondary)",
        "text-tertiary": "var(--text-tertiary)",
        accent: {
          50: "#EEF7FD",
          100: "#D6ECF9",
          200: "#AEDAF3",
          300: "#7CC2EA",
          400: "#4FA8DC",
          500: "#2E8FCB",
          600: "#1F75AE",
          700: "#185D8C",
          800: "#134867",
          900: "#0E3349",
        },
        success: "#5CB85C",
        warning: "#F0AD4E",
        danger: "#D9534F",
      },
      fontFamily: {
        display: ['"Zen Old Mincho"', '"Noto Serif JP"', "serif"],
        body: ['"Inter"', '"Hiragino Sans"', '"Yu Gothic UI"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      fontSize: {
        "display-xl": ["48px", { lineHeight: "1.15", fontWeight: "700" }],
        "display-lg": ["36px", { lineHeight: "1.2", fontWeight: "700" }],
        "heading-md": ["22px", { lineHeight: "1.4", fontWeight: "600" }],
        "body-lg": ["17px", { lineHeight: "1.7" }],
        "body-md": ["14px", { lineHeight: "1.6" }],
        caption: ["12px", { lineHeight: "1.4", fontWeight: "500" }],
        micro: ["10px", { lineHeight: "1.3", fontWeight: "600", letterSpacing: "0.08em" }],
      },
      borderRadius: {
        sm: "8px",
        md: "14px",
        lg: "20px",
        pill: "999px",
      },
      boxShadow: {
        sm: "0 1px 2px rgba(60,64,80,.06), 0 1px 3px rgba(60,64,80,.08)",
        md: "0 4px 12px rgba(60,64,80,.08), 0 2px 4px rgba(60,64,80,.06)",
        lg: "0 12px 32px rgba(60,64,80,.12), 0 4px 8px rgba(60,64,80,.08)",
        accent: "0 8px 24px rgba(46,143,203,0.25)",
      },
      backgroundImage: {
        "gradient-primary": "linear-gradient(135deg, #2E8FCB 0%, #4FA8DC 100%)",
        "gradient-primary-strong": "linear-gradient(135deg, #1F75AE 0%, #2E8FCB 100%)",
        "gradient-hero":
          "radial-gradient(circle at 30% 20%, rgba(46,143,203,0.18), transparent 60%)",
      },
    },
  },
  plugins: [],
};

export default config;
