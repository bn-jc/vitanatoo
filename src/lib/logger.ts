import fs from "fs";
import path from "path";
import { captureServerException } from "./posthog-server";

// Vercel's filesystem is read-only outside /tmp — app.log is a Docker/Coolify
// convenience only, so skip it there instead of failing on every log call.
const canWriteLogFile = !process.env.VERCEL;

export function logError(context: string, error: unknown) {
  const timestamp = new Date().toISOString();
  let errorMessage = "";
  let errorStack = "";

  if (error instanceof Error) {
    errorMessage = error.message;
    errorStack = error.stack || "";
  } else if (typeof error === "object" && error !== null) {
    try {
      errorMessage = JSON.stringify(error);
    } catch {
      errorMessage = String(error);
    }
  } else {
    errorMessage = String(error);
  }

  const logLine = `[${timestamp}] [ERROR] [${context}] ${errorMessage}\n${errorStack ? errorStack + "\n" : ""}---\n`;

  // Always write to original console stream so it shows in standard Docker/Coolify logs
  try {
    process.stderr.write(`[${context}] Error: ${errorMessage}\n${errorStack ? errorStack + "\n" : ""}`);
  } catch {
    console.error(`[${context}] Error:`, error);
  }

  if (canWriteLogFile) {
    try {
      const logPath = path.join(process.cwd(), "app.log");
      fs.appendFileSync(logPath, logLine, "utf8");
    } catch (err) {
      console.error("Failed to write to app.log:", err);
    }
  }

  captureServerException(error instanceof Error ? error : new Error(errorMessage), undefined, { context });
}

export function logInfo(context: string, message: string) {
  const timestamp = new Date().toISOString();
  const logLine = `[${timestamp}] [INFO] [${context}] ${message}\n---\n`;

  try {
    process.stdout.write(`[${context}] Info: ${message}\n`);
  } catch {
    console.log(`[${context}] Info: ${message}`);
  }

  if (canWriteLogFile) {
    try {
      const logPath = path.join(process.cwd(), "app.log");
      fs.appendFileSync(logPath, logLine, "utf8");
    } catch (err) {
      console.error("Failed to write to app.log:", err);
    }
  }
}

let isInitialized = false;

export function initGlobalLogging() {
  if (isInitialized) return;
  isInitialized = true;

  // Intercept console.error
  const originalConsoleError = console.error;
  console.error = function (...args: unknown[]) {
    // Call original so it goes to stderr/stdout
    originalConsoleError.apply(console, args);

    try {
      const timestamp = new Date().toISOString();
      const message = args
        .map((arg) => {
          if (arg instanceof Error) {
            return `${arg.message}\n${arg.stack || ""}`;
          }
          if (typeof arg === "object" && arg !== null) {
            try {
              return JSON.stringify(arg);
            } catch {
              return String(arg);
            }
          }
          return String(arg);
        })
        .join(" ");

      if (canWriteLogFile) {
        const logLine = `[${timestamp}] [ERROR] [console.error] ${message}\n---\n`;
        const logPath = path.join(process.cwd(), "app.log");
        fs.appendFileSync(logPath, logLine, "utf8");
      }
    } catch (err) {
      originalConsoleError.apply(console, ["Failed to write console.error to app.log:", err]);
    }

    // Only forward calls that actually carry an Error object to PostHog —
    // most console.error() call sites pass one (see e.g. src/lib/db.ts,
    // src/lib/storage.ts, the API routes' catch blocks) — plain string
    // logging isn't an exception and would just add noise.
    const errorArg = args.find((arg): arg is Error => arg instanceof Error);
    if (errorArg) {
      const label = args.find((arg) => typeof arg === "string");
      captureServerException(errorArg, undefined, label ? { context: label } : undefined);
    }
  };

  // Intercept console.warn
  const originalConsoleWarn = console.warn;
  console.warn = function (...args: unknown[]) {
    originalConsoleWarn.apply(console, args);

    try {
      const timestamp = new Date().toISOString();
      const message = args
        .map((arg) => {
          if (typeof arg === "object" && arg !== null) {
            try {
              return JSON.stringify(arg);
            } catch {
              return String(arg);
            }
          }
          return String(arg);
        })
        .join(" ");

      if (canWriteLogFile) {
        const logLine = `[${timestamp}] [WARN] [console.warn] ${message}\n---\n`;
        const logPath = path.join(process.cwd(), "app.log");
        fs.appendFileSync(logPath, logLine, "utf8");
      }
    } catch (err) {
      originalConsoleWarn.apply(console, ["Failed to write console.warn to app.log:", err]);
    }
  };

  // Capture uncaught exceptions in process
  process.on("uncaughtException", (error) => {
    logError("uncaughtException", error);
  });

  // Capture unhandled rejections in process
  process.on("unhandledRejection", (reason) => {
    logError("unhandledRejection", reason);
  });
}
