/** Clinique K — Tailwind build config (local only; the live site just needs assets/css/site.css). */
module.exports = {
  content: [
    "../*.html",
    "!../index-*.html",
    "!../googlee*.html",
    "../assets/js/*.js",
    "./build.py",
  ],
  darkMode: "class", // light only — dark: utilities never activate
  theme: {
    extend: {
      colors: {
        // Clinique K palette
        ink: "#24292b",
        "ink-2": "#4a5254",
        muted: "#6b7375",
        ivory: "#f8f8f4",
        paper: "#ffffff",
        sage: { DEFAULT: "#a7c09e", 50: "#f3f6f1", 100: "#e6ede2", 200: "#d2dfcc", 300: "#bccfb3", 400: "#a7c09e", 600: "#6f8c66" },
        moss: { DEFAULT: "#435c3c", 600: "#56744d", 700: "#435c3c", 800: "#33462e" },
        champagne: { DEFAULT: "#c9b28a", 100: "#f3ece0", 300: "#e0d0b4" },
        // legacy tokens used by the treatment pages
        primary: "#56744d",
        "primary-dark": "#435c3c",
        "background-light": "#f8f8f4",
        "background-dark": "#121413",
        accent: "#e8ede4",
        "accent-light": "#eef2ea",
        "accent-dark": "#d1d9cf",
        charcoal: "#24292b",
        surface: "#ffffff",
        "surface-dark": "#1a1c1d",
      },
      fontFamily: {
        display: ["'Cormorant Garamond'", "Georgia", "serif"],
        sans: ["Figtree", "system-ui", "sans-serif"],
      },
      // one step up from Tailwind's defaults so body copy lands at 16–17px
      fontSize: {
        xs: ["0.875rem", { lineHeight: "1.35rem" }],
        sm: ["1rem", { lineHeight: "1.6rem" }],
        base: ["1.0625rem", { lineHeight: "1.7rem" }],
        lg: ["1.1875rem", { lineHeight: "1.75rem" }],
        xl: ["1.3125rem", { lineHeight: "1.8rem" }],
        "2xl": ["1.5rem", { lineHeight: "1.95rem" }],
        "3xl": ["1.875rem", { lineHeight: "2.25rem" }],
        "4xl": ["2.25rem", { lineHeight: "2.5rem" }],
      },
      borderRadius: { DEFAULT: "0.375rem", xl: "0.75rem", "2xl": "1rem", "3xl": "1.5rem" },
      letterSpacing: { label: "0.18em" },
      transitionTimingFunction: { silk: "cubic-bezier(.22,.61,.36,1)", out: "cubic-bezier(.16,1,.3,1)" },
    },
  },
  plugins: [require("@tailwindcss/forms")],
};
