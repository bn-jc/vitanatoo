import { vi, afterEach } from "vitest";

// src/lib/logger.ts patches console.error/warn and appends to a real app.log
// file via fs.appendFileSync, plus registers process-level uncaughtException/
// unhandledRejection listeners. None of that should ever run for real in tests.
vi.mock("@/lib/logger", () => ({
  logError: vi.fn(),
  logInfo: vi.fn(),
  initGlobalLogging: vi.fn(),
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
});
