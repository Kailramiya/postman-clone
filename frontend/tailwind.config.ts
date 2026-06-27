import type { Config } from "tailwindcss";

/**
 * Tailwind theme tuned to Postman's dark workspace palette.
 * Colors are pulled from Postman's actual UI so components read like the
 * real app (orange accent, layered greys, method colors).
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Postman accent
        orange: { DEFAULT: "#ff6c37", hover: "#ff8a5e" },
        // Layered surfaces (darkest -> lightest)
        pm: {
          bg: "#1c1c1c",
          panel: "#212121",
          raised: "#262626",
          hover: "#2e2e2e",
          border: "#2e2e2e",
          divider: "#393939",
          input: "#1a1a1a",
          text: "#e6e6e6",
          muted: "#8b8b8b",
          faint: "#6b6b6b",
        },
        // HTTP method colors (match Postman)
        method: {
          get: "#6bdd9a",
          post: "#ffd479",
          put: "#7eb3ff",
          patch: "#c191ff",
          delete: "#ff7b72",
          head: "#9adcff",
          options: "#f6a5c0",
        },
        status: {
          success: "#6bdd9a",
          redirect: "#ffd479",
          clienterr: "#ff7b72",
          servererr: "#ff5c5c",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["'JetBrains Mono'", "Menlo", "Consolas", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
