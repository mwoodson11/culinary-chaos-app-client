/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    globals: true,
    pool: "threads",
    // MUI select-heavy component tests can pass 5s when every file runs in
    // parallel; they finish well under this on their own.
    testTimeout: 15_000,
  },
});
