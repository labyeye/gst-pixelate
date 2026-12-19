import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "system-ui", "-apple-system", "sans-serif"],
        display: ["DM Sans", "system-ui", "sans-serif"],
      },
      colors: {
        primary: { DEFAULT: "#024BAB", foreground: "#ffffff" },
        accent: { DEFAULT: "#FA731C", foreground: "#ffffff" },
        background: "#EFF5FF",
        foreground: "#0a0a0a",
        muted: { DEFAULT: "#dce8f7", foreground: "#616161" },
        border: "#0a0a0a",
        card: { DEFAULT: "#ffffff", foreground: "#0a0a0a" },
        destructive: { DEFAULT: "#EF4444", foreground: "#ffffff" },
        success: { DEFAULT: "#16A34A", foreground: "#ffffff" },
        warning: { DEFAULT: "#F59E0B", foreground: "#0a0a0a" },
      },
      borderRadius: {
        lg: "0.5rem",
        md: "calc(0.5rem - 2px)",
        sm: "calc(0.5rem - 4px)",
      },
      boxShadow: {
        nb: "4px 4px 0px #0a0a0a",
        "nb-sm": "2px 2px 0px #0a0a0a",
        "nb-lg": "6px 6px 0px #0a0a0a",
        "nb-blue": "4px 4px 0px #024BAB",
        "nb-orange": "4px 4px 0px #FA731C",
      },
    },
  },
  plugins: [animate],
};

export default config;
