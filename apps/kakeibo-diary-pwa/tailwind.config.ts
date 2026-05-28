import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./.storybook/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg:               "var(--bg)",
        surface:          "var(--surface)",
        "surface-2":      "var(--surface-2)",
        "surface-elevated":"var(--surface-elevated)",
        "surface-sunken": "var(--surface-sunken)",
        "surface-tint":   "var(--surface-tint)",
        border:           "var(--border)",
        "border-strong":  "var(--border-strong)",
        divider:          "var(--divider)",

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

        accent: {
          50:  "var(--accent-50)",
          100: "var(--accent-100)",
          200: "var(--accent-200)",
          300: "var(--accent-300)",
          400: "var(--accent-400)",
          500: "var(--accent-500)",
          600: "var(--accent-600)",
          700: "var(--accent-700)",
          800: "var(--accent-800)",
          900: "var(--accent-900)",
        },

        project: {
          life:     "var(--proj-life)",
          kam:      "var(--proj-kam)",
          kamakura: "var(--proj-kamakura)",
          home:     "var(--proj-home)",
          univ:     "var(--proj-univ)",
          lecture:  "var(--proj-lecture)",
          sd:       "var(--proj-sd)",
        },

        kind: {
          default:   "var(--kind-default)",
          routine:   "var(--kind-routine)",
          breakfast: "var(--kind-breakfast)",
          lunch:     "var(--kind-lunch)",
          dinner:    "var(--kind-dinner)",
          eatout:    "var(--kind-eatout)",
          cook:      "var(--kind-cook)",
          transit:   "var(--kind-transit)",
          shopping:  "var(--kind-shopping)",
          sightsee:  "var(--kind-sightsee)",
          study:     "var(--kind-study)",
          bath:      "var(--kind-bath)",
          walk:      "var(--kind-walk)",
          rest:      "var(--kind-rest)",
          lodging:   "var(--kind-lodging)",
          pay:       "var(--kind-pay)",
          // 後方互換エイリアス
          meal:      "var(--kind-meal)",
          move:      "var(--kind-move)",
          sight:     "var(--kind-sight)",
          task:      "var(--kind-task)",
          onsen:     "var(--kind-onsen)",
          sleep:     "var(--kind-sleep)",
        },

        importance: {
          high:   "var(--imp-high)",
          medium: "var(--imp-medium)",
          low:    "var(--imp-low)",
        },

        status: {
          success: "var(--status-success)",
          warning: "var(--status-warning)",
          danger:  "var(--status-danger)",
        },
      },

      fontFamily: {
        body:    ['"Noto Sans JP"', "system-ui", "sans-serif"],
        jp:      ['"Noto Sans JP"', '"Hiragino Sans"', '"Yu Gothic UI"', "sans-serif"],
        en:      ['"Inter"', '"Helvetica Neue"', '"Arial"', "sans-serif"],
        mono:    ['"JetBrains Mono"', '"Menlo"', "monospace"],
        display: ['"Zen Old Mincho"', '"Noto Serif JP"', "serif"],
      },

      fontSize: {
        "display-xl": ["44px", { lineHeight: "1.1", fontWeight: "700" }],
        "display-lg": ["32px", { lineHeight: "1.15", fontWeight: "700" }],
        "heading-md": ["20px", { lineHeight: "1.4", fontWeight: "700" }],
        "body-lg":    ["16px", { lineHeight: "1.6" }],
        "body-md":    ["14px", { lineHeight: "1.55" }],
        "body-sm":    ["13px", { lineHeight: "1.5" }],
        caption:      ["12px", { lineHeight: "1.4", fontWeight: "500" }],
        micro:        ["10px", { lineHeight: "1.3", fontWeight: "700", letterSpacing: "0.08em" }],
      },

      borderRadius: {
        sm:   "8px",
        md:   "14px",
        lg:   "20px",
        pill: "999px",
      },

      boxShadow: {
        sm:     "var(--shadow-sm)",
        md:     "var(--shadow-md)",
        lg:     "var(--shadow-lg)",
        card:   "var(--shadow-card)",
        accent: "var(--shadow-accent)",
      },

      backgroundImage: {
        "gradient-accent": "linear-gradient(135deg, var(--accent-500), var(--accent-400))",
        "gradient-bg":     "radial-gradient(1100px 600px at 50% -10%, #DDE6F2 0%, transparent 60%)",
      },
    },
  },
  plugins: [],
};

export default config;
