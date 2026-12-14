/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#1E293B",
        brand: "#6366f1",
        paper: "#070913",
        panel: "#151d33",
        accent: "#c8f135",
      },
      fontFamily: {
        sans: ["Outfit", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      boxShadow: {
        card: "0 18px 40px -28px rgba(30, 41, 59, 0.55)",
      },
    },
  },
  plugins: [],
};
