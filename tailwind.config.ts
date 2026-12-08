import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#03061C", violet: "#3C1A47", lime: "#B6FF00", paper: "#F6F6F3",
        line: "#DADAD6", mute: "#555866", limetint: "#EBFFB8", warn: "#7A2A2A", sand: "#ECECE8",
      },
      fontFamily: {
        sans: ["'IBM Plex Sans KR'", "system-ui", "sans-serif"],
        head: ["'Noto Sans KR'", "system-ui", "sans-serif"],
        mono: ["'IBM Plex Mono'", "'IBM Plex Sans KR'", "monospace"],
      },
    },
  },
  plugins: [],
};
export default config;
