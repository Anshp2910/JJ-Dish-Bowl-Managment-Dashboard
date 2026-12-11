import { join } from "path";

export default {
  content: [
    "./src/**/*.{js,jsx,ts,tsx}",
    "./src/**/**/*.{js,jsx,ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "var(--font-jakarta)",
          '"Plus Jakarta Sans"',
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          '"Segoe UI"',
          "Roboto",
          '"Noto Sans"',
          '"Noto Sans Devanagari"',
          "sans-serif",
        ],
        display: [
          "var(--font-fraunces)",
          '"Fraunces"',
          '"Iowan Old Style"',
          "Palatino Linotype",
          "Georgia",
          "serif",
        ],
      },
      colors: {
        border: "hsl(var(--border-subtle))",
        input: "hsl(var(--border-input))",
        ring: "hsl(var(--brand-gold))",
        background: "hsl(var(--bg-canvas))",
        foreground: "hsl(var(--text-primary))",
        primary: {
          DEFAULT: "hsl(var(--brand-primary))",
          hover: "hsl(var(--brand-primary-hover))",
          soft: "hsl(var(--brand-primary-soft))",
          foreground: "hsl(var(--brand-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--bg-subtle))",
          foreground: "hsl(var(--text-primary))",
        },
        destructive: {
          DEFAULT: "hsl(var(--status-danger-dot))",
          foreground: "hsl(var(--color-foreground))",
          soft: "hsl(var(--status-danger-bg))",
          border: "hsl(var(--status-danger-border))",
        },
        success: {
          DEFAULT: "hsl(var(--status-success-dot))",
          foreground: "hsl(var(--status-success-text))",
          soft: "hsl(var(--status-success-bg))",
          border: "hsl(var(--status-success-border))",
        },
        warning: {
          DEFAULT: "hsl(var(--status-warning-dot))",
          foreground: "hsl(var(--status-warning-text))",
          soft: "hsl(var(--status-warning-bg))",
          border: "hsl(var(--status-warning-border))",
        },
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-2xl)",
        DEFAULT: "var(--radius-md)",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        "card-hover": "var(--shadow-card-hover)",
        raised: "var(--shadow-raised)",
        overlay: "var(--shadow-overlay)",
      },
    },
  },
  plugins: [],
};