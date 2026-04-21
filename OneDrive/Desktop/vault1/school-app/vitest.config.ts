import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    // Security tests run in node; component tests need jsdom.
    // Use per-file env annotation: @vitest-environment jsdom
    environment: "node",
    globals: true,
    testTimeout: 10000,
    setupFiles: ["./tests/setup.ts"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
