import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./.storybook/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg: "var(--bg)",
        surface: "var(--surface)",
        "surface-2": "var(--surface-2)",
        "surface-elevated": "var(--surface-elevated)",
        border: "var(--border)",
        divider: "var(--divider)",

        ink: {
          1: "var(--ink-1)",
          2: "var(--ink-2)",
          3: "var(--ink-3)",
          4: "var(--ink-4)",
          5: "var(--ink-5)",
        },
        "text-primary":   "var(--ink-1)",
        "text-secondary": "var(--ink-3)",
        "text-tertiary":  "var(--ink-4)",

        project: {
          kamakura: "var(--proj-kamakura)",
          life: "var(--proj-life)",
          home: "var(--proj-home)",
          lecture: "var(--proj-lecture)",
        },

        kind: {
          meal:     "var(--kind-meal)",
          "meal-soft": "var(--kind-meal-soft)",
          move:     "var(--kind-move)",
          "move-soft": "var(--kind-move-soft)",
          pay:      "var(--kind-pay)",
          "pay-soft": "var(--kind-pay-soft)",
          sight:    "var(--kind-sight)",
          "sight-soft": "var(--kind-sight-soft)",
          routine:  "var(--kind-routine)",
          "routine-soft": "var(--kind-routine-soft)",
          task:     "var(--kind-task)",
          "task-soft": "var(--kind-task-soft)",
          onsen:    "var(--kind-onsen)",
          "onsen-soft": "var(--kind-onsen-soft)",
          sleep:    "var(--kind-sleep)",
          "sleep-soft": "var(--kind-sleep-soft)",
          rest:     "var(--kind-rest)",
          "rest-soft": "var(--kind-rest-soft)",
        },

        importance: {
          high: "var(--imp-high)",
          medium: "var(--imp-medium)",
          low: "var(--imp-low)",
        },

        accent: {
          50:  "#FDEFE9",
          100: "#FCDDD2",
          200: "#F6BCA9",
          300: "#EE9C81",
          400: "#E68C6F",
          500: "var(--accent-500)",
          600: "var(--accent-600)",
          700: "#A14E36",
          800: "#7E3D29",
          900: "#5C2B1D",
        },
        success: "#5CB85C",
        warning: "#D9853B",
        danger:  "#C26B6B",
      },
      fontFamily: {
        display: ['"Zen Old Mincho"', '"Noto Serif JP"', "serif"],
        body: ['"Hiragino Sans"', '"Yu Gothic UI"', "sans-serif"],
        en: ['"Inter"', '"Helvetica Neue"', "sans-serif"],
        mono: ['"JetBrains Mono"', "monospace"],
      },
      fontSize: {
        "display-xl": ["44px", { lineHeight: "1.1", fontWeight: "700" }],
        "display-lg": ["32px", { lineHeight: "1.15", fontWeight: "700" }],
        "heading-md": ["20px", { lineHeight: "1.4", fontWeight: "700" }],
        "body-lg": ["16px", { lineHeight: "1.6" }],
        "body-md": ["14px", { lineHeight: "1.55" }],
        "body-sm": ["13px", { lineHeight: "1.5" }],
        caption: ["12px", { lineHeight: "1.4", fontWeight: "500" }],
        micro: ["10px", { lineHeight: "1.3", fontWeight: "700", letterSpacing: "0.08em" }],
      },
      borderRadius: {
        sm: "8px",
        md: "14px",
        lg: "20px",
        pill: "999px",
      },
      boxShadow: {
        sm: "var(--shadow-sm)",
        md: "var(--shadow-md)",
        lg: "var(--shadow-lg)",
      },
      backgroundImage: {
        "gradient-warm": "linear-gradient(180deg, #FBF8F1 0%, #F7F4EC 100%)",
        "gradient-primary": "linear-gradient(135deg, #E07A5F 0%, #C56849 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
