/// <reference types="vitest" />
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import path from "path";
import { defineConfig } from "vitest/config";

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react({
      babel: {
        plugins: ["babel-plugin-react-compiler"],
      },
    }),
    // react(),
    tailwindcss(),
    {
      name: "vite-plugin-build-timestamp",
      apply: "build",
      closeBundle() {
        const now = new Date();

        const pad = (n: number) => n.toString().padStart(2, "0");

        const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;
        const date = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()}`;

        console.log(
          `\n\x1b[32m✨ Build finished successfully at: ${time} ${date}\x1b[0m\n`,
        );
      },
    },
  ],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  build: {
    sourcemap: false,
    rollupOptions: {
      input: {
        popup: "./index.html",
        updated: "./updated.html",
        "dictionary-popup": "./public/dictionary-popup.html",
        "thank-you": "./public/thank-you.html",
        "content-script": "./src/content-script/index.ts",
        background: "./src/background.ts",
      },
      output: {
        manualChunks: (id) => {
          // Only manually chunk the most problematic/important pieces
          if (id.includes("src/components/ui/")) {
            return "ui-components";
          }
          if (id.includes("src/services/")) {
            return "services";
          }
          if (id.includes("node_modules/react")) {
            return "react-vendor";
          }
          // Let Vite handle the rest automatically
          return undefined;
        },
      },
    },
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    silent: true,
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json"],
      // Gemini transport is intentionally excluded: exercising this file
      // against the real API requires a paid API key. The hook and all local
      // parsing/rendering behavior remain covered with mocked boundaries.
      exclude: ["src/services/translationService.ts"],
      thresholds: {
        statements: 80,
        lines: 80,
        functions: 80,
        // Branches are currently lower because browser-only lifecycle and
        // Recharts internals are not deterministic in jsdom.
        branches: 75,
      },
    },
  },
});
