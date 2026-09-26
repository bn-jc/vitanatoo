import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tsconfigPaths(), react()],
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/lib/**/*.test.{ts,tsx}", "src/app/api/**/*.test.ts", "src/app/ingest/**/*.test.ts", "src/app/*.test.ts", "src/*.test.ts"],
          setupFiles: ["./vitest.setup.node.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/hooks/**/*.test.{ts,tsx}", "src/components/**/*.test.{ts,tsx}", "src/app/**/*.test.tsx"],
          setupFiles: ["./vitest.setup.jsdom.ts"],
        },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/lib/**", "src/app/api/**", "src/hooks/**", "src/components/**"],
      exclude: ["**/*.test.{ts,tsx}", "src/lib/db.ts"],
    },
  },
});
