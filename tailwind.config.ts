import type { Config } from "tailwindcss";

// Values come from the variables of design/community-cares.pen. DESIGN.md
// maps each design token to its class.
const brand = {
  50: "#FFF7F0",
  100: "#FEEBD9",
  200: "#FDD5B0",
  300: "#FBB97F",
  400: "#F79C4B",
  500: "#EB841A",
  600: "#D26E0F",
  700: "#C2410C",
  800: "#9A3412",
  900: "#7C2D12",
};

const neutral = {
  0: "#FFFFFF",
  50: "#FAF7F4",
  100: "#F2EDE8",
  200: "#E4DCD4",
  300: "#D0C5BA",
  400: "#AD9F92",
  500: "#8C7F73",
  600: "#756A5E",
  700: "#574B41",
  800: "#2E2620",
  900: "#1A1512",
};

const config = {
  darkMode: ["class"],
  content: ["./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    extend: {
      colors: {
        // Legacy colors and the shadcn variables. The validation screen still
        // uses them until its redesign.
        orange: "#EB841A",
        gray: "#D9D9D9",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },

        brand,
        neutral,
        surface: {
          canvas: neutral[50],
          raised: neutral[0],
          sunken: neutral[100],
          "brand-tint": brand[50],
          inverse: neutral[900],
        },
        line: {
          DEFAULT: neutral[200],
          strong: neutral[500],
          focus: brand[700],
        },
        fg: {
          DEFAULT: neutral[900],
          secondary: neutral[600],
          disabled: neutral[400],
          "on-action": neutral[0],
          "on-inverse": neutral[100],
        },
        action: {
          DEFAULT: brand[700],
          hover: brand[800],
          pressed: brand[900],
          subtle: brand[100],
        },
        status: {
          success: { DEFAULT: "#15803D", subtle: "#ECFDF3", "on-subtle": "#166534" },
          warning: { DEFAULT: "#B45309", subtle: "#FFFBEB", "on-subtle": "#92400E" },
          danger: { DEFAULT: "#B91C1C", subtle: "#FEF2F2", "on-subtle": "#991B1B" },
          info: { DEFAULT: "#1D4ED8", subtle: "#EFF6FF", "on-subtle": "#1E40AF" },
        },
      },
      fontFamily: {
        brand: ["var(--font-heading)", "cursive"],
        sans: ["var(--font-paragraph)", "system-ui", "sans-serif"],
      },
      fontSize: {
        // Line heights are whole pixels, as in the public site.
        display: ["26px", { lineHeight: "30px" }],
        "display-md": ["32px", { lineHeight: "37px" }],
        "display-lg": ["40px", { lineHeight: "46px" }],
        title: ["28px", { lineHeight: "34px" }],
        h1: ["30px", { lineHeight: "36px" }],
        h2: ["24px", { lineHeight: "29px" }],
        h3: ["20px", { lineHeight: "26px" }],
        h4: ["18px", { lineHeight: "23px" }],
        body: ["16px", { lineHeight: "24px" }],
        small: ["14px", { lineHeight: "21px" }],
        caption: ["12px", { lineHeight: "18px" }],
      },
      borderRadius: {
        sm: "8px",
        md: "12px",
        lg: "16px",
        xl: "24px",
      },
      transitionDuration: {
        fast: "120ms",
        base: "180ms",
        slow: "280ms",
      },
      transitionTimingFunction: {
        standard: "cubic-bezier(0.2, 0, 0, 1)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;

export default config;
