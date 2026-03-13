import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./data/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        ink: "#08101b",
        panel: "#0f1727",
        line: "rgba(148, 163, 184, 0.18)",
        accent: "#38bdf8",
        glow: "#f59e0b",
        safe: "#2dd4bf",
        warn: "#f59e0b",
        danger: "#f97316"
      },
      boxShadow: {
        panel: "0 22px 70px rgba(5, 10, 19, 0.35)"
      },
      fontFamily: {
        sans: ["Avenir Next", "Segoe UI", "Trebuchet MS", "sans-serif"]
      }
    }
  },
  plugins: []
};

export default config;

