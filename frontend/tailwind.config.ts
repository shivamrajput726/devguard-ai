import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          "Segoe UI Variable Text",
          "Segoe UI",
          "SF Pro Display",
          "system-ui",
          "sans-serif",
        ],
      },
      colors: {
        ink: {
          50: "#F5F6FA",
          100: "#E9EBF5",
          200: "#C9CEE5",
          300: "#AAB2D5",
          400: "#7A86B9",
          500: "#4C5A9E",
          600: "#364283",
          700: "#273062",
          800: "#1A2143",
          900: "#10142A",
        },
        acid: {
          300: "#9BF3D2",
          500: "#3FE6B1",
          700: "#18B989"
        }
      },
      boxShadow: {
        glow: "0 0 0 1px rgba(63,230,177,0.35), 0 12px 40px rgba(16,20,42,0.25)",
      },
    },
  },
  plugins: [],
};

export default config;

