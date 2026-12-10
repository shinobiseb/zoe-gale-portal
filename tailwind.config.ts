import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}", "./components/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#171717",
        paper: "#ffffff",
        mist: "#f5f5f3",
        line: "#e7e7e4",
        muted: "#777873"
      },
      fontFamily: {
        sans: ["Arial", "Helvetica Neue", "sans-serif"],
        editorial: ["Georgia", "Times New Roman", "serif"]
      }
    }
  },
  plugins: []
};
export default config;
