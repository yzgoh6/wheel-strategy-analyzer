import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        surface: {
          DEFAULT: "#0F1117",
          card: "#161822",
          hover: "#1C1F2E",
        },
        border: {
          DEFAULT: "#2A2D3A",
        },
        accent: {
          put: "#1D9E75",
          "put-dim": "rgba(29,158,117,0.15)",
          call: "#BA7517",
          "call-dim": "rgba(186,117,23,0.15)",
        },
        text: {
          primary: "#E4E4E7",
          secondary: "#9CA3AF",
          muted: "#6B7280",
        },
      },
      fontFamily: {
        mono: ["JetBrains Mono", "Fira Code", "monospace"],
        sans: ["Inter", "system-ui", "sans-serif"],
      },
      borderWidth: {
        "0.5": "0.5px",
      },
    },
  },
  plugins: [],
};

export default config;
